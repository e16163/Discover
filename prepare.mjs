import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const load = (file) => readFileSync(join(process.argv[2], file), "utf8");

const tag = (s, t) =>
  s
    .split("<" + t + ">")[1]
    ?.split("</" + t + ">")[0]
    .trim() || "";
const docs = load("cran.all.1400.xml").split("<doc>").slice(1),
  qs = load("cran.qry.xml").split("<top>").slice(1);
const pos = new Set(
  load("cranqrel.trec.txt")
    .trim()
    .split(/\r?\n/)
    .map((x) => x.split(/\s+/))
    .filter((x) => x[3] == 1)
    .map((x) => x[0] + "-" + x[2]),
);
const tokens = (s) => s.toLowerCase().match(/[a-z0-9]+/g) || [];
function bm(t) {
  let freq = new Map(),
    L = 0;
  const D = docs.map((d) => {
    const words = tokens(tag(d, t)),
      h = new Map();
    for (let w of words) h.set(w, (h.get(w) || 0) + 1);
    for (let w of h.keys()) freq.set(w, (freq.get(w) || 0) + 1);
    L += words.length;
    return [Number(tag(d, "docno")), h, words.length];
  });
  return (q) =>
    D.map(([id, h, l]) => {
      let score = 0;
      for (let w of q) {
        let tf = h.get(w);
        if (tf)
          score +=
            (Math.log((D.length + 1) / (freq.get(w) + 0.5)) * tf * 2.2) /
            (tf + 1.2 * (0.25 + (0.75 * l * D.length) / L));
      }
      return [id, score];
    })
      .filter((x) => x[1] > 0)
      .sort(sort)
      .slice(0, 100);
}
function sort(a, b) {
  return b[1] - a[1] || a[0] - b[0];
}
let title = bm("title"),
  body = bm("text");

const rows = qs.map((s, i) => {
  const q = new Set(tokens(tag(s, "title")));
  return [
    body(q).map((x) => x[0]),
    title(q).map((x) => x[0]),
    docs.map((_, j) => j + 1).filter((d) => pos.has(i + 1 + "-" + d)),
  ];
});
if (rows.length !== 225 || docs.length !== 1400)
  throw Error("Unexpected input size");
writeFileSync("rankings.js", "const rows = " + JSON.stringify(rows) + ";\n");
