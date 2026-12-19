---
id: 20261219T100313Z-software-engineer-observation-7a25c766
kind: observation
by: software-engineer
at: 2026-12-19T10:03:13.772Z
verified_by: 
confidence: high
refs:
  - CAP-170
  - ADR-0026
  - dc2fb38f
  - edfdfd29
  - 95f0794b
  - be063a53
supersedes: 
seal: sha256:2ec29de23e5c8f30da0fc44d9125ab2494b856852748159e974d0ce58ae67c68
---

Review: pass

Commit: dc2fb38f7f9be066170932dce75e470ed79cf6d7

Agent code review of CAP-170 against base 83d6b336, checklist `pr-review-checklist.md`. No blocking finding; 3 LOW points, none needs a change before merge. **A separate Security review is not needed.**

## Checklist
- **Scope:** the plan's 3 files, one function, no unrelated change, no dependency, no new code or message. `.grugops/test-skips.md` untouched. Merges without conflict into local `main` c8f50b0f (`git merge-tree`); `git.ts` and `init.ts` are unchanged there since the base.
- **Criterion 1 and the deleted directory:** met (c1, c2). The base code gives `hasHistory` false on G1, the new code true.
- **Criterion 3:** met (c4, c4b).
- **Criterion 4:** light part only. I ran 9 files, 57 tests, all pass: cap170, cap146, cap148 (both), cap060-init-head, cap060-qe-init, init-escape (both), core git. ESLint and prettier on the 2 code files, and typecheck: exit 0. The gate run is still open.
- **Tests:** meaningful. They check exact code, message and hint, `.git` bytes and no echo. No timers, no declared timeout.
- **Errors and output:** a failed listing gives false, as the plan and ADR-0026 say (c5). Git output is never echoed.

## Porcelain parse (old and new code on raw fixtures, git 2.53.0, Linux)
A lookalike can only ADD a match, so the one possible error is a refusal with nothing written. It cannot hide a real commit.

| Shape, with no commit anywhere | New result |
|---|---|
| worktree directory named `HEAD <hex>` | false, correct |
| branch `HEAD-<hex>` | false, correct; git rejects a branch name with a space or a line break |
| lock reason `HEAD <hex>`, or one with LF, CR or U+2028 before it | false, correct; git quotes those characters |
| same with U+2028 and `core.quotePath=false` | true, false refusal |
| worktree or target path with LF, CR or U+2028 and then `HEAD <hex>` | true, false refusal |

With a real detached commit: locked, locked with the directory gone, prunable (c2), `core.bare`, SHA-256, reftable, `color.ui=always` and C's object missing all give true. A locked entry survives `git worktree prune`, so init stays refused until it is unlocked; that follows ADR-0026 ("git still lists it").

## The effect the engineer names
Confirmed, and correct by ADR-0026 ("the HEAD of any worktree"; accepted only with no commit at HEAD, "its own or a worktree's"). Target a linked worktree without commits, a sibling detached at C, no ref: false before, true now. With the sibling removed: false. It is not a new kind of refusal: when the commit is on a branch, the old code already refused the same target.

## LOW, not blocking
1. **Docs and doc comment slightly narrow.** Both say "a linked worktree with a detached HEAD". When the target is itself a linked worktree, the commit can be the MAIN worktree's detached HEAD, and init is refused too (measured). "another worktree" would cover both. The text is the plan's own; fix it when the line is next edited.
2. **False refusal on a crafted path or lock reason** (the two rows above). JavaScript's `m` flag also starts a line after CR and U+2028/2029. Accept: the plan dropped `-z` knowingly, for LF.
3. **Listing over 1 MiB.** `execFileSync` then throws, so the result is false and init goes ahead, as at base. Measured with a 1.1 MB hand-written `locked` file. Accept.

## Why no Security review
The new call has fixed arguments, the same helper with explicit `--git-dir` and `--work-tree`, and no caller text. It only reads. Traced with `core.fsmonitor`, `core.sshCommand` and `core.pager` set to a script: git started no other program. A lookalike only causes a refusal. A `.git` gitfile or symlink that points outside the target was followed before this change too.

Not checked: the full suite, heavy files, whole-tree lint and build; mutants (QE has them); macOS git (UNKNOWN - verify); init end to end on a linked-worktree target (only `hasHistory` measured there). c3, c4b and c5 were read and run, not re-derived.
