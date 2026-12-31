"""Run the sealed half once. `final.py crve` and `final.py specter3` save scores, `final.py score` compares them."""
import json, sys, os, hashlib
from search import *
from base import queries, qrels, hit
from scipy.stats import binomtest
sealed = json.load(open("split.json"))["sealed"]; T = [queries[q] for q in sealed]; what = sys.argv[1]
if what != "score":
    np.save(f"data/sealed_{what}.npy", {"crve": crve, "specter3": specter3}[what](T)); sys.exit()
assert not os.path.exists("result.json"), "the sealed half was already scored"
for l in open("frozen.sha"):
    h, f = l.split(); assert hashlib.sha256(open(f, "rb").read()).hexdigest() == h, f + " changed after the plan was frozen"
rel = qrels("train"); B = bm25(T); C = np.load("data/sealed_crve.npy"); S = np.load("data/sealed_specter3.npy")
title = {d["_id"]: d["title"] for d in docs}
R = {n: [top(x, N) for x in s] for n, s in {"bm25": B, "crve": C, "specter3": S, "merged": merged(B, S)}.items()}
rank = {n: [min(r.index(d) for d in rel[q]) + 1 for r, q in zip(rs, sealed)] for n, rs in R.items()}
b = [r <= 5 for r in rank["bm25"]]; out = {"questions": len(sealed), "before": sum(b), "fixes": {}}
for n in ("crve", "specter3", "merged"):
    a = [r <= 5 for r in rank[n]]; f = sum(x and not y for x, y in zip(a, b)); k = sum(y and not x for x, y in zip(a, b))
    p = binomtest(f, f + k).pvalue if f + k else 1
    out["fixes"][n] = dict(after=sum(a), fixed=f, broke=k, p=p, worked=bool(p < .05/3 and f > k))
out["rows"] = [dict(id=q, claim=t, paper=title[min(rel[q], key=R["bm25"][i].index)], **{n: rank[n][i] for n in rank}) for i, (q, t) in enumerate(zip(sealed, T))]
json.dump(out, open("result.json", "w"), indent=1)
print(json.dumps({k: v for k, v in out.items() if k != "rows"}, indent=1))
