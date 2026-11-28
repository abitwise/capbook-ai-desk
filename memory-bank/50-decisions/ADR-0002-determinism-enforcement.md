# ADR-0002: Determinism enforcement and number handling (O-12)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). The number-handling part is scoped to M0 and is revisited before the M1 solvers (see Consequences).

Amended 2026-11-27 (subtask gf-arch3). ADR-0016 changes rule 6's CI versions to Node 24.11.0 / 24.x / 26.x on Linux and macOS (the floor job on Linux only). ADR-0018 amends rule 5: a value the core **stores** (for example the cash change of a trade) is computed exactly on decimal strings with `src/core/model/decimal.ts` (`BigInt`, no dependency, no rounding); binary64 stays for reported figures rounded once at output. ADR-0017 adds age-in-days date arithmetic, computed from ISO dates by a civil-day count, never the clock.

Amended 2026-11-27 (Architect/Design, subtask gf-arch6), on the CAP-001 implementation (context `cap-001`, note 20261127T222626Z-software-engineer-decision-0e453cbe). The edited rule 2 bullets are marked "(gf-arch6)".
- The `src/core/model` `Math` ban is stated as a class. The CAP-001 additions `Math.expm1`, `log1p`, `cbrt` and `hypot` are ratified.
- `**` on numbers is added to the ban.
- The `Math.sqrt` ban is kept, but its stated reason is corrected.
- The `tools/` lint ignore is narrowed to `tools/grugops/`.
- The other CAP-001 floor additions are ratified.

Amended 2026-11-27 (Architect/Design, subtask gf-arch7). This answers the three open items in the CAP-005 Tech Lead plan (context `cap-005`, note 20261127T223221Z-tech-lead-decision-8625e084). The edited text is marked "(gf-arch7)".
- Rule 5 now holds the normative test-vector table that CAP-005 criterion 4 cites.
- A formatter never prints a negative zero.
- `formatWeight` takes a fraction and does the ×100 scaling itself.
- The gf-arch6 `**` bullet wrongly said that CAP-005 creates `decimal.ts`. That is corrected: CAP-020 creates it. CAP-005 code follows the `**` ban, and CAP-005 lands the lint rule without the exception.

Amended 2026-11-27 (Architect/Design, subtask gf-arch9). This records owner decision 1A of the third set (context `owner-decisions`, note 20261127T230124Z-orchestrator-decision-c9fc4373): a policy breach is judged on the fraction rounded to 4 dp, the figure the 2-dp percentage display shows. The edited text is marked "(gf-arch9)".
- Rule 5 gains "Breach comparisons" and the helper `toBasisPoints`.
- The gf-arch7 consequence that left this question open is resolved.
- Unchanged: display precision, the `toFixed` rounding, the `num.ts` vector table, ADR-0018 decision 6 (half-to-even for average cost) and CAP-005's scope.

Amended 2026-11-27 (Architect/Design, subtask gf-arch11). This ratifies the two rule 2 floor additions of the CAP-001 re-plan (context `cap-001`, Tech Lead note 20261127T225939Z-tech-lead-decision-fe34970e task T5, implemented in commit 8a12023). The edited text is marked "(gf-arch11)".
- `globalThis` and `global` are banned as restricted globals in every `src/core` tier.
- The `src/core` tier globs and the type-aware block cover `.ts`, `.mts` and `.cts`.
- Lint is named as a tripwire for direct use, not a containment boundary. The known evasions go to Security/NFR as residuals. They are recorded under Consequences and not decided here.

Amended 2026-11-27 (Architect/Design, subtask gf-arch13). This answers the `Temporal` finding in the CAP-006 Tech Lead plan (context `cap-006`, note 20261127T233058Z-tech-lead-decision-f324b7dc). The edited text is marked "(gf-arch13)".
- Rule 1: `Temporal.Now` is a clock read.
- Rule 2: the `Temporal` global joins the `src/core` banned globals, landed by CAP-052.
- The CAP-052 items L1 to L4 are not ratified here; that is a separate amendment.

Amended 2026-11-28 (Architect/Design, subtask gf-arch14). Rule 2 gains the CAP-052 bans: Security/NFR items L1 to L4 from the CAP-001 review (context `cap-001`, notes 20261127T232715Z-security-nfr-observation-96aaf0e7 and 20261127T232719Z-security-nfr-decision-3a508e9c), ratified with a few Architect additions in the same classes. It also states how the M2 provider exception interacts with them. The `UNKNOWN - verify` on whether an undeclared `Temporal` is flagged is now measured. The edited text is marked "(gf-arch14)". Not decided here: the CAP-001 R1 hand-off (`src/core` TypeScript only), which waits on the owner.

## Context

Invariant 3 and NFR-01: the same book and policy version give byte-identical computed output and context packs; computation takes the "as of" date as an argument and never reads the clock. §15 relies on it for golden files and simulated-time runs. Hidden sources of variation in a Node program are: the clock, the environment, randomness, locale (`Intl`, `localeCompare`, `toLocaleString`), time zone, filesystem listing order, object key order taken from unsorted input, line endings, and floating-point functions whose results are not fixed by the spec.

## Decision

**1. One boundary.** Only `src/cli/` may read the clock, `process.env`, `process.argv`, `process.cwd()`, stdin, or produce random values. It resolves them once into explicit arguments: the as-of date (`YYYY-MM-DD`), the book root, the profile, the run id, and an injected `now` (ISO-8601 UTC) used only for audit timestamps (ledger entry `at`, manifest `started_at` / `finished_at`). `now` never reaches `src/core/model`, `src/core/context` or `src/core/artifacts`.

(gf-arch13) **`Temporal.Now` is a clock read.**
- Each of its methods reads the system clock: `instant`, `plainDateTimeISO`, `zonedDateTimeISO`, `plainDateISO` and `plainTimeISO`. `timeZoneId` reads the process time zone, which is part of the environment.
- So under this rule only `src/cli` may call them, as for `Date.now()`.
- Node 26 has `Temporal` as a global. On v26.12.1 on Linux, `typeof Temporal` is `"object"` and `Temporal.Now.instant` is a function (measured 2026-11-27, gf-arch13). Whether the Node 24.11.0 floor (ADR-0016) has it without a flag is `UNKNOWN - verify`.
- Until the floor is shown to have it, no code under `src` uses `Temporal`, `src/cli` included. `src/cli` resolves the as-of date and `now` through `Date`, as the CAP-006 plan already does. The test fake clock may patch `Temporal.Now` where it exists (CAP-006); that is test code.

