---
id: 20261213T182205Z-uat-planner-observation-6c89a394
kind: observation
by: uat-planner
at: 2026-12-13T18:22:05.227Z
verified_by: 
confidence: high
refs:
  - CAP-068
  - UAT-CAP-068
  - NFR-08
  - memory-bank/plans/uat/UAT-CAP-068.md
  - a4072b0b
  - branch:grugops/ticket-to-pr-CAP-068
  - docs/privacy.md
  - 20261213T182000Z-orchestrator-decision-dba14732
  - 20261213T181728Z-qe-e2e-decision-4d25a05f
  - 20261213T181705Z-qe-e2e-observation-037456fa
  - 20261213T173100Z-orchestrator-decision-bc88bcd2
  - 20261213T181314Z-software-engineer-decision-a481cb42
supersedes: 
seal: sha256:28ce26cef2a840389e6c4ededcfc0253995a4ba9b75fccbbccf2a7b150549be4
---

# UAT Planner cap068-uat: UAT pack UAT-CAP-068 for CAP-068 at a4072b0b; Ready for UAT -> In UAT; result PENDING (no owner sign-off)

Pack: `memory-bank/plans/uat/UAT-CAP-068.md` (ref UAT-CAP-068). Candidate `a4072b0b500beef3f2aba7d22906f109eee7f839` on `grugops/ticket-to-pr-CAP-068`. Accepting human: the owner, Olger Oeselg. No agent signs.

## Shape
- Goal: the owner judges whether `docs/privacy.md` is true, clear and complete enough to read before putting real holdings in a book (Compliance C5 and C1, NFR-08 docs clause).
- Entry: engineer a481cb42/a6cbb710, QE PASS 4d25a05f (criteria 1 to 5; criterion 6 full suite and skip registry wait for the gate), owner rulings bc88bcd2 (O-068-1 (a); T4 as characterization), no Security/NFR or Compliance pass (dba14732). No drift: local main 6d1a8303 has no change under src/, docs/, test/ or package.json since 3984dafd.
- Scenarios, all read-only from the main checkout with `git show $C:...`: U1 page and four headings (criterion 1); U2 model-provider statements (i)-(iii) (criterion 2) plus an optional `git grep` for network code and push; U3 permanence statements (criterion 3) plus an optional IMMUTABLE read from writer.ts; U4 push; U5 removal cost and the O-068-1 (a) fact (criterion 4, page half); U6 the commands.md link at line 5; U7 optional single-file runs of the two new tests in /tmp/capdesk-cap068.
- Wording choices for the owner: W-1 = G-068-QE-4 (backup refs and reflog are tool-dependent, page line 34); W-2 = page line 49 "Reads still run and report the same finding", while the measured `positions diff` exits 2 with an error, and other reads after a removal were not measured (UNKNOWN - verify); W-3 = page line 9, the promise that later releases call only the configured price provider and notifier (binds future tickets via the Deadline step-2 trigger).
- Limitations L1-L10: L1 only a positions file was removed in the measurement, while the page concludes for any stored file (code read says the same step 2a refusal applies; UNKNOWN - verify); L2 macOS filter-branch unrun locally; L3 G-068-QE-1..3; L4 the two "restore it from git" hints (scan.ts:55, writer.ts:287), follow-up candidate 037456fa; L5 no purge, recovery or legal answer (out of scope); L6 G4, page reaches readers via the repo only until FEAT-036; L7 CAP-069 and CC-017-1 sections not yet due; L8 keeping the page true after Done (folder case test-enforced, network case plan check only); L9 no separate Compliance pass, owner may ask; L10 commands.md formatter fails on main too.
- Before merge: owner answer with W-1..W-3 answered (a "change" goes to the engineer plus a QE delta); no E-lines (no existing test edited); batch gate full run green, 0 skipped, registry clean; T4 re-run if CAP-086 merges first (code read: CAP-086 changes none of MISSING_HINT, IMMUTABLE or the positions deletion refusal, but the re-run is the check); drift at merge UNKNOWN - verify (batch 46 branches CAP-024/039/140 touch no IMMUTABLE, hint or network code by code read); hosted CI Linux and macOS before Done, then branch delete.
- Rollback: U1-U6 write nothing; U7 writes only a temp book the test removes. After merge, a revert removes one page, one link line and three test files; no book or src behaviour touched.

## Board
Ready for UAT -> In UAT (lean mode: the ticket stays In UAT for the Orchestrator after the owner answers). Ready for UAT 1/4, In UAT 3/4.
