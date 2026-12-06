---
id: 20261206T101937Z-tech-lead-decision-4b30db7f
kind: decision
by: tech-lead
at: 2026-12-06T10:19:37.648Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - FEAT-004
  - FR-04
  - ADR-0002
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - ADR-0017
  - ADR-0026
  - ADR-0027
  - NFR-01
  - NFR-10
  - NFR-15
  - 20261206T101933Z-tech-lead-observation-fb7e5b60
  - 20261206T075308Z-system-analyst-observation-cea16935
  - 20261206T075311Z-system-analyst-observation-e626cf85
  - 20261206T075314Z-system-analyst-observation-9c06eeba
  - 20261206T080253Z-architect-design-decision-fb7e9d14
  - 20261206T080253Z-architect-design-decision-e7b1991a
  - 20261206T080256Z-architect-design-observation-9fdb117a
  - 20261206T081024Z-ba-pm-decision-968f27e4
  - 20261206T081027Z-ba-pm-decision-de87b74c
  - 20261206T100756Z-orchestrator-decision-2d8e0e50
supersedes: 
seal: sha256:a5d3a94131f6df6c380f507a58e0c3357b45ae856d74fec9376ef20123940a54
---

Tech Lead, subtask cap-022-tl, 2026-12-06. CAP-022 plan (note 1 of 2): score, level, scope reach, settled items and dev tasks. Planned against main 43bc461 (a detached scratch worktree, discarded) on the SA notes cea16935, e626cf85, 9c06eeba, the Architect rulings fb7e9d14, e7b1991a, 9fdb117a (ADR-0017 d11-d14), BA/PM 968f27e4, de87b74c and the owner decision 2d8e0e50. The measurements behind SA-Q80, the d14 wall time and the edit-set spike are in note 2 of 2.

VERDICT: not XL, one PR, no SPLIT_REQUIRED. The recorded split (buckets, excess breach and warning, cap at market) is not taken. Those parts add about one function each to the same pure module and share its fixtures, so splitting them would mean two PRs editing one file. The file plan is about 30 files. Precedent for one PR: CAP-010 merged 32 files (2f28161) and CAP-011 21 (df8f6f1).

LEVEL: senior, adapter grugops-software-engineer-senior. Sum 10.
- F1 = 2. About 30 files (list below): 9 src, docs/commands.md, 12 test files, 2 helpers, about 5 golden fixtures, vitest.config.ts.
- F2 = 1. Every design item is ruled (d11-d14, SA-Q69/74/78/79), and this plan names the files, the changes and the cases. Still open: the split of the pure module into functions, and two measure-only items (criterion 18 maxRSS and wall time). Neither is an approach question.
- F3 = 2. Money: the figures and breaches the owner acts on. Public interface: a new command, its --json contract consumed by CAP-023/027/028/030/031, and one new code. Test integrity: five existing-test edit sets, three still unsigned (below).
- F4 = 1. Known patterns in a new mix. Read command: src/core/positions/commands.ts (positions diff). Reader: src/core/prices/file.ts. Hash: sha256Canonical (src/core/model/hash.ts). Golden: test/cli/policy-golden.test.ts and positions-diff-golden.test.ts. Heavy child: test/cli/prices-heap.test.ts. New: the valuation arithmetic, and the first command with takesAsOf: true.
- F5 = 2. Core unit, in-process CLI, child-process determinism matrix, heavy child, new golden fixtures and a property test.
- F6 = 2. Shared contracts: the d12 data and the d13 selection builder (5 downstream tickets), the code registry and docs table, and the EXCESS_LABELS_UNAVAILABLE message shared with policy validate and policy set.
- Rules fired: 6 (8-12 gives senior) and 7 (F3 = 2). Size L holds.

