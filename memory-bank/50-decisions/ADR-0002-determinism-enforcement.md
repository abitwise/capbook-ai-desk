# ADR-0002: Determinism enforcement and number handling (O-12)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). The number-handling part is scoped to M0 and is revisited before the M1 solvers (see Consequences).

Amended 2026-11-27 (subtask gf-arch3). ADR-0016 changes rule 6's CI versions to Node 24.11.0 / 24.x / 26.x on Linux and macOS (the floor job on Linux only). ADR-0018 amends rule 5: a value the core **stores** (for example the cash change of a trade) is computed exactly on decimal strings with `src/core/model/decimal.ts` (`BigInt`, no dependency, no rounding); binary64 stays for reported figures rounded once at output. ADR-0017 adds age-in-days date arithmetic, computed from ISO dates by a civil-day count, never the clock.

## Context

Invariant 3 and NFR-01: the same book and policy version give byte-identical computed output and context packs; computation takes the "as of" date as an argument and never reads the clock. §15 relies on it for golden files and simulated-time runs. Hidden sources of variation in a Node program are: the clock, the environment, randomness, locale (`Intl`, `localeCompare`, `toLocaleString`), time zone, filesystem listing order, object key order taken from unsorted input, line endings, and floating-point functions whose results are not fixed by the spec.

## Decision

**1. One boundary.** Only `src/cli/` may read the clock, `process.env`, `process.argv`, `process.cwd()`, stdin, or produce random values. It resolves them once into explicit arguments: the as-of date (`YYYY-MM-DD`), the book root, the profile, the run id, and an injected `now` (ISO-8601 UTC) used only for audit timestamps (ledger entry `at`, manifest `started_at` / `finished_at`). `now` never reaches `src/core/model`, `src/core/context` or `src/core/artifacts`.

**2. Lint rules (ESLint, per directory).**
- `src/core/**`: `no-restricted-globals` / `no-restricted-properties` / `no-restricted-syntax` ban `Date.now`, `new Date()` with no argument, `Date()` called bare, `performance.now`, `Math.random`, `crypto.randomUUID`, `crypto.randomBytes`, `process.env`, `process.argv`, `process.cwd`, `Intl`, `String.prototype.localeCompare`, `toLocaleString`, `toLocaleDateString`, `fetch`. `no-restricted-imports` bans `node:os`, `node:http`, `node:https`, `node:net`, `node:dns`, `node:tls`, `node:dgram`.
- `src/core/model/**`, `src/core/context/**`, `src/core/artifacts/**` additionally ban `node:fs`, `node:fs/promises`, `node:child_process` and `node:process`: they receive data, not paths. Only `src/core/book/**` touches disk and git.
- `src/core/model/**` bans `Math.exp`, `Math.log*`, `Math.pow`, `Math.sqrt`, trigonometric and hyperbolic `Math.*` (results not fixed by the spec). `Math.abs/min/max/floor/ceil/round/trunc/sign` are allowed.
- The price provider (M2) will live in `src/core/prices/providers/` with its own lint exception for network imports, recorded in that milestone's ADR.

**3. Ordering.** Every list that reaches output is sorted by a key with one comparator, `byCodeUnit(a, b)` (`a < b ? -1 : a > b ? 1 : 0`). Directory listings are always sorted before use. Objects built from data (exposure maps, per-currency totals) are emitted with keys sorted by `byCodeUnit`. Objects with a schema (policy, position version, manifest) are emitted in schema field order, fixed in code.

**4. Serialisation.** Output is UTF-8, LF line endings, one trailing newline. JSON output and anything that is hashed uses one canonical form: object keys sorted by `byCodeUnit`, no insignificant whitespace, only strings, integers, booleans, null, arrays and objects. Non-integer numbers are serialised as decimal strings (rule 5), so hashed JSON never depends on float printing. YAML the core writes goes through one `stringifyBook()` with fixed options (indent 2, no line folding, block style).

**5. Numbers (M0).** Amounts, quantities, prices, FX rates and weights in core-written data files are stored as decimal strings matching `^-?(0|[1-9][0-9]*)(\.[0-9]+)?$`. Owner-authored configuration (policy, instruments, presets) may use plain YAML numbers, validated finite and in range. Computation uses IEEE-754 binary64 with `+ − × ÷`, comparisons and the allowed `Math` functions only; these are exactly specified, so results are identical on every platform and Node version. Rounding happens once, at output, in one module `src/core/model/num.ts` (`formatAmount`, `formatWeight`, …) using `Number.prototype.toFixed` semantics, which the spec fixes exactly. Display precision: amounts 2 dp, weights and percentages 2 dp, quantities up to 6 dp with trailing zeros removed.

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

## Consequences

- Adding a clock, env or network read to core code fails lint, not review.
- The M1 solvers (trade amounts that must sum to the contribution, minimum trade size, "documented rounding" in §10.2) need an explicit rounding rule. Before M1 starts, Architect/Design decides whether binary64 plus a remainder-allocation rule suffices or a decimal library is added; recorded as a new ADR.
- `toFixed` rounds the binary value (`(1.005).toFixed(2)` is `"1.00"`). That is deterministic and documented, not "banker's" or "half-up" decimal rounding. Users see it only in the last displayed digit.
- `--as-of` defaults to the local calendar date in the CLI; every command echoes the resolved as-of so the default is visible.

## Rollback

Lint rules can be relaxed by editing the ESLint config. Switching number representation means one migration of core-written data files (decimal strings stay valid input for any decimal library) and regenerating golden files. Supersede this ADR.