**2. Lint rules (ESLint, per directory).**
- `src/core/**`: `no-restricted-globals` / `no-restricted-properties` / `no-restricted-syntax` ban `Date.now`, `new Date()` with no argument, `Date()` called bare, `performance.now`, `Math.random`, `crypto.randomUUID`, `crypto.randomBytes`, `process.env`, `process.argv`, `process.cwd`, `Intl`, `String.prototype.localeCompare`, `toLocaleString`, `toLocaleDateString`, `fetch`. `no-restricted-imports` bans `node:os`, `node:http`, `node:https`, `node:net`, `node:dns`, `node:tls`, `node:dgram`.
- `src/core/model/**`, `src/core/context/**`, `src/core/artifacts/**` additionally ban `node:fs`, `node:fs/promises`, `node:child_process` and `node:process`: they receive data, not paths. Only `src/core/book/**` touches disk and git.
- `src/core/model/**` bans `Math.exp`, `Math.log*`, `Math.pow`, `Math.sqrt`, trigonometric and hyperbolic `Math.*` (results not fixed by the spec). `Math.abs/min/max/floor/ceil/round/trunc/sign` are allowed.
- (gf-arch6) **The ban is a class.** It covers every `Math` function whose result ECMA-262 calls "implementation-approximated":
  - `exp`, `expm1`, `log`, `log1p`, `log2`, `log10`, `pow`, `cbrt`, `hypot`;
  - `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`;
  - `sinh`, `cosh`, `tanh`, `asinh`, `acosh`, `atanh`.

  This ratifies the CAP-001 additions `expm1`, `log1p`, `cbrt` and `hypot`. Each one's last step reads "Return an implementation-approximated Number value" in the ECMA-262 draft at tc39.es, read on 2026-11-27.
- (gf-arch6) **`Math.sqrt` stays banned, for a different reason.** The same draft specifies it exactly ("Return 𝔽(the square root of ℝ(n))"), so it is not in the class. The ban is kept as a conservative M0 choice: no M0 computation needs a square root. Which ECMA-262 edition the Node 24.11 floor implements for `sqrt` was not checked (`UNKNOWN - verify`). Lifting the ban needs an amendment here and a green run of the rule 6 determinism test.
- (gf-arch6) **Not banned, because they are exactly specified:** `fround`, `f16round`, `imul` and `clz32`. `sumPrecise` is also exactly specified (it returns 𝔽 of the exact sum). Whether `f16round` and `sumPrecise` exist on the Node floor was not checked (`UNKNOWN - verify`). No M0 code needs them.
- (gf-arch6) **`**` and `**=` are banned in `src/core/model/**`** with `no-restricted-syntax` (`BinaryExpression[operator='**']`, `AssignmentExpression[operator='**=']`). On numbers, `**` is `Number::exponentiate`, which ECMA-262 calls implementation-approximated, the same as `Math.pow`. The one exception is `src/core/model/decimal.ts` (ADR-0018). It needs `BigInt` `**`, which is exact, for scaling. There, review and the ADR-0018 property test guard against `**` on numbers. The built-in rule cannot tell a `BigInt` operand from a number without types, and a custom plugin is rejected below.

  Flat config replaces a rule's options when a later block sets the same rule, so the model tier's `no-restricted-syntax` must still include the `src/core/**` selectors. The CAP-001 config builds its tiers from shared arrays for this reason. ~~The rule lands with CAP-005, which creates `decimal.ts` and the first model code, or earlier as a CAP-001 review fix.~~ (gf-arch7) Who lands what:
  - **CAP-005** creates the first model code, but not `decimal.ts`: the CAP-005 ticket lists it as out of scope. CAP-005 code must follow the ban now. CAP-005 adds the two selectors to the `src/core/model/**` tier with **no** exception, because no `decimal.ts` exists yet. It also adds a lint fixture test showing that `**` fails lint in the model tier, and that the `src/core/**` syntax selectors (bare `Date()`, for example) still fire in that tier. This adds a ban and relaxes nothing, so it fits the CAP-005 plan's floor that the CAP-001 lint tiers are not weakened.
  - **The CAP-001 review** may land the same rule first. CAP-005 then gets it on rebase and adds nothing.
  - **CAP-020** creates `decimal.ts` and adds the file-level exception for that one file, in the same change.
- (gf-arch6) **Floor additions from CAP-001, ratified.** All are within rule 1:
  - the bare-name twins of the banned `node:` modules;
  - `randomUUID`, `randomBytes` and `randomInt` as named imports from `node:crypto` or `crypto`, and `crypto.randomInt` as a property;
  - `env`, `argv` and `cwd` as named imports from `node:process` in `src/core/**`.
- (gf-arch11) **The global object is banned in `src/core/**`.** `no-restricted-globals` lists `globalThis` and `global` in the shared `coreGlobals` array, so every tier inherits them. A reference to the global object is how `globalThis.fetch`, `globalThis.Date.now()`, `globalThis["fe" + "tch"]` and an alias such as `const g = globalThis` reach a banned value past the name-based rules. No core code needs the global object, because rule 1 passes values in. Only references that resolve to the global scope are flagged, so a local binding named `global` is allowed. This is ratified as CAP-001 implements it. Enumerating `{ object: "globalThis", property }` pairs is rejected (see Alternatives).
- (gf-arch11) **Tier globs cover every TypeScript module extension.** The three `src/core` tier blocks and the type-aware block match `*.{ts,mts,cts}`, and not only `*.ts`. `tsconfig.json` includes `src/**/*.mts` and `src/**/*.cts`, so the project service finds those files. Before this, a `.mts` or `.cts` file under `src/core` matched no config block. `eslint .` skipped it silently, while `tsc` still compiled it when a `.ts` file imported it. Any later `src/core` block, including the CAP-020 `decimal.ts` exception and the M2 provider exception, uses the same extension set.
  - The type-aware block matches `**/*.{ts,mts,cts}`, but the tsconfig adds `.mts` and `.cts` only under `src/`. A `.mts` or `.cts` file elsewhere therefore fails lint with a project-service error. That failure is loud, not silent, so it is accepted. The file's ticket widens the include when it needs one.
  - `tsconfig.build.json` keeps `src/**/*.ts`. Lint coverage does not depend on it.
