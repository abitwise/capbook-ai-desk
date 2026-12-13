---
id: 20261213T230003Z-ba-pm-decision-c88bc9af
kind: decision
by: ba-pm
at: 2026-12-13T23:00:03.098Z
verified_by: 
confidence: high
refs:
  - CAP-143
  - CAP-112
  - cap112-ba-timeout
  - 9aead783
  - 8a0ece07
  - 16c003f1
  - CAP-140
  - CAP-135
  - EPIC-001
  - NFR-13
  - ADR-0001
  - test/core/positions/cap015-qe2.test.ts
supersedes: 
seal: sha256:1e3a1ce13999f5a41b0cb4e998587a6a00b14d02c789ad2d3dee36d3fd11c613
---

# CAP-143 cut into Ready: one declared timeout for cap015-qe2.test.ts:233 (CAP-112 back-check finding)

Ticket `memory-bank/plans/tickets/CAP-143.md`, column Ready (Board row added, Ready WIP 5/8). XS, P2 suggested (owner decides the start), EPIC-001, feature none. Cut from routing 9aead783 on the CAP-112 criterion 13 finding in 8a0ece07 (choices 16c003f1), in the CAP-140 house pattern.

Value: a red hosted macOS leg means a real failure, not a slow runner. Target: 0 TestTimeoutErrors in the call's rows on both legs of the first hosted run after merge.

Scope: one E-line.
- E-1 `test/core/positions/cap015-qe2.test.ts:233`, `it.each(cases)(` (28 rows), title `"refuses $name before any write; a valid store follows"`, call close `  );` at 245, under describe "storeScopedVersion guard, inputs beyond the T8 list (cap-015-qe2)" (232-246), last changed f2e615e4. Base: local main at the cut, file equal to f71365a0's (blob c342f0e3). No line drift at 43bc4611, c9da2dc1, cd783ec0, f71365a0.
- Hosted macOS max 2913 ms (58%), row `quantity "NaN"`, cancelled run 48060265482 (job 147456247321); the other row at 2500+ is `"1e3"` 2715 ms. Next highest per-leg max on the other 17 macOS legs: 2491 ms (48407933820). 19 rows at 2000+ over 9 of 18 macOS legs. Ubuntu max 735 ms. Per-leg maxima read by BA/PM from the engineer's row files (/tmp/capdesk-cap112-runs/rows), no new survey.
- T (hosted) = 2 x 2913 = 5826 -> 10000 (CAP-112 criterion 3, one T per .each from its largest row). Final T by criterion 2 with alone runs.
- Form: Tech Lead picks; trailing argument is the precedent (E-28 at line 270 of the same file; `.each` precedent cap097-qe.test.ts 209/238). A Prettier-placed trailing argument adds one line before 245 (R-143-3).
- Criteria 1-6 as CAP-140. Criterion 5 hangs only the `quantity "NaN"` row (28 hanging rows would hit the `timeout 300` bound). Criterion 4 base counts: f71365a0 code tree equals batch 46 gate 633230d0, 340 files / 9084 tests (de47744d).
- E-1 is an existing-test edit: the owner signs it by name before merge (ADR-0001 gf-arch72).

Duplicate check (at f71365a0): no ticket holds line 233 in scope (CAP-137..140 cite it only in their 2000-2499 bands; CAP-135 owns line 257 only). No local branch (15) edits the file against its merge base with main, and no worktree has an uncommitted change to it.

Correction for the record: CAP-140's selection read run 48060265482 as having no test output; 8a0ece07 shows its macOS log holds the whole tree. That is why this call was missed.

Open: times from any hosted run after 49029758105 (origin/main 13df09c3 holds batch 46): UNKNOWN - verify at the Tech Lead plan, input to criterion 2. Why 48060265482 was cancelled: UNKNOWN - verify (does not change the logged times; R-143-1 if the owner rules cancelled-run times do not count). Local runs need the suite lock (often held now).

Not done: no test run, no gh call, no start or score.
