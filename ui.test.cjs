const { JSDOM, VirtualConsole } = require("jsdom");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
for (const file of ["Discover.html", "dashboard.html"])
  test(file, async () => {
    const errors = [],
      logs = new VirtualConsole();
    logs.on("jsdomError", (e) => errors.push(e.message));
    const dom = new JSDOM(fs.readFileSync(file, "utf8"), {
      runScripts: "dangerously",
      virtualConsole: logs,
    });
    const w = dom.window,
      d = w.document;
    let csv;
    w.URL.createObjectURL = (blob) => {
      csv = blob;
      return "blob:local";
    };
    w.URL.revokeObjectURL = () => {};
    w.HTMLAnchorElement.prototype.click = () => {};
    function click(label) {
      let b = [...d.querySelectorAll("button")].find(
        (b) => b.textContent.trim() === label,
      );
      assert.ok(b, label);
      b.click();
    }
    function count(n) {
      assert.equal(d.querySelectorAll("tbody tr").length, n);
    }
    click("See the data");
    count(16);
    click("#57");
    click("← Back to rankings");
    click("← Back to Discover");
    click("Find another approach");
    click("Test all 225 searches");
    click("Inspect changes");
    count(37);
    click("Lost");
    count(18);
    click("Recovered");
    count(19);
    click("All");
    count(225);
    click("← Back to Discover");
    d.querySelector("#rule").value = "RRF";
    click("Run again");
    click("Inspect changes");
    count(38);
    click("Download CSV");
    const read = () =>
      new Promise((resolve) => {
        const reader = new w.FileReader();
        reader.onload = () => resolve(reader.result.split("\n"));
        reader.readAsText(csv);
      });
    assert.equal((await read()).length, 226);
    click("Knowledge");
    click("Restart");
    click("Experiments");
    click("Analyze rankings");
    assert.match(d.querySelector("#analysis").textContent, /Borda/);
    click("Export RRF");
    assert.equal((await read()).length, 3);
    const input = d.querySelector("#input");
    input.value = "[";
    input.dispatchEvent(new w.Event("input", { bubbles: true }));
    assert.equal(d.querySelector("#analysis").textContent, "");
    click("Analyze rankings");
    assert.match(d.querySelector("#error").textContent, /Invalid/);
    input.value = "[[[1],[2],[1]]]";
    click("Analyze rankings");
    assert.match(d.querySelector("#analysis").textContent, /No shared IDs/);
    assert.equal(d.querySelector("#error").textContent, "");
    click("Compare schedules");
    click("Late starter");
    click("All tied");
    assert.match(d.querySelector("#doc").textContent, /70.00%/);
    click("Back to experiments");
    assert.deepEqual(errors, []);
    w.close();
  });