- (gf-arch6) **Lint scope.** The lint run ignores `tools/grugops/`, the grugops kit tooling the factory installer copies into this repository. That code carries its own licence file, is not capdesk code, and fails `@eslint/js` recommended. CAP-001 ignored all of `tools/`. That is narrowed to `tools/grugops/`, so that any capdesk script later placed under `tools/` is linted. The one-line correction in `eslint.config.js` belongs to the CAP-001 review. No other path is ignored beyond `dist/`, `coverage/` and `test/fixtures/`.
- (gf-arch13) **`Temporal` is a banned global in `src/core/**`.** It is added to the shared `coreGlobals` array, so every tier inherits it. The whole object is banned, not only `Temporal.Now`:
  - no M0 core code needs it, because ADR-0017 counts civil days from ISO date strings;
  - its zoned and calendar parts read the time-zone and calendar data of the Node build, which can differ between Node versions;
  - a name ban on the global also catches an alias such as `const N = Temporal.Now`.

  This adds a ban and relaxes nothing. It lands with **CAP-052**, next to its L3 clock reads. It does not land in CAP-006 or in the CAP-001 re-fix. CAP-052 adds lint cases: `Temporal.Now.instant()` and `Temporal.PlainDate.from("2026-01-01")` linted as `src/core/book/x.ts` and as `src/core/model/x.ts` each give a `no-restricted-globals` error, and the same text as `src/cli/x.ts` gives none from this ban. ~~Whether `no-restricted-globals` flags `Temporal` when the lint config does not declare it as a known global is `UNKNOWN - verify`, and those cases prove it.~~ (gf-arch14) Measured: `no-restricted-globals` does flag an undeclared `Temporal` (the probe in the next bullet). The CAP-052 cases stay as the regression proof.
- (gf-arch14) **Routes to a module, the `process` global, more clock reads, and code built at run time (CAP-052).** These rulings cover Security/NFR items L1 to L4. Each adds a ban and relaxes nothing. Tiers are as in `eslint.config.js`: (a) all of `src/core`, (b) `src/core/{model,context,artifacts}`, (c) `src/core/model`. "Architect addition" marks a ban that Security/NFR did not list but that is in the same class. Security/NFR confirms those in the CAP-052 review.
  - **L1, routes to a module, tier (a), inherited by every tier:**
    - `no-restricted-imports`: `node:module`. Architect addition: `node:http2` and `node:inspector` (both reach the network), and `node:vm` and `node:worker_threads` (both run code built at run time, like `eval`). Each comes with its bare twin. The tier (b) and (c) import lists are built from the shared base list, so they inherit these.
    - `no-restricted-syntax`: an `ImportExpression` selector in `coreSyntax`, so `modelSyntax` inherits it.
    - `no-restricted-globals`: `require` in `coreGlobals`. Architect addition: `module`, which reaches `module.require` in a `.cts` file.
    - `no-restricted-properties`: `process.getBuiltinModule` in `coreProperties`. Architect addition: `process.binding` and `process.dlopen` (raw bindings and native add-ons).
  - **L2:** `no-restricted-globals` also lists `process` in tiers (b) and (c), matching their `node:process` import ban. Tier (a) keeps the `process` global for `src/core/book`, with its named property bans.
    - Mechanism: `tier()` gains a globals parameter that defaults to `coreGlobals`. Tiers (b) and (c) pass `[...coreGlobals, process]`. Flat config replaces a rule's options, so that list must hold all of `coreGlobals`, as `modelSyntax` does for the syntax selectors.
  - **L3, clock and randomness reads under rule 1:**
    - `performance` in `coreGlobals`. This covers `performance.now()` and `performance.timeOrigin`. The existing `performance.now` property ban stays.
    - `process.hrtime` and `process.uptime` in `coreProperties`. The `process.hrtime` entry also catches `process.hrtime.bigint()` (measured below).
    - Architect addition: `crypto.getRandomValues` in `coreProperties`, the Web Crypto twin of the banned `crypto.randomBytes`.
    - `Temporal` stays as ruled above (gf-arch13).
  - **L4:** the core ESLint rules `no-eval` and `no-new-func` at `error` for `src/**`, `src/cli` included (ASVS V1.3.2). `@typescript-eslint/no-implied-eval` stays as it is in the type-aware run.
  - **Measured on 2026-11-28 (gf-arch14).** The probe used ESLint 10.16.0 and typescript-eslint 8.74.0. It loaded the CAP-005 `eslint.config.js` at 0224a22 plus one probe block, with `disableTypeChecked` as the lint tests run, linted text as `src/core/book/x.ts`, and wrote nothing:
    - `no-restricted-globals` flags `Temporal.Now.instant()`, `const r = require`, `module.require(…)`, `performance.timeOrigin`, `process.exitCode = 1` and `fetch(…)`. None of these names is declared as a global for `.ts` files in that config.
    - `no-restricted-properties` flags `process.getBuiltinModule(…)`, `process.hrtime.bigint()`, `process.uptime()` and `process.binding(…)`.
    - `no-restricted-syntax` flags `await import("node:net")`.
    - `no-restricted-imports` flags a static import from `node:module` or `node:http2`.
    - `no-eval` flags `eval("1")`, and `no-new-func` flags `new Function("return 1")`.
    - On Node v26.12.1, `process.getBuiltinModule`, `process.binding` and `process.dlopen` are functions. Whether the Node 24.11.0 floor has each one is `UNKNOWN - verify`. A ban on a property the floor lacks costs nothing.
    - A grep of `src/core` at 0224a22 (CAP-005), 0d5541a (CAP-016) and a412cf8 (CAP-006) finds none of the banned names, so the clean tree stays green.
  - **Not closed by lint, and left to review and the rule 6 test:**
    - accepted risk A1 (aliases, `Reflect`, the constructor cast);
    - `node:child_process` in tier (a), because `src/core/book` runs git, and a child process can reach the network;
    - other `process` reads in tier (a), such as `process.pid` or `process.cpuUsage()`.
