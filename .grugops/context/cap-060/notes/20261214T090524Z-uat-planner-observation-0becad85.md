---
id: 20261214T090524Z-uat-planner-observation-0becad85
kind: observation
by: uat-planner
at: 2026-12-14T09:05:24.543Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - cap060-uat
  - UAT-CAP-060
  - 20261214T085550Z-orchestrator-decision-d9133251
  - c9031a02
  - d6952244
  - NFR-01
  - NFR-10
  - NFR-14
  - CAP-146
  - CAP-147
  - memory-bank/plans/uat/UAT-CAP-060.md
  - ec146d33
  - c0b5e99a
  - a4725694
supersedes: 
seal: sha256:caa3481b5ad3c8fa062fec8185a3f293b9f6fc4e21d7fa1fd2976d6c459a5d96
---

# UAT-CAP-060 pack for c9031a02 (pack pointer; observation, not artifact-ref: no gate run exists at c9031a02 to bind); CAP-060 Ready for UAT -> In UAT

Pack: `memory-bank/plans/uat/UAT-CAP-060.md` (ref UAT-CAP-060), task cap060-uat, routing d9133251. Candidate `c9031a02` on `grugops/qe-CAP-060` (product `d6952244` on `grugops/ticket-to-pr-CAP-060` plus the QE files `cap060-qe.test.ts` and `cap060-qe-init.test.ts`, 11 tests). Base f71365a0. Accepting human: the owner, Olger Oeselg. No sign-off recorded; no agent signs.

## Scenarios (7, owner-run, synthetic data in ~/capdesk-uat-060 outside the repo)
Recovery paths chosen where the owner can trigger them without a test seam:
- U1 setup: git archive, npm ci, build; scratch book from the example book (DEMO-A-0001) and the passive-core preset policy; 4 entries, 4 commits.
- U2 criterion 3 (Gap 3): repo with 1 commit, `.git/HEAD` = `garbage`: init exit 1, exactly 1 GIT_FAILED "git could not create the repository", no `garbage` in the answer, only `.git` left, HEAD byte-identical; after restore, refs and the commit unchanged; re-run exit 2 INIT_TARGET_NOT_EMPTY. Base measured: half-made book, then BOOK_EXISTS.
- U3 criterion 4 + QE's broken-branch-file case (symbolic-ref half): both refused, nothing made; recovery: remove the broken branch file, init makes a whole book (1 entry, 1 commit).
- U4 R1 shown (not a fail): branch names a missing object -> half-made book, misleading hint, re-run BOOK_EXISTS. Same at base. CAP-146.
- U5 criterion 6's outcome through `positions import` (shares planScoped and the writer; storeScopedVersion has no command): `positions/` 0555, re-import of A at a later date -> INTERNAL_ERROR EACCES exit 1; state.yaml, ledger, commits unchanged, no lock or temp file, doctor clean; at 0755 the retry lands (5/5). Base measured: state.yaml moved, retry refused FILE_MODIFIED + OUT_OF_BAND_PENDING.
- U6 criterion 7 (iii) through `policy set`: `policy/` 0555 -> state.yaml and policy.yaml unchanged; retry lands, ledger files `.capdesk/state.yaml`, `policy.yaml`, `policy/0002-…`. Base measured: both pointers moved.
- U7 the R4 class, UAT-measured: import of a new CSV (B) under the same fault leaves one orphan `imports/d3779aae5a36b7cf.csv` (head, ledger, git untouched); retry refused FILE_UNTRACKED + OUT_OF_BAND_PENDING until moved out, then lands with the same bytes; doctor clean, 7/7. Base: the same orphan plus a moved state.yaml.
- Test evidence only (no command can trigger): Gap 2 criteria 1, 2, 10 (no delete command in M0), N3 criteria 8, 9 (ledger adopt refuses positions/ and policy/, so no ledgered wide plant), criterion 6 as written, 7 (i), (ii) and the byte-identical ledger lines, criterion 5. Optional owner step runs the 7 CAP-060 files singly (34 tests).

## Limitations L1-L10
L1 R1 LOW (CAP-146, M0 exit path; G1b UNKNOWN - verify); L2 R2 LOW latent (known limit, CAP-147); L3 R3 LOW latent (CAP-147); L4 R4 INFO plus the U7 import-file orphan; L5 QE G3 (M2, M14 equivalent; M20 the R3 surface); L6 no gate at c9031a02 (expected 347 files / 9118 tests, N=0, UNKNOWN - verify) and R5 macOS at merge CI; L7 INTERNAL_ERROR raw text with absolute path and stack (Compliance C2, CAP-065, out of scope); L8 out of scope unchanged; L9 no E-lines, no docs change, no compliance hand-off; L10 zsh, macOS, root and global git hooks not rehearsed.

## Acceptance question (verbatim)
"Olger, do you accept CAP-060 (writer and init recovery hardening: init refuses an unusable git HEAD and makes no book file; a failed version write leaves the head, policy.yaml and the ledger as they were; a failed delete is committed by a later write under the same name without staging your files; version numbers are capped at 32 digits) at candidate c9031a027bd60bd7e4d406ce3af12ce57631060d on grugops/qe-CAP-060 (product head d69522444fb963ba6fb2c4f80c88b348a715bf35 on grugops/ticket-to-pr-CAP-060), on the evidence of scenarios U1 to U7 and of criteria 1, 2, 5, 8, 9 and 10 (and 6 and 7 as written) on test evidence, with limitations L1 to L10 (R1 to R3 LOW and R4 INFO under your delegation, with R1 carried by CAP-146 and R2 and R3 by CAP-147; no gate run at c9031a02 yet; no E-lines)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."

## Board
Ready for UAT -> In UAT (owner: Human owner; In UAT 4/4). Awaiting the owner's answer. Lean mode: the ticket stays In UAT for the Orchestrator after sign-off.
