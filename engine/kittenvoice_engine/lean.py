"""Memory trims for KittenTTS, applied before the model loads.

KittenTTS 2's English frontend builds a neural (BART) pronunciation fallback eagerly, which imports torch and
transformers and costs ~600 MB of RAM, although it is only consulted for words missing from both misaki's lexicon
and CMUdict. Here that fallback is made lazy: the BART model loads the first time such a word appears, and the
common case stays light. Behaviour is unchanged.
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

    def lazy_bart(self, word):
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