- The price provider (M2) will live in `src/core/prices/providers/` with its own lint exception for network imports, recorded in that milestone's ADR.
  - (gf-arch14) **How it interacts with the CAP-052 bans.**
    - The exception covers that directory only, with the `{ts,mts,cts}` set (gf-arch11). It lifts only the network bans the provider needs: named network modules and/or `fetch`.
    - It never lifts:
      - the L1 module routes: `node:module`, `require`, `module`, `process.getBuiltinModule`, `process.binding`, `process.dlopen`, `node:vm`, `node:worker_threads`;
      - the L3 clock reads;
      - L4.
    - If the provider needs a dynamic `import()`, the M2 ADR states why and lifts the `ImportExpression` selector for that directory only.
    - Flat config replaces a rule's options. So the exception block re-lists every other entry of each rule it touches: all of `coreGlobals` except `fetch`, and every other banned module. This is the same pattern as the CAP-020 `decimal.ts` exception. A lint test proves that the other entries still fire in that directory.
    - CAP-052 lands before the M2 exception (Security/NFR), so the exception is drawn against the full list.

**3. Ordering.** Every list that reaches output is sorted by a key with one comparator, `byCodeUnit(a, b)` (`a < b ? -1 : a > b ? 1 : 0`). Directory listings are always sorted before use. Objects built from data (exposure maps, per-currency totals) are emitted with keys sorted by `byCodeUnit`. Objects with a schema (policy, position version, manifest) are emitted in schema field order, fixed in code.

**4. Serialisation.** Output is UTF-8, LF line endings, one trailing newline. JSON output and anything that is hashed uses one canonical form: object keys sorted by `byCodeUnit`, no insignificant whitespace, only strings, integers, booleans, null, arrays and objects. Non-integer numbers are serialised as decimal strings (rule 5), so hashed JSON never depends on float printing. YAML the core writes goes through one `stringifyBook()` with fixed options (indent 2, no line folding, block style).

**5. Numbers (M0).** Amounts, quantities, prices, FX rates and weights in core-written data files are stored as decimal strings matching `^-?(0|[1-9][0-9]*)(\.[0-9]+)?$`. Owner-authored configuration (policy, instruments, presets) may use plain YAML numbers, validated finite and in range. Computation uses IEEE-754 binary64 with `+ − × ÷`, comparisons and the allowed `Math` functions only; these are exactly specified, so results are identical on every platform and Node version. Rounding happens once, at output, in one module `src/core/model/num.ts` (`formatAmount`, `formatWeight`, …) using `Number.prototype.toFixed` semantics, which the spec fixes exactly. Display precision: amounts 2 dp, weights and percentages 2 dp, quantities up to 6 dp with trailing zeros removed.

(gf-arch7) **The `num.ts` contract.**
- **Units.** `formatAmount(x)` and `formatQuantity(x)` take the value as it is. `formatWeight(x)` takes a **fraction** (0.1234 means 12.34%). It returns percentage points with 2 decimals, `(x * 100).toFixed(2)`, with no `%` sign.
  - Computation in `src/core/model` stays in fractions throughout. That matches the policy's `target`, `limits.*` and `cash.floor` (ADR-0006) and CAP-022's "weights sum to 1".
  - The ×100 for display happens **only** inside `formatWeight`. No caller scales before formatting.
  - Every percentage the core displays goes through `formatWeight`: a weight, an absolute drift (`formatWeight(w − t)`, read as pp), a relative drift (`formatWeight((w − t) / t)`), a cap or concentration share, and a coverage share (`formatWeight(3 / 4)` is `"75.00"`, matching CAP-022 and CAP-030 "75.00%").
  - The renderer appends `%` or `pp`. Any JSON field that carries `formatWeight` output names its percent unit.
- **Range.** Each formatter throws a `RangeError` that names the value when the value is not finite or its magnitude is 1e21 or more. For `formatWeight`, this is checked on the **scaled** value, so `formatWeight(1e19)` throws (the product is 1e21) and an overflow to Infinity throws too. "NaN", "Infinity" and exponent notation never reach output.
- **Negative zero.** A formatter never returns a negative zero. When the `toFixed` result, or the stripped quantity string, matches `^-0(\.0+)?$`, the leading `-` is dropped. So `formatAmount(-0.001)` is `"0.00"`, `formatQuantity(-1e-7)` is `"0"`, and `formatWeight(0.3 - (0.1 + 0.2))` is `"0.00"`.
  - The check is on the string, after rounding. Any value that rounds to a non-zero digit keeps its sign: `formatAmount(-0.005)` is `"-0.01"`.
  - `-0` itself already prints `"0.00"`.
  - The rule 5 pattern for **input** decimal strings is unchanged and still accepts `"-0"`.
- **Test vectors (normative).** This table is the source that CAP-005 criterion 4 cites. `test/core/model/num.test.ts` must hold every row verbatim, as a table-driven test. It may hold more rows, but none that contradicts this table. A change to a row needs an amendment here first.
  - Outputs were measured on Node v26.12.1 on Linux on 2026-11-27 (subtask gf-arch7). `toFixed` and binary64 `×` are exactly specified, so the rows are expected to hold on every ADR-0016 Node version. The Node 24.11.0 floor was not run here (`UNKNOWN - verify`); the CI matrix proves it.
  - The "binary64 note" column shows why a row that looks like a tie rounds the way it does.

