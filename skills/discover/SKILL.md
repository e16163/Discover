---
name: discover
description: Compare two search rankings or three training schedules using the local Discover dashboard.
---

Use the project root containing build.mjs and index.html. Run `node build.mjs` there with Node 20 or later. It writes Discover.html and dashboard.html. If either is user-edited, build in an empty output folder by calling the script with its absolute path.

Open dashboard.html as a dashboard. Choose Find another approach and Test all 225 searches. Inspect changes, including losses. For scheduling, choose Experiments and Compare schedules. For custom data, use only a user-approved set of numeric ranking triples. Keep private results local. Do not send data to remote services or assume access to user files.

Report the baseline, candidate, cutoff or budget, pairs, gains, losses and uncertainty. State that Cranfield is development data and scheduling is simulated. Distinguish the rule from its supporting reference. If dashboard execution is unavailable, offer the standalone Discover.html file.
