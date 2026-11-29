"""KittenVoice speech worker.

Speaks the JSON-lines protocol in specs/001-floating-voice-companion/contracts/engine-protocol.md over
stdin/stdout. stdout carries protocol messages only; everything else (library prints, progress bars,
warnings) goes to stderr.
"""
import base64
import inspect
import json
import os
import queue
import sys
import threading
import time
import traceback

# Keep the real stdout for the protocol and send every other print to stderr.
_proto = os.fdopen(os.dup(sys.stdout.fileno()), "w", buffering=1, encoding="utf-8")
os.dup2(sys.stderr.fileno(), sys.stdout.fileno())
sys.stdout = sys.stderr
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")

_send_lock = threading.Lock()


def send(**msg):
    line = json.dumps(msg, separators=(",", ":"))
    with _send_lock:
        _proto.write(line + "\n")
        _proto.flush()


def log(*a):
    print("[engine]", *a, file=sys.stderr, flush=True)


class Engine:
    def __init__(self):
        self.model = None
        self.model_id = None
        self.voices = {}
        self.sample_rate = 24000
        self.accepts = set()
        self.current = None  # id of the job being synthesized
        self.cancelled = set()
        self.jobs = queue.Queue()
        self.load_lock = threading.Lock()

    # ── models ────────────────────────────────────────────────────────────
    def load(self, model_id):
        with self.load_lock:
            send(op="loading", model=model_id, detail="downloading")
            try:
                from .lean import allow_torch, hide_torch, make_bart_lazy, onnx_without_arena, trim_spacy

                hide_torch()
                onnx_without_arena()
                trim_spacy()
                from kittenml import KittenTTS  # slow import; done lazily

                make_bart_lazy()
                try:
                    m = KittenTTS(model_id)
                except ImportError:
                    allow_torch()  # a torch-based model (e.g. the large KittenTTS 2)
                    m = KittenTTS(model_id)
                send(op="loading", model=model_id, detail="warming")
                voices = self._voices(m)
                accepts = set(inspect.signature(m.generate_stream).parameters)
                first_lang = "en" if "en" in voices else next(iter(voices), None)
                first_voice = (voices.get(first_lang) or [None])[0]
                kwargs = {"voice": first_voice} if first_voice else {}
                if "language" in accepts and first_lang:
                    kwargs["language"] = first_lang
                for _ in m.generate_stream("Ready.", **kwargs):
                    pass  # the first generation is slow; pay it now
            except Exception as e:  # keep the old model if the new one fails
                log(traceback.format_exc())
                send(op="load_error", model=model_id, error=str(e) or e.__class__.__name__)
                return
            self.model, self.model_id, self.voices, self.accepts = m, model_id, voices, accepts
            self.sample_rate = int(getattr(m, "sample_rate", 24000))
            send(op="ready", model=model_id, sampleRate=self.sample_rate, voices=voices,
                 defaultVoice=first_voice, defaultLanguage=first_lang)

    @staticmethod
    def _voices(m):
        v = getattr(m, "available_voices", None)
        if callable(v):
            v = v()
        if isinstance(v, dict):
            return {str(k): list(map(str, vs)) for k, vs in v.items()}
        if isinstance(v, (list, tuple)):
            return {"en": list(map(str, v))}
        return {}

    # ── speech ────────────────────────────────────────────────────────────
    def speak(self, job):
        import numpy as np

        jid = job["id"]
        if self.model is None:
            send(op="error", id=jid, error="no model loaded")
            return
        self.current = jid
        try:
            kwargs = {}
            lang = job.get("language")
            voice = job.get("voice")
            if lang and lang not in self.voices:
                lang = None
            if voice and not any(voice in vs for vs in self.voices.values()):
                voice = None
            if voice and lang and voice not in self.voices.get(lang, []):
                # The voice wins: find its own language.
                lang = next((k for k, vs in self.voices.items() if voice in vs), lang)
            if not voice and lang:
                voice = (self.voices.get(lang) or [None])[0]
            if voice:
                kwargs["voice"] = voice
            if lang and "language" in self.accepts:
                kwargs["language"] = lang
            speed = float(job.get("speed") or 1.0)
            if "speed" in self.accepts:
                kwargs["speed"] = max(0.5, min(2.0, speed))
            seq = 0
            for chunk in self.model.generate_stream(job["text"], **kwargs):
                if jid in self.cancelled:
                    return
                a = np.asarray(chunk, dtype=np.float32).reshape(-1)
                pcm = (np.clip(a, -1.0, 1.0) * 32767).astype("<i2").tobytes()
                send(op="chunk", id=jid, seq=seq, sampleRate=self.sample_rate,
                     pcm=base64.b64encode(pcm).decode("ascii"))
                seq += 1
            if jid not in self.cancelled:
                send(op="done", id=jid)
        except Exception as e:
            log(traceback.format_exc())
            send(op="error", id=jid, error=str(e) or e.__class__.__name__)
        finally:
            self.current = None
            self.cancelled.discard(jid)

    def run_jobs(self):
        while True:
            job = self.jobs.get()
            if job is None:
                return
            if job["op"] == "load":
                self.load(job["model"])
            elif job["op"] == "speak":
                if job["id"] in self.cancelled:
                    self.cancelled.discard(job["id"])
                    continue
                self.speak(job)


def main():
    eng = Engine()
    threading.Thread(target=eng.run_jobs, daemon=True).start()
    send(op="hello", pid=os.getpid(), python=sys.version.split()[0])
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except ValueError:
            log("bad message:", line[:200])
            continue
        op = msg.get("op")
        if op == "quit":
            break
        if op == "cancel":
            eng.cancelled.add(msg.get("id"))
        elif op == "speak":
            # A new utterance replaces anything still waiting or running.
            if eng.current:
                eng.cancelled.add(eng.current)
            drained = []
            while True:
                try:
                    j = eng.jobs.get_nowait()
                except queue.Empty:
                    break
                if j and j["op"] != "speak":
                    drained.append(j)
            for j in drained:
                eng.jobs.put(j)
            eng.jobs.put(msg)
        elif op == "load":
            eng.jobs.put(msg)
    eng.jobs.put(None)
    time.sleep(0.05)
    os._exit(0)


if __name__ == "__main__":
    main()
