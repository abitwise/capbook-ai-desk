---
id: 20261219T141122Z-orchestrator-decision-fba38bc9
kind: decision
by: orchestrator
at: 2026-12-19T14:11:22.229Z
verified_by: 
confidence: high
refs:
  - CAP-181
  - 2eeec1f7
supersedes: 
seal: sha256:7ab7b9533c5413913751faf829c251ef550ebcb8ab484bd51ba6393b787e904d
---

Routing: build CAP-181.

**Subject.** Branch `grugops/ticket-to-pr-CAP-181`, worktree /tmp/capdesk-cap181, from `main` b818acef. `npm ci` is done.

**Task.** Build the ticket by the Tech Lead plan (note 2eeec1f7, context `tl181`, section CAP-181). The draft patch is at /tmp/claude-1000/s/115087747462/scratchpad/tl181/CAP-181.patch: read it as a proposal, check every line against the plan and the ticket, and answer for the result yourself. Apply only the 3 E-lines the plan names.

**Timing (criterion 1).** A full gate holds the suite lock on core 0 until about 14:40Z. Take the times only when no gate runs (no lock): 3 alternating pairs of base and candidate per file on one core, and compare medians. If `cap129-command-listings` misses the 50 per cent limit, do not change the criterion or drop a check: report the figures, and the ticket goes back to the Tech Lead.

**Limits.** Commit on the branch only; no push, no merge, no board move. Until the gate ends use `taskset -c 3`; never take or remove the suite lock. Light files only. The scratchpad is shared: make your own folder in it (`cap181-dev/`), write only there and delete only that; write nothing else under /tmp. `test/build/package-files.test.ts` fails with npm 12 (CAP-175): not yours.

**Hand-back.** One note in this context (`cap181-dev`), written from the main checkout: the full commit hash, each criterion with its evidence, the E-lines with their exact before and after text, every time you took, deviations, what was not run. Then run `claim.js done cap181-dev` there.
