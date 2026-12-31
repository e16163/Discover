"""The baseline and three fixes. Each takes a list of questions and returns ranked paper ids."""
import re, math, random, time
from collections import Counter, defaultdict
import numpy as np, Stemmer
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS as STOP
from base import docs, ids, tok, top, BM25

_st = Stemmer.Stemmer("porter")
an = lambda s: _st.stemWords([w for w in tok(s) if w not in STOP])
full = [d["title"] + " " + d["text"] for d in docs]
D = [an(t) for t in full]
class Index(BM25):
    """BM25 over text that is already stemmed."""
    def __init__(s, T): super().__init__([" ".join(t) for t in T])
bm = Index(D)
N = len(D)

def qweights(q):                       # Terrier's query weighting, k3 = 8
    c = Counter(an(q)); m = max(c.values(), default=1)
    return {w: 9 * (f / m) / (8 + f / m) for w, f in c.items()}
def bm25(qs): return np.array([bm.score(qweights(q)) for q in qs])

def _bge():
    from sentence_transformers import SentenceTransformer
    m = SentenceTransformer("BAAI/bge-small-en-v1.5", revision="5c38ec7c405ec4b44b94cc5a9bb96e735b38267a", device="mps"); return m

def crve(qs, seed=0):
    """Context-Ranked Vocabulary Expansion, doi 10.3390/make8120461, settings from its Table 4a."""
    P, dl, L_, n, da, M, R, h, Dc, kap, L, K, w = 10000, .15, 100, 20, .12, 600, 50, 32, 500, 60, 200, 5, .20
    df = Counter(); cf = Counter()
    for t in D: df.update(set(t)); cf.update(t)
    idf = {t: math.log(1 + (N - f + .5) / (f + .5)) for t, f in df.items()}
    pool = [t for t in df if df[t] >= 2 and cf[t] >= 3 and len(t) >= 2 and not t.isdigit() and df[t] <= dl * N]
    pool = sorted(pool, key=lambda t: (-idf[t] * math.log(1 + df[t]), t))[:P]; pid = {t: i for i, t in enumerate(pool)}
    m = _bge(); tk = m.tokenizer; tl = lambda s: len(tk.tokenize(s))
    chunks = []                        # about 100 tokens, cut at the sentence end nearest 100
    for t in full:
        off = tk(t, add_special_tokens=False, return_offsets_mapping=True, truncation=False, verbose=False)["offset_mapping"]
        ends = {x.end() for x in re.finditer(r"[.!?](?=\s|$)", t)}; a = 0
        while a < len(off):
            if len(off) - a <= 115: b = len(off)
            else:
                win = range(a + 85, a + 116)
                c = [b for b in win if off[b-1][1] in ends] or [b for b in win if t[off[b-1][1]:off[b-1][1]+1].isspace()] or [a + 100]
                b = min(c, key=lambda b: abs(b - a - 100))
            chunks.append(t[off[a][0]:off[b-1][1]]); a = b
    C = [an(c) for c in chunks]; dens = [np.mean([idf.get(x, 0) for x in c]) if c else 0 for c in C]
    st = defaultdict(list)
    for i, c in enumerate(C):
        for t in set(c):
            if t in pid: st[t].append(i)
    st = {t: sorted(v, key=lambda i: (dens[i], i))[:n] for t, v in st.items()}
    E = m.encode(chunks, batch_size=64, normalize_embeddings=True)
    Q = m.encode(qs, batch_size=64, normalize_embeddings=True)
    co = defaultdict(Counter)          # documents shared by an anchor and a pool term
    ok = {t for t in df if 2 <= df[t] <= da * N}; need = {t for q in qs for t in an(q)} & ok
    for t in D:
        s = set(t); ps = [x for x in s if x in pid]
        for a in s & need: co[a].update(ps)
    assoc = {}
    for a, c in co.items():
        r = [(math.log(N * f / (df[a] * df[t])), t) for t, f in c.items() if t != a and f >= 2]
        assoc[a] = sorted([x for x in r if x[0] > 0], key=lambda x: (-x[0], x[1]))[:M]
    rnd = random.Random(seed); occ = defaultdict(list); seen = Counter()
    for i, t in enumerate(D):
        for j, x in enumerate(t):
            if x in pid:
                seen[x] += 1
                if len(occ[x]) < R: occ[x].append((i, j))
                else:
                    r = rnd.randrange(seen[x])
                    if r < R: occ[x][r] = (i, j)
    prof = Index([[y for i, j in occ[t] for y in D[i][max(0, j-h):j] + D[i][j+1:j+h] if y != t] for t in pool])
    imax = max(idf.values()); out = []; added = []
    for q, qv in zip(qs, Q):
        base = qweights(q); terms = set(an(q)); s1 = Counter()
        for a in terms:
            for p, t in assoc.get(a, []):
                if t not in terms: s1[t] += max(idf[a] / imax, .01) * p
        r1 = sorted(s1, key=lambda t: (-s1[t], t))[:Dc]
        ps = prof.score(base); r2 = [pool[i] for i in np.argsort(-ps, kind="stable")[:Dc + len(terms)] if ps[i] > 0 and pool[i] not in terms][:Dc]
        f = Counter()
        for r in (r1, r2):
            for k, t in enumerate(r, 1): f[t] += 1 / (kap + k)
        cand = sorted(f, key=lambda t: (-f[t], t))[:L]
        g = {t: float((E[st[t]] @ qv).max()) if st.get(t) else -9 for t in cand}
        new = sorted(cand, key=lambda t: -g[t])[:K]; added.append(new)
        mx = max(Counter(an(q)).values(), default=1)
        out.append(bm.score({**base, **{t: 9 * (w / mx) / (8 + w / mx) for t in new}}))
    crve.added = added
    return np.array(out)

def specter3(qs):
    """SPECTER3-base, arXiv 2612.23488, with the claim instruction from its appendix."""
    import os, torch
    from sentence_transformers import SentenceTransformer
    m = SentenceTransformer("allenai/specter3-base", device="mps", model_kwargs={"dtype": torch.float16})
    if not os.path.exists("data/s3.npy"):
        np.save("data/s3.npy", m.encode([f"Title: {d['title']}\n\nAbstract: {d['text']}" for d in docs], batch_size=16, normalize_embeddings=True))
    Q = m.encode(qs, prompt="Instruct: Given a scientific claim, find scientific papers using their title and abstract that support or refute it.\nQuery: ", batch_size=16, normalize_embeddings=True)
    return Q.astype("float32") @ np.load("data/s3.npy").astype("float32").T

def merged(a, b, k=60):
    """Reciprocal rank fusion of two score tables, as in SciRet, arXiv 2608.03860."""
    rk = lambda s: np.argsort(np.argsort(-s, axis=1, kind="stable"), axis=1, kind="stable") + 1
    return 1 / (k + rk(a)) + 1 / (k + rk(b))
