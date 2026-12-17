---
id: 20261217T022824Z-software-engineer-decision-8e8f32d5
kind: decision
by: software-engineer
at: 2026-12-17T02:28:24.170Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - cap025-review
  - d939ee78
  - CAP-026
  - ADR-0030
  - ADR-0013
  - ADR-0021
  - ADR-0026
supersedes: 
seal: sha256:3f39bf05aabf9489de0b45c9c5e4db1abed5c92ecc9c8167d922404f0a90d107
---

Review: pass

Commit: d939ee78
Ticket CAP-025, task cap025-review. Diff fdc9d3db..d939ee78 read against pr-review-checklist.md, in a context separate from the author's. Findings formed before the author's notes were read. No HIGH or MEDIUM finding; nothing blocks.

Findings (all non-blocking):
- L1 LOW, spec gap, src/core/run/commands.ts:146-148 (refuseOpenRun). RUN_NOT_FOUND on the highest run id returns null, so an older run is never looked at. Probed on the scratch merge with CAP-026 (this function is unchanged by it): 0001-status open, an empty folder runs/0002-status made by hand; doctor is clean (exit 0, no error), then `run start` exits 0 and creates 0003-status. 0001 and 0003 are both open. The code follows ADR-0030 decision 12 to the letter ("that name names no run, and the command goes on"), but decision 12 names only pre-RUN_OPEN runs as a residual. The core cannot make this state itself: it makes 0002 only when 0001 is closed. The test of the empty folder covers a closed 0001 only. Fix: walk runIds from the end past RUN_NOT_FOUND to the first id that has a manifest (still at most one manifest read), with one test; the Architect adds a pointer to decision 12, or records the residual there.
- L2 LOW, lean `reuse` (advisory), src/cli/commands.ts:1006, runAbandonCommand.text is the same function as runFinishCommand.text (:964).
- I1 INFO, addToRun (src/core/run/commands.ts) still has no open-run check, as planned. No command calls it. CAP-033 and CAP-050 must check readOpenRun inside the locked build, or an artifact can be added to a closed run whose outcome is already recorded.

Answers:
1. Order: correct. All three run usage, book, profile, lock, step 2a scan, config, then run state inside the applyChanges build. start: listing, latest manifest, RUN_OPEN, dispatch, then group 5. finish and abandon: id form, RUN_NOT_FOUND, reader fault, RUN_NOT_OPEN, build, self-check, size check. A damaged latest manifest refuses start and is never skipped; a missing one is skipped (L1).
2. Number gaps, names like 0003-x and a damaged older closed run do not open a second run. Two cases do: L1, and an older open run from before RUN_OPEN (decision 12's accepted residual).
3. Outcome: correct for repeated verdicts (last match wins), superseded artifacts (last entry of the kind is the head) and hash matches (only items of kind artifact, by the part after @). By decision 11 an artifact item with the same hash at another path counts, so two artifacts with identical bytes share such a verdict. strategy.md can hold two entries with one path, so a path verdict on the old bytes also matches the new entry; ADR-0013 allows a revision only after a FAIL, so this cannot give a false PASS once CAP-033 enforces it.
4. Old manifests: absent outcome_reasons and reason read as [] and null, and such a run can be finished or abandoned; finish is tested. An artifacts entry with no hash is refused by the schema, so that run could not be finished or abandoned, and would block run start if latest. No command has ever written an artifacts entry, so no real book should hold one.
5. CAP-026 (f565211e): trial merge in scratch. Text conflicts in docs/commands.md, src/core/codes.ts, src/core/run/commands.ts, test/cli/book.test.ts, test/core/codes.test.ts. Two need a decision by meaning: drop CAP-026's side of verifiedArtifact (path half only; latestVerdict replaces it), and set the code count to 82. The RUN_NOT_FOUND, RUN_NOT_OPEN and VERSION_TOO_LARGE doc rows need the callers of both. No behaviour conflict found: storePack keeps the close fields and uses readOpenRun under the lock. Resolved that way, typecheck is clean, eslint on src/core/run and src/cli/commands.ts is clean, and 17 light files pass, 361 tests.
6. Lean: only L2.

Not checked: T1 was not re-run (the author's is relied on); T2; heavy files, criterion 19 included; macOS; the merge with CAP-030 or any third ticket; the merged docs text beyond the code table test; the author's mutation claims; whether E-1 to E-8 are approved (QE); security and QE depth; heap of run start on a near-limit latest manifest (R-024-3).
