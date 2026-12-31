"""Embed the papers with SPECTER3-base in saved chunks, so a stop loses little."""
import os, time, numpy as np, torch
from sentence_transformers import SentenceTransformer
from base import docs
m = SentenceTransformer("allenai/specter3-base", device="mps", model_kwargs={"dtype": torch.float16})
T = [f"Title: {d['title']}\n\nAbstract: {d['text']}" for d in docs]
order = np.argsort([len(t) for t in T], kind="stable"); os.makedirs("data/parts", exist_ok=True); t0 = time.time()
for k in range(0, len(T), 256):
    p = f"data/parts/{k:05}.npy"
    if os.path.exists(p): continue
    np.save(p, m.encode([T[i] for i in order[k:k+256]], batch_size=8, normalize_embeddings=True).astype("float32"))
    torch.mps.empty_cache(); print(k, f"{time.time()-t0:.0f}s", flush=True)
out = np.zeros((len(T), 1024), "float32")
out[order] = np.concatenate([np.load(f"data/parts/{k:05}.npy") for k in range(0, len(T), 256)])
assert abs(np.linalg.norm(out, axis=1) - 1).max() < .01
np.save("data/s3.npy", out); print("done")
