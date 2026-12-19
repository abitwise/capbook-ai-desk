---
id: 20261219T102021Z-software-engineer-observation-06044252
kind: observation
by: software-engineer
at: 2026-12-19T10:20:21.310Z
verified_by: 
confidence: high
refs:
  - CAP-170
  - ADR-0026
  - 6b382481
  - dc2fb38f
  - 7a25c766
  - 3e69d042
  - 4ef30679
  - 66618dff
supersedes: 
seal: sha256:955f5a92b7a96d32170efd0e90930a3af1f8b9c67a82c846c900af5c7518dbb7
---

Review: pass

Commit: 6b382481f3d9ff1ae90e0cd1fd816c5278809e60

Agent code review of `git diff dc2fb38f..6b382481` (CAP-170, QE commit). No finding. **The pass of note 7a25c766 at dc2fb38f carries over to 6b382481**: `src/` and `docs/` are identical, and the one commit only adds tests. It still merges cleanly into local `main`.

## The 7 tests
- **Only added:** 1 file, 99 lines added, 0 removed.
- **They assert what their titles say.** I ran 6 mutants of `hasHistory` in a scratch copy: zero check drops ids starting with 0 (q2 fails), 40-character ids only (q3), no line anchor (q5), no HEAD check (q6), last entry only (q1, q7), locked entries skipped (q4). On the real code all 13 cases in the file pass. q4 checks only the state after the prune, which is the stronger one.
- **Invisible characters:** none; `invisible-chars.test.ts` passes (8 tests). ESLint and prettier on the file: clean.
- **Machine:** the file also passes with a temp path that has a symlink and a space, with `GIT_DEFAULT_HASH=sha256`, and with another locale, time zone and `GITHUB_ACTIONS=true`. The vitest config shuts out the user's git config. q2 fixes its dates, identity and hash format.
- **Worktree order:** q1 puts its worktrees in one parent directory, so their order is fixed, and it checks the listing before it relies on it.
- **git version:** run on 2.53.0 only. SHA-256 needs a git that has `--object-format`, as c4b already did. q1 and q6 check git's listing first, so a git that lists differently fails there with a clear cause. Older git and macOS git: `UNKNOWN - verify`.

## Ruling: detached HEAD with a garbage `packed-refs` line
**ADR-0026 decides it: exit 2 `INIT_TARGET_NOT_EMPTY` is right. The code stays. The ticket text should change; this does not block the merge.**

- The "(OQ-170-1)" clause counts a commit that `git worktree list --porcelain` names "as the HEAD of any worktree". The main worktree is one, and here the call exits 0 and names C. The rule "a failed call is as today" does not apply, because the call does not fail.
- The message "already has commits" is true. Nothing is written and `.git` is unchanged. The old exit 1 gave the hint to "remove" `.git`, which is bad advice for a repository with a commit.

**The change is wider than QE reported.** I ran the built CLI at base 83d6b336 and at head:

| Shape, commit C exists | Base | Head |
|---|---|---|
| detached HEAD, no ref, garbage `packed-refs` (QE's) | exit 1, only `.git` | exit 2, only `.git` |
| ordinary `main` with a loose ref, garbage `packed-refs` | exit 1, **and a book is left in the directory** | exit 2, only `.git` |
| `refs/heads` at mode 000, HEAD on `main` | exit 1, only `.git` | the same |

Row 2 is an improvement: at base `hasHistory` was false, so init wrote the book and only the commit failed. So the ticket's "already fails with exit 1 and no book file" was not true of every G4 shape even at base.

**Ticket text, for BA/PM.** Suggested G4 bullet: "A repository whose refs git cannot list (QE G4), when `git worktree list` names no commit either: exit 1 and no book file, as before. When it names one, ADR-0026 (OQ-170-1) applies and init refuses with exit 2."

No test pins rows 1 and 2. Optional: a case for row 2 when this file is next edited.

Not checked: the full suite, heavy files, the gate run, whole-tree lint, mutants beyond these 6.
