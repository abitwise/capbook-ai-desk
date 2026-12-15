---
id: 20261214T224521Z-tech-lead-decision-32aab537
kind: decision
by: tech-lead
at: 2026-12-14T22:45:21.644Z
verified_by: 
confidence: high
refs:
  - CAP-159
  - cap159-tl
  - ca47dd75
  - de5d10b1
  - 337497c3
  - ffd71ccf
  - fdd31d51
  - CAP-112
  - CAP-158
  - FU-158-1
  - 8c015556
  - R-112-1
  - R-159-4
  - R-159-5
  - R-159-6
  - R-159-7
  - EPIC-001
supersedes: 
seal: sha256:4c3e6237e66b29b785b2a9b9623d0a0f37066620f28d395443b43f390b537832
---

# Tech Lead (cap159-tl): CAP-159 scored and planned. Mid (grugops-software-engineer-mid), sum 6, S. Base local main 958e0718; the survey files are unchanged since a3492295. The 4 hosted logs are read, so criterion 4's numbers are known. 0 E-lines expected. Only the gate needs the suite lock.

Routing ca47dd75. I read ticket CAP-159 (b1ce79a6), BA/PM de5d10b1, my own 337497c3, ci47-fix fdd31d51 and ffd71ccf, CAP-112, the script, its 3 test files and its 2 fixtures. Planned at 2026-12-14T22:45Z. No vitest run, no push, no stash, no lock touched.

## Facts checked at local main 958e0718 (= grugops/planning)
- **Blobs equal the ticket.** Script 3fed6398, survey-parse 189f71ce, survey-join 534b8685, survey-timeouts-qe e8ab5728, hosted.log 5d82ee87, hosted-mismatch.log b08ed6a6. The script's last commit is 6fcc1d8a (CAP-112).
- **The parse model is confirmed** (script lines 57-99). It reads line by line. CASE_LINE needs a trailing ` <n>ms`, so a head line with no duration falls through and is dropped. Its middle lines are dropped too. The last line counts in `durationLines` and is pushed to `unplaced`. That adds 1 to the MISMATCH per printed case.
- **The hosted shape is resolved (R-159-1).** Raw lines are in the scratch log `mac.log`, lines 1036-1061. After the STAMP and ANSI strip:
  - Head: stamp, 6 spaces, `ESC[33mESC[2m✓ESC[22mESC[39m`, then the title's first line. No duration and no ANSI after the text.
  - Middle lines: stamp + one space + the raw text, with no ANSI. They keep their leading spaces: `  []`, `  - "base": "USD"`, and `    "quote": "EUR"` with 4 spaces.
  - Last line: stamp + ` to that date, doctor is clean` + `ESC[33m <n>ESC[2mmsESC[22mESC[39m`. After the strip it starts with 1 space.
  - Lines per case: row 1 has 2 lines, row 2 has 12, row 3 has 3 and row 4 has 9. In all 4 logs, the only untimed lines that start with an indent and a glyph and are not suite lines are these heads (14 in all).
