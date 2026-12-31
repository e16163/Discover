# Discover for Qualia

Wake up to progress on your research.

While you sleep, Discover finds new papers that might fix what your project is stuck on. It tests up to three of them and shows you what worked in the morning.

[Watch the 30-second demo](https://e16163.github.io/Discover/Discover-Review.mp4?v=atlas) · [Open Discover](https://e16163.github.io/Discover/?v=atlas) · [Inspect the searches](https://e16163.github.io/Discover/inspect.html)

The map uses [U.S. state boundaries](https://github.com/PublicaMundi/MappingAPI/blob/master/data/geojson/us-states.json) projected with the same Albers projection as the cities.

The video replays the traveling salesman problem with two classic papers. Run `python3 routes.py` to reproduce all four routes and verify the optimum independently. The three alternatives use the same 14 U.S. city centers with rounded great-circle distances. This historical illustration was run locally. The actual nightly skill looks for recent papers and uses held-out examples, as shown in the SciFact report. The public page copies prompts for your workspace. It does not run experiments in the browser.

## Three ideas each morning

[The nightly runner](skills/discover/daily.py) collects recent arXiv papers and filters past sources. The Qualia agent reads the methods, selects up to three distinct approaches and writes project-specific experiments. The runner then checks for repeated methods and missing test cases, compares each method with the original and builds the morning report. Only a statistically supported winner gets a button to try it. If there are fewer than three usable ideas, report fewer.

The runner needs a Qualia agent or a researcher to implement the experiments. It cannot turn arbitrary papers into code on its own. See [the protocol and file formats](skills/discover/SKILL.md).

## Use it

1. In Qualia, ask: "Copy the entire skills/discover folder including daily.py and the fonts from https://github.com/e16163/Discover into this workspace. Create a personal skill named discover from its SKILL.md. Then make a routine called Discover that follows it on my project, with dashboard.html as its output. On Qualia Cloud, schedule it for 6 AM daily in my time zone."
2. Click **discover** in the sidebar to open the Discover page.
3. Type what you're stuck on and press **Find and test fixes**. Leave it running. The page shows what worked, and **Try this fix** puts an agent on the winner.
4. Confirm the daily time in Qualia Cloud. On a local workspace use **Run now**.

The page keeps the papers it skipped, with the reason for each, and your earlier results. The [skill](skills/discover/SKILL.md) is the whole procedure, and you can read or edit it.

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
- The page's buttons start agents inside Qualia. Anywhere else, they copy the request.
- Qualia doesn't let add-ons create their own sidebar tab. Discover appears there as a routine.

Run the tests with `python -m unittest`.

Discover is an independent project and isn't made by Quadrillion. The fonts are [Inter](skills/discover/inter-LICENSE.txt) and [Newsreader](skills/discover/newsreader-LICENSE.txt), both under the SIL Open Font License.
