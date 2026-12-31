---
name: discover
description: Find new papers that might fix what this project is stuck on, test them, and report what worked. Use for a nightly Discover run or when asked for new ideas to try.
---

# Discover

Run these steps without stopping to ask questions. The user is away and wants to come back to a result.

Everything lives in `discover/` inside the project folder. Leave the project's own files alone.

- `nights/YYYY-MM-DD.json`: one result file per run. Add `-2`, `-3` for more runs on the same day.
- `work/YYYY-MM-DD/`: this run's plan, code and scores.
- `open.json` and `sealed.json`: the two halves of the examples. They carry over between runs.
- `history.json`: every paper read so far, as `{"papers": [{"title", "url", "status", "reason", "night"}]}`. Status is `tested` or `skipped`.
- `dashboard.html`: the Discover page the user works from. Only `make_page.py` writes it.

1. **Find one problem.** If the user said what they're stuck on, use that. Otherwise read the project's recent results, Knowledge and failed ideas. Pick one failure you can count, such as "the right paper is missing from the top five on 90 of 403 questions". If nothing can be counted, say so on the page and stop.
2. **Split the examples.** If `open.json` and `sealed.json` exist, reuse them. Otherwise write a script that puts half the examples, with their questions and answers, in each file. Keep near-duplicates in the same half. Until step 7, read `open.json` only. If project code happens to load sealed examples into memory, carry on and add a note. It only matters if someone looked at them or used them to build a fix.
3. **Search for papers.** Look for papers from the last six months that address that failure. Search the project's field, then search again with the field's jargon removed, so other fields can turn up. arXiv and OpenAlex both work without an account. Skip anything listed in `history.json`.
4. **Pick up to three fixes.** Read each paper's method before you choose it. Aim for three different kinds of fix. If a paper's full system is too heavy, test the part that fits and say so. Skip a paper only if you can't read the method, if no useful part fits the compute the user allowed, or if it was developed on your sealed examples.
5. **Write the plan first.** In `work/YYYY-MM-DD/plan.md`, name the fixes, the measure, and what counts as a win. A win needs a paired test with p below 0.05 divided by the number of fixes ever tested on this split, including tonight's. Count them from `history.json`.
6. **Build and check.** Use the paper's published settings. Debug on the open half only. If the paper reports a score you can reproduce, compare yours with it.
7. **Score the sealed half once.** Run every fix after all of them are final. Count what each one fixed and what it broke. Don't change a fix after seeing its score. Always finish this step if at least one fix runs.
8. **Remember.** Add every paper you tested or skipped to `history.json`, with one plain sentence on why.
9. **Make the page.** Write the result file described below. Then run `python skills/discover/make_page.py PROJECT/discover` from the workspace folder. It also updates the copy in the newest `routines/discover` run, which is the one that opens from the sidebar. Every run shares that page, so if a later run changes it, leave it. If `skills/discover/` is missing from the workspace, copy it from https://github.com/e16163/Discover.

Every number on the page must come from a file this run wrote. Report fixes that failed. If nothing helped, make that the headline.

Write the page for someone who just woke up and hasn't read the plan. Say what changed for them, in everyday words: "Searching titles separately finds 12 more papers", not "A fielded adaptation passed the paired test". Keep words like baseline, sealed, split and p-value out of everything except `notes`.

## The result file

```json
{
  "date": "December 31, 2026",
  "headline": "One sentence with the main result",
  "stuck": "What the project was getting wrong, with the count",
  "problem": "What the user said they were stuck on, in their words, if they said",
  "questions": 403,
  "results": [
    {
      "title": "What was tried, in plain words",
      "summary": "One or two sentences on how it works",
      "before": 0, "after": 0, "fixed": 0, "broke": 0,
      "example": "Optional. One real case that changed",
      "verdict": "Clear gain. or No clear gain.",
      "paper": { "title": "Paper title", "url": "https://..." },
      "idea": "Goes with apply. A name for the idea, 24 characters at most",
      "apply": "Only for the one fix you recommend, and only if it won. The Try this fix button hands this to a new agent, so say which files to change, how, and how to check it. Don't ask for data the project doesn't have"
    }
  ],
  "notes": ["Up to four short notes, one or two sentences each. How it was tested, and what limits the result"]
}
```

## Run it every night

In Qualia Cloud, ask: "Make a routine called Discover that follows the discover skill, outputs dashboard.html, and runs daily at 6 AM." The routine shows up in the sidebar, and opening it shows the Discover page. On a local workspace, start it yourself with **Run now**.
