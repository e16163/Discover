# Discover for Qualia

[![Discover for Qualia. New papers become experiments while you sleep.](Discover-Cover.png)](https://e16163.github.io/Discover/Discover-Review.mp4?v=overnight)

[Open the interactive demo](https://e16163.github.io/Discover/) · [Watch the 30-second walkthrough](https://e16163.github.io/Discover/Discover-Review.mp4?v=overnight) · [Read the report](https://e16163.github.io/Discover/dashboard.html)

Give Qualia a research problem before bed. Discover looks for recent papers, selects up to three ideas worth testing on your project, and writes a morning report with the evidence for each one.

[Walk through one night](https://e16163.github.io/Discover/) or [inspect the individual searches](https://e16163.github.io/Discover/inspect.html). The demo replays an experiment run outside Qualia. The video illustrates the intended workflow. No live jobs run on this site.

The comparison workspace replays a saved SciFact experiment. It reads the individual ranks from `example/result.json` and checks the totals against `example/night.json`. The conversation is illustrative. To run it locally, serve this directory with `python3 -m http.server 8000` and open http://localhost:8000.

## Use it

1. Add the `skills` folder in Qualia, following the [skills guide](https://docs.quadrillion.ai/skills).
2. In your project, ask Qualia to "run the discover skill".
3. To run it nightly, ask Qualia to make a daily pipeline that follows the discover skill. Schedules need Qualia Cloud. On a local workspace, press **Run now**.

Each run writes one `dashboard.html`, which you open from Files. The [skill](skills/discover/SKILL.md) is the whole procedure, and you can read or edit it.

## How it avoids fooling you

- It seals half your examples before looking at any failures, and scores them once.
- It writes down what counts as a win before testing.
- It counts what each fix broke as well as what it fixed.
- It reports the fixes that didn't work.
- The page won't build if the before, after, fixed and broke counts disagree.

## The example

[`example/`](example) holds the code and results behind the live page. The project is a keyword search over [SciFact](https://github.com/allenai/scifact), a public set of 5,183 paper abstracts and the claims they support or refute. The [plan](example/PLAN.md) was frozen before any fix ran.

| Fix | Before | After | Fixed | Broke |
| --- | ---: | ---: | ---: | ---: |
| Word search merged with SPECTER3 | 307 | 341 | 37 | 3 |
| SPECTER3 alone | 307 | 339 | 46 | 14 |
| CRVE, which adds related words | 307 | 321 | 17 | 3 |

Counts are questions with the right paper in the top five, out of 403. All three pass the plan's rule, and still pass when claims that share a paper are [treated as one](example/robust.json).

To repeat it, use Python 3.12:

```bash
cd example
pip install numpy scipy scikit-learn torch sentence-transformers PyStemmer
curl -LO https://public.ukp.informatik.tu-darmstadt.de/thakur/BEIR/datasets/scifact.zip && unzip scifact.zip -d data
python encode.py && python final.py crve && python final.py specter3
mv result.json result.original.json && python final.py score && python robust.py
```

The scripts run the models on an Apple GPU. Change `mps` to `cuda` or `cpu` elsewhere.

## Limits

- The example run was done outside Qualia, following the same steps as the skill. The skill hasn't been run inside a signed-in Qualia workspace yet.
- In the example, the overall failure count was known before the split, and 22 failures had been read. Those 22 went in the open half, along with any claims that share a paper with them.
- SPECTER3 and CRVE were both developed partly on SciFact's standard test questions. The example avoids those questions, but the papers being searched are the same.
- Merging the two searches follows SciRet, which used a different model.
- One night on one dataset doesn't show how often Discover will find something useful.
- The page's button copies a request to paste into Qualia chat. It doesn't change your project by itself.

Run the tests with `python -m unittest`.

Discover is an independent project and isn't made by Quadrillion. The fonts are [Inter](skills/discover/inter-LICENSE.txt) and [Newsreader](skills/discover/newsreader-LICENSE.txt), both under the SIL Open Font License.
