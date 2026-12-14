---
id: 20261214T091654Z-tech-lead-decision-effb19b4
kind: decision
by: tech-lead
at: 2026-12-14T09:16:54.028Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - cap030-tl
  - ADR-0033
  - ADR-0002
  - ADR-0003
  - ADR-0010
  - ADR-0017
  - ADR-0007
  - ADR-0009
  - FEAT-006
  - NFR-01
  - NFR-10
  - NFR-14
  - NFR-15
  - CAP-023
  - CAP-026
  - CAP-128
  - CAP-031
  - CAP-003
  - CAP-145
  - CAP-112
  - 20261214T090619Z-orchestrator-decision-7cc899e6
  - 20261213T234455Z-ba-pm-decision-c8b99993
  - 20261214T001407Z-architect-design-decision-483796b2
  - memory-bank/plans/tickets/CAP-030.md
supersedes: 
seal: sha256:1a0cbb368e880253835be3875a3aac6cca7a10ff593d637bee720d3185f43c66
---

# Tech Lead plan: CAP-030 render computed blocks for the M0 kinds (task cap030-tl)

This plan follows routing 7cc899e6. It builds on BA/PM c8b99993 and Architect 483796b2 (ADR-0033 decisions 1 and 2). Planned on 2026-12-14 (UTC) at local main f77493e4. Its code equals batch 46's 633230d0: `git diff --stat 633230d0 main -- src test docs vitest.config.ts package.json package-lock.json tsconfig.json` is empty. The CAP-023 code was read at baa7e488. `git diff 633230d0 baa7e488` holds only CAP-023's 20 files, and QE 27fc430f adds two test files and no src.

Read:
- ADR-0002 rule 4 (canonical JSON; `mdInline` and `mdFence`) and rule 5;
- ADR-0003, ADR-0007 (the M0 command list), ADR-0010, ADR-0017 decisions 12 to 15, ADR-0033 and ADR-0009 gf-arch76;
- at baa7e488: `src/core/compute/{command,inputs,figures}.ts`, `src/core/prices/selection.ts`, `src/core/instruments/master.ts`, `src/core/book/unknowns.ts`, `src/core/model/{escape,canonical,hash}.ts`, `src/core/codes.ts`, `src/cli/main.ts` (resolve, the book gate, text output) and `src/cli/commands.ts` (`computeText`, `DEFAULT_COMMANDS`);
- the 33 test files that import `DEFAULT_COMMANDS`, `test/kit/role-files.test.ts`, `test/core/codes.test.ts`, `test/cli/compute-golden.test.ts`, `test/cli/compute-heap.test.ts`, `test/helpers/{compute-book,determinism}.ts` and `examples/book/`;
- the CAP-112 rule (CAP-112 ticket, "retained"), and the hosted timings of `out-of-band-read.test.ts` (batch-41 0ff6a3a2 and a4576085; CAP-137 table);
- the CAP-023 UAT state: QE 3c3dac0b, Security bc401e1a and c20789d1, Orchestrator 3801b52d and a4a4080a, and the UAT planner's 4a692d84.

Nothing was run.

## Result: NOT DISPATCHABLE YET (F2 = 2, D-030-1). Provisional senior, sum 11. Column stays Ready
- Provisional level **senior** (`grugops-software-engineer-senior`). Provisional sum 11. Once D-030-1 is ruled, F2 becomes 1 and the sum 10. It stays senior either way.
- Rules fired: 2 (F2 = 2, not dispatchable), 6 (a sum of 8 to 12) and 7 (F3 = 2).
- Not SPLIT_REQUIRED. Size L, about 27 files, one PR: CAP-022 merged about 30 files as one L PR, CAP-024 24, and CAP-023 20.
- Column: Ready, as routed. Ready to Ready for Dev needs both of these: D-030-1 is ruled, and CAP-023 is merged. I recommend routing D-030-1 to the Architect now, in parallel with CAP-023's UAT, so both clear together. In Design is 1/2, so it has room if the Orchestrator moves the ticket there for the pass.

## The design gap D-030-1 (blocks dispatch): how a master entry's exposure share enters the `instruments=` canonical JSON
- **The fact.** ADR-0010 makes `instruments=` the SHA-256 of the canonical JSON of the whole master entries, sorted by `id`, of the held instruments plus the policy's vehicles. Criterion 14 pins it the same way.
  - An entry's `exposures` maps hold plain YAML numbers. ADR-0002 rule 5 allows them for owner-authored configuration, and `instrumentEntry` parses them with `z.number()`.
  - In the example book they are fractions, for example `government: 0.9, financials: 0.1`.
  - `canonicalJson` (`src/core/model/canonical.ts`, `encode`) throws `CanonicalJsonError` on any number that is not a safe integer: "use a decimal string".
  - So `sha256Canonical` of the example book's held entries throws. Without a ruling, every valuation kind on any book with an exposure map ends in `INTERNAL_ERROR`. That covers criteria 1 to 5, 7, 9, 10, 14, 16, 17 and 18.