SETTLED HERE (routed to the Tech Lead)
- SA-Q75. "None of its stored figures is 0" is decided on the stored strings, never on Number(). num.ts gains isZeroDecimal(s), the ZERO pattern /^-?0(\.0+)?$/ already in src/core/prices/file.ts:22. A row is an underflow when its value === 0 and no stored figure of the row (quantity, close, rate; or amount, rate) is isZeroDecimal. A base-currency row has no stored rate. Case: a base-currency cash row "0." + 399 zeros + "1" (Number gives 0) is FIGURE_OUT_OF_RANGE, not 0.00. A cash row "0" is valued at 0.00.
- SA-Q76. Agreed and already criterion 28 (d12: drift_rel_pct null). For target 0 no relative drift is computed, domain-checked, toBasisPoints'd or judged; the absolute band still applies. Extra unit case: a target-0 sleeve holding 5% of V with a 5-point band gives drift_pp "5.00", drift_rel_pct null and no breach. At 5.01% it gives exactly 1 drift_abs breach, and still no WEIGHTS_UNAVAILABLE.
- SA-Q77. Agreed (d12 no_sleeve). Each held instrument with no entry in instruments.yaml, or with a sleeve the policy lacks, counts in V, is in weights.positions, is listed in no_sleeve when valued, and is in no sleeve weight. An unvalued one is only in unvalued. Never INTERNAL_ERROR. CLI case: instruments.yaml hand-edited (a) to drop a held instrument and (b) to set its sleeve to "ghost". Each gives exit 0, the instrument in no_sleeve, OUT_OF_BAND_PENDING for instruments.yaml, V unchanged and sleeve weights summing to 1 minus its weight. A missing instruments.yaml file stays the reader's FILE_MISSING (exit 2, the first fault in the d14 read order).
- SA-Q80. Measured; no timeout edit is needed. At 24 runs the worst matrix test stays under 21 s against its 60 s or 120 s timeout here, and is projected at about 18 s against 120 s on macOS CI (note 2). Proof stays UNKNOWN - verify until the CAP-022 branch runs on macOS CI. Fallback, only if a macOS leg times out: raise that one describe/it timeout to 120_000. That would be a new declared edit needing the owner's name. The measurement also found three more pinned lines in helper.test.ts outside the 2026-11-30 sign-off (below).

NAMED BY THE TECH LEAD (delegated by d12, d13 and the test notes)
- Conversion function: toNumber(s: string): number in src/core/model/num.ts, Number(s), the one conversion point of a stored figure. Also isZeroDecimal, toBasisPoints(x) = Number(formatWeight(x).replace(".", "")), and ROW_BOUND = 1e13 and SHARE_BOUND = 1e9 exported beside LIMIT.
- Product order: holding value = (toNumber(quantity) * toNumber(close)) * toNumber(rate); cash = toNumber(amount) * toNumber(rate). A row in the base currency is not multiplied by anything (no 1).
- Civil days: civilDays(from, to) in src/core/model/date.ts, integer days-from-civil arithmetic with no Date (ADR-0002). age = civilDays(date, asOf).
- Selection builder module: src/core/prices/selection.ts. buildSelection({base, held, cashCurrencies, latestCloses, latestRates}) returns {selection, id}, with id = sha256Canonical(selection). It is pure, and it is the only builder that CAP-027/028/030/031 call.
- Reading: src/core/prices/file.ts gains listPriceDates(root, asOf) and readLatestPrices(root, dates, held, base).
  - listPriceDates lists prices/ once with listDir. A missing, linked or non-directory prices/ gives []. "unreadable" gives FILE_MODIFIED file prices, `the directory cannot be listed (<ERRNO>)` (the candidates() precedent, versions.ts:193). It keeps <real date>.yaml at or before the as-of, ascending.
  - readLatestPrices reads each file through readPricesFile. The first fault returns. It keeps only the latest close per held instrument and the latest rate per pair with quote === base, so at most 17575 rates.
- Pure figures: src/core/compute/figures.ts. Handler: src/core/compute/command.ts, exporting COMPUTE_COMMAND = "compute".
- Where each parsed document is dropped (NFR-15):
  - the policy: readStoredPolicy returns Policy; the version bytes go out of scope.
  - the positions: parseVersion returns PositionVersion; the bytes are dropped, as in the loadKeyed precedent.
  - instruments.yaml: readInstruments, then reduced at once to a Map of held id to sleeve; the full list is dropped before the prices listing.
  - each prices file: the parse is folded into the two maps and dropped before the next read.
