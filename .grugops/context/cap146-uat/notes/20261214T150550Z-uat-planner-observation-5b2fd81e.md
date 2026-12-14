---
id: 20261214T150550Z-uat-planner-observation-5b2fd81e
kind: observation
by: uat-planner
at: 2026-12-14T15:05:50.128Z
verified_by: 
confidence: high
refs:
  - CAP-146
  - UAT-CAP-146
  - CAP-060
  - CAP-148
  - S-1
  - 2f605a89
  - 1b91fcda
  - c628837d
supersedes: 
seal: sha256:c50625926399e37dc15405836cd5679b04321c47145b9f66c3d47b8e8244048a
---

UAT Planner, task cap146-uat (routing c628837d): owner acceptance pack **UAT-CAP-146** written and committed on grugops/planning at 2f605a89 (memory-bank/plans/uat/UAT-CAP-146.md). Not signed: the owner, Olger Oeselg, is the only signer.

- **Candidate:** 1b91fcdae56f1d1dcac42e9e8159732cef9a9308 on grugops/qe-CAP-146. The product head is e0bd4cbdff011c9bb91b56045be13ce2346de3ac on grugops/ticket-to-pr-CAP-146. Base is local main f77493e46718a66df9733a951be3dd4f2ac70add.
- **Gate:** passed at the candidate (c628837d), stated in the pack: 9094/9094, 342 files, N=0.
- **Scenarios:** U1 is setup, which builds the candidate as `capdesk` and main f77493e4 as `capdesk-main` with the same lockfile. Then 4 scenarios:
  - U2, criterion 3 (G1b), before and after. main: exit 0, 11 book files, `capdesk: init` committed on the owner's main (1 -> 2). Candidate: exit 2 INIT_TARGET_NOT_EMPTY, 0 book files, 1 commit, HEAD and refs unchanged, no missing-id byte.
  - U3, criterion 1, before and after. main: exit 1 GIT_FAILED commit pair, 11 files, then BOOK_EXISTS. Candidate: exit 2, 0 files, refs unchanged, C kept; after C is restored, INIT_TARGET_NOT_EMPTY again.
  - U4, criterion 2. Exit 2 with 0 files; after the ref is deleted, a whole book with 1 commit and a clean status.
  - U5, control. Init in an empty dir and in an empty git repo gives 11 files and 1 commit. A healthy repository with history is refused identically by main and the candidate.
- **Rehearsal:** two full runs from the file's blocks as written, each in a fresh scratch folder outside the repo (git archive of both commits, npm ci, both builds). Run A under dash, run B under bash, with only U and the checkout path replaced. Both diffed line for line against the pack's expected blocks: U1 to U5 match in both. A draft run before them gave the same output.
- **Limitations in the pack:** L1 S-1 LOW (carried by CAP-148); L2 the out-of-scope unborn case pinned by QE (CAP-148 inverts it); L3 the "already has commits" wording; L4 merge order (Security G-6); L5 macOS and lazy fetch UNKNOWN - verify, and zsh/macOS not rehearsed; L6 no E-lines.
- **Trial merge:** `git merge --no-commit --no-ff 1b91fcda` on a throwaway detached worktree at grugops/integration-batch-47 eb430dec (it holds CAP-060 at bde19d9c). **Clean**: 0 conflicts, git.ts auto-merged, 2 test files added, and the merged hasHistory is the candidate's. Run alone under taskset -c 0 on the merged tree: cap146-init-ref 6/6, cap146-qe-init-ref 4/4, cap060-init-head 2/2, cap060-qe-init 4/4. git merge-tree eb430dec 1b91fcda also exits 0. The merge was aborted and the worktree removed; batch 47 is still at eb430dec.
- **Merge-order recommendation (the Orchestrator decides):** merge CAP-146 after batch 47 lands, in a batch cut from that main, so batch 47's gate stays valid. G-6 closes only when both are on main.
- **E-lines:** none. The plan and the QE and engineer notes declare 0, and `git diff --diff-filter=MDR f77493e4 1b91fcda -- test` is empty.
- **Board:** not moved, as briefed. In UAT is at WIP 4/4, so Ready for UAT -> In UAT for CAP-146 needs a slot. That is the Orchestrator's call.
