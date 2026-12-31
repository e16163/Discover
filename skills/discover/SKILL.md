---
name: discover
description: Find new papers that might fix what this project is stuck on, test them, and report what worked. Use for a nightly Discover run or when asked for new ideas to try.
---

# Discover

Run these steps without stopping to ask questions. Work in the routine's run folder, or in `discover/YYYY-MM-DD/` if there isn't one. Leave the project's own files alone.

Two files carry over between nights: `discover/split.json` and `discover/history.json`, inside the project folder. Always read and write them there, even when a routine gives this run its own folder. If they reset, old papers get tested again and the win rule stops being true.

1. **Find one problem.** Read the project's recent results, Knowledge and failed ideas. Pick one failure you can count, such as "the right paper is missing from the top five on 90 of 403 questions". If nothing can be counted, say so and stop.
2. **Split the examples.** If `discover/split.json` exists, reuse it. Otherwise put half the examples in an open half and seal the rest. Keep near-duplicates in the same half. Look at failures only in the open half.
3. **Search for papers.** Look for papers from the last six months that address that failure. Search the project's field, then search again with the field's jargon removed, so other fields can turn up. arXiv and OpenAlex both work without an account. Skip anything listed in `discover/history.json`.
4. **Pick up to three fixes.** Read each paper's method before you choose it. Skip a paper if you can't read the method, if it needs more compute than the user allowed, or if it was developed on your sealed examples.
5. **Write the plan first.** In `plan.md`, name the fixes, the measure, and what counts as a win. A win needs a paired test with p below 0.05 divided by the number of fixes ever tested on this split, including tonight's.
6. **Build and check.** Use the paper's published settings. Debug on the open half only. If the paper reports a score you can reproduce, compare yours with it.
7. **Score the sealed half once.** Run every fix after all of them are final. Count what each one fixed and what it broke. Don't change a fix after seeing its score.
8. **Make the page.** Write `night.json`, then run `python make_page.py night.json dashboard.html` using the script in this skill's folder. If the skill has no folder, use `skills/discover/` in the workspace. If that's missing too, copy it from https://github.com/e16163/Discover. Open `dashboard.html` for the user.
9. **Remember.** Add every paper you tested or rejected to `discover/history.json` with one line on why. Say which ones were scored on the sealed half, so the next night can count them.

Every number on the page must come from a file this run wrote. Report fixes that failed. If nothing helped, make that the headline.

## night.json

```json
{
  "date": "December 31, 2026",
  "headline": "One sentence with the main result",
  "stuck": "What the project was getting wrong, with the count",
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
      "apply": "Only for the one fix you recommend, and only if it won. Full instructions for an agent. The page's button turns this into a Qualia idea"
    }
  ],
  "notes": ["Up to four short notes, one or two sentences each. How it was tested, and what limits the result"]
}
```

## Run it every night

In Qualia Cloud, ask: "Make a routine called Discover that follows the discover skill, outputs dashboard.html, and runs daily at 6 AM." On a local workspace, start the routine yourself with **Run now**.
