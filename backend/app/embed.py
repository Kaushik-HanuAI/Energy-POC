"""Local sentence embeddings. Documents and questions never leave this computer."""
from __future__ import annotations

import threading

import numpy as np

from . import config


class Embedder:
    def __init__(self):
        from fastembed import TextEmbedding

        config.MODEL_CACHE.mkdir(parents=True, exist_ok=True)
        args = {"model_name": config.EMBED_MODEL, "cache_dir": str(config.MODEL_CACHE)}
        try:  # after the first download no network is needed
            self.model = TextEmbedding(**args, local_files_only=True)
        except Exception:
            self.model = TextEmbedding(**args)
        self.lock = threading.Lock()
        self.dim = int(self.passages(["dimension check"]).shape[1])

    def _run(self, texts: list[str]) -> np.ndarray:
        if not texts:
            return np.zeros((0, getattr(self, "dim", 1)), "float32")
        with self.lock:
            v = np.array(list(self.model.embed(texts, batch_size=32)), "float32")
        return v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)

    def passages(self, texts: list[str]) -> np.ndarray:
        return self._run(texts)

    def query(self, text: str) -> np.ndarray:
        return self._run([config.QUERY_PREFIX + text])[0]
