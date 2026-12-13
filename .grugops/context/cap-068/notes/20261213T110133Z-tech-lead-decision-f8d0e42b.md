---
id: 20261213T110133Z-tech-lead-decision-f8d0e42b
kind: decision
by: tech-lead
at: 2026-12-13T11:01:33.843Z
verified_by: 
confidence: high
refs:
  - CAP-068
  - EPIC-001
  - FEAT-001
  - NFR-08
  - NFR-03
  - NFR-14
  - ADR-0011
  - ADR-0012
  - ADR-0001
  - CAP-086
  - CAP-112
  - memory-bank/plans/tickets/CAP-068.md
  - 20261213T105625Z-ba-pm-decision-d0414164
  - 20261213T143000Z-orchestrator-decision-ab95e973
  - 76ea332c
  - fbfede7a
supersedes: 
seal: sha256:38c8e2cc509f6bb8bcfcce3999eb82f8eb38e4a933657d8e6d04f611adcfb4c5
---

# Tech Lead cap-068-tl: CAP-068 scored mid, sum 7, size S to M, one PR; Ready -> Ready for Dev

I planned against local main 76ea332c. The last `src/` commit is fbfede7a. I read the code with sed and grep and ran nothing: no tests, no build, no capdesk (Orchestrator stop condition, note ab95e973). This plan builds on the BA/PM DoR re-check, d0414164. There is no Architect note for CAP-068, and none is needed: the change adds one docs page, one link line and new tests, and touches no `src/` file and no contract. F2 is not 2.

## Level
**mid**, adapter `grugops-software-engineer-mid`. Sum **7**. Rule 5 (sum 4-7) fired. Rule 7 (F3 = 2 gives at least mid) also holds. Not XL; one PR.

| Factor | Score | Fact |
|---|---|---|
| F1 files touched | 1 | 5 files: `docs/privacy.md` (new), `docs/commands.md` (1 line), `test/helpers/privacy.ts` (new), `test/docs/privacy.test.ts` (new), `test/cli/cap068-removal.test.ts` (new). |
| F2 spec completeness | 1 | Every file, change and Given/When/Then is named below. One thing stays open: the criterion 4 codes are code-read expectations at fbfede7a, and the measured values win. So the exact table, and the page text that follows it, are settled only at the first measuring run. |
| F3 risk surface | 2 | Tags: PII and data loss. The page is the owner's only disclosure of what personal financial data leaves the machine and what can never be removed (Compliance C1/C5). The criterion 4 test runs a destructive git history rewrite, which must never reach this repository. |
| F4 novelty | 1 | Precedents: `test/cli/cap097-docs.test.ts` reads source constants and docs text; `test/cli/out-of-band-write.test.ts` and `test/cli/ledger-adopt.test.ts` cover step 2a refusals and adopt; `test/helpers/import-book.ts` has `importBook`, `apply`, `runIn` and `state`. New: no test in the repo runs `git filter-branch` (grep at 76ea332c). It ships with git, so there is no new dependency. |
| F5 test burden | 2 | Cross-layer. A docs-text layer, plus CLI end-to-end runs (init, instruments set, 2 imports, a git rewrite, then doctor, import, adopt and diff) on books built at test time. A shared expectation table couples the two layers. |
| F6 blast radius | 0 | No `src/` change, so there are 0 callers. `docs/commands.md` gains one intro line and no table or section change. |

## Every place the change reaches
- `docs/privacy.md`: new.
- `docs/commands.md`: one link line in the intro, within the first 20 lines.
- Docs-wide scans that read every file under `docs/`. The new page must not hold any replaced hint text:
  - `test/cli/cap097-docs.test.ts` criterion 9 (OLD_UNTRACKED_CORE_HINT, OLD_MISSING_HINT, OLD_WARNING_HINT, OLD_POLICY_HINT in `test/helpers/cap097.ts`);
  - `test/cli/cap107-chain-hint.test.ts` B5 (the old CHAIN_BROKEN hint).

  If the page quotes a hint at all, it quotes the current text from `src/core/book/scan.ts`.
