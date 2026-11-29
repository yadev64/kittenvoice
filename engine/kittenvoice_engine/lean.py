"""Memory trims for KittenTTS, applied before the model loads.

KittenTTS 2's English frontend builds a neural (BART) pronunciation fallback eagerly, which imports torch and
transformers and costs ~260-600 MB of RAM. It is only consulted for words missing from both misaki's lexicon and
CMUdict, but agent replies are full of those (identifiers like `dblClick`, `pnpm`, `useEffect`), so in practice it
loaded in nearly every session. Here it is replaced by a light rule-based fallback (`light_g2p`): split developer
names into parts, look each part up in CMUdict, spell out what is left. Torch never loads for the ONNX voices.
Set KITTENVOICE_NEURAL_G2P=1 to get the library's BART guesses back (loaded on first use).
"""
import json
import os
import re


def make_bart_lazy():
    try:
        from kittenml.kittentts2_tiny.frontend import english
    except Exception:
        return False
    Fallback = getattr(english, "Fallback", None)
    if Fallback is None or getattr(Fallback, "_kittenvoice_lazy", False):
        return False
    original_init = Fallback.__init__
    original_bart = Fallback._bart

    def lazy_init(self, model_dir, cmu_lexicon):
        try:
            with open(os.path.join(model_dir, "config.json"), encoding="utf-8") as f:
                cfg = json.load(f)
            with open(cmu_lexicon, encoding="utf-8") as f:
                self.cmu = json.load(f)
            self._model_dir = model_dir
            self._torch = None
            self.model = None
            self.g2i = {c: i for i, c in enumerate(cfg["grapheme_chars"]) if i > 3}
            self.i2p = {i: c for i, c in enumerate(cfg["phoneme_chars"]) if i > 3}
            self.max_len = cfg["max_position_embeddings"]
            letters = re.escape("".join(self.g2i))
            self._pieces = re.compile(rf"(\d+)|([{letters}]+)|(.)", re.S)
            self._memo = {}
            self.used, self.skipped = [], []
        except Exception:
            # Unknown layout: fall back to the library's own eager loading.
            original_init(self, model_dir, cmu_lexicon)

    neural = os.environ.get("KITTENVOICE_NEURAL_G2P") == "1"

    def lazy_bart(self, word):
        if not neural:
            if word not in self._memo:
                self._memo[word] = light_g2p(word, self._cmu)
            return self._memo[word]
        if self.model is None:
            allow_torch()
            import torch
            from transformers import BartForConditionalGeneration

            self._torch = torch
            self.model = BartForConditionalGeneration.from_pretrained(self._model_dir, local_files_only=True).eval()
        return original_bart(self, word)

    Fallback.__init__ = lazy_init
    Fallback._bart = lazy_bart
    Fallback._kittenvoice_lazy = True
    return True


# Letter names in misaki's US alphabet, for spelling out initialisms and unpronounceable leftovers.
LETTERS = {
    "a": "ˈA", "b": "bˈi", "c": "sˈi", "d": "dˈi", "e": "ˈi", "f": "ˈɛf", "g": "ʤˈi", "h": "ˈAʧ", "i": "ˈI",
    "j": "ʤˈA", "k": "kˈA", "l": "ˈɛl", "m": "ˈɛm", "n": "ˈɛn", "o": "ˈO", "p": "pˈi", "q": "kjˈu", "r": "ˈɑɹ",
    "s": "ˈɛs", "t": "tˈi", "u": "jˈu", "v": "vˈi", "w": "dˈʌbəljˌu", "x": "ˈɛks", "y": "wˈI", "z": "zˈi",
}
_VOWELS = set("aeiouy")
# camelCase / PascalCase / ALLCAPS runs: "parseHTTPResponse" -> parse, HTTP, Response
_PARTS = re.compile(r"[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+|[a-z]+")


def spell(word):
    return " ".join(LETTERS[c] for c in word.lower() if c in LETTERS)


def light_g2p(word, lookup):
    """Phonemes for a word missing from the lexicons, without a neural model.
    `lookup(w)` returns CMUdict phonemes or None."""
    parts = _PARTS.findall(word) or [word]
    if len(parts) > 1:
        return " ".join(lookup(p) or light_g2p(p, lookup) for p in parts)
    w = parts[0]
    ps = lookup(w)
    if ps:
        return ps
    low = w.lower()
    # Initialisms (API, CLI, JSON) and vowel-less runs (pnpm, dbl, npm) are spelled.
    if (w.isupper() and len(w) <= 5) or not (set(low) & _VOWELS) or len(low) <= 2:
        return spell(low)
    return _rhyme(low, lookup) or _segment(low, lookup)


