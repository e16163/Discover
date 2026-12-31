"""After scoring: repeat the test treating claims that share a paper as one unit (sign flips by group)."""
import json, numpy as np
from base import qrels
res = json.load(open("result.json")); rel = qrels("train"); par = {}
def f(x):
    par.setdefault(x, x)
    while par[x] != x: x = par[x]
    return x
for r in res["rows"]:
    for d in rel[r["id"]]: par[f("d"+d)] = f("q"+r["id"])
g = [f("q"+r["id"]) for r in res["rows"]]; names = sorted(set(g)); gi = np.array([names.index(x) for x in g]); out = {"groups": len(names)}
rng = np.random.default_rng(0)
for n in res["fixes"]:
    d = np.array([(r[n] <= 5) - (r["bm25"] <= 5) for r in res["rows"]]); s = np.bincount(gi, d); s = s[s != 0]
    sims = np.abs((rng.choice([-1, 1], (100000, len(s))) * s).sum(1)); out[n] = dict(net=int(d.sum()), p=float(((sims >= abs(d.sum())).sum() + 1) / 100001))
json.dump(out, open("robust.json", "w"), indent=1); print(out)
