from base import *
bm = BM25([d["title"] + " " + d["text"] for d in docs]); rel = qrels("train")
R = {q: top(bm.score(Counter(tok(queries[q]))), 1000) for q in rel}
rank = {q: next((i+1 for i, d in enumerate(R[q]) if d in rel[q]), None) for q in rel}
n = len(rel); print("train questions", n)
for k in (1, 5, 10, 100): print(f"hit@{k}", sum(r is not None and r <= k for r in rank.values()))
miss = [q for q in rel if rank[q] is None or rank[q] > 5]
print("misses@5", len(miss), "of which in top 100:", sum(rank[q] is not None and rank[q] <= 100 for q in miss))
byid = {d["_id"]: set(tok(d["title"] + " " + d["text"])) for d in docs}
def cov(q): return max(len(set(tok(queries[q])) & byid[d]) / len(set(tok(queries[q]))) for d in rel[q])
print("mean share of question words in the right paper: hits %.2f misses %.2f" % (np.mean([cov(q) for q in rel if q not in miss]), np.mean([cov(q) for q in miss])))
for q in miss[:22]:
    d = next(d for d in docs if d["_id"] in rel[q]); print(rank[q], "|", queries[q], "=>", d["title"][:110])
