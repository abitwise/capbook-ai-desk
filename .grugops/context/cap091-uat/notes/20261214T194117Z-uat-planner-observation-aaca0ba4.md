---
id: 20261214T194117Z-uat-planner-observation-aaca0ba4
kind: observation
by: uat-planner
at: 2026-12-14T19:41:17.234Z
verified_by: 
confidence: high
refs:
  - CAP-091
  - UAT-CAP-091
  - cap091-uat
  - 58d2da61
  - 99474599
  - 0ef0a048
  - 1171f16a
  - 17112889
  - 9854f101
  - 51525715
  - NFR-10
  - NFR-14
  - ADR-0026
  - memory-bank/plans/uat/UAT-CAP-091.md
supersedes: 
seal: sha256:2ce201da76aa118980318d5c9cb37170e5dfe7f24cc2b97d351d5cbfae6908d4
---

# cap091-uat (uat-planner): UAT-CAP-091 owner pack written, commit 1171f16a

Task cap091-uat, 2026-12-14. Pack: memory-bank/plans/uat/UAT-CAP-091.md (short pack, UAT-CAP-146 format), committed on grugops/planning at 1171f16a. No board edit, no claim.js done, no stash, no push, no merge. No test or full suite was run; no heavy file.

## Inputs
Ticket CAP-091 (4 criteria), Tech Lead plan 51525715, QE decision 17112889 (PASS_WITH_GAPS), Security note 9854f101 (PASS_WITH_RISKS, CAP-087 R3 closed).

## Pack
- Candidate 58d2da61128770b990aa74afbf34495c604a136b on grugops/qe-CAP-091; product head 9947459996f1e396efafdf688cec42600a0715a5 on grugops/ticket-to-pr-CAP-091; both cut from f77493e4.
- Before-picture: local main 0ef0a04896f1c2f2ab84531497ad234a13bbe8a7 (holds batches 47 and 48; git.ts only, reached after CAP-091's checks). Same package-lock.json as the candidate.
- Gate: passed at 99474599 (9094/9094, 341 files, N=0). QE G1 (QE file not yet in a full run) closes at the batch gate (before-merge item 4).
- Scenarios, 5 (U1 setup plus 4 before/after against main):
  - U1 setup: `not root` guard, git archive of both, npm ci, both builds, helpers errs/gone/longdir.
  - U2 targets at 000 and 0300: main INTERNAL_ERROR exit 1 with scandir text and 10 stack lines; candidate one INIT_TARGET_NOT_EMPTY, exit 2, `cannot check the target directory (EACCES): <dir>`, fixed hint, 0 stack/scandir, entries 0, nothing written.
  - U3 0644 holding only `.git`, and empty 0600: main GIT_FAILED with the `.git` hint; candidate the EACCES refusal, `.git` hint 0 times, `.git` untouched.
  - U4 a 4090-byte --book (ENAMETOOLONG on `<dir>/.capdesk`): main GIT_FAILED exit 1; candidate `(ENAMETOOLONG)` refusal, exit 2, nothing written.
  - U5 control: normal init on both builds (12 entries, 1 commit `capdesk: init`), missing target created, a book at 0100 still BOOK_EXISTS, status clean.
- Limitations L1 to L7: R-1 LOW pre-existing (4060-4086-byte --book, GIT_FAILED, .git residue 4060-4082, same on main), R-2 INFO (hint does not fit ENAMETOOLONG), R-3 INFO (check-then-act), QE G2 (ENOTDIR race branch untested, M4 equivalent), QE G3 (macOS errno UNKNOWN - verify, hosted CI; pack not run in zsh or macOS), out of scope (unsearchable parent CAP-079, 0500 target CAP-092, non-empty 0644/0600 now lists no entries), no E-lines.
- E-lines: none (`git diff --diff-filter=MDR f77493e4 58d2da61 -- test` empty).

## Rehearsal
Run twice, under sh (dash) and under bash, Linux uid 1000, Node v26.14.0, npm 11.21.3, git 2.53.0, each in a fresh scratch folder outside the repository (git archive of 0ef0a048 and 58d2da61, npm ci, npm run build). The blocks were taken from the pack file as written, replacing only U and the checkout path, and the combined output was compared line by line with the expected blocks: U1 lines seen, U2 to U5 exact, no trailing lines, in both shells. Rehearsal folders removed afterwards. The rehearsal is not a sign-off.

## Acceptance question (to the owner, Olger Oeselg)
"Olger, do you accept CAP-091 (init refuses a target folder it cannot search or read with one INIT_TARGET_NOT_EMPTY, exit 2, naming the system error and the folder, with no stack, no scandir text, no GIT_FAILED and nothing written) at candidate 58d2da61128770b990aa74afbf34495c604a136b on grugops/qe-CAP-091 (product head 9947459996f1e396efafdf688cec42600a0715a5 on grugops/ticket-to-pr-CAP-091), gate passed at the product head (9094/9094, 341 files, N=0; the QE file joins at the batch gate), on the evidence of scenarios U1 to U5, with limitations L1 to L7 (R-1 LOW and QE G2 under your delegation, R-2 and R-3 INFO, macOS UNKNOWN - verify; no E-lines)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."

## Board
Not moved. Ready for UAT -> In UAT and the record of the owner's answer are the Orchestrator's (lean mode).
