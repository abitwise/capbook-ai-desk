---
id: 20261214T081008Z-qe-e2e-decision-cdc5a69d
kind: decision
by: qe-e2e
at: 2026-12-14T08:10:08.247Z
verified_by: 
confidence: high
refs:
  - CAP-136
  - NFR-13
  - ADR-0016
  - ADR-0006
  - EPIC-001
  - FEAT-001
  - R-136-2
  - cap136-qe
  - 53558ed8
  - branch:grugops/ticket-to-pr-CAP-136@5b168f35
  - branch:grugops/qe-CAP-136@bfb02e4c
  - 20261214T081001Z-qe-e2e-observation-6f06ddbf
  - 20261214T081004Z-qe-e2e-observation-66cb308a
  - 3e161d35
  - memory-bank/plans/tickets/CAP-136.md
supersedes: 
seal: sha256:54d7137f644c489cb913be0380def1c533daa041154b9146840d7cb96726d8d8
---

QE/E2E result for CAP-136, task cap136-qe: **PASS**, with the gaps below. Candidate 5b168f35; QE branch `grugops/qe-CAP-136` at bfb02e4c adds `test/core/book/layout-names-qe.test.ts` (4 cases). Runs and mutations are in this task's runs observation, and the QE test is in the artifact observation.

Criteria:
1. Search recorded: PASS. Not covered, which is correct. The engineer's hit list missed about 20 ADR-0002 rule 2 lint tests and no-root.ts for `Windows`. None bears on ADR-0016 rule 2, and the QE runs note completes the list.
2. Characters: PASS. All 8 characters and U+0001, U+001F and U+007F each turn the candidate red and name the bad name (M01, M03 to M12). DEL counts, per the Tech Lead's call.
3. Case: PASS. A Policy twin (M02), a lock-file twin (S01), a workflow twin (S04) and an adapter twin (S05) each turn it red with both twins named.
4. Catches a new bad name: PASS. `ru:ns` and `Policy` in EMPTY_DIRS were reproduced, with the mutation in src and no test edit. The listed copy is documented with exact src lines (all six checked).
5. NFR-13: PASS. On grugops/planning (d080a344) the diff is 2 lines, Verified by and Evidence. Both Scope 5 phrases are gone, the WSL and /mnt/c text is unchanged, the status stays `partial`, and the file is 4063 bytes (under 8 KiB).
6. Nothing else moves: PASS. The branch diff from the base is the one test file. The gate (3e161d35, logs read) shows 9087/9087 = 9084 + 3 in 341 files, N=0, registry clean and npm test green. NFR-13 is on planning per AGENTS.md.

Gaps (none blocks):
- G1 (LOW, closed by the QE test once merged): the candidate's listed copy is not wired to src. Breaking the import copy, the writer temp name, either version name or policy.yaml leaves it green (L01 to L05). The QE test is red on all five. On L03 and L04 it fails on the product's own refusal rather than by naming the name.
- G2 (LOW): failure output prints control characters raw, so U+0001 shows as `reports` in a terminal. The byte is in the log.
- G3 (not verifiable here): a case-insensitive disk and the CI legs (ubuntu-latest, macos-latest) did not run. Nor did a full or heavy run, by the brief. Suite totals with the QE file (342 files, 9091 tests) are UNKNOWN - verify until the next lock-chain gate.
- G4 (open, not this ticket's): R-136-2, the skill folder `capdesk-<workflow>/`, until CAP-036 to CAP-038 add kit/workflows/. CAP-041 adds the adapter set's book write, and that ticket adds its names here.
- Note for the Architect, outside ADR-0016 rule 2 as written: Windows reserved device names (CON, NUL, AUX, COM1 and the rest) and a trailing dot or space are not checked. No observed name has either.

E-lines: 0. No merged test was edited.
Engineer claim aa101d81: resolved, confirmed (the runs note supersedes it).
Board: Security/NFR lane not triggered (no product code, no risk id), so In Review -> Ready for UAT, with the owner the UAT Planner.
