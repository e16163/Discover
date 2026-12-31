"use strict";
const byId = (id) => document.getElementById(id);
const methods = {
  merged: "Combined search",
  specter3: "SPECTER3",
  crve: "Related words",
};
const descriptions = {
  merged:
    "Combine keyword matches with papers that use different words for the same idea.",
  specter3: "Rank papers by meaning alone using SPECTER3.",
  crve: "Expand each search with five related terms from the collection.",
};
function summarize(rows, method) {
  const groups = { gain: [], loss: [], hit: [], miss: [] };
  const labels = rows.map((row) => {
    const before = row.bm25 <= 5,
      after = row[method] <= 5;
    const label = before ? (after ? "hit" : "loss") : after ? "gain" : "miss";
    groups[label].push(row);
    return label;
  });
  return { groups, labels };
}
function workspace(data, night) {
  const rows = data.rows;
  if (
    rows.length !== 403 ||
    new Set(rows.map((r) => r.id)).size !== rows.length
  )
    throw Error("Unexpected claim list");
  const baseline = rows.filter((r) => r.bm25 <= 5).length;
  const dots = rows.map(() =>
    byId("map").appendChild(document.createElement("i")),
  );
  let selected = "merged",
    filter = "gain",
    position = 0,
    reviewing = false;
  const runs = {};
  for (const item of night.results) {
    const key = item.fix;
    const run = summarize(rows, key);
    const { gain, loss, hit } = run.groups;
    if (
      item.fixed !== gain.length ||
      item.broke !== loss.length ||
      item.after !== hit.length + gain.length ||
      item.before !== baseline
    )
      throw Error("Inconsistent scores");
    runs[key] = run;
    byId("method").add(new Option(methods[key], key));
    const title = document.createElement("h3"),
      text = document.createElement("p"),
      link = document.createElement("a");
    title.textContent = methods[key];
    text.textContent = descriptions[key];
    link.href = item.paper.url;
    link.textContent = item.paper.title + " ↗";
    link.target = "_blank";
    link.rel = "noopener";
    byId("papers").append(title, text, link);
  }
  function pane(papers) {
    byId("study").hidden = papers;
    byId("papers").hidden = !papers;
    byId("sources").setAttribute("aria-pressed", String(papers));
    byId("results").setAttribute("aria-pressed", String(!papers));
  }
  function inspect(offset) {
    const group = runs[selected].groups[filter];
    position = (position + offset + group.length) % group.length;
    const row = group[position];
    byId("caseId").textContent = "Claim " + row.id;
    byId("claim").textContent = row.claim;
    byId("rank").textContent = row.bm25 + " → " + row[selected];
    byId("rank").className = filter;
    byId("position").textContent = position + 1 + " of " + group.length;
    dots.forEach((dot, i) => dot.classList.toggle("selected", rows[i] === row));
    for (const button of byId("filters").children)
      button.setAttribute("aria-pressed", String(button.className === filter));
  }
  function render() {
    pane(false);
    const { labels, groups } = runs[selected];
    const fixed = groups.gain.length,
      lost = groups.loss.length,
      total = baseline + fixed - lost;
    byId("headline").textContent = reviewing
      ? fixed + " searches fixed. " + lost + " lost."
      : rows.length - baseline + " searches missed the right paper.";
    byId("explain").textContent = reviewing
      ? descriptions[selected]
      : "Keyword search found a relevant paper in the top five for " +
        baseline +
        " of " +
        rows.length +
        " claims. Each mark is one search.";
    byId("response").textContent = reviewing
      ? "I compared three approaches on the same 403 claims. Combined search found the most relevant matches in the top five."
      : "Keyword search can miss a paper when it describes the same idea in different words.";
    byId("reason").textContent = reviewing
      ? methods[selected] +
        " found a relevant paper for " +
        total +
        " claims. Check what dropped out of the top five before switching."
      : "I compared three ways to recover those papers. Combining keyword search with search by meaning worked best.";
    byId("review").textContent = reviewing
      ? "← Back to baseline"
      : "See what changed →";
    byId("example").hidden = reviewing === false;
    byId("open").hidden = reviewing;
    byId("legend").textContent = reviewing
      ? baseline +
        " → " +
        total +
        " hits   ·   " +
        (rows.length - fixed - lost) +
        " unchanged"
      : baseline + " found   ·   " + (rows.length - baseline) + " missed";
    dots.forEach(
      (el, i) =>
        (el.className = reviewing
          ? labels[i]
          : rows[i].bm25 <= 5
            ? "hit"
            : "miss"),
    );
    if (!reviewing) return;
    byId("filters").replaceChildren();
    for (const [name, label] of [
      ["gain", "Fixed"],
      ["loss", "Lost"],
    ]) {
      const button = document.createElement("button");
      button.className = name;
      button.textContent = label + " " + groups[name].length;
      button.onclick = () => {
        filter = name;
        position = 0;
        inspect(0);
      };
      byId("filters").append(button);
    }
    filter = "gain";
    position = Math.max(
      0,
      groups.gain.findIndex((r) => r.id === "1310"),
    );
    inspect(0);
  }
  function start(value) {
    reviewing = value;
    selected = "merged";
    byId("method").value = selected;
    render();
  }
  byId("review").onclick = () => start(!reviewing);
  byId("home").onclick = () => start(false);
  byId("back").onclick = () => start(false);
  byId("open").onclick = () => start(true);
  byId("method").onchange = (e) => {
    selected = e.target.value;
    render();
  };
  byId("prev").onclick = () => inspect(-1);
  byId("next").onclick = () => inspect(1);
  byId("sources").onclick = () => pane(true);
  byId("results").onclick = () => pane(false);
  start(false);
  byId("loading").hidden = true;
  byId("review").disabled = false;
}
async function loadRun() {
  if (window.savedRun) return window.savedRun;
  return Promise.all(
    ["result", "discover/nights/2026-12-31"].map(async (name) => {
      const response = await fetch("./example/" + name + ".json");
      if (!response.ok) throw Error("Could not load " + name);
      return response.json();
    }),
  );
}
loadRun()
  .then(([data, night]) => workspace(data, night))
  .catch((error) => {
    byId("loading").innerHTML =
      'This run could not be loaded. <a href="dashboard.html">Open the saved report</a>';
    byId("response").textContent =
      "Open the hosted demo or serve this directory over HTTP.";
    console.error(error);
  });