| Function | Input | Output | binary64 note |
|---|---|---|---|
| formatAmount | `1.005` | `"1.00"` | stored just below 1.005 |
| formatAmount | `1.015` | `"1.01"` | |
| formatAmount | `2.675` | `"2.67"` | |
| formatAmount | `10.235` | `"10.23"` | |
| formatAmount | `0.125` | `"0.13"` | exact tie, toFixed rounds up in magnitude |
| formatAmount | `-0.125` | `"-0.13"` | |
| formatAmount | `0.375` | `"0.38"` | |
| formatAmount | `0.005` | `"0.01"` | |
| formatAmount | `123.456` | `"123.46"` | |
| formatAmount | `1234567.891` | `"1234567.89"` | |
| formatAmount | `0` and `-0` | `"0.00"` | |
| formatAmount | `-0.001` | `"0.00"` | toFixed gives `"-0.00"`, normalised |
| formatAmount | `-0.005` | `"-0.01"` | sign kept |
| formatWeight | `0.1234` | `"12.34"` | |
| formatWeight | `0.12345` | `"12.35"` | product is 12.345 |
| formatWeight | `0.01005` | `"1.00"` | product is 1.005 |
| formatWeight | `0.10005` | `"10.01"` | product is 10.005 |
| formatWeight | `0.145` | `"14.50"` | product 14.499999999999998 |
| formatWeight | `0.29` | `"29.00"` | product 28.999999999999996 |
| formatWeight | `0.6` | `"60.00"` | |
| formatWeight | `1` | `"100.00"` | |
| formatWeight | `3 / 4` | `"75.00"` | |
| formatWeight | `2 / 3` | `"66.67"` | |
| formatWeight | `0.00005` | `"0.01"` | |
| formatWeight | `0.000049` | `"0.00"` | |
| formatWeight | `-0.00001` | `"0.00"` | toFixed gives `"-0.00"`, normalised |
| formatWeight | `-0.00005` | `"-0.01"` | sign kept |
| formatWeight | `0.3 - (0.1 + 0.2)` | `"0.00"` | −5.55e-17, normalised |
| formatQuantity | `1.5` | `"1.5"` | |
| formatQuantity | `2` | `"2"` | |
| formatQuantity | `100` | `"100"` | integer zeros kept |
| formatQuantity | `12.34` | `"12.34"` | |
| formatQuantity | `0.1234567` | `"0.123457"` | |
| formatQuantity | `0.1 + 0.2` | `"0.3"` | |
| formatQuantity | `0.000001` | `"0.000001"` | |
| formatQuantity | `5e-7` | `"0"` | |
| formatQuantity | `-1e-7` | `"0"` | stripped `"-0"`, normalised |
| formatQuantity | `-0.0000015` | `"-0.000002"` | sign kept |
| all three | `NaN`, `Infinity`, `-Infinity`, `1e21`, `-1e21` | throws `RangeError` | |
| formatWeight | `1e19` | throws `RangeError` | scaled value is 1e21 |

A property test sits beside the table. For any finite double `x` with |x| < 1e21 (for `formatWeight`, |x × 100| < 1e21), each formatter's output passes `isDecimalString` and does not match `^-0(\.0+)?$`.

(gf-arch9) **Breach comparisons use the displayed figure.** A policy breach is judged on the figure the owner sees: the fraction rounded to 4 dp, which is the 2-dp percentage that `formatWeight` prints (0.1234 is 12.34%). This replaces the gf-arch7 reading, under which breach tests compared unrounded fractions.
- **Helper.** `toBasisPoints(x: number): number` in `src/core/model/num.ts`. It returns `Number(formatWeight(x).replace(".", ""))`, which is `formatWeight`'s output with the decimal point removed, read as an integer. So `"12.34"` gives 1234, `"-5.01"` gives −501 and `"0.00"` gives 0. One basis point (bp) is 0.0001 as a fraction, or 0.01%.
  - **It matches the display by construction.** It calls `formatWeight`, so it inherits the ×100, the `toFixed(2)` rounding, the negative-zero rule and the `RangeError`. There is no second rounding routine that could drift from the display.
  - **It stays within rule 2.** It uses `toFixed`, a string replace, `Number()` of a decimal-integer string and `Number.isSafeInteger`. It uses no `**` and no `Math` function.
  - **Safe-integer check.** It throws a `RangeError` that names the value when the result is not a safe integer (|x| above about 9.007e11). No M0 share comes near that.
  - **Owner.** CAP-022 adds the helper and its vector rows, because CAP-022 has the first breach test. CAP-023 uses it. CAP-005's scope is unchanged.
- **What is rounded.** Both sides of every breach test. Each side goes through `toBasisPoints` once, from its unrounded binary64 value.

| Test | Value side | Limit side | Breach when |
|---|---|---|---|
| absolute drift band (per sleeve) | `toBasisPoints(w − t)` | `toBasisPoints(drift_band.abs_pp / 100)` | `Math.abs(value) > limit` |
| relative drift band (sleeve with target > 0) | `toBasisPoints((w − t) / t)` | `toBasisPoints(drift_band.rel_pct / 100)` | `Math.abs(value) > limit` |
| position cap at market | `toBasisPoints(position weight)` | `toBasisPoints(limits.position_max_at_market)` | `value > limit` |
| concentration: sector, country, non-base currency share | `toBasisPoints(share)` | `toBasisPoints` of `limits.sector_max`, `country_max` or `non_base_currency_max` | `value > limit` |

  - `w` and `t` are the unrounded sleeve weight and target. The relative drift is divided first and rounded after, and it is never computed from rounded parts.
  - A rounded value feeds only its comparison and never any further arithmetic. So "rounding happens once" still holds for each figure.
  - Each value side is the same expression that `formatWeight` displays for that figure (the gf-arch7 list above). So the breach flag and the printed number cannot disagree.
