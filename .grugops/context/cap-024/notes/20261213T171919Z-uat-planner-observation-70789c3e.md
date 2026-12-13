---
id: 20261213T171919Z-uat-planner-observation-70789c3e
kind: observation
by: uat-planner
at: 2026-12-13T17:19:19.937Z
verified_by: 
confidence: high
refs:
  - UAT-CAP-024
  - CAP-024
  - EPIC-001
  - FEAT-005
  - FR-05
  - NFR-03
  - NFR-04
  - NFR-10
  - NFR-14
  - NFR-15
  - ADR-0030
  - memory-bank/plans/uat/UAT-CAP-024.md
  - branch:grugops/qe-CAP-024
  - branch:grugops/ticket-to-pr-CAP-024
  - 39b243cc
  - cd26d704
  - 20261213T171600Z-orchestrator-decision-8ab12d16
  - 20261213T171119Z-security-nfr-observation-c1e94f17
  - 20261213T170319Z-qe-e2e-decision-bdf74e61
supersedes: 
seal: sha256:55470b2bb0c68334dbc69e5cfd155c2163bc1aa04075bc85713a85938d9cbc4c
---

# UAT Planner: UAT-CAP-024 pack written for candidate 39b243cc (product cd26d704); an observation because an artifact-ref needs a gate run, none exists on this host (cap024-uat)

Pack: `memory-bank/plans/uat/UAT-CAP-024.md`. Ask: Orchestrator 20261213T171600Z-orchestrator-decision-8ab12d16 (UAT Planner section). Modelled on UAT-CAP-022 (owner-run CLI scenarios on a scratch book) and UAT-CAP-039 (structure).

- Candidate: `39b243ccc0253f2ae49f9518dee72ec25592aff6` on `grugops/qe-CAP-024`; it holds product head `cd26d704665765db6991508c7dd7cc7e99bd0572` and adds only the 2 QE test files (`git diff --stat cd26d704 39b243cc`: 2 files, +435). Accepting human: the owner, Olger Oeselg. No agent signs.
- Goal in the owner's words: every desk run leaves one manifest naming the workflow, dispatch mode, harness and the exact policy, positions and price-selection ids; each write is one ledger entry naming the run; each refusal writes nothing.
- Entry criteria: engineer gate pair green at dd42f2d3, heavy file 2/2 at cd26d704, Tech Lead ruling f3937f49, QE PASS bdf74e61, Security PASS_WITH_RISKS c1e94f17/fc850568, risks recorded 8ab12d16. Open, not for UAT: E-1..E-3 owner signatures, two integration-batch gate runs, hosted CI.
- Test data: one synthetic scratch book from `examples/book` at the candidate, plus one made-up later close. No test user.
- Scenarios U1 to U13: U1 setup (git archive, npm ci, build, init); U2 usage refusals (c5 auto/omitted, c8, c17); U3 fresh-book run start, manifest in full, ledger `run` (c1, c7, NFR-03); U4 list, read, finish (c2, c3); U5 policy head only (c13); U6 load the example book; U7 prices id equals compute's and holds across a later close (c1, c12); U8 RUN_NOT_FOUND for unknown and malformed ids (c4); U9 readonly (c10, NFR-04); U10 harness escaping U+202E, U+200B, U+0085 and quoted NO (c11, NFR-14); U11 hand-edited manifest refused until git restores it (step 2a, NFR-10); U12 dispatch setting via edit plus `ledger adopt`, DISPATCH_FORCED (c5, c9 first half); U13 visible limits (R-024-2 re-finish, two open runs, numbering past `0042-x`, a 643-byte manifest vs the 15 MiB reserve).
- Decision 7 write check: not owner-observable (argv cannot reach 15 MiB; additions have no command until CAP-026); accepted on test evidence (c20 heavy at real constants, c21 to c24 light, QE reserve test plus mutation). Optional single-file light runs listed: write-check 12, run-cap 2, cap024-qe-reserve 1 (engineer and QE counts, not re-run).
- Limitations L1 to L12: R-024-1 (with QE gap 2), R-024-2, R-024-3, QE gaps 4 to 6, engineer deviations, write check not visible, CAP-025/026/041 scope, read-with-warning on a hand edit, compliance via CAP-068 C5, not rehearsed (U1 build, zsh, macOS).
- Before merge: answer; E-1..E-3 signed by name (diff commands and expected lines in the pack, 3 files +12 -2); gate twice; CAP-136 order 1606978b; CAP-023/CAP-086 merge-forward; drift (none under src/test/docs/package.json from 19c8c671 to local main 0abf5e96; at merge `UNKNOWN - verify`); hosted CI with per-child timings; branch deletion.
- Rollback: `rm -rf ~/capdesk-uat-024`; product revert is the owner's call; whether a reverted core reads a book holding `runs/` and run-tagged ledger entries is `UNKNOWN - verify`, so `run start` on scratch books only until merged and hosted CI is green.
- Acceptance question and sign-off table at the end of the pack, with a separate E-1..E-3 line.

UAT checklist (agent-factory/checklists/uat-checklist.md): goal clear; entry criteria listed (UAT entries met, merge entries open); scenarios listed; test data ready; expected results stated per step; limitations listed; rollback stated; sign-off person named (owner); exit criteria stated. All 9 items covered.