- CommandSpec: name "compute", summary "Show weights, drift, cash buckets and the cap at market", takesAsOf true, opensBook true, mutates false, options {}, positionals {min 0, max 0}, not gated. Registered after pricesSetCommand.
- --json data: d12 exactly. limits values are formatWeight(abs_pp / 100), formatWeight(rel_pct / 100) and formatWeight(position_max_at_market). Each is null when its limit side is 1e9 or more. target_pct, weight_pct, drift_pp and share_pct come from formatWeight; drift_rel_pct = formatWeight((w - t) / t); amounts come from formatAmount. On exit 2, data is {} or only the reader's data.missing.
- Text mode: one line per item in data order. Each starts with fixed text. Sleeve and account ids use quoteValue; other book text uses escapeValue. Stored strings are printed as stored.
  - `policy: <id>`
  - `positions: <id>`
  - `prices: <id>`
  - `base currency: <c>`
  - per close: `close: <instrument>, date: <d>, close: <s>, currency: <c>, age: <n>, stale: yes|no`
  - per rate: `rate: <base>/<quote>, date: <d>, rate: <s>, age: <n>, stale: yes|no`
  - `value: <V> <base>`
  - `coverage: valued N of M holdings (x.xx%)`; with M = 0, `coverage: valued 0 of 0 holdings`
  - per unvalued position: `unvalued position: account: "<a>", instrument: <i>, quantity: <q>, cost basis: <cb>, currency: <c>, reason: <R>`
  - per unvalued cash row: `unvalued cash: account: "<a>", currency: <c>, amount: <s>, reason: <R>`
  - per gap: `no sleeve: <instrument>`
  - `limits: drift abs <x> pp, drift rel <y>%, position max at market <z>%`
  - per position: `position: <instrument>, value: <v>, weight: <w>%`
  - per sleeve: `sleeve: "<id>", target: <t>%, value: <v>, weight: <w>%, drift: <d> pp, drift rel: <r>%`
  - `Cash (no sleeve): value: <v>, weight: <w>%`, whenever cash_no_sleeve is not null
  - `cash buckets: cash <c>, permanent <p>, excess <e>, shortfall <s>`
  - per breach: `breach: <type>`, then `, sleeve: "<id>"` or `, instrument: <i>` when set
  - `breaches: none` when [] and weights are present
- Fixed texts:
  - a null limit side: `not checked`, for example `limits: drift abs not checked, ...`;
  - a null relative drift: `drift rel: none (target 0)`;
  - weights null under WEIGHTS_UNAVAILABLE: one line `weights: not computed (see warnings)`, in place of the position, sleeve and Cash (no sleeve) lines;
  - cash_buckets null: `cash buckets: not computed (see warnings)`;
  - no breach line under WEIGHTS_UNAVAILABLE.
- Read-fault order: d14 as written (state, policy version, positions version, instruments.yaml, the prices listing, the prices files by date); the first fault is the sole error. Warning order: the gate's OUT_OF_BAND_PENDING, then EXCESS_LABELS_UNAVAILABLE, then WEIGHTS_UNAVAILABLE.

SCOPE REACH (every place the change touches)
- Callers and exports: src/cli/commands.ts DEFAULT_COMMANDS (+1, so --help lists compute; any help golden that lists commands must be checked at the build base). There is no src/index.ts export change. excessWarnings callers are policy validate, policy set and the new compute; one message for all three (owner 2d8e0e50).
- Docs: docs/commands.md gets:
  - a `### compute [--as-of <d>]` section: the data keys, the text lines, both WEIGHTS_UNAVAILABLE messages and the prices/ folder fault;
  - a Codes row for WEIGHTS_UNAVAILABLE (warning, none, `compute`, ADR-0017);
  - `compute` added to the EXCESS_LABELS_UNAVAILABLE row's Commands cell (docs/commands.md:294 at 43bc461);
  - `compute` covered by the FILE_MODIFIED/FILE_MISSING rows' "every command that reads a head or a stored version" (no edit), plus `prices` for the listing fault if the cell names files.
- Config: vitest.config.ts HEAVY_TEST_FILES gains "test/cli/compute-heap.test.ts". test/build/heavy-files.test.ts requires that entry; it is an addition, as in CAP-011 eb69f78 and CAP-021, and needs no owner sign-off.
- Fixtures: test/fixtures/compute/ (new) holds the golden .json/.txt files. The criterion 17-19 big texts are built at test time and never committed.
- Downstream (no edit here): CAP-023 extends data; CAP-027/028/030/031 call buildSelection.

