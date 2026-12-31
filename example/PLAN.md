# Plan, written before any fix was run

Project: a keyword search over 5,183 SciFact abstracts. Each question is a scientific claim. The right answer is the paper that supports or refutes it.
Problem: the right paper is missing from the top five.
Baseline: BM25 (k1 1.2, b 0.75) with English stopwords and Porter stemming, a fairer baseline than the unstemmed one used to spot the problem.

Fixes
1. CRVE (doi 10.3390/make8120461): published settings, no tuning.
2. SPECTER3-base (arXiv 2612.23488): published model, no training.
3. BM25 and SPECTER3 merged by reciprocal rank fusion with k 60, following SciRet (arXiv 2608.03860), which used a different embedding model.

Measure: questions with the right paper in the top five. Also report how many each fix repairs and breaks.
Open half: check the code works. Sealed half: run once, after all three are final.
"Worked" means the sealed half improves with a two-sided exact McNemar p below 0.05 / 3. Otherwise "no clear gain".
The standard SciFact test questions are used only to check the CRVE rebuild against the paper. Both papers used those questions during development.
