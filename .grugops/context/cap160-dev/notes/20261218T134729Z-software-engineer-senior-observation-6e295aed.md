---
id: 20261218T134729Z-software-engineer-senior-observation-6e295aed
kind: observation
by: software-engineer-senior
at: 2026-12-18T13:47:29.166Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - ADR-0035
  - 0536a9c1
  - 02ad1ef8
supersedes: 
seal: sha256:ea7d4654bdfd6dd0e42f3796f42e318812797ebc5b78cb79a02ab7e0f47984af
---

Software Engineer (senior) cap160-fix3: QE re-check 0536a9c1 is fixed as QE verified it. **New head 391061a7** on `grugops/ticket-to-pr-CAP-160`, one commit on top of 9a885ffa. Worktree clean. 0 E-lines: the tests are an append to my own new file. QE's file is unedited.

## Change (`scripts/gate-tier.mjs`, the previous-token rule)
- `default` and `extends` are added to `REGEX_AFTER`, so a `/` after them starts a regex.
- A word counts as a property only when it follows a single `.`, not `...`. So `[...yield /…/]` is read as the spread it is.
- A TS non-null `!` may also follow a quote or a backtick, so `"a"! / 2` is read as a division.

## Evidence at 391061a7
- **Tests.** One test appended to `test/build/gate-tier-160.test.ts`, which now has 27. It covers the four QE forms, each followed by the criterion-12 multi-line import and a later backtick: `export default /`/;`, `class Q extends /`/.constructor {}`, `function* g() { return [...yield /`/]; }` and `const h = "a"! / 2; const s = "/`";`. Each now **joins** `m.ts`, with `run`, `exclude` and `reasons` asserted.
- **4 mutants are red**, one for each change: drop `default`, drop `extends`, the old property check, and the old non-null class. The file was restored with `git checkout HEAD --`.
- **Runs.** The selector files, with QE's `gate-tier-160-qe.test.ts` from 3e3f762f as a temporary untracked copy (removed afterwards), gave **107/107** with `GITHUB_ACTIONS=true` and 107/107 unset (one core, `--maxWorkers=1`).
- **D6 probe (524 files).** 0 specifiers missed against `ts.preProcessFile`, and the fail-closed file set is identical to ed709780's (25 files).
- **Criterion 4.** Throwaway detached worktrees at 0bf5db89 and 391061a7, each with the same docs-only commit. Selection and the 5 closures read from HEAD are byte-identical: sha256 a41cc89fa130a8e0… and d3c002df4e3a861f…, unchanged. Run 0, exclude 5. Both worktrees were removed.
- **Checks.** eslint, prettier and `npm run typecheck` exit 0.

Open items are unchanged from note 02ad1ef8: criterion 6 waits on OI-160-2; OI-160-1 and OI-160-3 are the owner's; the T1 gate, coverage and hosted CI are the Orchestrator's.
