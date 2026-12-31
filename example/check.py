"""Open half and standard test set. The sealed half is never loaded here."""
import json, sys, time
from search import *
from base import queries, qrels, hit
from math import log2
def ndcg(r, rel, k=10): return sum(1/log2(i+2) for i, d in enumerate(r[:k]) if d in rel) / sum(1/log2(i+2) for i in range(min(k, len(rel))))
op = json.load(open("split.json"))["open"]; tr, te = qrels("train"), qrels("test")
name = sys.argv[1]
for lab, qs, rel in (("open", op, tr), ("standard test", list(te), te)):
    T = [queries[q] for q in qs]; t = time.time()
    B = bm25(T); S = {"crve": crve, "specter3": specter3}[name](T)
    rows = {"bm25": B, name: S}
    if name == "specter3": rows["merged"] = merged(B, S)
    R = {n: [top(x) for x in s] for n, s in rows.items()}
    for n, r in R.items():
        h = [hit(x, rel[q]) for x, q in zip(r, qs)]; b = [hit(x, rel[q]) for x, q in zip(R["bm25"], qs)]
        print(f"{lab:14}{n:9} hit@5 {sum(h)}/{len(h)}  nDCG@10 {np.mean([ndcg(x, rel[q]) for x, q in zip(r, qs)]):.3f}  fixed {sum(x and not y for x,y in zip(h,b))} broke {sum(y and not x for x,y in zip(h,b))}")
    if name == "crve": print("  e.g.", T[3], "->", crve.added[3])
    print(f"  {time.time()-t:.0f}s", flush=True)
