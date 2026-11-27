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

## Context

Invariant 3 and NFR-01: the same book and policy version give byte-identical computed output and context packs; computation takes the "as of" date as an argument and never reads the clock. §15 relies on it for golden files and simulated-time runs. Hidden sources of variation in a Node program are: the clock, the environment, randomness, locale (`Intl`, `localeCompare`, `toLocaleString`), time zone, filesystem listing order, object key order taken from unsorted input, line endings, and floating-point functions whose results are not fixed by the spec.

## Decision

**1. One boundary.** Only `src/cli/` may read the clock, `process.env`, `process.argv`, `process.cwd()`, stdin, or produce random values. It resolves them once into explicit arguments: the as-of date (`YYYY-MM-DD`), the book root, the profile, the run id, and an injected `now` (ISO-8601 UTC) used only for audit timestamps (ledger entry `at`, manifest `started_at` / `finished_at`). `now` never reaches `src/core/model`, `src/core/context` or `src/core/artifacts`.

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
- (gf-arch6) **Lint scope.** The lint run ignores `tools/grugops/`, the grugops kit tooling the factory installer copies into this repository. That code carries its own licence file, is not capdesk code, and fails `@eslint/js` recommended. CAP-001 ignored all of `tools/`. That is narrowed to `tools/grugops/`, so that any capdesk script later placed under `tools/` is linted. The one-line correction in `eslint.config.js` belongs to the CAP-001 review. No other path is ignored beyond `dist/`, `coverage/` and `test/fixtures/`.
- The price provider (M2) will live in `src/core/prices/providers/` with its own lint exception for network imports, recorded in that milestone's ADR.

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
- (gf-arch7) Scaling for comparisons (CAP-022, CAP-023). Compute converts the policy's `drift_band.abs_pp` and `drift_band.rel_pct` to fractions (÷ 100) once, where it reads the policy. Every breach test (drift bands, caps, cash floor) then compares binary64 fraction with fraction, unrounded. As a result, a drift that displays as `"5.00"` pp can still breach a 5 pp band (`0.65 − 0.60` is 0.050000000000000044). Whether a breach should instead be judged on the displayed, rounded figure is **open, not decided here** (`UNKNOWN - verify`). It goes to BA/PM with the CAP-022 Tech Lead plan, and is in scope of the M1 rounding ADR owed above.

## Rollback

Lint rules can be relaxed by editing the ESLint config. Switching number representation means one migration of core-written data files (decimal strings stay valid input for any decimal library) and regenerating golden files. Supersede this ADR.

(gf-arch7) To undo the `num.ts` contract (the negative-zero rule, or the `formatWeight` unit), amend the table here, change `num.ts` and its test together, and regenerate the golden files. Until CAP-022 and CAP-030 commit golden files, nothing else depends on it.
- Book records are unaffected: values the core stores are computed by `decimal.ts` (ADR-0018), not by the formatters.
- Rendered blocks in stored artifacts do carry formatter output. After a change, a later `verify` of an older artifact reports `BLOCK_STALE` as a warning (ADR-0003 step 4, "core upgrade"). It does not fail.
