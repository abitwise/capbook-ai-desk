---
id: 20261130T110000Z-tech-lead-decision-3d8d74f2
kind: decision
by: tech-lead
at: 2026-11-30T11:00:00.025Z
verified_by: 
confidence: high
refs:
  - CAP-097
  - ADR-0011
supersedes: 
seal: sha256:9c11d5ddee868891d24cfdc61fd024502d726940cafdc540eb08d6f05dd9939d
---

Tech Lead plan, CAP-097, subtask cap-097-tl, 2026-11-30. Base: local main 9990a2e. The plan builds on ADR-0011 gf-arch58 ("Remedy hints", "Proposal A"), Architect note fe96bb8f (context gf-arch58), BA/PM note 140310bd (context gf-plan65) and owner-decisions note 7c9aeb91, item 3 (the sign-off list, read by name).

Result: level SENIOR, adapter `grugops-software-engineer-senior`. Sum 9. Rules that fired: mapping 6 (sum 8-12), and mapping 7 (F3 = 2). Not XL, and one PR holds it. F2 = 0, so it can be dispatched. The ticket stays in `Ready for Dev`.

## What was measured (bounded; scratch tree from `git archive 9990a2e`, removed after)
- Every criterion 12 line was re-grepped at 9990a2e. The old text sits at exactly the stated line in each file (a script asserted each one). The lines have not moved since 3c2a883.
- Probe 1, proposal A alone: rule 5 changed to `codes.some((c) => c !== "OWNER_EDIT" && c !== "FILE_UNTRACKED")`. `test/core/book/adopt.test.ts` passed 20 of 20, line 141's test included, with **no edit**.
  - An end-to-end probe ran the loop on an `init` book with an out-of-band `strategy.md`:
    - doctor gave 1 `FILE_UNTRACKED`;
    - adopt with no approval gave `APPROVAL_REQUIRED` (exit 2), and the book was unchanged;
    - adopt with an approval exited 0, with `data {adopted:["strategy.md"], seq:2}`, 1 ledger entry `files [{op:write, path:strategy.md, sha256:<sha of the bytes>}]` and the item `strategy.md@sha256:<same hex>`;
    - the commit diff was exactly `.capdesk/ledger.jsonl` and `strategy.md`, the bytes were unchanged, doctor afterwards gave 0 findings, and the marker was in no output.
  - So proposal A is a one-condition change in `checkAdoptPaths`. `commitBook` stages a new path (`add -A -f`), and `readBookFile` lstats first, so a FIFO or symlink is refused without an open.
- Probe 2, every ruled text (T1-T6, R-policy) applied to src: 16 targeted test files ran (the 9 listed files, plus cap008-doctor-qe, out-of-band-read, scan, cap009-qe, ledger-adopt, stderr-lines, doctor-seam and cap009-qe-head-read). 44 tests failed, all in the listed files, plus the cap009-qe docs guard (docs not yet updated).
  - Then exactly the 14 signed-off line edits below were applied, plus the docs policy cell. Result: 16 of 16 files and 272 of 272 tests passed.
  - `doctor.test.ts:790`, `cap008-doctor-qe.test.ts:290` and `out-of-band-read.test.ts:116` (all config, T3) pass unedited, as do `adopt.test.ts:112` and `cap009-qe.test.ts:322/332`.
- `git grep` over test/ at 9990a2e for the four old texts and the old FILE_MODIFIED text finds no pin other than the listed lines, apart from the three config T3 pins above. No non-.ts fixture holds them. No test builds a hint by concatenation.

## Scores (rubric; facts behind each)
- **F1 files touched = 2.** 16 files:
  - 3 src: `src/core/book/{scan,writer,adopt}.ts`;
  - `docs/commands.md`;
  - 9 existing test files;
  - 3 new test files.