- Tests that read `docs/commands.md`: `test/core/codes.test.ts` (the `## Codes` table), `test/cli/commit-check.test.ts` criterion 11, `test/cli/cap097-docs.test.ts`, `test/cli/cap107-chain-hint.test.ts` B6, `test/cli/cap107-replace-refs.test.ts`, `test/cli/cap116-docs.test.ts`, `test/cli/cap105-hints.test.ts`, `test/cli/cap010-qe3.test.ts`, `test/cli/positions-import.test.ts`, `test/cli/approval-surrogate-qe.test.ts` and `test/core/model/escape-source.test.ts`. The ones I read assert named sections or strings, and none pins the intro lines or the line count. I did not read every one in full, so one run of them confirms it (the local-run budget below).
- `vitest.config.ts`: no change. The include `test/**/*.test.ts` picks up `test/docs/`, so `test/build/orphan-tests.test.ts` passes. Neither new file spawns a heap-capped child, so neither is a heavy file (`test/build/heavy-files.test.ts`).
- `src/core/book/writer.ts`: read only. `IMMUTABLE` (line 103) is a module-private `const` of 4 regex literals: `policy/`, `positions/`, `imports/` and `runs/<run>/proposals/`.
- The CI matrix is ubuntu-latest and macos-latest. Git on both ships `git-filter-branch` (here at `/usr/lib/git-core/git-filter-branch`, git 2.53.0). R5 forbids a conditional skip, so the test must not skip when filter-branch is missing.
- npm package: no change. `docs/` is not in `files` (G4, d0414164).

## Dev tasks

### T1 `docs/privacy.md` (new)
- Start with an H1, `# Privacy`, and one intro sentence. Then exactly four `##` headings, in this order:
  - `## What reaches your model provider`
  - `## Book history is permanent`
  - `## Pushing the book`
  - `## Removing data`

  No other `## ` line, and none inside a code fence. Use `###` for any sub-heading.
- Section 1 states criterion 2 (i) to (iii), with the words `model provider` and `telemetry`.
- Section 2 states criterion 3:
  - each IMMUTABLE path pattern in words, with its directory: `policy/`, `positions/`, `imports/`, `runs/<run>/proposals/`;
  - the ledger is append-only;
  - each approved write's ledger entry holds the approval text as given (`--approval` / `--approval-file`, ADR-0012);
  - a raw import file holds one account's rows in the 9 allow-listed columns byte for byte, with the account id as typed and any `isin` or `symbol` cell text (CC-017-2);
  - every write is committed when `git.autocommit` is on;
  - a correction is a new version;
  - a hand delete does not remove a file from git history.
- Section 3 says capdesk never pushes, and a push copies every stored version, every raw import file and the ledger to the host. The book is meant for a private repository of the owner's own.
- Section 4 says capdesk has no removal command and does not support removal. Removing means a history rewrite outside capdesk, on every clone and remote; the page may add the backup refs and the reflog. Then, for case (a) V1 dropped and case (b) head dropped, it names the codes that runs (i) to (iii) gave, as measured (T3 table), each in backticks. It says in words:
  - a write refuses until the file is back;
  - `ledger adopt` cannot record the deletion;
  - no capdesk command clears the finding.
- No recovery procedure and no legal claim.
- Synthetic examples only (`ACC-1`, `ETF-WORLD`).
- Check: `npx prettier --check docs/privacy.md`.

### T2 `docs/commands.md`
Add one line in the intro, after the paragraph at line 3 and within the first 20 lines, for example: `What capdesk sends to your model provider, what it keeps for good and what removing data costs: [Privacy](privacy.md).` No table or section changes. Check: `npx prettier --check docs/commands.md`.

### T3 `test/helpers/privacy.ts` (new; registers no tests)
- Export `REMOVAL`, the criterion 4 expectation table. It has one entry per case (`a`, `b`) and per run (`doctor`, `import`, `adopt`, `diff`): `{ exit, errors: string[], warnings: string[] }`. Codes are in the order the envelope gives them.
- Add the per-run details that criterion 4 names:
  - the dropped path on doctor's `FILE_MISSING` and `UNCOMMITTED`;
  - the adopt message `a deletion cannot be adopted`;
  - the diff warning message `FILE_MISSING: a ledgered file is missing`;
  - the diff `FILE_MISSING` field: `parent` in (a), `positions` in (b).
- Seed it with the code-read values from the ticket. The first measuring run replaces any value that differs. Report each difference in the PR body and in an engineer note, and change no `src/`.
- Both T4 and T5 read this table, so the page check and the measurement cannot drift apart.

