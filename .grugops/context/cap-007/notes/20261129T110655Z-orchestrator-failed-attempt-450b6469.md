---
id: 20261129T110655Z-orchestrator-failed-attempt-450b6469
kind: failed-attempt
by: orchestrator
at: 2026-11-29T11:06:55.621Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - CAP-055
  - ADR-0007
supersedes: 
seal: sha256:9d7c10754d5dfe320cb3c155b6ebb30987a7010d58368dc36c09ba17cc47bcc0
---

Cause: gate. QE delta check cap-007-qe4 of the main catch-up merge acfd594 ended BLOCKED_NEEDS_FIX (QE note 20261129T110604Z-qe-e2e-observation-846b8780), 2026-11-29. The merge resolutions are sound (true unions, gf-arch28 change exact, R2 files byte-identical). Missing merge duty: CAP-007's init text renderers never got CAP-055's value escape, which Tech Lead plan 0ac65d46 l.239-241, CAP-007 criterion 2 and ADR-0007 gf-arch21 assign to whichever of CAP-007 and CAP-055 lands second.
- G1 medium, blocks: initCommand.refusalText (src/cli/commands.ts) prints directory entry names without escapeValue; an entry name with LF forges a `capdesk:` stderr line (reproduced on the built CLI).
- G2 low, blocks: initCommand.text prints the --book path without escapeValue; LF in --book forges a stdout line (ADR-0007 gf-arch15).
- G3 low, does not block the delta; needs a ruling: an entry named exactly `capdesk: OK: forged` looks like a problem line whatever the escape, so gf-arch21 "never writes a capdesk: problem line" cannot hold with one bare name per line; indenting names would change the criterion 2 format.
QE commit d3a2bba (parent acfd594, adds only test/cli/merge-escape-book-qe4.test.ts, 17 tests, green) fast-forwarded onto grugops/ticket-to-pr-CAP-007 by the Orchestrator; the G1/G2 failing assertions are in the QE note, not committed. QE gate at d3a2bba: lint, typecheck, build 0; 1396/1396; skip 0. Move: CAP-007 In Review -> Blocked; owner who clears it: Tech Lead (subtask cap-007-tl7, Workflow 04 step 15). Owner delegation on record for a hand-off to the senior engineer (note 20261129T100240Z-orchestrator-decision-ecadf64c, decision 1).
