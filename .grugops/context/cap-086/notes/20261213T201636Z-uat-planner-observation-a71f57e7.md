---
id: 20261213T201636Z-uat-planner-observation-a71f57e7
kind: observation
by: uat-planner
at: 2026-12-13T20:16:36.477Z
verified_by: 
confidence: high
refs:
  - UAT-CAP-086
  - CAP-086
  - EPIC-001
  - FEAT-001
  - NFR-04
  - NFR-10
  - NFR-14
  - NFR-15
  - ADR-0011
  - R-086-1
  - R-086-2
  - memory-bank/plans/uat/UAT-CAP-086.md
  - branch:grugops/qe-CAP-086
  - branch:grugops/ticket-to-pr-CAP-086
  - 10a71871
  - cefeeb2b
  - 20261213T200615Z-orchestrator-decision-42402cec
  - 20261213T200511Z-security-nfr-decision-875d1677
  - 20261213T195834Z-qe-e2e-decision-bc537db6
  - 20261213T200927Z-architect-design-decision-35047c8e
  - 20261213T200124Z-architect-design-decision-f31ae033
supersedes: 
seal: sha256:04167eb1ef04996594cec1d2ecb35ab9a84f0d1e83d3f8c88ecaec5286e1bc4f
---

# UAT Planner: UAT-CAP-086 pack written for candidate 10a71871 (product cefeeb2b); an observation because an artifact-ref needs a gate run, and none was made by this task (cap086-uat)

Pack: `memory-bank/plans/uat/UAT-CAP-086.md`. Ask: Orchestrator 20261213T200615Z-orchestrator-decision-42402cec, item 1. House format from UAT-CAP-024.

- Candidate: `10a7187121f765342e328d316c795d93c1a75547` on `grugops/qe-CAP-086`. It holds product head `cefeeb2b4e1dfb792424b281866cf26f4160ca35` and adds only `test/cli/cap086-qe.test.ts` (`git diff --stat cefeeb2b 10a71871`: 1 file, +546). Base `0e3cab54`. Accepting human: the owner, Olger Oeselg. No agent signs.
- Goal in the owner's words: `ledger adopt` records a hand-typed or hand-edited `prices/<date>.yaml` after the core checks it; additions only; a recorded price changed or removed is PRICE_CONFLICT; no recorded copy in git HEAD means a fail-closed refusal; a pending master edit decides nothing; fixed text, `file` on every refusal, book unchanged.
- Entry criteria: engineer gate pair green at cefeeb2b (8890/8890, N = 0), Tech Lead b5fc4066, Architect e56dfb40/fc16dd6d, QE PASS bc537db6, Security PASS_WITH_RISKS 875d1677/09a5f70e, risk acceptance 42402cec, Architect G-1 f31ae033 and R-086-2 35047c8e. Open, not for UAT: E-1..E-10 owner signatures, QE file in a full suite, two batch gate runs, hosted CI.
- Test data: one synthetic scratch book (`~/capdesk-uat-086/book`) with the example instruments and 4 of the example's 5 closes for 2026-11-27 plus its USD/EUR rate; made-up ids `EQ-WORLD-Z`, `EQ-NEW`, `SECRET-086`. No test user.
- Scenarios U1 to U13 (13): U1 setup (git archive, npm ci, build, init); U2 example instruments and 4 closes; U3 a new hand-typed file: T2 hint, APPROVAL_REQUIRED, adopt, one item with the file hash, `prices set` after (c4, c12, NFR-04); U4 a close added to a recorded file, G2 hint (c3, c12); U5 changed close (text and JSON), removed close, 52.18 to 52.180, changed rate, change plus unknown id gives INSTRUMENT_UNKNOWN only (c1, c2, c13a, c11e); U6 ten class faults (YAML_MALFORMED line 2, VALUE_MISSING, close "0", unquoted 170.00, INSTRUMENT_UNKNOWN, source provider, CURRENCY_MISMATCH, repeated instrument, EUR/EUR, base eur) and doctor/adopt on 2026-02-30 and notes.yaml (c7, c11c, c11d, c13b, c13c, c12); U7 FIFO and the real 16777216-byte bound, one byte over and at the limit (c11a, c11b); U8 strategy.md + conflict + mapping all or nothing (c9); U9 a hand-edited master with a close for the new id gives only the master's FILE_MODIFIED; a rates-only file is accepted meanwhile (c11g, FX-only case); U10 `.git` moved away (c5b); U11 `git.autocommit: false` then back on (c5a); U12 marker in an instrument id and a comment never shown, an unknown key shown in `field` (c14, NFR-14, R-086-1); U13 G-1 currency change and the docs typo.
- On test evidence only: c5 (c), (d); c10; c11 (b) small bound, (f); c12 guarded-write, shared-definition and docs-guard bullets; P-2; seam timeouts. Optional owner step: 3 single-file runs under taskset.
- Limitations L1 to L13: R-086-1; R-086-2 with the Architect's ruling (NFR-15 covers adopt, LOW, measurement ticket proposed, Applies-to line drafted for the owner); G-1 (F-1, F-2 unplaced); byte equality; QE G-3; G-5 and not run; doctor offers adopt for 2026-02-30 (gf-arch58); autocommit off; CAP-089/CAP-045 scope; a new docs typo (L10); engineer deviations and QE G-4; compliance; zsh/macOS not rehearsed.
- Before merge: answer; "CAP-086 E-1..E-10" signed by name (diff commands; 9 files, +128 -57; summary per E-line from note 5728c6f6); gate twice with the QE file inside; CAP-128 no-pick condition (25309bc8) read as held; CAP-023 no order; batch 46 overlap (docs, writer.ts) with a clean trial merge; drift none from 0e3cab54 to main 6d1a8303 under src/test/docs/package.json/vitest.config.ts; L10 fix or note; hosted CI; branch deletion.
- Rollback: `rm -rf ~/capdesk-uat-086`; product revert is the owner's call; a reverted core reading a book with an adopted prices entry is `UNKNOWN - verify`.
- Acceptance question and pending sign-off table at the end of the pack, with E-1..E-10 and L10 on separate rows.

UAT checklist (agent-factory/checklists/uat-checklist.md): goal clear; entry criteria listed (UAT entries met, merge entries open); scenarios listed; test data ready; expected results stated per step; limitations listed; rollback stated; sign-off person named (owner); exit criteria stated. All 9 items covered.
