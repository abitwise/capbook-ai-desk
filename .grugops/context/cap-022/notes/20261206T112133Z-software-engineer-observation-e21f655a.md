---
id: 20261206T112133Z-software-engineer-observation-e21f655a
kind: observation
by: software-engineer
at: 2026-12-06T11:21:33.393Z
verified_by: 
confidence: UNKNOWN - verify
refs:
  - CAP-022
supersedes: 
seal: sha256:5eab5d6a41326827118a117b70312ae07d301c8013f8f1fd7686a85b0304b7e9
---

Software Engineer (senior), subtask cap-022-dev. Declared existing-test edits on grugops/ticket-to-pr-CAP-022 at 641a23b, each owner-signed; no assertion removed or relaxed. Every other removed line in a pre-existing test file is an import line widened to add new names.
1. test/determinism/helper.test.ts (owner note f620ae8d): :28 title "has 12 labelled runs: 3 TZ x 2 locales x 2 clocks" -> "has 24 labelled runs: 3 TZ x 4 locales x 2 clocks"; :29 toHaveLength(12) -> 24; :30 toBe(12) -> 24; :36 title "after 12 runs" -> "after 24 runs"; :38 toHaveLength(12) -> 24; :51 toHaveLength(6) -> 12. Why: LOCALES gains sv_SE.UTF-8 and tr_TR.UTF-8 (criterion 13, ADR-0002 rule 6), so the matrix doubles.
2. E-2 (note fde74343): helper.test.ts :170 "each of the 12 runs" -> "each of the 24 runs"; :172 toHaveLength(12) -> 24; :188 Array.from({ length: 12 }) -> 24. Same reason.
3. E-3 (note fde74343): comments only: helper.test.ts:26 "About 130 spawns ... 11 matrix runs of 12" -> "About 265 spawns ... 11 matrix runs of 24"; test/cli/contract.test.ts:53 "About 75 spawns: 5 matrix runs of 12" -> "About 135 spawns: 5 matrix runs of 24". test/helpers/determinism.ts doc comment "The 12 runs" -> "The 24 runs".
4. E-1 (note fde74343): test/core/codes.test.ts: const CAP022 = ["WEIGHTS_UNAVAILABLE"]; the title gains ", the 2 CAP-021 codes and the WEIGHTS_UNAVAILABLE code"; toHaveLength(68) -> 69; ...CAP022 in the spread; "WEIGHTS_UNAVAILABLE" in the warnings list after "SLEEVES_UNCHECKED"; a new it for criterion 21. Why: the new warning code.
5. test/core/policy/check.test.ts:401 (note 2d8e0e50): message "cash excess labels arrive in M1; until then no excess cash is checked" -> "cash excess labels arrive in M1; until then any excess cash is reported as a breach". Why: ADR-0017 decision 11.
6. E-4 (note fde74343): test/cli/book.test.ts: ["compute", true, false], added after ["prices set", true, true],. Why: the registry loop lists every command.
SA-Q80 macOS timeout fallback: not touched.