### T4 `test/cli/cap068-removal.test.ts` (new): criterion 4
- There is one `it` per case, `{ timeout: 60_000 }`. One `it` holds all four runs because `test/helpers/book.ts` removes every temp dir in `afterEach`.
- Use in-process `run()` through `runIn` from `test/helpers/import-book.ts`. That is the repo's CLI-test norm, and it calls the same entry as the `capdesk` bin. The ticket's test note says "spawns capdesk"; the engineer may spawn the built bin instead and record why. Spawned git children get `timeout: 30_000, killSignal: "SIGKILL"` (precedent `test/cli/ledger-adopt.test.ts:539`).
- **Arrange, the same for both cases:**
  - `root = importBook()`. Assert `git.autocommit` is true in the book config (the init default, `src/core/book/config.ts:42`).
  - Store V1 with `apply(root, csv(pos("ACC-1", {instrument: "ETF-WORLD"}, "10")), "ACC-1")`. Store V2 the same way with quantity `"12"`. Both are ok.
  - Take the two `positions/` paths, V1 and V2. Assert the head (`headId`) is V2's id.
- **Safety floor (never cut), before any rewrite.** Assert all of these, and fail rather than continue if one does not hold:
  - `root` is under `realpathSync(tmpdir())`;
  - `root` is not this repository's root;
  - `git -C root rev-parse --show-toplevel` equals `root`;
  - the path to drop matches `^positions/[0-9]{4,}-[0-9a-f]{16}\.yaml$`.
- **Rewrite.** Run `git -C <root> filter-branch -f --index-filter 'git rm --cached --ignore-unmatch -- <rel>' -- --all` with env `{...process.env, FILTER_BRANCH_SQUELCH_WARNING: "1"}`. Then assert:
  - `git rev-list HEAD -- <rel>` is empty. Use `HEAD`, not `--all`, because `refs/original/` still holds the old commits;
  - the file is absent from the working tree. If filter-branch leaves it, the test deletes it and the PR records that;
  - the ledger still lists `<rel>`.

  Then take `s0 = state(root)`.
- **Act and assert, per case.** Each run asserts `code`, the `errors[].code` list and the `warnings[].code` list against `REMOVAL`, plus the details from T3:
  - (i) `runIn(cwd, ["doctor", "--book", root])`.
  - (ii) A new import apply for `ACC-1` (quantity `"15"`) with `--expect-head <V2 id read from .capdesk/state.yaml>` and `--approval "approved"`. Then `state(root)` deep-equals `s0`.
  - (iii) `runIn(cwd, ["ledger", "adopt", rel, "--approval", "approved", "--book", root])`. Then `state(root)` deep-equals `s0`.
  - (iv) `runIn(cwd, ["positions", "diff", "--book", root])`.
- **Given/When/Then:**
  - **Given** a synthetic book with V1 and V2 stored through `positions import`, **when** V1 is dropped from every commit and the working tree, **then** runs (i) to (iv) give `REMOVAL.a`, and the book, the ledger and the commits are unchanged after (ii) and (iii).
  - **Given** the same book, **when** V2, the head, is dropped, **then** runs (i) to (iv) give `REMOVAL.b`, with the same no-change asserts.
- **Wall time.** Record the per-case wall time from the single-file runs below, in the PR. Do not add extra runs for it, and never assert it. Keep 60_000 unless 5 times the worst observed time exceeds it. In that case raise it, and record why (CAP-112 rule, ADR-0001 gf-arch72; these are new tests, so no owner sign-off is needed).

### T5 `test/docs/privacy.test.ts` (new): criteria 1, 2, 3 and the docs half of 4
Read the Markdown as text, with no parser dependency. A `section(heading)` helper cuts the text from the heading to the next `## `. The cases:
- **C1a. Given** `docs/privacy.md`, **when** its `## ` lines outside code fences are listed, **then** they equal the four headings in order, exactly.
- **C1b. Given** `docs/commands.md`, **when** its first 20 lines are read, **then** one of them contains `](privacy.md)`.
- **C2. Given** the section "What reaches your model provider", **then** it contains `model provider` and `telemetry`.
- **C3. Given** `src/core/book/writer.ts`:
  - **when** the text between `const IMMUTABLE = [` and the closing `];` is cut out, and each regex literal line's leading literal directory is taken (`/^policy\/` gives `policy/`; `^runs\/` gives `runs/`),
  - **then** at least 1 pattern is parsed, and the parsed count equals the number of `/^` regex lines in the cut. This guard stops a vacuous pass.
  - **And** each prefix appears in the section "Book history is permanent".