- **Policy limits are read at 4 dp too,** for the comparison only. The stored policy is unchanged, and `policy validate` gains no rule. For example, a limit of 0.123456 is judged as 1235 bp, the 12.35% the display shows for it. If only the value side were rounded, a value below its limit could breach: the value 0.12345 rounds to 0.1235, and 0.1235 is greater than a 0.123452 limit.
- **Boundary: a value equal to its limit after rounding is not a breach.** A breach means strictly greater after rounding (strictly less for a floor). A sleeve 5.00 pp from its target, with a 5 pp band, is inside the band. A fund at 65.00% under a 65% cap is within the cap. This matches the plain-language wording "more than" in the ADR-0027 preset sentences, and ADR-0017's strictly-greater stale rule.
- **Effect.** Binary64 `×` by a positive constant and `toFixed` are both monotone, and `toFixed` is symmetric in sign. So any breach after rounding is also a breach before rounding. The rule never adds a breach. It removes only the breaches whose value and limit print the same 2-dp figure.
- **Not rounded.**
  - **Coverage.** Valuation coverage (ADR-0017 decision 4) and exposure coverage (CAP-023) have no policy limit in M0. "Below 100%", the exclusion line and every gap listing are decided on the counts and the gap list, never on the rounded share. So 199999 valued of 200000 prints "100.00%" and still carries the exclusion line.
  - **Tolerances.** Validation and test tolerances are unchanged: targets summing to 1 within 1e-9 (ADR-0006), and CAP-022's "weights sum to 1 within 1e-9".
  - **Amounts and costs.** The unlabelled-excess breach applies in M0 only when `excess_must_be_labelled: true` is set explicitly. It is a test on an amount, not on a share, so it is unchanged, and the M1 cash-labels ADR owns it. ADR-0018 decision 6 is unchanged.
  - **Cash floor.** In M0 the cash floor only sizes the permanent bucket, and no breach test uses it. A later floor breach would use this rule, with "breach when value < limit".
  - **Ages.** Ages are whole days and are not rounded.
- **Worked examples (normative).** CAP-022 and CAP-023 hold these rows as tests. The values were measured on Node v26.12.1 on Linux on 2026-11-27 (gf-arch9). The policy values come from the proposed ADR-0027 preset, except row 7.

| # | Test | Value (binary64) | Displays | Value bp | Limit bp | Breach unrounded | Breach (this rule) |
|---|---|---|---|---|---|---|---|
| 1 | equity-global abs drift: w 0.65, t 0.60, band 5 pp | `0.050000000000000044` | 5.00 pp | 500 | 500 | yes | **no** |
| 2 | cash relative drift: w 0.0375, t 0.05, band 25% | `-0.25000000000000006` | −25.00% | −2500 | 2500 | yes | **no** |
| 3 | bonds abs drift: w 0.20, t 0.25, band 5 pp | `-0.04999999999999999` | −5.00 pp | −500 | 500 | no | no |
| 4 | bonds abs drift: w 0.1999, t 0.25, band 5 pp | `-0.050100000000000006` | −5.01 pp | −501 | 500 | yes | yes |
| 5 | position at market 0.650049, cap 0.65 | `0.650049` | 65.00% | 6500 | 6500 | yes | **no** |
| 6 | sector share 0.300051, `sector_max` 0.30 | `0.300051` | 30.01% | 3001 | 3000 | yes | yes |
| 7 | position 0.12352, cap 0.123456 (a limit with 6 dp) | `0.12352` | 12.35% | 1235 | 1235 | yes | **no** |
| 8 | equity-em relative drift: w 0.12502, t 0.10, band 25% | `0.25019999999999987` | 25.02% | 2502 | 2500 | yes | yes |

Rows 1 and 3 show why the rule is needed. Under the unrounded test, binary64 noise made an exact 5 pp drift breach when the sleeve was above its target, but not when it was below.

- **`toBasisPoints` vectors (normative).** `test/core/model/num.test.ts` holds these rows, under the same rule as the `num.ts` table above. The third column shows where `Math.round(x * 10000)` would disagree with the display, which is why the helper does not use it.

| Input | Output | `Math.round(x * 10000)` |
|---|---|---|
| `0.1234` | `1234` | |
| `0.12345` | `1235` | |
| `0.01005` | `100` | 101 |
| `-0.12345` | `-1235` | −1234 |
| `-0.00005` | `-1` | 0 |
| `0.000049` | `0` | |
| `-0.00001` | `0` (positive zero) | |
| `0.3 - (0.1 + 0.2)` | `0` (positive zero) | |
| `1` | `10000` | |
| `2 / 3` | `6667` | |
| `5 / 100` | `500` | |
| `25 / 100` | `2500` | |
| `199999 / 200000` | `10000` | |
| `1e12` | throws `RangeError` (not a safe integer) | |
| `1e19`, `NaN`, `Infinity` | throws `RangeError` (from `formatWeight`) | |

**6. Tests that prove it.**
- Golden files: `compute`, `render` and `context` on the example book compared byte for byte with committed outputs.
- A determinism test runs the same commands in child processes with different `TZ` (UTC, Pacific/Kiritimati, America/St_Johns), `LANG`/`LC_ALL`, and faked system time two years apart, and asserts identical bytes.
- CI runs the golden suite on ~~Node 22.x, 24.x and 26.x~~ the ADR-0016 matrix (Node 24.11.0, 24.x, 26.x), on Linux and macOS (ADR-0001, ADR-0016).
- A property test: shuffling the input order of positions, prices and instruments does not change output bytes.

## Alternatives

