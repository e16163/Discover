const el = (id) => document.getElementById(id);
const actions = [];
function button(label, action, style = "") {
  const id = actions.push(action) - 1;
  return `<button class="${style}" data-action="${id}">${label}</button>`;
}
document.addEventListener("click", (event) => {
  const target = event.target.closest("button[data-action]");
  if (target) actions[target.dataset.action]();
});
const link = (title, url) =>
  '<a target="_blank" rel="noopener noreferrer" href="' +
  url +
  '">' +
  title +
  " ↗</a>";
let step = 0,
  k = 5,
  method = "Borda",
  results = [],
  filter = 0,
  view = 0;
const count = (fn) => results.filter(fn).length;
const baseline = compare(rows);
const titleRescues = baseline.filter(
  (x) => !x.before && x.titleRank && x.titleRank <= 5,
);
const textHits = baseline.filter((x) => x.before).length;
const example = baseline[56];
const controls = ["Search quality", "Title ranking", "Discover"];
const names = ["discover.html", "rankings.js", "results.csv"];
function go(n) {
  step = n;
  show(0);
}
function run() {
  results = compare(rows, k, method);
  filter = 0;
  go(2);
}
function runDefault() {
  k = 5;
  method = "Borda";
  run();
}
function reset() {
  k = 5;
  method = "Borda";
  results = [];
  go(0);
}
function show(n) {
  actions.length = 0;
  view = n;
  const fileTabs = names
    .map((s, i) =>
      i === 2 && !results.length
        ? ""
        : button(
            ["◇　", "{ }　", "▦　"][i] + s,
            () => show(i),
            n === i ? "on" : "",
          ),
    )
    .join("");
  el("files").innerHTML = n >= 3 ? "" : fileTabs;
  el("nav").innerHTML =
    button("Files", () => show(0), n < 3 ? "on" : "") +
    button("Knowledge", () => show(3), n === 3 ? "on" : "") +
    button("Experiments", () => show(4), n >= 4 ? "on" : "") +
    button("Restart", reset, "quiet");
  el("side").innerHTML =
    "<b>CHATS</b>" +
    controls
      .map((s, i) =>
        button(
          "◉　" +
            s +
            "<small>　" +
            ["Run baseline", "Inspect misses", "Test an idea"][i] +
            "</small>",
          [reset, () => show(1), () => go(1)][i],
          (n === 1 ? 1 : step ? 2 : 0) === i ? "on" : "",
        ),
      )
      .join("") +
    "<hr><b>⌄　FILES</b><p>　⌄　cranfield</p>" +
    fileTabs;
  el("chat").innerHTML =
    `<div class="bubble">Can we find more relevant papers in the first five results?</div><p>Searching the text alone worked for <b>${textHits} of ${rows.length} searches.</b> I checked where it failed.</p><p>For ${titleRescues.length} misses, a title search already had a relevant paper in the top five.</p>` +
    button("Inspect the rankings ↗", () => show(1)) +
    (step
      ? '<div class="bubble">Find another approach.</div><p>In elections, voters can disagree about the best candidate. The Borda count combines their rankings. Here, each search method gets a vote.</p>' +
        button("Read the source ↗", () => show(3))
      : "") +
    (step === 2
      ? "<p><b>" +
        method +
        " at " +
        k +
        "</b><br>" +
        count((x) => x.change === 1) +
        " recovered, " +
        count((x) => x.change === -1) +
        " lost. Check both groups before switching.</p>" +
        button("Review results ↗", () => show(2))
      : "");
  if (n >= 4)
    el("chat").innerHTML =
      n === 4
        ? "<div class='bubble'>Can I use my own results?</div><p>Paste two rankings per search and the known relevant IDs. I’ll check for overlap and compare both voting rules at your chosen cutoff.</p>"
        : "<div class='bubble'>What if the best model starts slowly?</div><p>Try <strong>Late starter</strong>. The early scores can make the strongest run look like the weakest. Compare how the three policies spend the same budget.</p>";
  el("doc").innerHTML =
    '<div class="appear"><div class="row"><b class="purple">Discover</b><small>' +
    (n >= 4 ? "Local experiments" : "Cranfield · 225 searches") +
    "</small></div>" +
    [
      () => [start, idea, outcome][step](),
      () => table(true),
      () => table(false),
      sources,
      lab,
      () => budget(scenario),
    ][n]() +
    "</div>";
  el("pane").scrollTop = 0;
  el("doc").tabIndex = -1;
  el("doc").focus({ preventScroll: true });
  if (window.innerWidth <= 760) document.documentElement.scrollTop = 0;
}
function start() {
  return (
    `<h1>${rows.length - textHits} searches had no relevant paper in the top five.</h1><p>In ${titleRescues.length} of those, searching titles alone found one in the top five.</p><div class="panel"><small>Search 57 · What causes wing flutter?</small><h3>Paper 380</h3><p>Effect of quasi-steady air forces on incompressible bending-torsion flutter</p><div class="row"><b>Text rank　${example.textRank}</b><b class="green">Title rank　${example.titleRank}</b></div></div>` +
    button("Find another approach", () => go(1), "primary") +
    button("See the data", () => show(1)) +
    '<p class="quiet"><small>Have your own rankings? Open Experiments to compare them locally.</small></p>'
  );
}
function idea() {
  return (
    `<h1>Borrow a rule from elections.</h1><p>Treat each search ranking as a ballot. Papers earn points for their position on each ballot. Add the points to rank them.</p><div class="panel"><small>Borda count · Paper 380</small><h3 class="green">Text ${101 - example.textRank} pts　+　Title ${101 - example.titleRank} pts　=　${202 - example.textRank - example.titleRank} pts</h3>First place gets 100 points. Each place down earns one fewer. Papers outside the top 100 get zero.</div><p>A strong title match could rescue a buried paper. It could also displace a better text match.</p>` +
    button("Test all 225 searches", runDefault, "primary") +
    button("View source", () => show(3)) +
    "<details><summary>Why this method?</summary>" +
    discover(["ordered lists", "shared ids"]).map(methodCard).join("") +
    "</details>"
  );
}
function outcome() {
  const gain = count((x) => x.change === 1),
    loss = count((x) => x.change === -1),
    base = count((x) => x.before),
    total = count((x) => x.after);
  const bar = (label, n, color) =>
    `<div class="row ${color}" style="margin:12px 0"><b style="width:118px">${n} ${label}</b><div class="bar"><div style="width:${(100 * n) / Math.max(gain, loss, 1)}%"></div></div></div>`;
  return (
    (method === "Borda" && k === 5
      ? `<h1>Paper 380 moves into the top five.</h1><small>Search 57 · Text rank ${example.textRank} → Combined rank ${results[56].combinedRank}</small><div class="track">${Array.from({ length: 15 }, (_, i) => "<span>" + (i + 1) + "</span>").join("")}<i>3</i></div>`
      : "<h1>" + method + " · Top " + k + "</h1>") +
    `<h3>Would you switch?</h3>` +
    bar("recovered", gain, "green") +
    bar("lost", loss, "red") +
    `<div class="score">${base} → ${total} successful searches</div><p>${total <= base ? "Keep the baseline. The combined ranking did not improve the total." : total - base === 1 ? "Keep the baseline. One extra hit is too little evidence." : "Test on fresh queries before switching. This benchmark was used during development."}</p>` +
    `<small>${results.length - gain - loss} unchanged · Two searches per query instead of one. Retrieval latency was not measured.</small><br>` +
    button("Inspect changes", () => show(2), "primary") +
    button("Download CSV", csv) +
    evidence(results.map((x) => x.change)) +
    `<hr><div class="row"><label>Rule　<select id="rule">${["Borda", "RRF"].map((x) => "<option " + (method === x ? "selected" : "") + ">" + x + "</option>").join("")}</select></label><label>Top　<select id="cut">${[1, 3, 5, 10, 20].map((x) => "<option " + (k === x ? "selected" : "") + ">" + x + "</option>").join("")}</select></label>${button("Run again", rerun, "on")}</div><details><summary>How this works</summary>One hit means at least one judged relevant paper in the first k results. RRF gives more weight to high ranks using 1 divided by (60 + rank). Both methods require a second search over titles. ${button("Methods and sources", () => show(3))}</details>`
  );
}
function rerun() {
  k = Number(el("cut").value);
  method = el("rule").value;
  run();
}
function table(raw) {
  const data = raw ? baseline : results;
  const items = data.filter((x) =>
    raw
      ? !x.before && x.titleRank && x.titleRank <= 5
      : filter === 2 || (x.change !== 0 && (!filter || x.change === filter)),
  );
  return (
    "<h1>" +
    (raw ? "16 misses with a title hit" : method + " · Top " + k) +
    "</h1>" +
    button("← Back to Discover", () => show(0)) +
    (raw
      ? ""
      : button("Download CSV", csv) +
        "<p>" +
        ["Changed", "Recovered", "Lost", "All"]
          .map((s, i) =>
            button(
              s,
              () => {
                filter = [0, 1, -1, 2][i];
                show(2);
              },
              filter === [0, 1, -1, 2][i] ? "on" : "",
            ),
          )
          .join("") +
        "</p>") +
    "<p>First relevant rank for each search. A dash means no match in the list. Select a search to see paper IDs.</p><table><thead><tr><th>Search</th><th>Text</th><th>Title</th>" +
    (raw ? "" : "<th>Combined</th><th>Hit</th>") +
    "</tr></thead><tbody>" +
    items
      .map(
        (x) =>
          `<tr><td>${button("#" + x.id, () => inspectSearch(x.id))}</td><td>${x.textRank || "–"}</td><td>${x.titleRank || "–"}</td>${raw ? "" : "<td>" + (x.combinedRank || "–") + '</td><td class="' + (x.change > 0 ? "green" : "red") + '">' + (x.change > 0 ? "Recovered" : x.change < 0 ? "Lost" : '<span class="quiet">Same</span>') + "</td>"}</tr>`,
      )
      .join("") +
    "</tbody></table>"
  );
}
function inspectSearch(id) {
  const [b, t, truth] = rows[id - 1];
  const list = (title, arr) =>
    "<h3>" +
    title +
    "</h3>" +
    arr
      .slice(0, view === 1 ? 15 : Math.max(15, k))
      .map((d) => (truth.includes(d) ? '<b class="green">✓' + d + "</b>" : d))
      .join("　");
  el("doc").innerHTML =
    button("← Back to rankings", () => show(view)) +
    "<h1>Search " +
    id +
    "</h1><p>Paper IDs in rank order. A check marks a relevant paper.</p>" +
    list("Text", b) +
    list("Title", t) +
    (view === 2 ? list(method, results[id - 1].ranked) : "");
  el("pane").scrollTop = 0;
  el("doc").tabIndex = -1;
  el("doc").focus({ preventScroll: true });
  if (window.innerWidth <= 760) document.documentElement.scrollTop = 0;
}
function csv() {
  download(results, method, k);
}
function download(results, method, k) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        [
          "search,text_rank,title_rank,combined_rank,before,after,change,rule,k",
          ...results.map((x) =>
            [
              x.id,
              x.textRank || "",
              x.titleRank || "",
              x.combinedRank || "",
              x.before,
              x.after,
              x.change,
              method,
              k,
            ].join(","),
          ),
        ].join("\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = method + "-top-" + k + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function sources() {
  return (
    "<h1>Knowledge</h1><h3>Why voting?</h3>" +
    link(
      "Rank aggregation methods for the Web",
      "https://research.ibm.com/publications/rank-aggregation-methods-for-the-web",
    ) +
    "<p>Dwork and colleagues connect voting theory to search. This example uses a truncated Borda rule. It can favor papers present in both lists even if their ranks are mediocre.</p><h3>Comparison</h3>" +
    link(
      "Reciprocal rank fusion",
      "https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion",
    ) +
    "<p>RRF sums 1 ÷ (60 + rank). Both rules break ties by ascending paper ID.</p><h3>Public development data</h3>" +
    link("Cranfield collection", "https://ir-datasets.com/cranfield.html") +
    " · " +
    link(
      "Input files",
      "https://github.com/isr-projects/Cranfield-ir-project/tree/main/data",
    ) +
    "<p>1,400 documents and 225 searches in file order. BM25 uses k₁ = 1.2 and b = 0.75 on each field. We keep up to 100 positive scores per list. Only judgments labeled 1 count as relevant.</p><p>This independent demo uses one curated hypothesis and precomputed input rankings. Your browser recomputes fusion and scoring. Results are exploratory.</p>" +
    button("Back to Discover", () => show(0), "primary")
  );
}
reset();
