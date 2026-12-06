---
id: 20261201T063338Z-tech-lead-decision-77d1a98a
kind: decision
by: tech-lead
at: 2026-12-01T06:33:38.552Z
verified_by: 
confidence: high
refs:
  - CAP-111
  - CAP-107
  - ADR-0004
  - NFR-03
supersedes: 
seal: sha256:55b9e6a531019a0a503c65adf138b376c8cced9dcbe49427da51767a1e0e6435
---

Tech Lead plan, CAP-111, subtask cap-tl-batch2, 2026-12-01. Planned against local main = origin/main 7b4d95b (integration batch 29, owner push recorded in note d281df06), read only with `git show` / `git grep` / `git diff`. The suite was not run and no probe was run. Inputs:
- the ticket (BA/PM gf-plan80);
- the Architect ruling in ADR-0004 Consequences "(gf-arch77) Docs follow-up: one ticket" (and note 53409fe6), whose texts I compared with the ticket's: verbatim equal;
- the owner's O-1 signature, note 20261130T221015Z-orchestrator-decision-ed14462a (context `owner-decisions`, verbatim "sign").

Result: level MID, adapter `grugops-software-engineer-mid`. Sum 3. Rules fired: mapping 4 (sum 0-3 with F3 = 2 gives mid) and 7 (F3 = 2 gives at least mid). Not XL, one PR. F2 = 0, so it can be dispatched. Size XS kept. **Path A** (O-1 signed). DoR: PASS, nothing blocks.

## Measured on the base (7b4d95b)
- `git diff 40c66c7 7b4d95b -- docs/commands.md test/cli/cap107-chain-hint.test.ts` is empty, so the 40c66c7 numbers hold on the base:
  - the bullet is line 206 of `docs/commands.md`, the one line that starts with ``- **After `CHAIN_BROKEN`**``, and it matches the ticket's base text;
  - line W is line 77, the one line that starts with `A write then goes through the guarded writer`. It holds `so an ignore rule never keeps one out.` exactly once, followed by ` A failed commit is`;
  - O-1 is still line 253: ``    expect(text).toContain(`git show HEAD:${LEDGER}`);``, in describe "CAP-107 B6: the docs", it "the Recovery bullet copies the ledger out first and names the compare with git show". The file has 255 lines, and `LEDGER` and `repo` are module-level constants.
- The base bullet holds `git show HEAD:` and no `git checkout HEAD`. Line W holds no `GIT_NO_`. So T1, T2 and T3 are each red on the base.
- Docs readers: 11 test files read `docs/commands.md` (git grep). The ticket's E3 list is a subset. I checked the rest against the new texts:
  - `cap009-qe` (the adopt table), `contract-qe` and `codes.test.ts` (the Codes table) and `cap105-hints` (the `FILE_MODIFIED` line) read lines that do not change;
  - `cap105-qe` checks an old config hint that is not in the new texts;
  - `cap097-docs` `lineWith` searches backticked hint constants, and none is in the new texts;
  - `approval-surrogate-qe` only names docs in a title;
  - `cap107-replace-refs` A4 checks that the doctor section holds `git --no-replace-objects`, which still holds;
  - `escape-source` criterion 19: the new texts are ASCII.

  No existing reader goes red except line 253, the signed line.
- Open branches: only `grugops/ticket-to-pr-CAP-010` touches `docs/commands.md`. It reformats the Codes table and adds a section, with no hunk on line 77 or the bullet, so only line numbers shift. Lines are found by prefix.

## Scores
- F1 files = 0. 2 files: `docs/commands.md` and `test/cli/cap107-chain-hint.test.ts`.
- F2 spec = 0. Verbatim texts from ADR-0004, the exact signed line, and the test cases are named below.
- F3 risk = 2. Tag: test integrity (one existing merged assertion moves, owner-signed O-1). Also the owner-facing docs.
- F4 novelty = 0. Precedent: B6 in the same file (find a docs line by prefix, then `toContain`).
- F5 tests = 1. Three new `it` cases in one layer (static docs reads).
- F6 blast = 0. One docs file and one test file. No code, hint, code or exit changes.
- Sum 3, so mid.