- **F2 spec completeness = 0.** Every text is verbatim in the ADR and the ticket, the files and lines are named, and the Given/When/Then cases are concrete. Feasibility was measured by the probes. The open mechanisms are picked below, with reasons.
- **F3 risk surface = 2.** Tags:
  - security: NFR-14 (0 path text, 0 file bytes, a marker in no output); a trust-boundary input becomes accepted (an untracked `strategy.md` after rule 6's no-follow, bounded, fatal-UTF-8 read);
  - test integrity: 14 existing-assertion edits plus 1 title, under the owner's by-name sign-off;
  - data writes: adopt records a new file.
- **F4 novelty = 1.** A new mix of known patterns:
  - rule 6 read (adopt.ts:178-200);
  - the docs drift guard (cap009-qe.test.ts:321-345);
  - the node:fs open spy (scan.test.ts:40-60, `notOpened`);
  - the FIFO child-run with a 10 s bound (ledger-adopt.test.ts:510-553);
  - the adopt and commit check (cap009-qe.test.ts:132-151).
- **F5 test burden = 2.** Cross-layer:
  - unit: path check and hint choice;
  - CLI end to end: doctor, the guarded write, adopt with git autocommit, the read warnings;
  - new FIFO, symlink, mode-000, 1 MiB and invalid-UTF-8 fixtures;
  - a docs guard.
- **F6 blast radius = 2.** Scan findings and their hints reach three consumer modules and every command:
  - `src/core/book/doctor.ts` (doctor), `src/core/book/writer.ts` step 2a (every registered writer, and `ledger adopt`'s path check), and the read hook in `src/cli/main.ts` (every read);
  - the `OUT_OF_BAND_PENDING` hint is on every refused write;
  - new edge: scan.ts imports a value from adopt.ts (adopt.ts imports only a type from scan.ts, so there is no runtime cycle; config.ts, read.ts, ledger.ts and input-file.ts do not import scan).
- **Sum 9 -> senior.**

## Mechanisms picked (the engineer may deviate and record why)
- **The class shape (criterion 7).** Export one function from `src/core/book/adopt.ts`, for example `adoptClass(path): "strategy" | "config" | "prices" | "mappings" | undefined`, holding the only PRICES and MAPPINGS regexes and the `strategy.md` / `CONFIG_FILE` matches.
  - Rule 3 (`=== undefined`) and rule 4 (`prices`/`mappings`) use it.
  - scan.ts uses it for T2 (`=== "strategy"`) and T3 (`=== "config"`).
  - CAP-086 and CAP-089 later extend the T2/T3 choice to `prices`/`mappings` with no second pattern.
- **The hint choice is testable.** Export from scan.ts two pure functions, `untrackedHint(file)` (it exists, unexported) and a new `modifiedHint(file)`. They are a test seam for criterion 7's pin; `src/index.ts` exports nothing, so no package surface changes.
- **Criterion 8 reads the source.** The test reads `src/core/book/scan.ts` and `src/core/book/writer.ts` and collects every double-quoted string literal. The set of literals containing `capdesk ledger adopt` must equal exactly {T2, T3, `record the edit with capdesk ledger adopt`, T6} (4).
  - Why source and not exports: only a source read catches a new unexported literal, so the "no other hint" claim is complete. It also adds no export surface beyond the two seam functions.
  - At 9990a2e, neither file has a double-quoted comment holding that phrase (writer.ts:449 uses backticks).
- **Criterion 9's docs guard** collects the scan.ts hint constants the same way (the `*_HINT` literals), plus T6 from the exported `OUT_OF_BAND_PENDING.hint`, and asserts each appears verbatim in docs/commands.md.

## Dev tasks (red first: T1 is committed failing before T2-T5)
**T1. New tests, committed red.** Record which assertions are red at base, and why. Some are guards that already hold at base (unchanged rows, `APPROVAL_REQUIRED`); say so.
- `test/core/book/cap097-adopt-untracked.test.ts` (unit). Use the hoisted `vi.mock("node:fs")` open recorder, as scan.test.ts:40-60 does.
  - Given an untracked regular UTF-8 `strategy.md` in a temp root with a `FILE_UNTRACKED` finding, when `checkAdoptPaths` runs, then `ok: true`, `changes` holds those bytes, and the items are `[{kind:"adopt", id:"strategy.md@sha256:<hex>"}]`.
  - Given exactly 1048576 bytes, and separately a BOM file: accepted. Given 1048577 bytes: `tooLarge`. Given a lone 0xFF plus a marker: `encoding`, and the marker in no error field.
  - Given a FIFO: `notRegular` with no errno suffix, the FIFO kept, and the FIFO path opened 0 times. Given a symlink to an outside regular file: `notRegular`, and the target and the link opened 0 times (`notOpened`).
  - Given a mode-000 regular untracked `strategy.md` (non-root; CAP-095's guard refuses root): `strategy.md is not a regular file that can be read (EACCES)` with the notRegular hint (criterion 6, the errno suffix). No existing test pins this suffix.
  - `adoptClass` table: `strategy.md`, `.capdesk/config.yaml`, `prices/2026-01-02.yaml`, `prices/2026-02-30.yaml` -> prices, `prices/2026-1-01.yaml` -> undefined, `imports/mappings/a.yaml` -> mappings, `imports/mappings/a/b.yaml` -> undefined, `policy.yaml` -> undefined.
  - Hint choice (criterion 7):
    - `untrackedHint`: T2 only at `strategy.md`; T1 at `policy/x.yaml`, `positions/x.yaml`, `imports/x.csv`, `reports/x.md`, `runs/x.json`, `.capdesk/x.txt`, `prices/2026-01-02.yaml` and `policy.yaml`; unchanged at `.capdesk/lock`, `.capdesk/lock.break` and `export.csv`;
    - `modifiedHint`: T3 only at `.capdesk/config.yaml`; T4 at `instruments.yaml`, `prices/2026-01-02.yaml`, `.capdesk/state.yaml`, a positions version and `strategy.md`.
  - `ADOPT_ROWS` keys equal the 12 keys of 9990a2e, in order; `ADOPT_ROWS.policy` equals `{message:"policy.yaml cannot be adopted", hint: R-policy}`.
  - Criterion 8 (count 4, set equality, source read). Criterion 10: T1-T6 and R-policy each match `^[\x20-\x7e]+$`, and none contains `/`, `.md`, `.yaml` or `.capdesk` (a book path).
- `test/cli/cap097-hints.test.ts` (CLI, in-process `run` with an `Io`, as cap009-qe.test.ts does; synthetic `init` books; hand placement).
  - Criterion 1: 6 books, one untracked regular file each. Doctor gives exactly 1 `FILE_UNTRACKED` with hint T1. `ledger adopt <path>` with an approval gives exactly 1 `NOT_ADOPTABLE` whose message and hint are literal copies of the 9990a2e row, and the book is byte-identical (`snapshot`, HEAD, commit count).
    - The prices book gives T1 and the interim row.
    - The lock.break, non-regular lock and `export.csv` hints are literal 9990a2e texts.
  - Criterion 2: `instruments.yaml`, a prices file (hand-placed via `testWrite`), `state.yaml`, a positions version: T4. A ledgered `strategy.md` replaced by a FIFO: T4, run as a child with a 10 s kill (the ledger-adopt.test.ts:510 precedent). Config edited and valid: T3. Config not regular, and config mode 000: T3.
  - Criterion 3: a deleted `instruments.yaml`, a deleted `unknowns.yaml`, and a ledgered file below a mode-0644 directory (the doctor-unsearchable precedent): T5, messages unchanged. Adopt on the deleted file gives the deletion row.
  - Criterion 4:
    - the guarded write (cap009-qe's `test write` registry) exits 2 with `data {}`, and the book is byte-identical;
    - `errors[]` equals `doctor(root).errors` filtered to blocking, byte for byte;
    - the last warning is `{code:"OUT_OF_BAND_PENDING", message:"nothing was written: changes made outside capdesk are pending", hint:T6}`;
    - `positions diff --json` on that book gives 1 warning `FILE_MODIFIED: the file differs from its ledger entry`, `file: instruments.yaml`, hint T4.
  - Criterion 6, second half: a hand-copied `policy.yaml` gives doctor T1, and adopt gives 1 `NOT_ADOPTABLE` with the policy message and R-policy. The book is byte-identical.
- `test/cli/cap097-strategy-loop.test.ts` (CLI, criterion 5). The fixture writes `strategy.md` directly, never via `editStrategy`/`testWrite` (those ledger it first). Use `git.autocommit: true`.
  - (a) Doctor: exactly 1 finding, T2.
  - (b) The write exits 2, errors hold that finding with T2, the last warning is T6, and the book is byte-identical.
  - (c) No approval: `APPROVAL_REQUIRED`, exit 2, the book byte-identical.
  - (d) With an approval:
    - exit 0, `data {seq, adopted:["strategy.md"]}`, and no `OUT_OF_BAND_PENDING` warning;
    - the ledger gains exactly 1 entry, `command:"ledger adopt"`, `files` one item with `path:"strategy.md"` and `sha256` = SHA-256 of the bytes;
    - the approval items are exactly that one;
    - `git diff --name-only <head> HEAD` is exactly the 2 paths;
    - the bytes are unchanged.
  - (e) Doctor gives 0 findings at `strategy.md`, and the write exits 0.
  - (f) A further edit gives `OWNER_EDIT`.
  - (g) A second book with the file moved out: the write exits 0.
  - (h) The marker is in 0 bytes of stdout or stderr in (a) to (d), in text mode and with --json.
  - Refusals, each in its own book, with an approval: exit 2, exactly 1 `NOT_ADOPTABLE` (`file: strategy.md`, no line or field), the book byte-identical:
    - a FIFO: the notRegular row, as a child run with a 10 s kill, the FIFO kept;
    - a symlink to an outside regular file: the notRegular row (that the target is never opened is proven in the unit file with the open spy);
    - 1048577 bytes: tooLarge;
    - 0xFF plus a marker: encoding, the marker in 0 output bytes.
  - Accepted as in (d): exactly 1048576 bytes, and a BOM file.
- `test/cli/cap097-docs.test.ts` (criterion 9):
  - each scan.ts `FILE_*` hint (collected from source) and T6 appear verbatim in docs/commands.md;
  - the T2 line names `strategy.md`, and the T3 line names `.capdesk/config.yaml`;
  - the step 2a paragraph holds T6;
  - the `ledger adopt` section says `strategy.md` is adopted when modified (`OWNER_EDIT`) or new;
  - the not-regular, too-large and encoding rows' paths cells name an untracked `strategy.md`;
  - the table has no new-strategy row (no row message beginning `strategy.md is not in the ledger`);
  - each of the 4 replaced texts (old `UNTRACKED_CORE_HINT`, old `MISSING_HINT`, old warning hint, old policy hint) has 0 hits in docs/ and src/ (read the files, or use `git grep` with a fixed string).

**T2. `src/core/book/adopt.ts`.**
- `ADOPT_ROWS.policy.hint`: `restore it from git, or move it out of the book if it is new; change the policy with capdesk policy set`. Still 12 keys.
- Export `adoptClass`, and use it in rules 3 and 4. The PRICES and MAPPINGS regexes are written once in src/core.
- Rule 5: `if (isStrategy && codes.some((c) => c !== "OWNER_EDIT" && c !== "FILE_UNTRACKED"))`. A `FILE_MODIFIED` `strategy.md` keeps the notRegular row, and an untracked one goes on to rule 6, which is unchanged.
- Update the header comment (the "Rule 5" wording) to say this.

**T3. `src/core/book/scan.ts`.**
- `MISSING_HINT` = T5, and `UNTRACKED_CORE_HINT` = T1.
- Add T2 and split FILE_MODIFIED into T3 (`.capdesk/config.yaml`, via `adoptClass`) and T4. Every `MODIFIED_HINT` use goes through `modifiedHint(file)`: 5 sites at 9990a2e, lines 190, 194, 210, 222 and 228.
- `untrackedHint`: lock, then guard, then `adoptClass(file) === "strategy"` -> T2, then blocks -> T1, else other. Export `untrackedHint` and `modifiedHint`.
- No message, code, order or blocking value changes.

**T4. `src/core/book/writer.ts:281`.** `OUT_OF_BAND_PENDING.hint` = T6. The message and code are unchanged.

**T5. `docs/commands.md`** (9990a2e lines; ASCII only; escape-source.test.ts scans this file).
- :96 the step 2a hint -> T6.
- :136 FILE_MODIFIED -> T3 at `.capdesk/config.yaml`, T4 elsewhere (a non-regular `strategy.md` included).
- :138 FILE_MISSING -> T5.
- :140 the core-managed bullet -> T1, plus a new bullet: T2 at `strategy.md`.
- :175 the policy cell -> R-policy.
- :181-183 the paths cells name an untracked `strategy.md` (for example: not-regular "`strategy.md` with `FILE_MODIFIED`, or a modified or new one that cannot be read as a regular file ..."; too-large and encoding "`strategy.md`, modified or new, ...").
- :185 "Accepted: `strategy.md` with `OWNER_EDIT` or `FILE_UNTRACKED` (modified or new), after the same rule 6 checks, and ...".
- Leave :206 as it is (it is still true).
- No prettier check runs in CI. Keep the table aligned by hand or with the repo's prettier, as earlier tickets did.

**T6. The declared existing-assertion edits** (below). Change each constant's value only, and never rename it. A rename would touch unsigned lines (for example cap009-cap082.test.ts:61/63/65 and doctor-unsearchable.test.ts:40/42).

**T7. Gates.** `npm run lint`, `npm run typecheck`, `npm run build`, `npm test` (Linux: 0 skipped, 0 todo), and `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`.

## Existing-assertion edits vs the owner's signed-off list (file:line at 9990a2e)
On the list, and edited. Probe 2 showed these 14 are exactly sufficient:
1. `test/core/book/adopt.test.ts:47`: the policy hint -> R-policy.
2. `test/cli/ledger-adopt.test.ts:85`: the policy hint -> R-policy.
3. `test/cli/out-of-band-write.test.ts:67`: the warning hint -> T6. Line 183's stderr pin interpolates `OOB.hint`, so it follows with no edit.
4. `test/core/book/rule-f.test.ts:59`: the warning hint -> T6.
5. `test/core/book/cap009-cap082.test.ts:59`: the warning hint -> T6.
6. `test/core/book/cap009-cap082.test.ts:62`: `CORE_HINT` -> T1. It is used once, at :119, for the `positions` directory.
7. `test/core/book/cap009-cap082.test.ts:64`: `MISSING_HINT` -> T5. Used at :125.
8. `test/core/book/cap009-cap082.test.ts:66`: `MODIFIED_HINT` -> T4. Used once, at :203, for positions versions only; no config use.
9. `test/cli/doctor.test.ts:582`: `instruments.yaml` FILE_MODIFIED -> T4.
10. `test/cli/cap008-doctor-qe2.test.ts:49`: `CORE_HINT` -> T1. Used at :240.
11. `test/cli/doctor-unsearchable.test.ts:41`: `MODIFIED_HINT` -> T4. Used once, at :126 (prices; CAP-086 moves it back to T3).
12. `test/cli/doctor-unsearchable.test.ts:43`: `MISSING_HINT` -> T5. Used at :152.
13. `test/cli/positions-diff.test.ts:93`: `modified()` hint -> T4. Used at :363 (a positions version) and :773 (`state.yaml`).
14. `test/cli/positions-diff.test.ts:99`: `untracked()` hint -> T1. Used at :330 (a positions copy) and :759 (`prices/2026-11-27.yaml`).

On the list, and **not** edited (no sign-off needed):
- `adopt.test.ts:112` (`toHaveLength(12)`);
- `cap009-qe.test.ts:322` and `:332` (the docs guard passes unedited with 12 rows, once T5's policy cell is in).

**`test/core/book/adopt.test.ts:141`: the owner must confirm this by name.** The finding: under proposal A, the assertions of this test (lines 142-161) **pass unedited**. Probe 1 measured it.
- Why: the test's root is an empty `tempDir()`. A `FILE_UNTRACKED` `strategy.md` now goes to rule 6, and `readBookFile` returns `missing` with no errno. That gives exactly the notRegular row the loop already expects.
- Only the title becomes false: it says rule 5 refuses an untracked `strategy.md`.
- The recommended edit is therefore **title only, line 141, with lines 142-161 byte-identical**:
  - BEFORE (9990a2e:141): `  it("rule 5: strategy.md untracked or FILE_MODIFIED is not-regular; the config untracked is core-file", () => {`
  - AFTER: `  it("rule 5: strategy.md FILE_MODIFIED is not-regular, and FILE_UNTRACKED goes on to rule 6 (absent here, so not-regular); the config untracked is core-file", () => {`
  - The asserted values do not change. No assertion is removed or loosened. The new claim (an untracked file goes to rule 6, not rule 5) is told apart by the additive unit cases in T1 (a present regular untracked file accepted; FIFO, symlink, mode 000, too large, encoding).
- This differs from both earlier descriptions:
  - gf-plan63 signed a new-content assertion of R-new at this line;
  - gf-plan65 describes the `FILE_UNTRACKED` half changing and optionally moving next to the rule 6 test.
- The ticket's split variant (take `FILE_UNTRACKED` out of the loop at line 142 and move it to a new test) would edit **line 142**, which is **not** on the signed list. It would need its own sign-off by name. Recommendation: the title-only edit, which the line-141 sign-off covers if the owner confirms the new title.

**Not on the list:** none needed. No other existing assertion changes; Probe 2 is the evidence. Any engineer edit outside the 14 lines plus line 141's title is out of plan: stop and name it for the owner's sign-off. Likely temptations, all forbidden without sign-off:
- renaming the test constants;
- splitting line 142;
- editing `adopt.test.ts:100-103` or `ledger-adopt.test.ts:87-90` (the notRegular row pins);
- editing doctor.test.ts:790, cap008-doctor-qe.test.ts:290 or out-of-band-read.test.ts:116.

## Never-cut floor
- NFR-14: every new text is fixed ASCII with no path and no file byte, and a marker in `strategy.md` appears in 0 output bytes.
- Rule 6 stays the one read of an untracked `strategy.md`: lstat first, no-follow, O_NONBLOCK, the 1048576 bound, fatal UTF-8. Doctor never opens it.
- Adopt stays gated (`APPROVAL_REQUIRED`).
- NFR-10: each refusal is exit 2 with the book byte-identical.
- No FIFO hangs: each FIFO case has a 10 s bound.
- No assertion is removed or loosened.
- Codes, exits, order and shapes are unchanged; the only newly accepted input is an untracked `strategy.md` that passes rule 6.

## Dropped
- R-new and the 13th row.
- T2 at prices or mappings (CAP-086, CAP-089).
- Any strategy schema check or `artifact submit` link.
- The ADR-0004 pointer line.
- Rewording the not-regular hint for an untracked FIFO or symlink (ruled text; Architect follow-up, gf-arch64).
- Rewording docs :206.
- Exporting every hint constant (the source read was chosen instead).
- Moving the line-141 case.

## Dependencies and overlap
- **Architect gf-arch64 (concurrent).** This plan ships the not-regular row unchanged, as the ticket and ADR-0011 proposal A rule. It does not depend on gf-arch64's hint wording. If gf-arch64 words a new hint for an untracked FIFO or symlink `strategy.md`, that is a scope change back to BA/PM:
  - reworded in place, it moves the notRegular pins `adopt.test.ts:102` and `ledger-adopt.test.ts:89`, which are **not** on the signed list;
  - added as a 13th row, it re-opens `adopt.test.ts:112` and `cap009-qe.test.ts:322/332`, which are signed for a 13-row change.

  Either way the owner signs by name before merge.
- **The owner (via the Orchestrator)** confirms adopt.test.ts:141's title-only edit by name, before merge (not before start).
- **CAP-010 rework** (plan 9f44fe04).
  - Its T3 derives each scan hint from `doctor(root)` and imports `OUT_OF_BAND_PENDING` from writer.ts, so CAP-097 forces no CAP-010 test edit, and CAP-010 forces none here.
  - The only overlap is text in docs/commands.md (CAP-010 adds a `###` policy section and code rows; CAP-097 edits :96, :136-140 and :175-185).
  - Whichever merges second re-greps test/ for literal T-hint pins before its gate.
  - R-policy names `capdesk policy set`, which CAP-010 builds; they are consistent.
- **CAP-086 and CAP-089.** Merge order only. CAP-097 exports `adoptClass`, and each class ticket flips its class in `untrackedHint`/`modifiedHint`. CAP-086 re-edits doctor-unsearchable.test.ts:41 (its :126 use) back to T3, as both tickets declare. The criterion 8 count stays 4. Neither is on main at 9990a2e.
- **CAP-099** (runIf, run-time skip guard). Its doctor.test.ts:704 hunk is far from :582. The new FIFO tests must run on Linux and macOS with no skip (mkfifo exists on both). If CAP-099 lands first, re-grep the line numbers.
- Carried `UNKNOWN - verify` (ADR-0011): whether `artifact submit --kind strategy`, the digest or ADR-0023 expects a prior strategy entry. Nothing is built; it does not block.

## Probe hygiene
- Scratch tree: `git archive 9990a2e` into the scratchpad with node_modules symlinked. No git state was changed in the main checkout.
- Each vitest run was under `timeout 300`, with `NODE_OPTIONS=--max-old-space-size=4096` and `--maxWorkers=3`, on targeted files only. No full suite was run.
- The scratch tree was removed after, and no background process was started.
