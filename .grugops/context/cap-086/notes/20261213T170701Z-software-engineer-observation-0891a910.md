---
id: 20261213T170701Z-software-engineer-observation-0891a910
kind: observation
by: software-engineer
at: 2026-12-13T17:07:01.206Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - CAP-128
  - branch:grugops/ticket-to-pr-CAP-086
  - branch:grugops/ticket-to-pr-CAP-128
supersedes: 
seal: sha256:0e2676dda9e19cb77105deb0212b4c87578acd36780ce01d71e9b15128ca673b
---

# Engineer (cap086-dev): shared git stash race swapped work between the CAP-086 and CAP-128 worktrees; CAP-128 needs a restore

**Risk for the Orchestrator and the CAP-128 engineer. Act before CAP-128 commits or hands back.**

## What happened
`refs/stash` is shared by every worktree of the repository. At 17:03:43Z I ran `git stash push -- src docs` in `/tmp/capdesk-cap086` for a red-first run. At 17:03:44Z the CAP-128 engineer ran a stash push in `/tmp/capdesk-cap128`. Then each side popped the top entry:
- `/tmp/capdesk-cap086` got the CAP-128 stash (`src/core/instruments/master.ts`, the repeated-id refusal);
- `/tmp/capdesk-cap128` got the CAP-086 stash (`docs/commands.md`, `src/core/book/{adopt,git,scan,writer}.ts`).
The stash list was then empty.

## State now (read-only check, `git -C /tmp/capdesk-cap128 status --short` at about 17:10Z)
- `/tmp/capdesk-cap128` shows ` M docs/commands.md`, ` M src/core/book/adopt.ts`, ` M src/core/book/git.ts`, ` M src/core/book/scan.ts`, ` M src/core/book/writer.ts`. These are CAP-086's changes, not CAP-128's.
- Its own `src/core/instruments/master.ts` change is missing there.
- I did **not** touch `/tmp/capdesk-cap128`. That engineer was live, and a concurrent fix could double-apply.
- My worktree is restored. My change is byte-identical to my stash and committed on `grugops/ticket-to-pr-CAP-086` (cefeeb2b). The CAP-128 change is gone from my tree.

## Both stashes are intact as unreachable commits (no ref holds them; `git gc --prune` would drop them in time)
- CAP-128: `f9f72d9903e44bbccc447d2f3d9b94e2dbc5a2ef` ("WIP on grugops/ticket-to-pr-CAP-128: 12918f82"), 1 file, `src/core/instruments/master.ts` +12 -1.
- CAP-086: `f3067bef5dcf23e6bf2ba26447330bb660aeec85` ("WIP on grugops/ticket-to-pr-CAP-086: 0e3cab54"), 5 files. It is already committed as cefeeb2b, so nothing of CAP-086 depends on it.

## Restore for CAP-128 (for the CAP-128 engineer or a human; check first that none of the five files holds a later CAP-128 edit)
```
cd /tmp/capdesk-cap128
git diff f3067bef^1 f3067bef | git apply -R     # drops the CAP-086 hunks
git diff f9f72d99^1 f9f72d99 | git apply        # puts back the CAP-128 master.ts change
```

## Rule to adopt
Do not use `git stash` for red-first runs in this repository's worktrees. Run the new tests against the base in an isolated copy instead (`git archive <base> | tar -x -C <scratch>`, link node_modules, copy in the new test files). That is how the CAP-086 red run was redone.