## Dev tasks (ordered)
- T0. Base: local main at cut time; record its SHA. Branch `grugops/ticket-to-pr-CAP-111`. Re-read line 253 and both docs lines by prefix. If the bullet or line W differs from the 7b4d95b text, stop (R-111-1).
- T1 (red first, commit 1). Append ONE new top-level `describe` at the end of `test/cli/cap107-chain-hint.test.ts`, for example `describe("CAP-111: the Recovery bullet reads HEAD with replacement refs off; the write paragraph names both GIT_NO_* variables", ...)`. Inside it: `const lines = readFileSync(path.join(repo, "docs/commands.md"), "utf8").split("\n");`. Find the bullet by the prefix ``- **After `CHAIN_BROKEN`**`` and line W by the prefix `A write then goes through the guarded writer`. Assert `toHaveLength(1)` for each.
  - T1 (path A): the bullet contains `` `git --no-replace-objects checkout HEAD -- ${LEDGER}` `` and `` `git --no-replace-objects show HEAD:${LEDGER}` ``, and does not contain `"git show HEAD:"` or `"git checkout HEAD"`.
    - Given the base bullet, then it fails: no `--no-replace-objects` form, and the plain `git show HEAD:` is present.
    - Given Text R-A, then it passes. The flag sits between `git` and the subcommand, so neither plain substring occurs.
  - T2: the bullet contains `"restore it from HEAD"` and does not contain `"restore it from git"`. Given the base, it fails. Given R-A, it passes.
  - T3: line W contains `"GIT_NO_LAZY_FETCH=1"` and `"GIT_NO_REPLACE_OBJECTS=1"`. Given the base, it fails. Given sentence W, it passes.
  - Run `npm run build`, then `npx vitest run test/cli/cap107-chain-hint.test.ts` under `timeout 300`. The file's other tests spawn `dist/cli/index.js`, so the build comes first. Expect 3 failed (T1 to T3) and the rest passed, B6 included. Record the counts. Commit.
- T2 (commit 2, the owner-signed change).
  - `docs/commands.md`: replace the whole bullet line with Text R-A, byte for byte as in ADR-0004 Consequences (gf-arch77) and the ticket's Scope. In line W, insert one space plus sentence W directly after `so an ignore rule never keeps one out.`, so that ` A failed commit is` follows sentence W. No other character changes.
  - `test/cli/cap107-chain-hint.test.ts` line 253, value only: ``expect(text).toContain(`git --no-replace-objects show HEAD:${LEDGER}`);``. This goes in the same commit, because the old value fails on R-A. The commit message names O-1 and owner note ed14462a.
  - Run `npx prettier --check docs/commands.md test/cli/cap107-chain-hint.test.ts`. Each changed docs line stays one line.
  - Run the file again: all green.
- T3 (checks).
  - D1/D2: `grep -c` for each prefix is 1. The bullet equals R-A. Line W with ` ` + sentence W removed equals the base line W (a scratch `node -e` comparison under `timeout 300`; nothing committed).
  - D3: `git diff --numstat <base> -- docs/` is `2 2 docs/commands.md` and nothing else.
  - D4: `git diff <base> -- src/core/book/scan.ts` is empty, and `test/cli/cap097-docs.test.ts` is unedited and passes.
  - E1: `git diff --numstat <base> -- test/cli/cap107-chain-hint.test.ts` shows exactly 1 deleted line (253). `git diff -U0` shows that line's old and new values only, plus the appended block. Every other test file has 0 deleted lines.
  - E3: B6 lines 246 to 252, `cap107-replace-refs` A4, `cap097-docs`, `commit-check` criterion 11 and `escape-source` criterion 19 all pass unedited.
  - G1 gates: `npm run lint` (or `npx eslint . --ignore-pattern '.claude/'` with worktrees present), `npm run typecheck`, `npm run build`, `npm test`, the AGENTS.md gate-form run (N = 0, no guard line), and `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`. Also check `git diff <base> -- src scripts .github package.json vitest.config.ts` is empty.
  - The PR and the ticket name O-1 as signed by the owner (note ed14462a), with file, line, old and new values.

## Scope, dropped, floor
- Scope: the bullet (Text R-A), sentence W in line W, T1 to T3 (path A form), and line 253 (signed).
- Dropped:
  - path B (Text R-B and T1's variable form), because O-1 is signed;
  - a new test file (the appended describe sits next to B6, which it extends);
  - exact-text pins of D1/D2 in a test (the ticket makes them optional, and review checks them with `git diff`);
  - any change to `CHAIN_HINT`, the doctor hint list or the doctor sentence;
  - running any git command of the bullet in a test.
- Floor:
  - only line 253 moves among the existing test lines, with its value only;
  - the docs diff is exactly 2 lines;
  - no skip, todo, only, runIf, skipIf or retry, and no registry row;
  - ASCII only in the docs lines (escape-source criterion 19);
  - every probe runs under `timeout 300` with `node --max-old-space-size=4096`.

## Risks
- R1 (R-111-1): CAP-107 or CAP-010 changes the bullet or line W before the cut. T0 stops, and BA/PM goes back to the Architect. Today CAP-010 touches neither line.
- R2: a merge conflict with CAP-010 on `docs/commands.md`. The hunks are disjoint (Codes table and a new section versus lines 77 and 206), so a textual merge is expected to be clean. Whoever merges second re-runs D1 to D3.
- R3: if the owner withdraws O-1 before merge, the ticket's no-further-split rule applies: switch to R-B, restore line 253, and switch T1 to its (B) form.
- R4: running this file needs `dist/` (its other tests spawn the built CLI). A missing build gives unrelated reds, not a T1 to T3 result.

## Owner items
O-1 SIGNED (note ed14462a). The line is still `test/cli/cap107-chain-hint.test.ts:253` on 7b4d95b. No other owner item.

## Definition of Ready
PASS:
- CAP-107 is on origin/main 7b4d95b, and the base texts and line 253 were re-read and match;
- the path is fixed (A);
- the ADR texts are verbatim equal to the ticket's;
- nothing blocks the start.
