"""BM25 over SciFact. Tune and diagnose on train questions only; test stays sealed."""
import json, re, math
from collections import Counter, defaultdict
import numpy as np
D = "data/scifact/"
docs = [json.loads(l) for l in open(D + "corpus.jsonl")]
ids = [d["_id"] for d in docs]
queries = {q["_id"]: q["text"] for q in map(json.loads, open(D + "queries.jsonl"))}
def qrels(split):
    r = defaultdict(set)
    for l in list(open(D + f"qrels/{split}.tsv"))[1:]:
        q, d, s = l.split()
        if int(s) > 0: r[q].add(d)
    return dict(r)
tok = lambda s: re.findall(r"[a-z0-9]+", s.lower())
class BM25:
    def __init__(s, texts, k1=1.2, b=0.75):
        s.n = len(texts); s.post = defaultdict(list)
        T = [tok(t) for t in texts]; L = np.array([len(t) for t in T]); avg = L.mean()
        for i, t in enumerate(T):
            for w, f in Counter(t).items(): s.post[w].append((i, f))
        s.w = {}
        for w, p in s.post.items():
            i = np.array([x[0] for x in p]); f = np.array([x[1] for x in p], float)
            idf = math.log(1 + (s.n - len(p) + .5) / (len(p) + .5))
            s.w[w] = (i, idf * f * (k1 + 1) / (f + k1 * (1 - b + b * L[i] / avg)))
    def score(s, weights):
        out = np.zeros(s.n)
        for w, x in weights.items():
            if w in s.w: i, v = s.w[w]; out[i] += x * v
        return out
def top(score, k=100): return [ids[i] for i in np.argsort(-score, kind="stable")[:k]]
def hit(ranked, rel, k=5): return any(d in rel for d in ranked[:k])