- **Why the Tech Lead does not pick.** ADR-0002 rule 4 says that non-integer numbers are serialised as decimal strings "so hashed JSON never depends on float printing". A share parsed from YAML is already binary64, so any decimal string made from it is float printing. Keeping the YAML source text needs a second parse path.
  - The form is a hashed contract that CAP-031's `verify` must rebuild byte for byte (ADR-0033 Consequences). It is structural.
- **Options for the Architect** (a recommendation, not a decision):
  - **(A)** ECMAScript `Number::toString` of the parsed share, written as a JSON string.
    - It is exact: two different binary64 values give two different strings, so any change of a parsed share moves the ref (criterion 14).
    - ECMA-262 specifies it exactly, so it is the same on every Node version (NFR-01).
    - There is a precedent: `instruments set` already writes these numbers through the yaml library's number printing.
    - Cost: rule 4's "never depends on float printing" gains one named exception. A share below 1e-6 prints in exponent form (`1e-7`), which does not match the rule 5 pattern. The ref is only hashed, never parsed back.
  - **(B)** The share's YAML source text, kept from the parse tree. It involves no float printing. But `0.5` and `0.50` hash differently, so a reformat moves the ref: a stale warning, which fails safe. It also needs a second, source-keeping parse of `instruments.yaml`, which adds NFR-15 memory.
  - **(C)** A fixed-precision string (for example 12 dp). Lossy: a change below the precision does not move the ref, against ADR-0010's "exactly the data the renderer read".
  - Recommended: (A). It is one pure mapping inside the ref builder, and `compute`'s figures are unchanged.
- **What the ruling unblocks:** T2's ref builder and criterion 14's hand-written vector. Nothing else in this plan changes with the option chosen.

## D-030-2 (confirmation in the same pass; not blocking on its own): how `render <block>` registers
- **Plan choice.** One `CommandSpec` per kind, named `render weights` … `render unknowns`. This is the shape of `run start`, `run finish` and `run status`.
  - The typed form is ADR-0007's `render <block>`, unchanged.
  - The envelope's `command` is `render <kind>`, and `data.kind` is the kind (ADR-0033 decision 1).
  - An unknown kind, or a bare `render`, gives the existing `COMMAND_UNKNOWN` through `resolve`. Its hint lists the commands.
  - `--help` lists 7 rows.
  - CAP-046 adds `render changes` with its own `--since` option, so that flag never applies to another kind.
- **The alternative.** One `render` spec with a positional kind. An unknown kind then needs a usage code, and no registered code fits (`ARGUMENT_*` is arity), so a new code needs the Architect. `out-of-band-read.test.ts` would also need an argv edit, because its READS loop passes no positional and arity fails before the scan.
- If the Architect prefers the single spec, T7, E-1 and E-2 change and a new code is added. The sum does not change.

## Scores (rubric order; on the dev plan below)
- **F1 = 2.** About 27 files.
  - 6 src:
    - `src/core/compute/command.ts`;
    - `src/core/instruments/master.ts`;
    - the new `src/core/render/blocks.ts` and `src/core/render/command.ts`;
    - `src/cli/commands.ts`;
    - `src/core/model/escape.ts`, only if this ticket starts before CAP-026.
  - 1 docs: `docs/commands.md`. 1 config: `vitest.config.ts`.
  - 8 new test files, 7 new golden files, and 2 existing tests (E-1, E-2).
- **F2 = 2 now, 1 after D-030-1.** Everything else is named below: files, changes, layouts, fixed texts and Given/When/Then. Left open after the ruling: the figures of criterion 18's breach book, which the engineer fixes against the stated constraints, and the NFR-15 peak, which is measured, not known.
- **F3 = 2.** Tags:
  - public interface: 7 new commands and the ADR-0033 decision 1 `data` contract;
  - security: NFR-14, outside text reaches agent-copied markdown only through `mdInline`;
  - test integrity: 2 E-lines under `checkpoints.test_integrity: block`;
  - money: the breach and limit lines the owner acts on;
  - NFR-15 memory.
- **F4 = 1.** A new mix of known patterns:
  - `computeText` (fixed-text lines from `ComputeData`, `limitText`);
  - `buildSelection` (`sha256Canonical` of a sorted selection);
  - `readHeldInstruments` (one master read, reduced on return);
  - `compute-golden.test.ts`, `compute-heap.test.ts` and `instruments-heap.test.ts` (`gapFree`, `bookList`);
  - the escape functions, which ADR-0002 rule 4 specifies with a normative vector.
  - The marker writer has no code precedent, but ADR-0003 fixes it as one string assembly. No new dependency.