DROPPED OPTIONS (nobody asked)
- A prices index or cache (out of scope, d14).
- Inverse or crossed rates.
- Account staleness or ages.
- A floor breach or warning.
- The exclusion line in compute's output.
- An as-of refusal or warning.
- Partial weights.
- A per-row cap.
- A `--sleeve` or other filter flag.
- Exporting compute from src/index.ts.
- Changing prices/file.ts ZERO to import from num.ts. It is left as it is to keep the CAP-021 file stable; the duplicate is one regex.
- Raising any existing timeout.

NEVER-CUT FLOOR
- Fail closed on every read: the first fault is the sole error, also for a superseded damaged file, with exit 2 and 0 changed bytes (NFR-10).
- No INTERNAL_ERROR on any writer-accepted book: the row bound, the share domain and the limit side (criteria 19-23).
- No figure in exponent form.
- Stored strings echoed byte for byte.
- One parse peak at a time under a 1536 MiB heap (criterion 18).
- Byte-identical output across the 24-run matrix (criteria 1 and 13).
- No write and no lock (--profile readonly allowed).
- Unvalued rows never valued at cost or 0.

DEV TASKS (branch grugops/ticket-to-pr-CAP-022 from main 43bc461; red first; each red commit adds failing tests, then green)
T1 Number and date primitives.
- src/core/model/num.ts: toNumber, isZeroDecimal, toBasisPoints, ROW_BOUND, SHARE_BOUND.
- src/core/model/date.ts: civilDays.
- Tests, in test/core/model/num.test.ts and date.test.ts (new cases only):
  - Given "1.000000000000000111022302462515654042363166809082031251", toNumber is 1 + 2^-52 (criterion 24).
  - toBasisPoints rows (each checked on main's formatWeight, Node v26.12.1): 0.65 to 6500; 0.05 to 500; -0.0125 to -125; 0.650049 to 6500; 0.123456 to 1235; 0.12352 to 1235; (0.12502 - 0.10) / 0.10 to 2502; (0.0375 - 0.05) / 0.05 to -2500; 0.1999 - 0.25 to -501; 0.65 - 0.60 to 500; 0.04999999999999999 to 500. Plus the ADR-0002 rule 5 vector rows as written there.
  - isZeroDecimal is true for "0", "-0", "0.00" and "-0.0", and false for "0.01" and "0." + 399 zeros + "1".
  - civilDays: (d, d) gives 0; 2026-02-28 to 2026-03-01 gives 1; 2024-02-28 to 2024-03-01 gives 2; 2025-12-31 to 2026-01-01 gives 1; 2000-01-01 to 2400-01-01 gives 146097.
T2 Registry and message.
- src/core/codes.ts: WEIGHTS_UNAVAILABLE {warning, null}, after PRICE_CONFLICT.
- src/core/policy/check.ts:214: the d11 message.
- docs/commands.md: the Codes row and the EXCESS row cell.
- New it in test/core/codes.test.ts: CODES.WEIGHTS_UNAVAILABLE is {kind warning, exit null}, documented once for `compute`.
- Declared edits: E-1 (codes.test.ts) and the signed check.test.ts:401.
- CLI case: policy validate and policy set with true carry the new message byte for byte (criterion 26).
T3 Prices listing, fold and selection.
- src/core/prices/file.ts: listPriceDates and readLatestPrices.
- src/core/prices/selection.ts (new): buildSelection.
- Tests in test/core/prices/file.test.ts (new cases):
  - stray names (2026-02-30.yaml, notes.txt, 2026-01-05.YAML) and later dates are not read;
  - prices/ missing, a symlink or a file gives [];
  - prices/ at chmod 000 gives exactly 1 FILE_MODIFIED, file prices, `the directory cannot be listed (EACCES)`;
  - a date-named directory gives the not-regular message;
  - two damaged files give only the earlier one;
  - a superseded damaged file is still the fault (criterion 17, fail closed);
  - the kept-state bound: 3 files with the same pair keep 1 rate.
- Tests in test/core/prices/selection.test.ts (new):
  - criterion 29: the id equals sha256 of a canonical JSON written by hand in the test;
  - an unneeded GBP/EUR rate leaves the id unchanged;
  - the inverse EUR/USD alone gives no fx entry (criterion 14);
  - a held unpriced instrument has no entry;
  - a close later than the as-of is never passed in;
  - a fast-check property: any permutation of held, cashCurrencies and map insertion order gives the same id.
T4 Pure figures (src/core/compute/figures.ts, new). Unit tests in test/core/compute/figures.test.ts (new):
- the criterion 10 rows on the breach functions;
- criteria 3, 4, 5, 8, 9, 19, 20, 21, 22, 23, 25, 28 and 31 at the figure level;
- criterion 11 coverage, with 199999 of 200000 rows given as plain inputs, giving "100.00%" and 1 unvalued row;
- SA-Q75, SA-Q76 and SA-Q77, as above.
- Plus:
  - one instrument in two accounts, one row FIGURE_OUT_OF_RANGE (quantity "10000000000000000", a close "10.00"): the other row is valued, the position sums only the valued row, and M counts both;
  - a close at as-of minus 10 with a rate at as-of minus 5 is valued, with ages 10 and 5;
  - stale_price_days 0: age 0 is not stale, age 1 is;
  - a negative cash row is valued and lowers V;
  - a sleeve "Cash" is not the `cash` sleeve, so cash goes to cash_no_sleeve;
  - V = 1e-7 ("0.0000001" cash alone) shows value "0.00" and still reports weights;
  - a fresh book with base cash and no prices: all PRICE_NEVER, sleeve weights 0, drift_abs breaches on each sleeve whose target is above its band;
  - the excess breach at "0.00" (none) and "0.01" (1), on floor 0.29;
  - an input-shuffle property test (fast-check): permuting positions, cash and sleeves gives byte-identical canonicalJson(data).
T5 Command and CLI.
- src/core/compute/command.ts (new): heads, reads, drops, warnings, data.
- src/cli/commands.ts: computeCommand and the text renderer.
- docs/commands.md: the compute section.
- Tests in test/cli/compute.test.ts (new):
  - criteria 6, 7 (each refusal in its own case with an NFR-10 snapshot compare), 14, 15, 16, 17, 20, 21, 22, 23, 24, 26, 27, 30, 31 and 32;
  - the SA-Q77 hand edits;
  - read order: a damaged policy version plus a damaged prices file give only the policy FILE_MODIFIED;
  - usage: a positional is refused; --approval x gives APPROVAL_NOT_APPLICABLE; --as-of 2026-02-30 gives AS_OF_INVALID;
  - text mode:
    - a null limit shows `not checked`;
    - a target-0 sleeve shows `drift rel: none (target 0)`;
    - under WEIGHTS_UNAVAILABLE, `weights: not computed (see warnings)` and no breach line;
    - no line matches /\de[+-]?\d/;
    - sleeve and account ids are quoted;
  - neither output contains "Excludes" (criterion 4).
T6 Example book, golden files and the matrix.
- test/helpers/compute-book.ts (new):
  - makeBook;
  - instruments set from examples/book/instruments.yaml;
  - policy set from kit/presets/passive-core/policy.yaml, with the approval helper;
  - prices set from examples/book/prices-2026-11-27.yaml;
  - storeLedgered with the CSV rows and ids mapped by hand (SA note e626cf85).
- test/fixtures/compute/: example.golden.json and .txt, cash-sleeve.golden.json (criterion 8 book) and no-cash-sleeve.golden.json (criterion 9 book).
- test/cli/compute-golden.test.ts (new):
  - criteria 2 and 12, the README figures to 4 dp, exactly 1 drift_rel breach on equity-em;
  - criterion 11's three breach-type fixtures, at the limit and 1 bp above;
  - criterion 1 through assertDeterministic, JSON and text with --as-of 2026-11-27, it-timeout 120_000.
- test/helpers/determinism.ts: LOCALES gains sv_SE.UTF-8 and tr_TR.UTF-8 after de_DE.UTF-8, and the :16 doc comment reads 24 (criterion 13).
- Declared edits: E-2 and E-3 below, plus the signed helper.test.ts lines.
- The golden carries the storeLedgered head id. CAP-043's setup-built book will need its own golden (SA e626cf85); accepted.
T7 Heavy child.
- test/cli/compute-heap.test.ts (new), on HEAVY_TEST_FILES.
- Criterion 18 shapes:
  - the positions head is cash-only, all in the base currency, at the largest row count the store accepts (the builder of test/cli/positions-diff-heap.test.ts), so no rate is needed;
  - instruments.yaml at the CAP-011 bound (instruments-heap.test.ts builder);
  - the policy at most 6291456 bytes with the most sleeves (policy-heap.test.ts);
  - one rates-only prices file at the W1 bound, 201366 rates (prices-heap.test.ts), dated on or before the as-of, all pairs unneeded.
- The child runs at --max-old-space-size=1536 and must exit 0. maxRSS and wall time are recorded, never asserted. Declared timeout 600_000.
- This settles the test-notes UNKNOWN: base-currency cash needs no rate, so a rates-only file at the bound is valid input.

EXISTING-TEST EDITS (each declared in the engineer note with file, line, old text, new text and why; line numbers are at main 43bc461 and are re-declared at the build base)
- Signed:
  - test/determinism/helper.test.ts :28-30, :36-38 (12 to 24) and :51 (6 to 12): owner f620ae8d, 2026-11-30.
  - test/core/policy/check.test.ts :401 (the message): owner Olger, 2026-12-06, note 2d8e0e50.
- NEEDS THE OWNER'S NAME before merge:
  - E-1, test/core/codes.test.ts (criterion 21's set, confirmed by a spike, note 2):
    - :153 title: add "and the WEIGHTS_UNAVAILABLE code";
    - :164 toHaveLength(68) becomes 69;
    - the :165-178 spread gains ...CAP022, with a new const CAP022 = ["WEIGHTS_UNAVAILABLE"] added after :120;
    - the :368-375 warning list gains "WEIGHTS_UNAVAILABLE" after "SLEEVES_UNCHECKED".
  - E-2, NEW, test/determinism/helper.test.ts beyond the 2026-11-30 lines. These were measured failing at 24 runs:
    - :170 title "each of the 12 runs" becomes "each of the 24 runs";
    - :172 toHaveLength(12) becomes 24;
    - :188 Array.from({ length: 12 } ...) becomes length: 24.
    - Criterion 13's sentence "the only existing-test edits ... are :28-30, :36-38, :51" is then false as written. BA/PM amends it to name these too once the owner signs.
  - E-3, NEW, comments only (no assertion), recommended so the counts do not go stale. If declined, leave them as they are.
    - helper.test.ts:26 "About 130 spawns in this file (11 matrix runs of 12, ...)" becomes "About 265 spawns in this file (11 matrix runs of 24, ...)";
    - test/cli/contract.test.ts:53 "About 75 spawns: 5 matrix runs of 12 and 15 single runs." becomes "About 135 spawns: 5 matrix runs of 24 and 15 single runs.".
- Contingent only, not expected: a timeout raise to 120_000 on one matrix test, if a macOS CI leg times out (SA-Q80 fallback).

MERGE ORDER
- Build base main 43bc461: CAP-010, CAP-014, CAP-015 and CAP-021 are merged. No build prerequisite is open.
- CAP-017 (Ready for Dev, re-planned in parallel) touches the same files: src/core/codes.ts, test/core/codes.test.ts (its O-1 to O-10), docs/commands.md (the Codes table), vitest.config.ts HEAVY_TEST_FILES and the src/cli/commands.ts registry.
  - The two tickets have no dependency either way.
  - Whichever merges second merges main forward. It then re-declares the E-1 lines (count 69 becomes 68 + its own codes, and the title) at its new base, and the owner's sign-off names the lines as re-declared.
  - Recommendation: build both in parallel; whichever reaches the gate first merges first.
- CAP-127 (In UAT; ci.yml and test/build/test-totals-ci.test.ts only) and CAP-126 (no test change) do not overlap.
- Downstream: CAP-023 starts only after CAP-022 merges (it extends d12 data and reuses toBasisPoints and WEIGHTS_UNAVAILABLE). CAP-027/028/030/031 need buildSelection.

NEEDS-HUMAN (owner, before merge; none blocks the build start): sign E-1, E-2 and E-3 by name. SA-Q69 and check.test.ts:401 are done (2d8e0e50).
