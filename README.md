# Discover for Qualia

What if the next experiment came from another field? This independent demo uses a voting rule to combine two search rankings, then checks which searches got better and which got worse.

Open **index.html** locally. No install, API key, server or network connection is required.

1. Choose **Find another approach** and **Test all 225 searches**.
2. Open **Inspect changes** and select **#57**. Paper 380 moves from 15th to 3rd.
3. Compare recovered and lost searches. Return to Discover and try RRF or change the cutoff. Download the paired results as CSV.

| Method | Hits in the first five | Recovered | Lost |
| --- | ---: | ---: | ---: |
| Text BM25 | 166 | — | — |
| Truncated Borda | 167 | 19 | 18 |
| Reciprocal rank fusion | 168 | 20 | 18 |

One extra hit hides 37 changed outcomes. I would keep the baseline until a fresh evaluation justifies a second index.

## Scope

The workspace is an independent recreation of Qualia’s public project view and is not affiliated with Quadrillion. It follows your light or dark setting. The window icons are drawn for context and the chat and hypothesis are scripted. The browser computes both fusion methods and scores them against public judgments. The questions were used during development. These results do not establish generalization or scientific novelty.

## Reproduce

Use Node 20 or newer. Run `node --test test.cjs` to check the ranking logic against an independent implementation across both rules and five cutoffs.

The bundled rankings.js contains triples of text IDs, title IDs and relevant IDs. To regenerate it, download cran.all.1400.xml, cran.qry.xml and cranqrel.trec.txt from the [Cranfield mirror](https://github.com/isr-projects/Cranfield-ir-project/tree/main/data) and run `node prepare.mjs PATH_TO_DATA`. Query numbers follow file order. Only judgments labeled 1 count as relevant.

Each field uses BM25 with k1 = 1.2 and b = 0.75. Keep the first 100 positive scores per list. Borda gives 101 minus rank points. RRF gives 1 divided by 60 plus rank, with the entire sum in the denominator. Missing entries contribute zero. Ties favor smaller paper IDs.

## References

- [Cranfield collection](https://ir-datasets.com/cranfield.html)
- [Dwork et al., Rank Aggregation Methods for the Web](https://research.ibm.com/publications/rank-aggregation-methods-for-the-web)
- [Reciprocal rank fusion](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion)

## More experiments

Open **Experiments** to paste ranking triples or compare training schedules. Pasted IDs are processed in memory. Each search needs two ordered lists and a nonempty relevance list. Supply at most 1,000 triples of up to 100 unique positive integers per list. The evaluator abstains if no items overlap across any pair. The edited input stays out of exports except for aggregate ranks per query.

The scheduler spends 96 observations across eight candidates. Equal observes each 12 times. Halving spends 32 observations per round and drops half the pool after each round. UCB samples each candidate once and chooses subsequent observations by the empirical mean plus an exploration bonus. The final choice uses the last observed score among surviving candidates. A separate evaluator measures the chosen curve at 120 steps.

The simulations use seeds 7000–7119. The [halving](https://proceedings.mlr.press/v51/jamieson16.html) and [UCB](https://doi.org/10.1023/A:1013689704352) policies are adaptations. Nonstationary learning curves can violate UCB assumptions. Results use 10,000 paired bootstrap resamples with seed 417. The two-point threshold is an illustrative decision rule. No latency guardrail or blind evaluation has been run.

## Local dashboard

Download [dashboard.html](dashboard.html), put it in a Qualia project and open it from Files. It is a single file in the [dashboard format](https://docs.quadrillion.ai/dashboards) with all data, scripts and fonts included. It follows Qualia’s light or dark mode. Where Qualia’s sandbox blocks downloads and new tabs, it shows the CSV or link to copy instead.

After changing the source, run `node build.mjs` to rebuild dashboard.html and Discover.html (standalone workspace). For desktop use, link the skills folder following the [skills instructions](https://docs.quadrillion.ai/skills). Live Qualia import has not been verified.

Run `node --test test.cjs` for the engine. To reproduce the interaction tests use Node 24+, install jsdom 29.1.1 with `npm install --no-save --package-lock=false jsdom@29.1.1`, then run `node build.mjs && node --test test.cjs ui.test.cjs`. These tests exercise both generated pages and intercept downloads without opening a real browser.

The offline method catalog contains four entries. Matching checks required operations and data availability. It cannot retrieve new papers, propose arbitrary implementations or certify novelty.

## Credits

[Inter](https://github.com/rsms/inter) is bundled under the [SIL Open Font License](inter-LICENSE.txt). Icon shapes come from [Lucide](https://lucide.dev/license) (ISC).