- **F5 = 2.** Cross-layer: pure units, a core reader, the CLI through `run()`, golden files over 7 kinds, the 24-run matrix on the built bin, a heavy child process, and new fixtures.
- **F6 = 2.** Shared contracts:
  - `compute()`'s read path is refactored (one caller, `computeCommand`; behaviour unchanged);
  - `readHeldInstruments` gains an optional argument (callers: `compute` only);
  - `DEFAULT_COMMANDS` is read by 33 test files;
  - CAP-031's `verify` re-renders through these functions (ADR-0033 Consequences, decision 6);
  - `mdInline` and `mdFence` are shared with CAP-026.

## Plan choices: the layout and the fixed texts (ticket: "the markdown layout and the fixed texts are the Tech Lead plan's")
BA/PM or the Architect may overrule these. The golden files pin them.

**Every body:**
- Each line ends in LF, and the body ends with the LF before the end line (ADR-0003).
- Sections are separated by one empty line. An empty section is not written, and a table with no rows is not written.
- Every line starts with text the code wrote: `| `, `- ` or a fixed label (the ADR-0002 line rule).
- Every book string goes through `mdInline`: sleeve, account and instrument ids, sector, country and currency names, currency codes, stored decimal strings, and the unknowns fields. Computed figures (`formatWeight` and `formatAmount` strings) and counts are written as they are.
- Tables have a header row and a `| --- |` row, with no alignment colons.

**Fixed texts:**
- Exclusion line: `Excludes N unvalued holdings (see coverage).`, the last line of each of the five weight-based bodies. N is `coverage.holdings - coverage.valued`, and the line is written when N > 0.
  - Reading: the scope bullet's "when N < M" means below 100% coverage (ADR-0010). Criterion 12 has N = M = 2 and holds the line.
- No-figure line: `No weight-based figure is computed (see warnings).`. It is the first line of each of the five weight-based bodies when `data.weights` is `null`. There are then no limit lines, no breach lines and no `%` figure.
- A null limit is written `not checked`, in `compute`'s words, as `limitText` does.
- A null `drift_rel_pct` is written `none (target 0)`.
- Breaches: `Breaches: none`, or `Breaches:` followed by one `- <type>: <subject>` item per breach in `data.breaches` order.
  - The subject is the sleeve, instrument, sector or country, through `mdInline`.
  - `- cash_excess` and `- non_base_currency_max` have no subject.

**Per kind (refs `instruments`, `policy`, `positions`, `prices`, except `unknowns`):**
- `weights`:
  - a table `| Sleeve | Target | Weight |` with rows `| s | t% | w% |`;
  - then `Cash (no sleeve): w%` when `cash_no_sleeve` is not null;
  - then a table `| Instrument | Weight |`;
  - then `- No sleeve: <id>` for each id in `no_sleeve`;
  - then the exclusion line.
- `drift`:
  - `Limits: drift abs <x> pp, drift rel <y>%`, as `computeText`'s `limitText`;
  - a table `| Sleeve | Target | Weight | Drift | Drift rel |`, with the drift as `d pp`;
  - Breaches (`drift_abs`, `drift_rel`);
  - the exclusion line.
- `caps`: `Limit: position max at market <x>%`, Breaches (`cap_at_market`), the exclusion line.
- `cash-buckets`:
  - a table `| Bucket | Amount (<base>) |` with rows `Cash`, `Permanent`, `Excess` and `Shortfall`;
  - Breaches (`cash_excess`);
  - the exclusion line.
  - No limit line: ADR-0033 decision 2 (a) says the amounts are what `cash_excess` tests.
- `concentration`:
  - `Limits: sector max a%, country max b%, non-base currency max c%`;
  - for sector and for country, a table `| Sector | Share |` (or `Country`), then `Cash (no sector): s%`, `Sector coverage: c%, gaps: n`, and `- Sector gap: <id>` per id;
  - for currency, the table, then `Currency coverage: c%, gaps: n` and `- Currency gap: <id>` (no cash line, as decision 15 has none);
  - `Non-base currency: x%`;
  - Breaches (`sector_max`, `country_max`, `non_base_currency_max`);
  - the exclusion line.
  - Under the no-figure line: `Sector gaps: n` with its `- Sector gap:` items, the same for `Country` and `Currency`, then the exclusion line.
- `coverage`:
  - `Valuation coverage: valued N of M holdings (x%)`, or `Valuation coverage: valued 0 of 0 holdings` when `share_pct` is null;
  - a table `| Account | Instrument | Quantity | Cost basis | Currency | Reason |` for `unvalued.positions`;
  - a table `| Account | Currency | Amount | Reason |` for `unvalued.cash`;
  - stored strings as stored, through `mdInline`.
- `unknowns`: a table `| Id | Subject | Field | Reason | Raised in | First seen |`, in file order, or `No open unknowns.`.
  - Reading: `unknowns.yaml`'s six-key schema has no status, and the sync removes closed gaps, so every listed entry is open.
