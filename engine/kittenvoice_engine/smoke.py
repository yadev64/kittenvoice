"""Smoke test: run the worker, load the default model, synthesize one sentence."""
import json
import os
import subprocess
import sys
import time

model = sys.argv[1] if len(sys.argv) > 1 else "KittenML/kitten-tts-2-nano"
p = subprocess.Popen([sys.executable, "-m", "kittenvoice_engine.worker"], stdin=subprocess.PIPE,
                     stdout=subprocess.PIPE, text=True, cwd=os.path.dirname(os.path.dirname(__file__)))
t0 = time.time()
p.stdin.write(json.dumps({"op": "load", "model": model}) + "\n")
p.stdin.flush()
samples = 0
for line in p.stdout:
    m = json.loads(line)
    op = m["op"]
    if op == "ready":
        print(f"ready in {time.time() - t0:.1f}s; voices: {m['voices'].get('en')}")
        t0 = time.time()
        p.stdin.write(json.dumps({"op": "speak", "id": "s1", "text": "Good evening. All systems online.", "speed": 1.0}) + "\n")
        p.stdin.flush()
    elif op == "chunk":
        samples += len(m["pcm"]) * 3 // 4 // 2
        print(f"chunk {m['seq']} after {time.time() - t0:.2f}s")
    elif op in ("done", "error", "load_error"):
        print(op, m.get("error", ""), f"{samples / 24000:.2f}s of audio")
        break
p.stdin.write('{"op":"quit"}\n')
p.stdin.flush()
p.wait(timeout=10)
sys.exit(0 if samples else 1)
