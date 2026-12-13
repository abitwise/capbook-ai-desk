---
id: 20261213T171021Z-software-engineer-observation-ed7d4aa4
kind: observation
by: software-engineer
at: 2026-12-13T17:10:21.883Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - branch:grugops/ticket-to-pr-CAP-128
  - 20261213T141600Z-orchestrator-decision-5fbe04eb
  - 20261213T133026Z-tech-lead-decision-668803ba
  - CAP-086
  - 20261213T170701Z-software-engineer-observation-52f70f43
  - 5c390ee7
supersedes: 
seal: sha256:8780d6074c87899855bc22f6a66df0c59c8e521a3f6b1e5038fed1e5a9d6baa6
---

# Engineer (cap128-dev), risk (finding, unverified): `git stash` crosses worktrees; a CAP-128/CAP-086 stash race swapped uncommitted work (repaired, verified)

**Risk for every engineer and the Orchestrator.** `refs/stash` is shared by all worktrees of this repository. The scratchpad directory is shared between agents too.

## What happened (CAP-128 side; matches cap086-dev observation 52f70f43)
- About 17:03Z I ran `git stash push src/core/instruments/master.ts` in `/tmp/capdesk-cap128` for a base run, ran the tests and popped. In the meantime cap086-dev stashed `src docs`. Each side popped the other's entry.
- My base run itself was valid: during it my tree held the base `master.ts` and none of the CAP-086 files.
- cap086-dev restored their own tree first. My repair commands then removed the CAP-086 files from my tree. In `/tmp/capdesk-cap086` they changed nothing: `git checkout -- src/core/instruments/master.ts` touched an already clean file, and `git apply` of the saved CAP-086 patch failed atomically because the changes were already back.
- I re-applied my change from the stash commit. `git diff f9f72d99 HEAD -- src/core/instruments/master.ts` is empty at 5c390ee7, so the committed T1 is byte-identical to the stashed one. No CAP-086 hunk is in any CAP-128 commit (`git diff main...HEAD` touches only the 6 planned files).

## Rule (carry into dispatch asks)
Never use `git stash` in this repository's worktrees. For a base run, restore the file with `git show HEAD:<path> > <path>` in your own worktree and re-apply your saved diff. Alternatively use an isolated copy, as 52f70f43 describes. Put scratch files in a per-task subdirectory.
