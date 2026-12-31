// Match observed operations to reviewed methods. No dataset or answer keys enter retrieval.
const methods = [
  {
    name: "Borda",
    needs: ["ordered lists", "shared ids"],
    field: "Voting theory",
    source: "Rank aggregation methods for the Web",
    url: "https://research.ibm.com/publications/rank-aggregation-methods-for-the-web",
    assumption:
      "Each list deserves an equal vote. A weak match on both lists can crowd out a strong match on one.",
  },
  {
    name: "RRF",
    needs: ["ordered lists", "shared ids"],
    field: "Information retrieval",
    source: "Reciprocal rank fusion",
    url: "https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion",
    assumption:
      "Early ranks carry more weight. Repeated errors can reinforce each other.",
  },
  {
    name: "Halving",
    needs: ["checkpoints", "fixed budget"],
    field: "Model selection",
    source:
      "Non-stochastic Best Arm Identification and Hyperparameter Optimization",
    url: "https://proceedings.mlr.press/v51/jamieson16.html",
    assumption:
      "Early performance predicts the winner. A late starter can get eliminated.",
  },
  {
    name: "UCB",
    needs: ["checkpoints", "fixed budget", "bounded scores"],
    field: "Sequential decisions",
    source: "Finite-time Analysis of the Multiarmed Bandit Problem",
    url: "https://doi.org/10.1023/A:1013689704352",
    assumption:
      "Favor a high average score with a bonus for fewer observations. Improving curves violate the stationary reward assumption.",
  },
];
function discover(features) {
  return methods.filter((m) => m.needs.every((x) => features.includes(x)));
}
function validate(input) {
  if (!Array.isArray(input) || !input.length || input.length > 1000)
    throw Error("Provide between 1 and 1,000 searches.");
  input.forEach((row, i) => {
    if (!Array.isArray(row) || row.length !== 3)
      throw Error(`Search ${i + 1} needs three lists.`);
    row.forEach((a, j) => {
      if (
        !Array.isArray(a) ||
        a.length > 100 ||
        (!a.length && j === 2) ||
        a.some((n) => !Number.isSafeInteger(n) || n < 1) ||
        new Set(a).size !== a.length
      )
        throw Error(
          `Check search ${i + 1}, list ${j + 1}. Use up to 100 unique positive integer IDs and at least one relevant ID.`,
        );
    });
  });
  return input;
}
function randomStream(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function interval(deltas) {
  const random = randomStream(417);
  const n = deltas.length;
  const samples = new Float64Array(10000);
  for (let i = 0; i < samples.length; i++) {
    let sum = 0;
    for (let j = 0; j < n; j++) sum += deltas[Math.floor(random() * n)];
    samples[i] = sum / n;
  }
  samples.sort();
  return [samples[249], samples[9749]];
}
// Each policy sees one checkpoint at a time. Final quality stays outside the policy.
function choose(read, policy) {
  const counts = Array(8).fill(0),
    sums = counts.slice(),
    last = counts.slice();
  let pool = counts.map((_, i) => i);
  function step(i) {
    last[i] = read(i, counts[i]++);
    sums[i] += last[i];
  }
  function best(score) {
    return pool.reduce((a, b) => (score(b) > score(a) ? b : a));
  }
  if (policy === "UCB") {
    pool.forEach(step);
    for (let t = 8; t < 96; t++)
      step(
        best(
          (i) => sums[i] / counts[i] + Math.sqrt((2 * Math.log(t)) / counts[i]),
        ),
      );
  } else if (policy === "Halving") {
    for (const rounds of [4, 8, 16]) {
      for (const i of pool) for (let j = 0; j < rounds; j++) step(i);
      pool.sort((a, b) => last[b] - last[a] || a - b);
      pool = pool.slice(0, pool.length / 2);
    }
  } else if (policy === "Equal") {
    for (let j = 0; j < 12; j++) pool.forEach(step);
  } else throw Error("Unknown allocation rule");
  return { winner: best((i) => last[i]), counts };
}
function schedule(scenario, seed) {
  const rng = randomStream(seed);
  const curves = Array.from({ length: 8 }, (_, i) => {
    const limit = scenario === "Late" && i === 0 ? 0.99 : 0.5 + 0.43 * rng();
    const speed = scenario === "Late" && i === 0 ? 23 : 2 + 5 * rng();
    const quality = (t) => limit * (1 - Math.exp(-t / speed));
    const observations = Array.from({ length: 96 }, (_, t) =>
      scenario === "Tied"
        ? 0.7
        : Math.min(
            1,
            Math.max(
              0,
              quality(t + 1) +
                (rng() - 0.5) * (scenario === "Noisy" ? 0.46 : 0.12),
            ),
          ),
    );
    return { observations, final: scenario === "Tied" ? 0.7 : quality(120) };
  });
  return ["Equal", "Halving", "UCB"].map((rule) => {
    const pick = choose((i, t) => curves[i].observations[t], rule);
    return { ...pick, score: curves[pick.winner].final };
  });
}
