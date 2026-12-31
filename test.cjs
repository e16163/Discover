const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mkdtempSync, readFileSync, rmSync } = require("node:fs");
const { execFileSync } = require("node:child_process");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const vm = require("node:vm");
const { rows, compare, combine } = vm.runInNewContext(
  ["rankings.js", "compare.js"].map((f) => readFileSync(f, "utf8")).join("\n") +
    "\n;({rows,compare,combine})",
);
test("missing ballot entries contribute zero and ties favor smaller IDs", () => {
  for (const rule of ["Borda", "RRF"])
    assert.deepEqual(Array.from(combine([7, 3], [4, 3], rule)), [3, 4, 7]);
});
test("search 57 and published totals", () => {
  const data = compare(rows);
  assert.equal(data.length, 225);
  assert.equal(data[56].ranked[2], 380);
  assert.equal(data.filter((x) => x.before).length, 166);
  assert.equal(data.filter((x) => x.change === 1).length, 19);
  assert.equal(data.filter((x) => x.change === -1).length, 18);
  assert.equal(
    data.filter((x) => !x.before && x.titleRank && x.titleRank <= 5).length,
    16,
  );
});
for (const method of ["Borda", "RRF"])
  test(
    method + " agrees with independent rank lookup at all five cutoffs",
    () => {
      for (const k of [1, 3, 5, 10, 20]) {
        for (const x of compare(rows, k, method)) {
          const [b, t, truth] = rows[x.id - 1];
          const points = (a, d) =>
            !a.includes(d)
              ? 0
              : method === "Borda"
                ? 100 - a.indexOf(d)
                : 1 / (61 + a.indexOf(d));
          const sum = (d) => points(b, d) + points(t, d);
          const ids = [...new Set([...b, ...t])].sort(
            (i, j) => sum(j) - sum(i) || i - j,
          );
          assert.equal(
            x.after,
            +ids.slice(0, k).some((i) => truth.includes(i)),
          );
          assert.equal(x.before, +b.slice(0, k).some((i) => truth.includes(i)));
        }
      }
    },
  );
const { validate, discover, interval, schedule, choose } = vm.runInNewContext(
  readFileSync("experiments.js", "utf8") +
    "\n;({validate,discover,interval,schedule,choose})",
);
test("reject invalid rankings and abstain when prerequisites are missing", () => {
  for (const data of [
    null,
    [],
    [[]],
    [[[], [], []]],
    [[[1, 1], [2], [1]]],
    [[[0], [], [2]]],
    [[[1.5], [], [2]]],
    [[["<b>"], [], [1]]],
    Array(1001).fill([[], [], [1]]),
  ])
    assert.throws(() => validate(data));
  assert.equal(validate([[[], [2], [2]]]).length, 1);
  assert.equal(discover(["ordered lists"]).length, 0);
  assert.equal(discover(["fixed budget", "checkpoints"]).length, 1);
});
test("paired interval is deterministic and includes zero for default comparison", () => {
  const changes = compare(rows).map((x) => x.change);
  const bounds = interval(changes);
  assert.deepEqual(bounds, interval(changes));
  assert.ok(bounds[0] < 0 && bounds[1] > 0);
  assert.deepEqual(Array.from(interval([0, 0, 0])), [0, 0]);
});
test("every scheduler reads exactly 96 sequential observations", () => {
  for (const policy of ["Equal", "Halving", "UCB"]) {
    const reads = Array(8).fill(0);
    const result = choose((i, t) => {
      assert.equal(reads[i]++, t);
      return 0.5;
    }, policy);
    assert.deepEqual(Array.from(result.counts), reads);
    assert.equal(
      reads.reduce((a, b) => a + b),
      96,
    );
  }
  for (const name of ["Noisy", "Late", "Tied"])
    for (let i = 7000; i < 7120; i++) {
      const trial = schedule(name, i);
      assert.deepEqual(schedule(name, i), trial);
      for (const { score, winner, counts } of trial) {
        assert.ok(score >= 0 && score <= 1 && winner >= 0 && winner < 8);
        assert.equal(
          counts.reduce((a, b) => a + b),
          96,
        );
        if (name === "Tied") assert.equal(score, 0.7);
      }
    }
});
test("committed dashboard.html matches the source files", () => {
  const dir = mkdtempSync(join(tmpdir(), "discover-"));
  execFileSync(process.execPath, [join(__dirname, "build.mjs")], { cwd: dir });
  const built = readFileSync(join(dir, "dashboard.html"), "utf8");
  rmSync(dir, { recursive: true });
  assert.ok(
    built === readFileSync(join(__dirname, "dashboard.html"), "utf8"),
    "Run node build.mjs and commit dashboard.html",
  );
});
