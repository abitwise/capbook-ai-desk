---
id: 20261218T234838Z-software-engineer-observation-edfdfd29
kind: observation
by: software-engineer
at: 2026-12-18T23:48:38.394Z
verified_by: 
confidence: high
refs:
  - CAP-170
  - FEAT-001
  - ADR-0026
  - NFR-10
  - NFR-14
  - 95f0794b
  - dc2fb38f
supersedes: 
seal: sha256:44df00bbb866f2f706b93d422626501f0db166a5e9151b37e8110b6db69a39a9
---

# CAP-170 implemented (cap170-dev), 2026-12-18

**Head commit dc2fb38f** on `grugops/ticket-to-pr-CAP-170` (worktree /tmp/capdesk-cap170), on top of local main 83d6b336. 3 files, +208/-3. Not pushed, board not moved. Plan 95f0794b followed with no deviation.

## Changes
- `src/core/book/git.ts` `hasHistory`: for-each-ref, its catch and the HEAD check unchanged and in order; then `git worktree list --porcelain` and `/^HEAD (?!0+$)[0-9a-f]+$/m` (any HEAD line, not 40 zeros); a throw returns false. Uses the `git()` helper; `READ_SUBCOMMANDS` untouched. Doc comment updated.
- `docs/commands.md` line 156: the one phrase replaced with the plan's text; nothing else touched.
- New `test/cli/cap170-init-worktree.test.ts` (light, 6 tests: c1, c2, c3, c4, c4b, c5), in the shape of cap148-qe-init-ref.

## Evidence per criterion
- **1 (G1)**: c1 refused (exit 2, one INIT_TARGET_NOT_EMPTY, CAP-148 message and hint, entries [], 0 book paths, `.git` snapshot byte-identical, no commit id or worktree path in output); `<wt>` HEAD still equals C.
- **Directory deleted (c2)**: with `<wt>` removed from disk, init is refused with the same floor; after `git worktree prune`, `hasHistory` is false and init exits 0 with commitCount 1.
- **3 (still new)**: c4 empty repo, empty `.git`, ref file holding `garbage`: each hasHistory false, init exit 0, errors [], commitCount 1. c4b: worktree moved to an unborn branch gives false; empty SHA-256 repo gives false and init exits 0 with 1 commit.
- **Failed listing (c5)**: G1 plus a garbage line in `packed-refs`: exit 1, errors exactly `["GIT_FAILED"]`, directory holds only `.git`, no commit id, worktree path or garbage text in output.
- **c3**: worktrees aa, wt, zz (only wt has C) gives true.
- **Red at base**: ran the new file against `git show HEAD:src/core/book/git.ts` (restored after): c1, c2, c3 fail; c4, c4b, c5 pass. As planned. No stash.
- **4 (no regression)**: 38 light files, 426 tests pass unedited: cap060, cap091, cap146, cap148 (init and qe), init-escape, git/git-head/git-read/git-committed-count, writer-qe2, the CLI contract/docs files and test/docs, plus the new file. Core 0, no timeout raised. `eslint` on git.ts and the new test: exit 0. `npm run typecheck`: exit 0. `npm run build`: exit 0. `prettier --check` on git.ts and the new test: clean (commands.md not reformatted, as planned).

## Gap
- Gate (full suite, CI-mode check, whole-tree lint) not run: batch 54 holds the suite lock. Criterion 4's "gate exits 0 with skip count 0" is therefore not yet shown; it is for the T1 gate at batch cut.
- macOS git: UNKNOWN - verify.

Not checked: the full suite and heavy files; `npm run lint` over the whole tree (git.ts and the new test only); a worktree path with a line break (dropped in the plan, can only cause a refusal); damaged `.git/worktrees/` entries (known limit in the plan). Risk for a human: init is now refused in a no-commit linked worktree when another worktree of the same repository has a commit (measured in the plan, follows ADR-0026 "any worktree").