# Consonant onsets and their phonemes, for borrowing a rhyme ("vite" -> "kite" with a v).
_ONSETS = {
    "sch": "sk", "chr": "kɹ", "thr": "θɹ", "shr": "ʃɹ", "str": "stɹ", "spr": "spɹ", "spl": "spl", "scr": "skɹ",
    "ch": "ʧ", "sh": "ʃ", "th": "θ", "ph": "f", "wh": "w", "qu": "kw", "kn": "n", "wr": "ɹ",
    "bl": "bl", "br": "bɹ", "cl": "kl", "cr": "kɹ", "dr": "dɹ", "fl": "fl", "fr": "fɹ", "gl": "ɡl", "gr": "ɡɹ",
    "pl": "pl", "pr": "pɹ", "sc": "sk", "sk": "sk", "sl": "sl", "sm": "sm", "sn": "sn", "sp": "sp", "st": "st",
    "sw": "sw", "tr": "tɹ", "tw": "tw",
    "b": "b", "c": "k", "d": "d", "f": "f", "g": "ɡ", "h": "h", "j": "ʤ", "k": "k", "l": "l", "m": "m", "n": "n",
    "p": "p", "r": "ɹ", "s": "s", "t": "t", "v": "v", "w": "w", "x": "z", "z": "z",
}
_DONORS = [("b", "b"), ("d", "d"), ("f", "f"), ("h", "h"), ("k", "k"), ("l", "l"), ("m", "m"), ("n", "n"),
           ("p", "p"), ("r", "ɹ"), ("s", "s"), ("t", "t"), ("w", "w"), ("g", "ɡ")]


def _rhyme(w, lookup):
    """Say a short unknown word like a dictionary word that rhymes with it: swap the leading consonants."""
    if len(w) > 8:
        return None
    onset = next((o for o in sorted(_ONSETS, key=len, reverse=True) if w.startswith(o)), "")
    rime = w[len(onset):]
    if len(rime) < 2 or rime[0] not in _VOWELS:
        return None
    for letter, ph in _DONORS:
        donor = lookup(letter + rime)
        if donor and donor.startswith(ph):
            return _ONSETS.get(onset, "") + donor[len(ph):]
    return None


def _segment(w, lookup, max_len=40):
    """Split a lower-case run into dictionary words where possible ("dblclick" -> d b l + click), spelling the rest.
    Dynamic programming over split points: a dictionary piece (3+ letters) costs 1, a rhyming piece 1.5, a spelled
    letter 2."""
    if len(w) > max_len:
        return " ".join(_segment(w[i:i + max_len], lookup) for i in range(0, len(w), max_len))
    n = len(w)
    best = [(0, None)] + [(float("inf"), None)] * n  # (cost, (start, phonemes))
    for end in range(1, n + 1):
        c, _ = best[end - 1]
        if c + 2 < best[end][0]:
            best[end] = (c + 2, (end - 1, LETTERS.get(w[end - 1], "")))
        for start in range(0, end - 2):
            if best[start][0] + 1 < best[end][0]:
                ps = lookup(w[start:end])
                if ps:
                    best[end] = (best[start][0] + 1, (start, ps))
                    continue
            # A short sayable piece that rhymes with a dictionary word ("chrom" like "tom") costs a little more.
            if end - start <= 6 and best[start][0] + 1.5 < best[end][0]:
                ps = _rhyme(w[start:end], lookup)
                if ps:
                    best[end] = (best[start][0] + 1.5, (start, ps))
    out, i = [], n
    while i > 0:
        start, ps = best[i][1]
        if ps:
            out.append(ps)
        i = start
    return " ".join(reversed(out))


def hide_torch():
    """spaCy's thinc imports torch whenever it is installed (~450 MB), although the ONNX voices never use it.
    Hide it until someone really needs it; `allow_torch()` undoes this (the BART fallback and torch-based models)."""
    import sys

    if "torch" not in sys.modules:
        sys.modules["torch"] = None  # makes `import torch` raise ImportError, which thinc handles


def allow_torch():
    import sys

    if "torch" in sys.modules and sys.modules["torch"] is None:
        del sys.modules["torch"]


def trim_spacy():
    """misaki loads en_core_web_sm with `enable=[tok2vec, tagger]`, which still loads (but disables) the parser, NER and
    lemmatizer. Exclude them instead so they never take memory; misaki only reads token tags."""
    try:
        import spacy
    except Exception:
        return False
    if getattr(spacy.load, "_kittenvoice", False):
        return False
    original = spacy.load

    def load(name, *args, enable=None, exclude=(), **kw):
        if enable and not exclude and str(name).startswith("en_core_web_sm"):
            keep = set(enable) | {"tok2vec", "tagger"}
            drop = [p for p in ("parser", "ner", "lemmatizer", "attribute_ruler", "senter") if p not in keep]
            return original(name, *args, exclude=drop, **kw)
        return original(name, *args, enable=enable or [], exclude=exclude, **kw) if enable else original(name, *args, exclude=exclude, **kw)

    load._kittenvoice = True
    spacy.load = load
    return True


def onnx_without_arena():
    """ONNX Runtime keeps a growing memory arena between runs (~100 MB for a few sentences). Short utterances don't
    need it, so sessions are created without the arena and memory pattern; speed is unaffected for this model size."""
    try:
        import onnxruntime as ort
    except Exception:
        return False
    if getattr(ort.InferenceSession, "_kittenvoice", False):
        return False
    Base = ort.InferenceSession

    class LeanSession(Base):
        _kittenvoice = True

        def __init__(self, path_or_bytes, sess_options=None, *args, **kw):
            if sess_options is None:
                sess_options = ort.SessionOptions()
            sess_options.enable_cpu_mem_arena = False
            sess_options.enable_mem_pattern = False
            if sess_options.intra_op_num_threads == 0:
                sess_options.intra_op_num_threads = min(4, os.cpu_count() or 2)
            super().__init__(path_or_bytes, sess_options, *args, **kw)

    ort.InferenceSession = LeanSession
    return True