- **Base parse on the 4 logs** (run on main's script, which is the base script). The three ci47-fix scratch logs are reused, and I fetched ubu2 fresh. Unplaced lines per log: 4, 4, 4 and 2 (14 in all). Each one ends "to that date, doctor is clean <n>ms".

| log | job | sha256 (head) | base count line | expected candidate | added ms |
|---|---|---|---|---|---|
| run 1 macOS | 151885476109 | ece5e326 | 2062 + 365 != 2431 | 2066 + 365 = 2431 | 1159, 1171, 1073, 1283 |
| run 1 Ubuntu | 151885475450 | 9c13fedb | 797 + 365 != 1166 | 801 + 365 = 1166 | 325, 315, 314, 327 |
| run 2 macOS | 152017422648 | b0c47564 | 2292 + 378 != 2674 | 2296 + 378 = 2674 | 1713, 1974, 1870, 1780 |
| run 2 Ubuntu | 152017423370 | 8ecfcdf2 | 778 + 378 != 1158 | 780 + 378 = 1158 | 312, 302 (rows 1, 4 only) |

- **Number of cases per leg (was UNKNOWN):** 4, 4, 4 and 2. On run 2 Ubuntu, rows 2 and 3 ran under 300 ms, so the reporter did not print them.
- **Rows at 2500 ms or more (was UNKNOWN):** none. The largest is 1974. So `join --threshold 2500` over all rows must give exactly the base verdict lines.
- **Join probe (scratch only, not product code).** I built the 14 rows as head text, then the middle lines, then the tail text before ` <n>ms`, joined by `\n`, with the describe path of line 206. Then I ran the base `joinRows` at threshold 0 against 958e0718. Each row gave `ok 30_000 call line 206, trailing argument`, with 0 UNJOINED and 0 AMBIGUOUS. This confirms the ticket's claim that the join needs no change.
- **A base copy in scratch cannot resolve `typescript`.** `git show <base>:scripts/survey-timeouts.mjs > <scratch>/base/survey-timeouts.mjs` alone fails with ERR_MODULE_NOT_FOUND. Adding `ln -s <worktree>/node_modules <scratch>/base/node_modules` makes it run, with the same count line on hosted.log. Verified.
- **Callers.** `parseLog` and `main` are used only by the 3 survey test files and the script's own CLI. No src, CI or package script calls them.
- **Gate tier.** `scripts/gate-tier.mjs` is not on main, so the gate is T2. Base counts are 378 files and 9530 tests (b48r1 at 39210dba, note 8c015556). `git diff 39210dba 958e0718 -- src test scripts vitest.config.ts package.json package-lock.json` is empty. The survey tests are light: none is on HEAVY_TEST_FILES. Script coverage at CAP-112 was 95.37% lines.
- **No overlap.** BA/PM's branch check at a3492295 stands, and only planning commits have landed since.

## Score (rubric, F1-F6)
- F1 = 1: 3 files, namely `scripts/survey-timeouts.mjs`, `test/scripts/survey-parse.test.ts` and one new fixture `test/fixtures/survey/hosted-multiline.log`.
- F2 = 0: the files, the change (the pending-head rules below) and the Given/When/Then cases with exact strings are all named.
- F3 = 2: test integrity. This is CAP-112's fail-closed count check (R-112-1), a timeout-audit control. Existing survey assertions must stay byte-equal (0 E-lines), and any assertion change is an owner-signed E-line.
- F4 = 1: a new mix of known patterns. It is cross-line state in `parseLog`, which the describe `stack` already does. No new dependency.
- F5 = 2: new fixtures (rubric column 2), plus new unit cases in one layer.
- F6 = 0: no signature change. The callers are 3 test files and the CLI.
- **Sum 6.** Rules 5 (4-7 gives mid) and 7 (F3 = 2 gives at least mid) fired. Level **mid**, adapter `grugops-software-engineer-mid`. Size S stands. No SPLIT_REQUIRED.

## The change (guidance; the engineer may deviate and record why)
In `parseLog`, add one piece of pending-head state, `pending = { depth, glyph, parts, line } | undefined`. Keep the order of the existing checks and keep every existing branch byte-for-byte.
1. **A FILE_LINE** clears `pending`, then runs as today.
2. **An untimed SUITE_LINE** clears `pending`, then runs as today. This is fail-closed: a later tail is then unplaced.
3. **A CASE_LINE** clears `pending`, then runs as today, so single-line rows stay identical.
4. **A new HEAD.** An untimed line that matches `HEAD_LINE = /^( {3,})([✓×↓]) (.+)$/` (same glyph set as CASE_LINE, no `❯`) sets `pending` from its indent, glyph and text. Placement is decided at the tail.
5. **A middle line.** An untimed line while `pending` is set (not a file, suite or head line) is pushed to `pending.parts` unchanged. Leading spaces are kept, and an empty line is kept.
6. **A tail.** A timed line while `pending` is set that is not a file or case line is split with `/^(.*) (\d+)ms$/`.
   - If `file !== ""`, the depth is an integer and the depth is at most `stack.length`, push one row: `title: [...parts, tail].join("\n")`, `ms` from the tail, `status` from the head glyph, and `describe: stack.slice(0, depth)`.
   - Otherwise push the tail's `where` to `unplaced`.
   - Clear `pending` in both cases.
7. **A timed line with no `pending`** behaves as today: it is unplaced.

`durationLines` is unchanged. The count check, `parseStep`, `joinRows`, `collectCalls`, `main` and the header usage text stay as they are. Optionally, add one header comment line naming the multi-line form.

## Dev tasks (TDD; engineer: mid)
- **D1 Cut and base.** Create branch `grugops/ticket-to-pr-CAP-159` and worktree `/tmp/capdesk-cap159` from local main at the cut (958e0718 now). Use per-task scratch `<S>` outside the repo, and Node 26.13.0 or later.
  - Given the cut, then the 6 blobs equal the ticket. If they differ, stop and ask the Tech Lead.
  - Restore the base with `git show <base>:scripts/survey-timeouts.mjs > <S>/base/survey-timeouts.mjs` and `ln -s /tmp/capdesk-cap159/node_modules <S>/base/node_modules`.
- **D2 Fixture.** Add `test/fixtures/survey/hosted-multiline.log` (synthetic) in the hosted form above: a stamp on every line, ANSI on file, suite, head and tail lines, and none on middle lines. Contents:
  - one light file line ending ` <n>ms`;
  - one describe;
  - inside it, in order: a single-line case; a case over 3 or more lines with at least one middle line led by 2 spaces and one led by 4 spaces (`  - source: manual` and `    close: '3.5'`); a 2-line case whose tail starts with one space; a single-line case.

  All titles are of the shape `<what>: adopt exits 0, … adds <yaml> to that date, doctor is clean`, with no real data. Then:
  - **Given** the base copy, **when** `node <S>/base/survey-timeouts.mjs parse <fixture> --leg macos` runs, **then** it exits 1 with `count check: 2 case rows + 1 file lines != 5 raw lines ending in a duration: MISMATCH`, and the only unplaced lines are the 2 tails. Record this output (criterion 1, second Given).
- **D3 Red: new cases in `test/scripts/survey-parse.test.ts`, added lines only.** Put them in a new `describe` after the last one. Run the file alone, and record which cases fail at the base.
  - N1. **Given** the fixture, **when** `main(["parse", F, "--leg", "macos"])` runs, **then** stdout has exactly 4 lines, each one JSON object. They parse to 4 rows in log order. Each multi-line `title` equals the literal string the test spells out with `\n`. `ms` is the tail's duration. `project`, `file`, `describe` and `status` equal those of a single-line case at that depth. No row comes from a middle line.
  - N2. **Given** the fixture, **then** `stderr` is exactly `count check: 4 case rows + 1 file lines = 5 raw lines ending in a duration\n`, `code` is 0 and `parseLog(...).unplaced` is `[]`.
  - N3 (criterion 2). **Given** the inline text ` ✓  light  f.test.ts (1 test) 400ms\n   ✓ top (1)\n       ✓ deep head adds a:\n  - b\n to that date 400ms\n`:
    - **then** `parseLog` has rows `[]`, files 1, durationLines 2 and unplaced `["line 5: to that date 400ms"]`;
    - and `main` on that text, written to a temp file, exits 1 with stderr containing `count check: 0 case rows + 1 file lines != 2 raw lines ending in a duration: MISMATCH`.
  - N4 (rules 1 and 2, fail-closed). **Given** a head that is followed by a suite line and then a timed tail, **then** no row is made and the tail is unplaced. **Given** a head that is followed by a timed file line, **then** the file line counts as a file, no row is made, and the check adds up.
  - N5 (rule 3). **Given** an untimed head that is directly followed by a single-line case `     ✓ next 400ms`, **then** exactly one row is made, title `next`, the same as at the base.
- **D4 Green.** Edit `parseLog` only, as above.
  - **Given** the candidate, **when** each of the 3 survey test files runs alone (`taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file>`), **then** all pass with 0 skipped. No lock is needed: these are light files.
  - Commit `feat(CAP-159): …` and `test(CAP-159): …` (2 or 3 commits).
- **D5 Hosted logs (criterion 4).**
  - Fetch the 4 jobs fresh into `<S>/logs/` with `gh api --allow-escape-sequences repos/{owner}/{repo}/actions/jobs/<id>/logs`. Compare each sha256 with the table. The fallback copies in scratch are `ci47-fix/{mac,ubu,mac2}.log` and `cap159-tl/logs/ubu2.log`. Use a fallback only if a fetch fails, and say so.
  - **When** `parse --leg <leg>` runs with the base copy and with the candidate on each log, **then**:
    - the count lines equal the table;
    - the base rows are byte-equal and in order in the candidate's stdout;
    - the added rows are 4, 4, 4 and 2, with `file` `test/cli/cap086-qe.test.ts`, the describe path of line 206, and titles that end `to that date, doctor is clean`.
  - `join <added> --src /tmp/capdesk-cap159 --threshold 0` gives `ok 30_000 call line 206, trailing argument` per row, and its totals show 0 UNJOINED and 0 AMBIGUOUS.
  - `join --threshold 2500` over all rows gives the same verdict lines as the base rows.
  - Record one case's raw lines with `cat -A`.
- **D6 Static checks (criterion 5).**
  - `git diff <base> --stat` shows only the script, survey-parse.test.ts and the new fixture.
  - `git diff -w <base> -- test/scripts/survey-parse.test.ts` has no `-` line.
  - `git diff <base> -- src test/cli vitest.config.ts package.json package-lock.json .github` is empty.
  - `npx prettier --check` on the 2 code files, `npm run lint`, `npm run typecheck` and `npm run build` each exit 0.
- **D7 Gate (T2, under the suite lock, in the Orchestrator's lock chain, about 45 min).** Use the AGENTS.md T2 form with a new, empty `<S>/fixture-cache`. Expected:
  - exit 0, 378 files and 9530 + k tests, where k is the number of new cases (5 if N1-N5 are kept as planned);
  - N = 0 with no guard line, and the registry check exits 0;
  - the coverage line for `scripts/survey-timeouts.mjs` at 80% or more (95.37 at CAP-112);
  - every field AGENTS.md lists in the record.

  If a batch merges before the cut and moves the base, use that batch's gate counts.
- **D8 Notes.** Publish an engineer decision note and an observation (D2 base output, D5 per-log record, D7 gate record). Leave nothing in the background.

Totals: 1 local full-suite run (the candidate gate), 0 at the base, and 6 or more light single-file runs with no lock. **The suite lock is needed only for D7.**

## Dropped
- Editing the cap086-qe title (out of scope, and it would be an E-line).
- Grouping lines by timestamp, and a back-scan from each unplaced line. The forward state above gives the same rows and keeps the CASE path intact.
- Changing join's per-row output format (R-159-4).
- Multi-line describe names (R-159-3).
- A middle line that ends in `<n>ms` (R-159-2).
- Flags, options and new exports.
- Fetching legs beyond the 4.
- A base full-suite run (b48r1 gives the counts).
- A local `npm test` (CAP-149).

## Floor
- Fail-closed holds. A timed line that is not a placed case's tail, or a file line, stays unplaced, and the exit code is 1.
- Single-line rows are byte-identical. The existing fixtures, survey-join and survey-timeouts-qe are byte-equal. survey-parse only gains lines. 0 E-lines.
- A hosted log stays data: no eval, no child process and no network in the script.
- The fixtures are synthetic.
- The gate runs unfiltered with N = 0.
- The lock and one-core bounds hold. No `git stash`. Nothing in the background.

## Risks (new; R-159-1 is resolved above, and R-159-2 and R-159-3 stand)
- **R-159-4 LOW.** `joinRows` prints `[...describe, title].join(" > ")` raw, so the output line of each added row spans several stdout lines (seen in the probe). The verdict line and the totals line stay intact. The join is out of scope. BA/PM may cut a follow-up if the owner wants one-line output.
- **R-159-5 LOW, resolved.** A base copy in scratch needs a `node_modules` symlink (verified above).
- **R-159-6 LOW.** An untimed glyph line that is not a case head opens a pending head. An example is a skipped case printed with no duration. If a non-case timed line follows it, such as a node warning that ends in `ms`, that line would become a row instead of an unplaced line. In the 4 logs there are 0 such lines apart from the 14 real heads. The skip guard keeps N at 0. Vitest writes a case's lines in one write, so a warning cannot split a real title. Rules 1-3 end the pending state at the next structural line.
- **R-159-7 LOW.** Once CAP-159 merges, CAP-158's criterion 6 third bullet becomes false, so its hosted check needs a clean count. This is already stated in the ticket's Dependencies, and the Orchestrator sequences it.