- Values only, no amounts beside shares: the ticket's "What each block shows" lists shares and weights. `cash-buckets` shows amounts.

## Dev tasks
- Branch `grugops/ticket-to-pr-CAP-030`, cut from local main **after CAP-023 merges** (see "Base and CAP-023"). Worktree outside the repo. Node 26.13.0 or later.
- Each new test is seen red at the base first: single-file runs in a throwaway `git worktree add` at the base, never `git stash`.
- A test that builds more than one book, or makes more than 3 writes, declares a literal timeout under the CAP-112 rule (10 to 60 s).
- Every vitest run is under `taskset -c 0`.

**T1 Markdown escapes (`src/core/model/escape.ts`). Only if CAP-026 has not merged them at the cut.**
- Add `mdInline(value)`: a backslash before each of `\`, `` ` ``, `&`, `<`, `[` and `|`, then `escapeValue`.
- Add `mdFence(text, info)`: `escapeDocument`, then a fence one backtick longer than the longest backtick run, at least 3 (ADR-0002 rule 4).
- `mdFence` has no CAP-030 caller. The ticket's criterion 8 asks for both. Flag it in the engineer note as unused until CAP-026.
- G/W/T, in `test/core/model/md-escape.test.ts` (new), criterion 8:
  - the 35-character vector exactly;
  - `ETF_WORLD.X-1`, `12.50`, `2026-11-27` and a `sha256:` id come back unchanged;
  - one `mdFence` case: a text holding a run of 4 backticks gets a fence of 5.
- If CAP-026 merged first, skip T1. Criterion 8 is then met by its test passing unedited.

**T2 The one master read with the ref (`src/core/instruments/master.ts`).**
- `readHeldInstruments(root, held, refIds?: ReadonlySet<string>)`. With `refIds`, it also returns `instrumentsRef`: `sha256Canonical` of `master.entries` filtered to `refIds`, sorted by `id` with `byCodeUnit`, each share written per D-030-1.
- It runs on the same `readMaster` parse, and the entries are dropped on return (NFR-15).
- Without `refIds`, the result is unchanged, so `compute` holds nothing more.
- After CAP-128, a repeated id is refused by `readMaster`. Before it, a stable sort keeps file order. CAP-128 is in Ready to Release.
- G/W/T, in `test/core/render/instruments-ref.test.ts` (new), criterion 14 at library level:
  - **Given** the example master, held = the example positions, and vehicles from a policy naming one unheld vehicle, **then** the ref equals `sha256:` plus the SHA-256 of a hand-written canonical JSON string literal of those entries in id order, with the shares in the D-030-1 form.
  - **Given** an added entry that is neither held nor a vehicle, **then** the ref is unchanged.
  - **Given** one held entry's `name` changed, and separately one share changed in its last digit, **then** the ref changes.
  - **Given** a damaged master, **then** the result equals `readInstruments`' single FILE_* fault.

**T3 The shared read (`src/core/compute/command.ts`).**
- Move the body of `compute()` into an exported `computeRead(root, asOf, withInstrumentsRef: boolean)`. It returns `{ok: true, data, warnings, instrumentsRef: string | null}`, or `{ok: false, errors, data}`.
  - The read order, the faults, the messages and `refuse`'s `data` (`data.missing`) do not change.
  - With the flag, the master step passes `refIds` = held ∪ every `policy.sleeves[].vehicles[].instrument`.
- `compute()` becomes `computeRead(root, asOf, false)` mapped to `succeed` or `fail`, as today.
- Every existing `compute` test passes unedited. That is the proof.

**T4 The block builder (`src/core/render/blocks.ts`, new, pure).**
- `BLOCK_KINDS`: the 7 kinds in ADR-0003 order.
- `bodyOf(kind, data)`: the layouts above, from `ComputeData` for the six valuation kinds and from `Unknown[]` for `unknowns`.
- `blockOf(kind, asOf, refs, body)`: returns `{block, body: sha256(body)}`.
  - The begin line is `<!-- capdesk:begin v=1 block=<kind> as-of=<asOf> <refs alphabetical as key=value> body=<hash> -->`. The end line is `<!-- capdesk:end block=<kind> -->`.
  - Refuse by throw (`INTERNAL_ERROR`) any attribute value outside `[A-Za-z0-9:._-]+`. It cannot occur: ids are `sha256:` hex and the as-of is checked. The check is the grammar's guard, not error handling.
- `kindWarnings(kind, warnings)`: ADR-0033 decision 2 (c).
  - `EXCESS_LABELS_UNAVAILABLE` stays only on `cash-buckets`.
  - `WEIGHTS_UNAVAILABLE` stays only on the five weight-based kinds.
  - `coverage` and `unknowns` keep none of `compute`'s own warnings.
  - The gate's `OUT_OF_BAND_PENDING` is added by `main.ts` before the command's own warnings, for every kind.
