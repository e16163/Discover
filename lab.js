function evidence(changes) {
  const [low, high] = interval(changes).map((x) => (100 * x).toFixed(1));
  const delta = (100 * changes.reduce((a, b) => a + b, 0)) / changes.length;
  const verdict = changes.every((x) => x === 0)
    ? "All paired outcomes are identical."
    : changes.length < 30
      ? "Small sample. Treat this as a descriptive result."
      : Number(low) <= 0 && Number(high) >= 0
        ? "Inconclusive. The interval includes zero."
        : delta < 2
          ? "Below the two-point improvement target."
          : "Check on fresh data and measure end-to-end cost.";
  return `<p><strong>${delta > 0 ? "+" : ""}${delta.toFixed(1)} points</strong> · 95% interval ${low} to ${high}<br>${verdict}</p><details><summary>How certain is this?</summary>10,000 paired bootstrap resamples, seed 417. Each case counts once. Related cases can make this interval too narrow. Development results only.</details>`;
}
function methodCard(m) {
  return `<p><strong>${m.name}</strong> · ${m.field}<br>${m.assumption}<br>${link(m.source, m.url)}</p>`;
}
function lab() {
  return `<h1>Try another experiment</h1><h3>Schedule eight training runs</h3><p>You have 96 checkpoints. Should you split them evenly, drop weak runs early or give uncertain runs another chance?</p>${button("Compare schedules", () => openBudget("Noisy"), "primary")}<hr><h3>Use your own rankings</h3><p>Paste JSON below. Each search has two ranked lists and a list of relevant IDs. Use unique positive integers, up to 100 per list. Data stays in this tab. Leaving the experiment clears it.</p><label for="input">Rankings · up to 1,000 searches</label><textarea id="input" rows="5" spellcheck="false">[
  [[1,2,3,4,5,6], [6,2,3], [6]],
  [[1,2,3], [4,5,6], [1]]
]</textarea><label>Top <select id="depth"><option>1</option><option>3</option><option selected>5</option><option>10</option></select></label><p id="error" role="alert"></p>${button("Analyze rankings", analyze, "primary")}${button("Return to Cranfield", reset)}<div id="analysis" aria-live="polite"></div>`;
}
let exportStart;
function clearAnalysis() {
  if (el("analysis").childElementCount) actions.length = exportStart;
  el("error").textContent = "";
  el("analysis").replaceChildren();
}
document.addEventListener("input", (event) => {
  if (["input", "depth"].includes(event.target.id)) clearAnalysis();
});
function analyze() {
  clearAnalysis();
  exportStart = actions.length;
  let input;
  try {
    const text = el("input").value;
    if (text.length > 3000000)
      throw Error("Use a smaller dataset (under 3 MB).");
    input = validate(JSON.parse(text));
  } catch (err) {
    el("error").textContent =
      err instanceof SyntaxError
        ? "Invalid JSON. Check the commas and brackets."
        : err.message;
    return;
  }
  const cutoff = Number(el("depth")?.value || 5);
  const data = compare(input, cutoff);
  const misses = data.filter((x) => !x.before);
  const rescued = misses.filter((x) => x.titleRank && x.titleRank <= cutoff);
  const overlap = input.filter(([a, b]) =>
    a.some((id) => b.includes(id)),
  ).length;
  const candidates = discover(
    overlap ? ["ordered lists", "shared ids"] : ["ordered lists"],
  );
  el("analysis").innerHTML =
    `<h3>${rescued.length} of ${misses.length} misses have a hit in the second list</h3><p>${overlap} of ${input.length} searches have overlapping rankings.</p>` +
    (candidates.length
      ? candidates
          .map((m) => {
            const result =
              m.name === "Borda" ? data : compare(input, cutoff, m.name);
            return (
              methodCard(m) +
              `<b>${result.filter((x) => x.after).length} of ${input.length} hits · ${result.filter((x) => x.change > 0).length} recovered · ${result.filter((x) => x.change < 0).length} lost</b>` +
              evidence(result.map((x) => x.change)) +
              button(
                "Export " + m.name,
                () => download(result, m.name, cutoff),
                "outline",
              )
            );
          })
          .join("")
      : "<p>No shared IDs. Check that the lists refer to the same items before combining them.</p>");
}
function budget(scenario) {
  const runs = Array.from({ length: 120 }, (_, i) =>
    schedule(scenario, 7000 + i),
  );
  const mean = (i) =>
    (100 * runs.reduce((sum, r) => sum + r[i].score, 0)) / runs.length;
  const eligible = discover(["checkpoints", "fixed budget", "bounded scores"]);
  return `<h1>Which run should get more time?</h1><p>Eight runs share 96 checkpoints. Each rule chooses one model. We score that choice using its hidden quality at checkpoint 120.</p><div class="row">${["Noisy", "Late", "Tied"].map((s, i) => button(["Noisy scores", "Late starter", "All tied"][i], () => openBudget(s), s === scenario ? "on" : "")).join("")}</div><h3>Average final quality</h3><small>120 simulated trials · higher is better</small>${["Equal", "Halving", "UCB"].map((name, i) => `<div class="row metric"><b>${name}</b><div class="bar green"><div style="width:${mean(i)}%"></div></div>${mean(i).toFixed(2)}%</div>`).join("")}<details><summary>Inspect the first trial</summary><p>Checkpoints spent per run, in order. Each row sums to 96.</p>${runs[0].map((r, i) => `<p>${["Equal", "Halving", "UCB"][i]} · selected run ${r.winner + 1}<br>${r.counts.join(" · ")}</p>`).join("")}Simulation seeds 7000–7119. Final scores exclude observation noise.</details>${eligible.map((m, i) => methodCard(m) + evidence(runs.map((r) => r[i + 1].score - r[0].score))).join("")}${button("Back to experiments", () => show(4), "outline")}`;
}
let scenario = "Noisy";
function openBudget(value) {
  scenario = value;
  show(5);
}
