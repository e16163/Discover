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
// Shapes from Lucide (ISC license), the icon set Qualia uses.
const icons = {
  chevron: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  file: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/>',
  bolt: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  loop: '<path d="M6 16c5 0 7-8 12-8a4 4 0 0 1 0 8c-5 0-7-8-12-8a4 4 0 1 0 0 8"/>',
  send: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  restart:
    '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  activity:
    '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
  search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  settings:
    '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  panel:
    '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/><path d="m10 15-3-3 3-3"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  branch:
    '<path d="M15 6a9 9 0 0 0-9 9V3"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/>',
  clip: '<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/>',
};
const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
// Qualia's window controls, drawn for context. They do nothing in this demo.
const decor = (...names) =>
  `<span class="decor" aria-hidden="true">${names.map(icon).join("")}</span>`;
el("title").insertAdjacentHTML("beforeend", icon("down"));
el("status").insertAdjacentHTML("afterbegin", icon("activity"));
el("window").innerHTML = decor("search", "settings");
// Qualia sandboxes dashboards without download or popup rights, so offer text to copy.
const sandboxed = window !== window.top && window.origin === "null";
function offerCopy(title, text) {
  el("copy-title").textContent = title;
  el("copy-text").value = text;
  el("copy").showModal();
  el("copy-text").select();
}
document.addEventListener("click", (event) => {
  const anchor = sandboxed && event.target.closest("a[target=_blank]");
  if (!anchor) return;
  event.preventDefault();
  offerCopy("Copy this link", anchor.href);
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
const chats = [
  ["Search quality", "Run baseline", reset],
  ["Title ranking", "Inspect misses", () => show(1)],
  ["Discover", "Test an idea", () => go(1)],
  ["Experiments", "Use your own data", () => show(4)],
];
const names = ["discover.html", "rankings.js", "results.csv"];
const size = (text) => (text.length / 1024).toFixed(1) + " KB";
const rankingsSize = size(JSON.stringify(rows));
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
  const files = (style) =>
    names
      .map((name, i) =>
        i === 2 && !results.length
          ? ""
          : button(
              icon("file") +
                name +
                (style && i
                  ? `<small>${i === 1 ? rankingsSize : size(toCsv(results, method, k))}</small>`
                  : ""),
              () => show(i),
              style + (n === i ? " on" : ""),
            ),
      )
      .join("");
  const activity = (label, action) =>
    button(icon("chevron") + label, action, "activity");
  const chat = n >= 4 ? 3 : n === 1 ? 1 : step ? 2 : 0;
  el("files").innerHTML =
    n >= 3
      ? ""
      : `<div class="tabs">${files("")}</div>` +
        (results.length
          ? `<div class="toolbar">${button("Download CSV", csv, "outline")}</div>`
          : "");
  el("nav").innerHTML =
    button("Files", () => show(0), n < 3 ? "on" : "") +
    button("Knowledge", () => show(3), n === 3 ? "on" : "") +
    button("Experiments", () => show(4), n >= 4 ? "on" : "") +
    button(icon("restart") + '<span class="sr">Restart</span>', reset, "icon");
  el("side").innerHTML =
    `<h2>Chats${decor("plus", "panel")}</h2><div>` +
    chats
      .map(([title, note, action], i) =>
        button(
          `${title}<small>${note}</small>`,
          action,
          "chat" + (i === chat ? " on" : ""),
        ),
      )
      .join("") +
    `</div><h2 class="files">${icon("down")}Files${decor("more", "branch")}</h2><div><p class="file">${icon("down")}cranfield</p>${files("file")}</div>`;
  let thread;
  if (n >= 4)
    thread =
      n === 4
        ? "<div class='bubble'>Can I use my own results?</div><p>Paste two rankings per search and the known relevant IDs. I’ll check for overlap and compare both voting rules at your chosen cutoff.</p>"
        : "<div class='bubble'>What if the best model starts slowly?</div><p>Try <strong>Late starter</strong>. The early scores can make the strongest run look like the weakest. Compare how the three policies spend the same budget.</p>";
  else
    thread =
      `<div class="bubble">Can we find more relevant papers in the first five results?</div><p>Searching the text alone worked for <b>${textHits} of ${rows.length} searches.</b> I checked where it failed.</p>` +
      activity("Inspected " + rows.length + " rankings", () => show(1)) +
      `<p>For ${titleRescues.length} misses, a title search already had a relevant paper in the top five.</p>` +
      (step
        ? '<div class="bubble">Find another approach.</div><p>In elections, voters can disagree about the best candidate. The Borda count combines their rankings. Here, each search method gets a vote.</p>' +
          activity("Read the source", () => show(3))
        : "") +
      (step === 2
        ? button(
            `<i>${icon("bolt")}</i><span>${method} at ${k}<small>${count((x) => x.change === 1)} recovered, ${count((x) => x.change === -1)} lost</small></span>`,
            () => show(2),
            "result",
          ) + "<p>Check both groups before switching.</p>"
        : "");
  // The composer sends the next line of the scripted conversation.
  const [message, send] =
    n === 4
      ? ["Compare training schedules", () => openBudget("Noisy")]
      : n === 5
        ? ["Try a late starter", () => openBudget("Late")]
        : [
            ["Find another approach", () => go(1)],
            ["Test all 225 searches", runDefault],
            ["Show me what changed", () => show(2)],
          ][step];
  el("chat").innerHTML =
    `<h2>${chats[chat][0]}${decor("more")}</h2><div class="thread">${thread}</div><div class="composer"><p>${message}</p><div>${decor("clip")}${icon("loop")}Scripted demo${button(icon("send") + '<span class="sr">Send</span>', send, "icon send")}</div></div>`;
  const log = document.querySelector(".thread");
  log.scrollTop = log.scrollHeight;
  el("doc").innerHTML =
    '<div class="appear"><div class="row"><small>Discover</small><small>' +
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
    `<div class="row metric ${color}"><b>${n} ${label}</b><div class="bar"><div style="width:${(100 * n) / Math.max(gain, loss, 1)}%"></div></div></div>`;
  return (
    (method === "Borda" && k === 5
      ? `<h1>Paper 380 moves into the top five.</h1><small>Search 57 · Text rank ${example.textRank} → Combined rank ${results[56].combinedRank}</small><div class="track">${Array.from({ length: 15 }, (_, i) => "<span>" + (i + 1) + "</span>").join("")}<i>3</i></div>`
      : "<h1>" + method + " · Top " + k + "</h1>") +
    `<div class="grid"><div class="panel"><h3>Successful searches</h3><p class="score">${total}</p><small>Baseline ${base} · ${results.length - gain - loss} unchanged</small></div><div class="panel"><h3>Would you switch?</h3>` +
    bar("recovered", gain, "green") +
    bar("lost", loss, "red") +
    `</div></div><p>${total <= base ? "Keep the baseline. The combined ranking did not improve the total." : total - base === 1 ? "Keep the baseline. One extra hit is too little evidence." : "Test on fresh queries before switching. This benchmark was used during development."}</p>` +
    button("Inspect changes", () => show(2), "primary") +
    evidence(results.map((x) => x.change)) +
    `<hr><div class="row"><label>Rule　<select id="rule">${["Borda", "RRF"].map((x) => "<option " + (method === x ? "selected" : "") + ">" + x + "</option>").join("")}</select></label><label>Top　<select id="cut">${[1, 3, 5, 10, 20].map((x) => "<option " + (k === x ? "selected" : "") + ">" + x + "</option>").join("")}</select></label>${button("Run again", rerun, "outline")}</div><details><summary>How this works</summary>Two searches per query instead of one. Retrieval latency was not measured. One hit means at least one judged relevant paper in the first k results. RRF gives more weight to high ranks using 1 divided by (60 + rank). Both methods require a second search over titles. ${button("Methods and sources", () => show(3))}</details>`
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
      : "<p>" +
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
function toCsv(results, method, k) {
  return [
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
  ].join("\n");
}
function download(results, method, k) {
  const text = toCsv(results, method, k);
  const name = method + "-top-" + k + ".csv";
  if (sandboxed) return offerCopy("Copy " + name, text);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = name;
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