- G/W/T, in `test/core/render/blocks.test.ts` (new; hand-built `ComputeData`, no disk):
  - c2: for each kind, the begin line matches `^<!-- capdesk:begin v=1 block=K as-of=D (instruments=H policy=H positions=H prices=H|unknowns=H) body=H -->$`, and `body` = `sha256` of the body bytes.
  - c5: N = 0 gives no exclusion line. c4 and c11: N = 1 and N = 4 give the exact line.
  - c12, unit form: `weights: null` gives the no-figure line on all five, no `%`, no `Limit`/`Breaches` line, and the concentration gap lines kept. `share_pct: null` gives `valued 0 of 0 holdings`.
  - c18, unit form: each null limit gives `not checked`, and `drift_rel_pct: null` gives `none (target 0)`.
  - c19, unit form: `kindWarnings` over `[EXCESS_LABELS_UNAVAILABLE, WEIGHTS_UNAVAILABLE]` for each kind.
  - c9, unit form:
    - **Given** a sleeve id, an account id, a sector name and an unknowns `reason` each holding `|`, LF and U+202E,
    - **then** every table row has as many unescaped cell pipes as its header row (count the `|` not preceded by an odd backslash run);
    - and the body has one line per row and holds no raw member of `ESCAPE_SET` or C0 control other than LF.

**T5 The render command (`src/core/render/command.ts`, new).**
- `render(root, asOf, kind): CliResult`.
- For the six valuation kinds:
  - call `computeRead(root, asOf, true)`;
  - pass its refusal through unchanged, so `data` is `{}` or `data.missing`;
  - otherwise build `refs = {instruments, policy: data.inputs.policy, positions: data.inputs.positions, prices: data.inputs.prices}`, then `bodyOf`, `blockOf` and `kindWarnings`.
- For `unknowns`: `readUnknowns(root)` (its fault passes through), then `refs = {unknowns: sha256Canonical(list)}`.
- Success: `succeed("render <kind>", asOf, {kind, refs, body, block}, warnings)`, with the same keys on every exit 0 (ADR-0033 decision 1).
- No second computation and no second master read (ADR-0017 decisions 12 to 14). No lock, no write.

**T6 The CLI (`src/cli/commands.ts`).**
- `renderCommands`: one spec per `BLOCK_KINDS` entry.
  - `name: "render <kind>"`, `summary: "Render the <kind> block"`;
  - `takesAsOf: true`, `opensBook: true`, `mutates: false`, `options: {}`, `positionals: {min: 0, max: 0}`;
  - `run: (args) => render(args.book, args.asOf, kind)`;
  - `text: (r) => String(r.data.block)`.
- Spread `...renderCommands` into `DEFAULT_COMMANDS` right after `computeCommand`.
- No `refusalText`. `main.ts`'s document pass is the identity on the block, because `mdInline` left no member to escape. Criterion 17 proves `data.block` equals the text stdout.

**T7 Docs (`docs/commands.md`).**
- A `### render <block> [--as-of <d>]` section after `compute`:
  - the 7 kinds and their refs;
  - the ADR-0033 `data` keys;
  - the layouts and the fixed texts above;
  - the warnings per kind;
  - the read order and the refusals;
  - "unknown kind: `COMMAND_UNKNOWN`".
- In the Codes table, add `render` to the "Where" cells of `WEIGHTS_UNAVAILABLE`, `EXCESS_LABELS_UNAVAILABLE`, `FILE_MODIFIED` and `FILE_MISSING` where those cells list commands. `POLICY_HEAD_NONE` and `POSITIONS_HEAD_NONE` already name it.
- No code is added, so `codes.test.ts` is unaffected: its `cell(...)` checks are `toContain`.