- **C4-doc. Given** `REMOVAL`, **then** for each case and for runs `doctor`, `import` and `adopt`, each code in `errors` and `warnings` appears in backticks in the section "Removing data".
- Seen red first: run before T1 exists. The file is missing, so every case is red.

## The never-cut floor
- The T4 safety guard before `filter-branch`. A rewrite must never reach this repository (data loss).
- The no-change asserts after runs (ii) and (iii) (NFR-10, refused writes write nothing).
- The non-vacuous parse guard in C3.
- The page states every statement that criteria 2, 3 and 4 name, from measured values. It makes no legal claim and recommends no recovery procedure.
- Synthetic data only, in the page and in the tests.
- No `src/` change. Every existing test passes unedited.

## Dropped (nobody asked)
- Exporting `IMMUTABLE` from `writer.ts`. It would be a `src/` change; criterion 3 allows reading the source, and `cap097-docs.test.ts` is the precedent.
- A Markdown parser dependency.
- `git filter-repo` or a hand plumbing rewrite. `filter-branch` ships with git.
- Asserting git's own clean-up (`refs/original/`, the reflog).
- A restore-and-recover test or procedure.
- A purge command.
- A test for criterion 5, which stays a review item.
- A README or docs index link (FEAT-036).
- The CC-017-1 file-name statement. It does not apply while CAP-029 is in Backlog.
- Adding `docs/` to the npm `files`.
- Pinning the IMMUTABLE count at 4.

## Existing-test edit list
**None.** BA/PM expected none, and the grep above confirms that no read test pins the intro of `docs/commands.md`. If the engineer's one run of the docs readers shows otherwise, they stop and declare the file and line for the owner's sign-off before merge (criterion 6).

## Criterion 6 red-first: a point for the Orchestrator or QE
The measurement half of criterion 4 (T4) checks shipped behaviour. It can only be red first if someone plants a wrong value, and the plan forbids that. I read criterion 6's "criterion 4 seen red first" as met by T5's C4-doc check, which stays red until T1. T4's first run is recorded as a characterization run: pass, or a measured difference. BA/PM may restate the criterion if the owner wants another reading.

## Local-run budget (the minimum under AGENTS.md)
- Every vitest run uses `taskset -c 0` and a `timeout -s KILL` bound.
- `test/docs/privacy.test.ts`: at most 3 single-file runs (1 red, then green).
- `test/cli/cap068-removal.test.ts`: at most 3 single-file runs (measure, set the table, green).
- One invocation, after T1 and T2, of the docs readers and guards: `test/core/codes.test.ts`, `test/cli/commit-check.test.ts`, `test/cli/cap097-docs.test.ts`, `test/cli/cap107-chain-hint.test.ts`, `test/cli/cap107-replace-refs.test.ts`, `test/cli/cap116-docs.test.ts`, `test/cli/cap105-hints.test.ts`, `test/cli/cap010-qe3.test.ts`, `test/build/orphan-tests.test.ts` and `test/build/no-skip.test.ts`. At most 1 re-run.
- `npm run lint`, `npm run typecheck` and `npm run build` once each. `npx prettier --check` on the 5 files.
- **Engineer full-suite runs: 0.** The section 14 gate makes 1 gate-form full run at the candidate and 0 at the base. The skip count must be N = 0 and the registry check clean. If the gate run is red, at most 1 more, then stop and report.

## Merge order
None is required.
- CAP-086 (Ready for Dev) edits other parts of `docs/commands.md` (the doctor list, the adopt section, codes cells), so the hunks are disjoint. It also changes scan hints and adopt for the prices class. If CAP-086 merges first, CAP-068 runs T4 again on the merged head before merge, and the table and the page follow the measured values.
- No Ready or Ready for Dev ticket changes `IMMUTABLE` (d0414164).

## Size
S to M. One page, one link, one helper and two test files. Criterion 4 has 2 cases with 4 runs each.

## When it starts
The owner decides when CAP-068 starts. No branch is cut. O-068-1 stays with the owner and does not block. If it is unanswered, the page states the measured facts.
