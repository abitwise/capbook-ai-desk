---
id: 20261201T201154Z-software-engineer-decision-d3d98fb6
kind: decision
by: software-engineer
at: 2026-12-01T20:11:54.829Z
verified_by: 
confidence: high
refs:
  - CAP-014
  - ADR-0027
supersedes: 
seal: sha256:efc22deae21adfbf97cbc3f2435dc2353eabd26139a4af37dbb91a31fcab5e1f
---

CAP-014 built (subtask cap-014-dev, mid). Branch grugops/ticket-to-pr-CAP-014 from local main df8f6f1. Commits: c57ac94 (red: test/examples/book.test.ts, 18 tests, all failing against an empty examples/book/), 5067a10 (green: the fixture, 18/18). Head 5067a10. Never pushed, main untouched.

Files (6): examples/book/{README.md, instruments.yaml, account-a.csv, account-b.csv, prices-2026-11-27.yaml}, test/examples/book.test.ts. No existing test changed; no owner item.

Fixture (all synthetic: ZZ-prefixed ISIN-shaped ids, DEMO-A-0001 and DEMO-B-0002 accounts, invented names and amounts). As of 2026-11-27, preset kit/presets/passive-core. 5 instruments: EQ-WORLD-A, EQ-WORLD-B (equity-global, ETFs, EUR), EQ-EM-USD (equity-em, USD fund), BOND-EUR-GOV (bonds, with exposures), BOND-EUR-CORP (bonds, no exposures: the one gap). Account A: 2 positions and 1 cash row; account B: 3 positions and 1 cash row. FX is the direct pair USD to EUR at 0.915 (no inversion, ADR-0017). Cost basis is total, in the row currency. Cash rows are EUR only.

Figures (README, hand-worked, recomputed by the test within 0.00005): V = 200551.67 EUR; equity-global 0.5634, equity-em 0.1346, bonds 0.2454, cash 0.0566 (sum 1.0000). Margins: equity-global 84 bp above the 0.5550 Scope bound and 134 bp inside the 0.55 band edge; equity-em in 0.1300-0.1450 with 46 bp to the low bound and 154 bp inside the 5-point absolute band, relative drift +34.6% against 25%, 96 bp past the relative edge of 0.125; bonds 454 bp inside 0.2050; cash 66 bp above the 0.05 floor and 59 bp under the 0.0625 band top. Largest instrument 0.3400 at market and 0.3233 at cost (limits 0.65, 0.60). Look-through, gap as zero or gap excluded: sector max (technology) 0.1671 or 0.1812 against 0.30; country max (US) 0.3404 or 0.3692 against 0.50; non-euro 0.6147 or 0.6667 against 0.75. Exactly 1 intended breach: equity-em on the relative band.

Decisions and deviations:
- The plan's "keep every computed weight more than 0.00005 away from a 4-dp rounding edge" cannot hold literally: the farthest a value can sit from a 4-dp midpoint is 0.00005 (on the grid). The fixture's four weights each sit within 0.000002 of a 4-dp grid point, so at least 0.000048 from a midpoint; the test asserts more than 0.00002 from the midpoint. UNKNOWN: whether CAP-022 wants a stricter form.
- The prices file name is prices-2026-11-27.yaml, in the ADR-0006 form prices set writes (closes sorted by id, then fx; decimal strings; source manual).
- The README lists its own files in a "## Files" section as `- \`name\`` lines; the test reads that section, "## Designed state" (table rows `| sleeve | 0.xxxx |`, `Cash share of V: 0.xxxx`), "## Intended breach" (one list item) and `Total value V: n.nn EUR`. A later README edit must keep those shapes; running prettier --write on the README would align the tables and break the test's row pattern (README is not prettier-clean, by choice).
- policy validate --instruments on the preset policy and instruments.yaml exits 0 with no errors (test asserts ok and errors empty; warnings not asserted).
- The first draft of the test counted the gap instrument as non-euro and failed with 0.7514 under the "gap excluded" reading; the test is fixed to add nothing for an instrument without exposures. The fixture was not changed to fit it.

Gate at head 5067a10 (CAP-099 form, suite lock held for the whole run, taken at once, removed by the exit trap): npm ci, eslint . --ignore-pattern '.claude/', typecheck, build, check-licences all exit 0. Vitest full run with coverage, skip-guard and json reporters, kill bound 1500 s: exit 0, 297 files, 8376 passed, 0 failed, ran about 14 minutes (19:45 to 19:59 UTC), N = 0, skip-integrity exit 0. npm test alone: exit 0, 297 files, 8376 passed.

Not checked: Node 24.11 and macOS; whether compute (CAP-022) reads the gap instrument as zero or as excluded (both readings hold); the README figures were not run through compute, which is CAP-022 criterion 12.