**T8 CLI tests (through `run()`, books from `test/helpers/compute-book.ts`).**
`test/cli/render.test.ts` (new):
- c4: 1 never-priced of 4. The weights body holds exactly the line. Coverage reads `valued 3 of 4 holdings (75.00%)`, with the row as `PRICE_NEVER` and its stored quantity and cost basis.
- c5: the example book's five weight-based bodies hold no `Excludes` line.
- c6: a fresh `init` book. `render weights --json` exits 2 with errors `[POLICY_HEAD_NONE, POSITIONS_HEAD_NONE]`, `data` `{}`, and the snapshot unchanged. `render unknowns` exits 0 with `No open unknowns.`.
- c7: with no `cash` sleeve, exactly one `Cash (no sleeve): w%` line, `w` = `compute --json` `weights.cash_no_sleeve.weight_pct`. With a `cash` sleeve, no such line, and that sleeve's weight equals `compute`'s.
- c10: for each valuation kind on the example book, every figure in the body equals the `compute --json` `data` string at its mapped key, in body order, and the begin line's `policy=`, `positions=` and `prices=` equal `data.inputs`.
- c11: the six-holding book (D at `1e22` through `storeLedgered`, as CAP-022's domain cases). Coverage gives `valued 2 of 6 holdings (33.33%)` and the 4 rows with their reasons, as stored. Weights holds `Excludes 4 unvalued holdings (see coverage).`.
- c12: two funds, no prices. All five exit 0 with exactly one `WEIGHTS_UNAVAILABLE` with the message, the no-figure line, no `%`, and `Excludes 2 …`. Concentration has the gap counts and ids. Two runs are byte-equal. Coverage exits 0 with no `WEIGHTS_UNAVAILABLE` and `valued 0 of 2 holdings (0.00%)`. An empty position version gives `valued 0 of 0 holdings`.
- c17:
  - `render weights --json` `data` keys are exactly `block`, `body`, `kind`, `refs`;
  - `data.block` is byte-equal to the text stdout at the same as-of;
  - `refs` keys are exactly `instruments`, `policy`, `positions`, `prices`, and `unknowns` for `unknowns`;
  - on the c6 book, `data` holds no `block`.
- c18: a book with `drift_abs`, `cap_at_market` and `sector_max` breaches.
  - Constraints: `abs_pp` 5 with one sleeve over it, one position above `position_max_at_market`, and one exposure-mapped sector above `sector_max`.
  - Each limit string in the body is byte-equal to `compute --json` `limits.*`.
  - A policy with `drift_band.abs_pp` 1e14 (shown `null`, as `compute.test.ts` criterion 22) gives `drift abs not checked` in `drift`.
  - The share limits (`position_max_at_market`, `sector_max`, `country_max`, `non_base_currency_max`) are 0 to 1 in the policy schema, so `compute` never reports them `null`. Their `not checked` path is covered by the T4 unit only.
- Unknown kind: `render nope --json` gives exactly 1 `COMMAND_UNKNOWN`, exit 2.

`test/cli/render-faults.test.ts` (new):
- c13, each giving exactly one error and an unchanged snapshot and ledger:
  - one changed byte in the positions head file: 1 `FILE_MODIFIED`;
  - the file removed: 1 `FILE_MISSING`;
  - a damaged prices file before the as-of: 1 `FILE_MODIFIED`;
  - a damaged prices file after the as-of: exit 0;
  - a damaged `unknowns.yaml` under `render unknowns`: 1 `FILE_MODIFIED`.
- c19:
  - `excess_must_be_labelled: true`: `EXCESS_LABELS_UNAVAILABLE` is on `cash-buckets` only, across all 7;
  - a hand-edited `strategy.md`: every kind's `warnings[]` starts with the same `OUT_OF_BAND_PENDING` entries as `compute --json` on that book.
- c14, CLI half: two open unknowns give `unknowns=` = the hash of a hand-written canonical JSON literal of the list.

**T9 Golden files and NFR-01 (`test/cli/render-golden.test.ts`, new; `test/fixtures/render/<kind>.golden.md` × 7, new).**
- c1 and c3: on `exampleBook()` at `AS_OF`, each kind's text stdout, run twice, is byte-equal to its golden.
- The goldens are generated once from the built CLI and checked by hand against `example.golden.json`: every figure is the `compute` string.
- c16: `it.each(BLOCK_KINDS)` runs `assertDeterministic(process.execPath, [bin, "render", kind, "--book", root, "--as-of", AS_OF])` in text mode. It needs 24 runs per row, equal to the golden.
  - The timeout is sized by the CAP-112 rule from the measured alone time of the largest row. Expect 60_000; past 60000 it is a finding for the Tech Lead, never a higher cap.
- c9, CLI form: the hostile book (instrument `name` with `|` and LF, a sleeve id and an account id with U+202E) gives the T4 checks on all 7 kinds, and two runs byte-equal.

**T10 NFR-15 heavy child (`test/cli/render-heap.test.ts`, new; `vitest.config.ts` `HEAVY_TEST_FILES` in sorted place).**
- (a) The CAP-022 criterion 18 book: copy the builder from `compute-heap.test.ts`, which is not edited.
- (b) The largest master `instruments set` accepts (the `bookList` approach of `instruments-heap.test.ts`, written through dist `stringifyBook`), with one position row per instrument up to the positions store's bound. This is the most entries in `instruments=`.
- (c) `unknowns.yaml` at the most entries within both `VERSION_FILE_MAX_BYTES` and `PARSE_WORK_MAX`. ADR-0009 gf-arch76 measured 16776707 bytes, 91580 entries.
- Assert each bound before the run: within it, and one more entry over it.
- Children: `node --max-old-space-size=1536 dist/cli/index.js render weights --json` on (a) and (b), and `render unknowns --json` on (c).
- Pass: exit 0, not 134. Record maxRSS and wall time with `annotate`, never asserted. Never skip.
- **Headroom, once by hand, not committed:** child (b) at 1280 MiB. Record both maxRSS values in the engineer note.
- An abort at 1536 is an NFR-15 finding for the Architect, never a test edit. An abort at 1280 only is a risk for Security/NFR.
- Context: CAP-023's criterion 7 child reached maxRSS 1562 MiB at 1536 (f48355af). The `instruments=` JSON string for (b) is the new peak term, `UNKNOWN - verify`.

**T11 Existing-test edits E-1 and E-2.** One commit each: `test(CAP-030): E-n <file> (owner sign-off pending)`.

**T12 Regression, light single-file runs:**
- `test/cli/compute.test.ts`, `compute-golden.test.ts` and `compute-concentration.test.ts`;
- `test/core/compute/figures.test.ts` and `concentration.test.ts`;
- `test/core/instruments/master-held.test.ts` and `master.test.ts`;
- `test/cli/book.test.ts`, `out-of-band-read.test.ts` and `stderr-lines.test.ts`;
- `test/core/codes.test.ts`, `test/cli/main.test.ts` and `test/kit/role-files.test.ts`;
- `test/core/model/escape*.test.ts`;
- the CAP-023 QE files, if merged.

## E-lines (existing-test edits; the owner signs "CAP-030 E-1..E-2" by name before merge)
Line numbers are at baa7e488, and they are the same on main f77493e4. Re-declare any line that a merge moves.
- **E-1 `test/cli/book.test.ts`:** after :189 (`["compute", true, false],`), add 7 rows, `["render weights", true, false],` to `["render unknowns", true, false],`, in `BLOCK_KINDS` order. The registry table pins `DEFAULT_COMMANDS` exactly.
- **E-2 `test/cli/out-of-band-read.test.ts`:** raise the declared timeouts of the two READS loops, which grow from 6 to 13 read commands:
  - :207, `15_000` to `25_000` (the case at :191);
  - :216, `10_000` to `20_000` (the case at :209).
  - **Sizing (CAP-112 rule 3).** The hosted macOS maxima were taken when READS had 5 commands: :191 at 4510 ms (batch 41, attempt 2, with doctor's tail run), :209 at 3636 ms (CAP-137).
    - Per command, that is about 752 ms and 727 ms.
    - At 13 commands, that is about 10.5 s and 9.5 s.
    - Twice that, rounded up to 5000, gives 25000 and 20000. The alone term (4 × about 1.4 s) is smaller.
  - The engineer recomputes from the newest hosted survey row and their own alone runs, and records the sums. If the rule then gives another T, that T applies and the note says so.
  - Droppable by its commit. If unsigned, BA/PM records the two cases as known load flakes (CAP-112 Split rule).
- **Read, no edit needed:**
  - `book.test.ts` :201 and :217: the criterion 12 loops gain 7 fast non-book runs; `mutates` is unchanged;
  - `stderr-lines.test.ts`: no `refusalText` is added;
  - `role-files.test.ts`: `M0_COMMANDS` already holds `render`;
  - `main.test.ts`: `--help` cases use an injected registry;
  - `codes.test.ts`: no code is added;
  - every `compute` test: T3 keeps behaviour.
- Any other existing test that fails is a stop and a report, not an edit.

## Local runs (case A)
- **Suite-lock runs: 4, all at the candidate.**
  1. `test/cli/render-heap.test.ts` alone, after `npm run build`. It is heavy.
  2. The 1280 MiB headroom child (T10, by hand). It is a heavy child, so it holds the lock.
  3. The gate form (AGENTS.md "Gate test run", with the skip count and the registry check).
  4. `npm test -- --maxWorkers=1`.
- After a red full run, fix it, run the failing files single-file, then at most one more gate pair (6 runs in all). Past that, stop and report to the Tech Lead.
- **Base: 0 runs**, provided that the cut equals a gated integration batch (the batch that merges CAP-023). The Orchestrator confirms at the cut.
- `compute-heap.test.ts` and `compute-concentration-heap.test.ts` are not run alone: T3 adds no memory to `compute` (no `refIds`), and the gate runs them.
- Lock rules as AGENTS.md: `mkdir` of `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock`, an owner file, and an EXIT trap. If it is taken, stop and report, with no wait loop. Every vitest run is under `taskset -c 0`, and full runs have the 5400 s kill bound.
- Lint, typecheck and prettier run once at the end. `npm run build` runs before T9's matrix and T10, and once at the end.
- **Case B (no local runs allowed):** criteria 15 and 16 and the gate cannot be shown, so do not dispatch.

## Base and CAP-023 (dependency)
- **Base branch rule.** Cut `grugops/ticket-to-pr-CAP-030` from local main only after CAP-023 is merged there, and after D-030-1 is ruled. Record the cut sha.
  - The engineer runs `git diff --stat baa7e488 <cut> -- src/core/compute src/core/instruments src/core/model/escape.ts src/cli/commands.ts test/cli/book.test.ts test/cli/out-of-band-read.test.ts`.
  - Every path that shows a change is re-read against this plan. E-1 and E-2 are re-declared if their lines moved.
- **CAP-023's state now.** It is In UAT at QE 27fc430f, product baa7e488. Pending: the owner's answer, the "CAP-023 E-1..E-5" sign-off, and the R-023-1 probe under the lock (3801b52d).
- **What changes here if CAP-023 changes before merge:**
  - **A renamed or reshaped `ComputeData` key** (`concentration.{sector,country}.{names[],cash,coverage_pct}`, `currency.{names,coverage_pct}`, `non_base_pct`, `exposure_gaps.*`, `limits.{sector,country,non_base_currency}_max_pct`, the breach types and their `sector`/`country` fields): T4's concentration layout and c10/c18 re-map by key. The text and the goldens follow. The score does not change.
  - **`readHeldInstruments` changed or replaced** (for example after an R-023-1 NFR-15 finding that cuts the maps): T2 moves to whatever function `compute` then uses for its one master read. The `refIds` rule is unchanged.
  - **The `WEIGHTS_UNAVAILABLE` rule for `concentration` changed** (for example `concentration` non-null when V > 0 but a share is out of range): T4's no-figure condition follows `compute`'s nulls. The no-figure line is written exactly when `data.weights` is null today. If the two can differ, it is written per null field, and the plan is re-checked.
  - **CAP-023 held or dropped:** `concentration`, and criteria 3, 9, 10 and 16 for it, cannot be built. BA/PM's named fallback split applies: the other 6 kinds now, `concentration` later.
- **CAP-026** (In Design): either order. T1 is done by whichever starts first.
  - Its plan also adds `context` to `DEFAULT_COMMANDS` and a row to the `book.test.ts` table (its E-2). That is a semantic overlap: whichever merges second re-declares its rows against the other's table.
  - CAP-026 adds no read to READS, because its `mutates` is a predicate, so E-2's sizing holds.
- **CAP-128** (Ready to Release): `readMaster` refuses a repeated id. CAP-030 relies on it for a single entry per id in `instruments=`. If CAP-030 is cut before CAP-128 merges, the stable sort keeps file order. That is a known pre-CAP-128 state, not a pick rule.
- **CAP-003** (related): if the marker format changes, `v` is bumped and the 7 goldens are regenerated (ADR-0003 Rollback).
- **CAP-031** (Backlog): it reuses `computeRead`, `bodyOf`, `blockOf` and the T2 ref, once per render key (ADR-0033 decision 6). The seam that counts reads is `computeRead`.

## Overlap with in-flight branches (read against main f77493e4)
- **CAP-023** (`commands.ts` `computeText`, `master.ts`, `compute/*`, `docs/commands.md`, `vitest.config.ts`): this ticket's base. It merges first.
- **CAP-145** (Ready for Dev): `src/cli/commands.ts` (:833 and :852, `runStartCommand`), `codes.ts`, `codes.test.ts` and docs. A textual overlap only: separate hunks, and no `book.test.ts` change.
- **CAP-128**, **CAP-086** and **CAP-091**: `docs/commands.md`, textual. CAP-128's `master.ts` hunk sits in `readMaster`, not in `readHeldInstruments`.
- No in-flight branch touches `out-of-band-read.test.ts`, `book.test.ts` or `escape.ts`.

## Dropped (named, nobody asked)
- Amounts beside the weights and shares, and the breaching figure beside each breach item.
- A `render` refusal text renderer.
- A single `render` spec with a new code (D-030-2 alternative).
- A cap on body lines or names.
- `render changes`, `stale` and `inbox` (CAP-046).
- Verify, and the per-key grouping (CAP-031).
- Exports in `src/index.ts`.
- The `instruments=` ref in `compute`'s `inputs` (ADR-0017 decision 12).
- A second `instruments.yaml` read.
- Editing `compute-heap.test.ts` or `compute-book.ts`.
- A concentration heavy shape with a P4-sized held map. It is R-023-1's probe. If Security/NFR wants it for `render`, it is a follow-up, not this scope.

## Floor (never cut)
- Every figure is `compute`'s string from `compute`'s code, with one read path and one master read.
- Outside text enters a body only through `mdInline`, and no value starts a line (NFR-14).
- A refusal changes 0 book bytes, and the first fault is the sole error (NFR-10).
- The begin line follows the ADR-0003 grammar, and `body` is the hash of the exact body bytes.
- `data.block` equals the text stdout. Every exit 0 has the same key set.
- No block shows a figure `compute` did not report, and under `WEIGHTS_UNAVAILABLE` no `%` figure appears.
- NFR-15: the heavy child is never skipped, and an abort is a finding, not a test edit.
- Every existing test is unedited except E-1 and E-2.
