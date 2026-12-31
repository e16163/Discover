"""Freeze the split once. Claims sharing a paper stay together, so near-copies can't leak across."""
import json, hashlib, os
from base import *
assert not os.path.exists("split.json"), "split already frozen"
rel = qrels("train"); byid = {d["_id"]: d for d in docs}
par = {}
def f(x):
    par.setdefault(x, x)
    while par[x] != x: x = par[x]
    return x
for q, ds in rel.items():
    for d in ds: par[f("d"+d)] = f("q"+q)
text = {}
for q in rel:                                   # same claim wording also groups
    k = " ".join(sorted(set(tok(queries[q])) - {"no","not"}))
    if k in text: par[f("q"+q)] = f("q"+text[k])
    text[k] = q
groups = defaultdict(list)
for q in rel: groups[f("q"+q)].append(q)
# Failures printed during diagnosis were seen by the author: their groups go to the open half.
bm = BM25([d["title"]+" "+d["text"] for d in docs]); seen = []
for q in rel:
    if not hit(top(bm.score(Counter(tok(queries[q])))), rel[q]): seen.append(q)
seen = {f("q"+q) for q in seen[:22]}
gs = sorted(groups, key=lambda g: hashlib.sha256(("discover"+min(groups[g])).encode()).hexdigest())
dev, held = [], []
for g in sorted(gs, key=lambda g: g not in seen):
    (dev if g in seen or len(dev) <= len(held) else held).extend(groups[g])
assert not {d for q in dev for d in rel[q]} & {d for q in held for d in rel[q]}
json.dump({"open": sorted(dev), "sealed": sorted(held)}, open("split.json", "w"))
print("groups", len(groups), "open", len(dev), "sealed", len(held))
