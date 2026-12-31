// Both inputs contain at most 100 paper IDs in descending BM25 order.
function combine(text, title, method) {
  const scores = new Map();
  for (const list of [text, title]) {
    list.forEach((id, index) => {
      const rank = index + 1;
      const points = method === "Borda" ? 101 - rank : 1 / (60 + rank);
      scores.set(id, (scores.get(id) ?? 0) + points);
    });
  }
  return Array.from(scores.keys()).sort(
    (a, b) => scores.get(b) - scores.get(a) || a - b,
  );
}

function compare(rows, k = 5, method = "Borda") {
  return rows.map(([text, title, relevant], index) => {
    const ranked = combine(text, title, method);
    // Rank zero means no judged match in that list.
    const firstMatch = (list) =>
      list.findIndex((id) => relevant.includes(id)) + 1;
    const textRank = firstMatch(text);
    const combinedRank = firstMatch(ranked);
    const before = Number(textRank > 0 && textRank <= k);
    const after = Number(combinedRank > 0 && combinedRank <= k);
    return {
      id: index + 1,
      textRank,
      titleRank: firstMatch(title),
      combinedRank,
      before,
      after,
      change: after - before,
      ranked,
    };
  });
}
