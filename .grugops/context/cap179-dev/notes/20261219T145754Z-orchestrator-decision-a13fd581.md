---
id: 20261219T145754Z-orchestrator-decision-a13fd581
kind: decision
by: orchestrator
at: 2026-12-19T14:57:54.165Z
verified_by: 
confidence: high
refs:
  - CAP-179
  - 2eeec1f7
supersedes: 
seal: sha256:c0cbc3ab9cd6908c29517d6cc0b6658482f09c3f317ba17d2853b37dd189afc5
---

Routing: build CAP-179.

**Subject.** Branch `grugops/ticket-to-pr-CAP-179`, worktree /tmp/capdesk-cap179, from local `main`, which holds batch 57.

**Task.** Build the ticket by the Tech Lead plan (note 2eeec1f7, context `tl181`, section CAP-179). The draft patch is at /tmp/claude-1000/s/115087747462/scratchpad/tl181/CAP-179.patch: read it as a proposal, check every line against the plan and the ticket, and answer for the result yourself. Apply only the 3 E-lines the plan names.

**Heavy file.** `render-heap` needs the suite lock: take it only when it is free, run base and candidate one after the other on one core, record the time of each case and every maxRSS, and release it. The base took 551 s in the batch 57 gate. If the saving is under the 55 s floor, report the figures; the ticket goes back to the Tech Lead.

**Limits.** Commit on the branch only; no push, no merge, no board move. If a gate runs, wait for it. The scratchpad is shared: make your own folder in it (`cap179-dev/`), write only there and delete only that; write nothing else under /tmp. `test/build/package-files.test.ts` fails with npm 12 (CAP-175): not yours.

**Hand-back.** One note in this context (`cap179-dev`), written from the main checkout: the full commit hash, each criterion with its evidence, the E-lines with their exact before and after text, the times, deviations, what was not run. Then run `claim.js done cap179-dev` there.