- Integer minor units for money: does not cover fractional quantities, prices with more than 2 decimals or FX rates; a second representation is still needed. Deferred to the M1 rounding decision.
- A decimal library (`decimal.js`, `big.js`, both MIT): exact decimal arithmetic, but a third runtime dependency before any M0 computation needs it. Deferred to M1.
- Convention only, no lint rules: the risk the plan names ("hidden clock reads") is exactly what review misses.
- A custom ESLint plugin: more code than the built-in `no-restricted-*` rules need.
- (gf-arch6) Trim the CAP-001 `Math` additions back to the original list. Rejected: `expm1`, `log1p`, `cbrt` and `hypot` are in exactly the class the rule names, and leaving them allowed would be an accidental hole.
- (gf-arch6) Lift the `Math.sqrt` ban now, because the current draft specifies it exactly. Deferred: nothing in M0 needs it, and the floor's edition was not checked.
- (gf-arch6) Ban `**` everywhere in `src/core/model`, `decimal.ts` included. Rejected: `decimal.ts` needs exact `BigInt` powers of ten for scaling.
- (gf-arch6) Keep ignoring all of `tools/`. Rejected: any capdesk code placed there later would skip lint silently.
- (gf-arch7) Name `test/core/model/num.test.ts` as the vector source instead of a table here. Rejected. The test would define its own contract, so a wrong expected value could never be caught as wrong. Consumers (golden files, CAP-022, CAP-030) also need the contract on the planning branch, before CAP-005 merges. The cost is a duplicated table. It is bounded by the rule that every row here appears verbatim in the test, which review checks.
- (gf-arch7) Keep the literal `toFixed` negative zero (`"-0.00"`, `"-0"`). Rejected. It is deterministic, but it shows the owner a sign with no magnitude. A drift of "-0.00 pp" reads as a direction that is not there. Whether a zero difference prints with a `-` would depend on operand order (`0.3 - (0.1 + 0.2)` is negative, while `(0.1 + 0.2) - 0.3` is positive), so a reordering refactor could change golden files with no change in meaning.
- (gf-arch7) Normalise by comparing the number before rounding (`x > -0.005`) instead of the string after. Rejected. The threshold differs per formatter and is itself a binary64 boundary. The string check is exact and one line.
- (gf-arch7) `formatWeight` takes percentage points and the caller scales. Rejected. The ×100 would repeat in every caller (weights, drift, caps, concentration, coverage). A missed ×100 prints `"0.12"` for 12% with no type error, because both units are plain numbers. Scaling inside the single rounding point keeps rule 5's "rounding happens once, in one module".
- (gf-arch7) Compute in percentage points throughout. Rejected. The policy stores fractions (ADR-0006), so every comparison would need a conversion instead of every display.
- (gf-arch9) Keep comparing unrounded fractions. Rejected by the owner (decision 1A). The printed figure and the breach flag can disagree, and the result depends on the sign of the binary64 noise (worked rows 1 and 3).
- (gf-arch9) Round the value side only. Rejected. A limit with more than 4 dp could then make a value below the limit breach.
- (gf-arch9) Compare with an epsilon tolerance (for example `v > L + 1e-12`). Rejected. The display is not judged by any epsilon, so flag and figure could still disagree, and an epsilon is one more magic number.
- (gf-arch9) Use `Math.round(x * 10000)`. Rejected. It disagrees with `formatWeight` on ties and on negative values (the `toBasisPoints` vectors).
- (gf-arch9) Compare the `formatWeight` strings directly. Rejected. Comparing decimal strings numerically takes more code than reading them as integers.
- (gf-arch11) Ban `globalThis.<name>` pairs with `no-restricted-properties` (QE's suggestion), instead of the global object itself. Rejected. It misses computed keys built at run time and aliases (`const g = globalThis; g.fetch`). The list would also have to repeat every banned global.
- (gf-arch11) Forbid `.mts` and `.cts` files under `src/core`, instead of linting them. Rejected for now. That needs a separate file-name check, and it is a module-format rule, not a determinism rule. Linting them costs four glob edits. Security/NFR may still choose it to close the `.cts` part of the residuals below.

## Consequences

- Adding a clock, env or network read to core code fails lint, not review.
- The M1 solvers (trade amounts that must sum to the contribution, minimum trade size, "documented rounding" in §10.2) need an explicit rounding rule. Before M1 starts, Architect/Design decides whether binary64 plus a remainder-allocation rule suffices or a decimal library is added; recorded as a new ADR.
- `toFixed` rounds the binary value (`(1.005).toFixed(2)` is `"1.00"`). That is deterministic and documented, not "banker's" or "half-up" decimal rounding. Users see it only in the last displayed digit.
- `--as-of` defaults to the local calendar date in the CLI; every command echoes the resolved as-of so the default is visible.
- (gf-arch7) CAP-005 is in development (branch `grugops/ticket-to-pr-CAP-005`, commit 88a5da1). Its `num.ts` pins the plan's provisional reading: no scaling and literal negative zero. Follow-ups on that branch:
  - `formatWeight` scales ×100 and range-checks the scaled value;
  - all three formatters normalise negative zero;
  - `num.test.ts` holds the table above, replacing the provisional `"-0.00"` / `"-0"` rows;
  - the property test gains the no-negative-zero check;
  - the `**` lint rule and its fixture test land per rule 2 (gf-arch7).
  The model code at 88a5da1 already has no `**` operator: a grep of `src/core/model` finds `**` only in JSDoc comments. Read 2026-11-27, gf-arch7.
- (gf-arch7) Scaling for comparisons (CAP-022, CAP-023). Compute converts the policy's `drift_band.abs_pp` and `drift_band.rel_pct` to fractions (÷ 100) once, where it reads the policy. ~~Every breach test (drift bands, caps, cash floor) then compares binary64 fraction with fraction, unrounded. As a result, a drift that displays as `"5.00"` pp can still breach a 5 pp band (`0.65 − 0.60` is 0.050000000000000044). Whether a breach should instead be judged on the displayed, rounded figure is **open, not decided here** (`UNKNOWN - verify`). It goes to BA/PM with the CAP-022 Tech Lead plan, and is in scope of the M1 rounding ADR owed above.~~ (gf-arch9) The owner decided this question (decision 1A, third set). Rule 5 "Breach comparisons" now judges every breach on `toBasisPoints` of both sides. That drift is 500 bp against a 500 bp band, so it is not a breach. The ÷ 100 conversion of `abs_pp` and `rel_pct` at policy read still stands.
- (gf-arch9) Golden files need a boundary case per breach type: a value equal to its limit after rounding is not a breach (rows 1, 2 and 5 of the worked examples), and 1 bp more is a breach.
- (gf-arch11) **Lint scope of the first consequence.** Rule 2 catches **direct** use: the banned name, property, syntax or static import written in a `src/core` file. It is a tripwire against accidental use. It is not a containment boundary against code written to evade it. Rule 6 tests and review cover the rest.
- (gf-arch11) **Residuals for Security/NFR, not decided here.** The owner of NFR-08 rates these.
  - Probe: on 2026-11-27, against the CAP-001 config at 4b3a2c0 with the type-aware layer off (`disableTypeChecked`, as the lint tests run), each snippet below was linted as a file under `src/core/model/`.
  - Not flagged:
    - dynamic `import("node:http")`. `no-restricted-imports` checks only static imports.
    - `createRequire` from `node:module`, followed by a call to the function it returns.
    - direct `eval("…")`.
    - an alias such as `const D = Date; D.now()`.
    - `Reflect.get(Date, "now")`.
  - Flagged: `require("node:http")` in a `.cts` file, by `@typescript-eslint/no-require-imports`. That rule comes from typescript-eslint's recommended set, not from rule 2.
  - Not checked: `new Function("…")` under the full type-aware run, where `@typescript-eslint/no-implied-eval` may flag it (`UNKNOWN - verify`).
  - **Recommendation (Architect, for Security/NFR to accept or reject):** close only the two network-reaching module vectors, because NFR-08 is a stated owner-held target. Leave the alias, `eval` and `Reflect` class to review.
    - The cheap close is three rule 2 additions in `src/core/**`:
      - `node:module` and `module` added to the banned modules;
      - a `no-restricted-syntax` selector `ImportExpression`, added to `coreSyntax` so every tier inherits it, the CAP-005 `modelSyntax` included;
      - `require` added to `coreGlobals`.
    - No M0 core code loads modules dynamically. A grep of `src/` on the CAP-001 and CAP-005 branches finds no `import(`, `require(` or `createRequire`.
    - Adding these needs an amendment to this rule (one line each), cut as a ticket by BA/PM or carried by CAP-006 under that amendment. The M2 provider exception (above) would then also have to lift the `ImportExpression` selector, if the provider needs it.
    - No ADR-0001 change is needed.
    - (gf-arch14) Ruled. Security/NFR asked for more than this recommendation (L1 to L4). Rule 2 now holds those bans, landed by CAP-052.
  - **The esbuild install script.** esbuild 0.28.2 is a dev-only package (`"dev": true` in the lockfile; vite pulls it in). Its `hasInstallScript` is not approved by npm, so `npm ci` warns, and lint, typecheck, tests and build all pass without it. This is a toolchain supply-chain question, so it belongs to ADR-0001, not to this ADR.
    - Recommendation: keep it unapproved, and make that an explicit ADR-0001 rule instead of a standing warning. No dependency install script runs; approving one needs an ADR-0001 amendment that names the package and the version. CI keeps the same posture through CAP-004.
    - That is a short ADR-0001 amendment, written after Security/NFR rates it. It is not made here.
- (gf-arch11) **CAP-005 rebase onto the CAP-001 fix.** Measured on 2026-11-27 with a three-way `git merge-tree` of base 73fc22e, CAP-001 at 4b3a2c0 and CAP-005 at 0a5715c, with no ref written.
  - `eslint.config.js` merges cleanly.
  - The result must keep all of the following:
    - CAP-005's `tier({ …, syntax = coreSyntax })` parameter, and its `modelSyntax` built as `[...coreSyntax, …]`;
    - `coreGlobals` used unchanged by every tier, so `globalThis` and `global` reach the model tier;
    - the `{ts,mts,cts}` glob on all four blocks, the model tier call included (it carries `syntax: modelSyntax`);
    - the `tools/grugops/` ignore.
  - `test/lint/determinism.test.ts` conflicts, because both branches add `it` cases at the same place. Keep both sets: CAP-001's `globalThis`, `global`, `.mts` and `.cts` cases, and CAP-005's `**`/`**=` and bare-`Date()` cases. Neither side's case is edited or dropped.
  - CAP-005's check that `pow-operator.ts` gives no findings under `src/core/book` holds only while that fixture does not use the global object.

- (gf-arch14) CAP-052 carries every rule 2 ban added by gf-arch14, with one lint case per ban, each asserting the rule id. The Architect additions are `node:http2`, `node:inspector`, `node:vm`, `node:worker_threads`, `module`, `process.binding`, `process.dlopen` and `crypto.getRandomValues`. Each gets a case in a `src/core` tier, plus one case showing it does not fire in `src/cli`. L4 is the exception, because it covers `src/**`. A `process` case in a tier (b) or (c) file and in a `src/core/book` file shows the L2 split. CAP-052's `UNKNOWN - verify` test note about `Temporal` can go, because the probe settled it. Until CAP-052 lands, these routes fail no lint rule, and review catches them.
- (gf-arch13) Until CAP-052 lands, `Temporal` in `src/core` fails no lint rule. Measured in the CAP-006 plan: `coreGlobals` in `eslint.config.js` at 685848f lists `Intl`, `fetch`, `globalThis` and `global`. Review catches it meanwhile. No `src` code uses `Temporal`: on 2026-11-27 a `git grep` of `src` at 685848f and on the CAP-006 branch at a3308a4 found only a comment in `src/cli/main.ts` saying it is not used.

## Rollback

Lint rules can be relaxed by editing the ESLint config. Switching number representation means one migration of core-written data files (decimal strings stay valid input for any decimal library) and regenerating golden files. Supersede this ADR.

(gf-arch7) To undo the `num.ts` contract (the negative-zero rule, or the `formatWeight` unit), amend the table here, change `num.ts` and its test together, and regenerate the golden files. Until CAP-022 and CAP-030 commit golden files, nothing else depends on it.
- (gf-arch9) To go back to unrounded breach tests, replace `toBasisPoints` on both sides with the plain fractions in the CAP-022 and CAP-023 comparisons, and regenerate the golden files that hold boundary cases. No book record holds a breach flag, so no data migrates. Rendered blocks in stored artifacts do show breaches: a later `verify` of an older artifact then reports `BLOCK_STALE` as a warning (ADR-0003 step 4), as for the gf-arch7 rollback above.
- (gf-arch14) To undo a CAP-052 ban, remove its entry from the shared array in `eslint.config.js` (or the `no-eval` / `no-new-func` line), together with its lint case, and amend rule 2. No code or data depends on the bans.
- (gf-arch11) To undo the global-object ban or the wider globs, edit `coreGlobals` or the four `files` values in `eslint.config.js`, and the `tsconfig.json` include, then amend rule 2. No code or data depends on them.
- Book records are unaffected: values the core stores are computed by `decimal.ts` (ADR-0018), not by the formatters.
- Rendered blocks in stored artifacts do carry formatter output. After a change, a later `verify` of an older artifact reports `BLOCK_STALE` as a warning (ADR-0003 step 4, "core upgrade"). It does not fail.
