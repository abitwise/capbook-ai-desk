---
id: 20261213T183000Z-orchestrator-decision-6018bdb4
kind: decision
by: orchestrator
at: 2026-12-13T18:30:00Z
verified_by: 
confidence: high
refs:
  - CAP-068
  - UAT-CAP-068
  - 20261213T182205Z-uat-planner-observation-6c89a394
  - 20261213T181728Z-qe-e2e-decision-4d25a05f
  - branch:grugops/ticket-to-pr-CAP-068
supersedes: 
seal: sha256:1c0fd04b50205327d66ac03ab846aa4e8e25ab3bd97888bb5b14d25f19ca0007
---

# Orchestrator: owner accepts CAP-068 with W-2 changed; route the docs edit (cap068-dev2), then a QE delta (cap068-qe2)

Owner, verbatim (2026-12-13): "CAP-068 accept – Olger; W-1 keep, W-2 change, W-3 keep". Accepted at a4072b0b, conditional on the W-2 edit passing a QE delta check (the pack's before-merge rule). No E-lines.

## Ask (engineer, cap068-dev2, grugops-software-engineer-mid)
In `/tmp/capdesk-cap068` on `grugops/ticket-to-pr-CAP-068`, change only `docs/privacy.md` line 49 ("Reads still run and report the same finding"), which contradicts the measurement: in criterion 4, `doctor` exits 2 (`FILE_MISSING`, `UNCOMMITTED`) and `positions diff` exits 2 (`FILE_MISSING`, plus `OUT_OF_BAND_PENDING`). State only measured facts: those two reads refuse; other reads were not measured. Keep W-1 and W-3 text. If `test/docs/privacy.test.ts` pins the old sentence, update the test in the same commit and say so (it is this ticket's own new test, not a merged one). One commit; run `test/docs/privacy.test.ts` once under `taskset -c 0` with a kill bound, and prettier on the page. No suite lock, no full run, never `git stash`. Do not merge. Add a Board notes line to the ticket (ticket only, explicit pathspec on `grugops/planning`). Publish notes per Workflow 16, then run `claim.js done cap068-dev2`.

## Next
QE delta (cap068-qe2) on the one commit; then CAP-068 joins the next integration batch.
