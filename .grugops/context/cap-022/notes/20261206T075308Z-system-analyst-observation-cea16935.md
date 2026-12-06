---
id: 20261206T075308Z-system-analyst-observation-cea16935
kind: observation
by: system-analyst
at: 2026-12-06T07:53:08.508Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - FEAT-004
  - FR-04
  - NFR-01
  - NFR-10
  - NFR-15
  - ADR-0002
  - ADR-0006
  - ADR-0011
  - ADR-0017
  - ADR-0026
  - ADR-0027
  - 20261206T074421Z-orchestrator-decision-1e426c52
supersedes: 
seal: sha256:00c578617b3b378b7b44d6fecfa70251826c81a3923f5b3eff9777da4b2b947e
---

System Analyst, subtask cap-022-sa, 2026-12-06. CAP-022 behaviour map (1 of 3). Read against: the ticket at In Analysis (24 criteria); ADR-0002 rule 5 (gf-arch9, gf-arch85), ADR-0006 (gf-arch81), ADR-0011 gf-arch81 E5, ADR-0017 (gf-arch8, gf-arch85), ADR-0026, ADR-0027 on the planning branch; code at main 43bc461. The cap-022 context was empty, so nothing was carried over from it. Note 2 holds the edge and error cases and the gaps. Note 3 holds the open questions (SA-Q69 to SA-Q80) and the exit recommendation.

ACTORS
- Owner: runs `capdesk compute` or reads its figures through a status pack.
- Portfolio Analyst and Bookkeeper (kit roles): call `compute --json`. The Bookkeeper quotes the coverage and names each unvalued holding after the prices step (FEAT-004, SA-Q30).
- Core CLI: the read pipeline in src/cli/main.ts (book gate, out-of-band scan, config check), then the compute handler.
- Downstream readers of the `compute` result: CAP-023 (concentration, extends `data`), CAP-027, CAP-028 and CAP-030 (blocks and the `prices=` ref), and `verify` (recomputes the ref).

FLOW: `capdesk compute [--as-of <d>] [--json] [--profile p] [--book b]`
1. Usage. No positionals. Takes `--as-of`; the CLI default is today, local, and this is the only clock read. A bad date gives `AS_OF_INVALID`. Not gated, so `--approval` gives `APPROVAL_NOT_APPLICABLE`. Does not mutate, so it is allowed under `readonly` (criterion 16).
2. Book gate (main.ts): `NOT_A_BOOK`, then the out-of-band scan. Each blocking finding becomes one `OUT_OF_BAND_PENDING` warning, put before the command's own warnings, on success and on refusal alike. Then the config check; an invalid config gives `CONFIG_INVALID` or the field code, with no figures.
3. Heads (.capdesk/state.yaml). policy null gives `POLICY_HEAD_NONE`; positions null gives `POSITIONS_HEAD_NONE`; both are listed, policy first (criterion 7). Exit 2, book unchanged.
4. Reads, one after the other, each parse dropped before the next (NFR-15, criterion 18):
   - the policy head version (`readVersion` + `readStoredPolicy`);
   - the positions head version (`readVersion` + `parseVersion`);
   - instruments.yaml (`readMaster`: id and sleeve only for CAP-022);
   - prices files (`readPricesFile`, CAP-021). Each read fault is one `FILE_MODIFIED` or `FILE_MISSING` and ends the command (criterion 17; for prices "the sole error").
5. Price selection. Per held instrument: the close from the latest `prices/<d>.yaml` with d <= as-of that holds it. The close's own `currency` is the valuation currency, never the master's (ADR-0017 d2).
   - Needed currencies are the selected closes' currencies plus the cash rows' currencies, minus `base_currency`.
   - Per needed currency X: the rate from the latest file with d <= as-of holding the pair {base: X, quote: base_currency}. Inverse and crossed rates are never used (criterion 14).
   - The close and the rate are chosen independently, so a rate can be newer or older than its close.
   - Selection id = SHA-256 of the canonical JSON of the selection. Per ADR-0017 d2 (gf-arch8) it holds each selected close's date and currency and each selected rate's date and pair (criterion 15).
6. Ages and staleness, per selected close and rate: age = civil days from d to as-of, never negative (a later date is never selected). Stale when age > `monitoring.stale_price_days` (criterion 3).
7. Row classification. Each position row (account, instrument) and each cash row (account, currency). Reasons are checked in this order:
   - `PRICE_NEVER`: no selected close (holdings only).
   - `FX_NEVER`: the currency is not the base and there is no selected rate.
   - `FIGURE_OUT_OF_RANGE`: value = product of `toNumber(stored string)` over quantity, close, rate (holding) or amount, rate (cash). Out of range when it is not finite, its magnitude is 1e13 or more, or it is 0 while no stored figure is 0. The product order is the Tech Lead's.
   - Otherwise the row is valued.
8. Totals. N = valued rows; M = all rows; V = sum of valued row values (no range check needed, below 2e19). Coverage reads "valued N of M holdings (x.xx%)" via `formatWeight(N/M)`; with M = 0 it is the count alone. "Below 100%" is N < M.
9. Weight gate (ADR-0017 d9). If V <= 0 (binary64, not its display), or any weight-based value side has a magnitude of 1e9 or more or is not finite: exactly one `WEIGHTS_UNAVAILABLE`, with a fixed message by cause; no weight, drift, cap or bucket figure, and no breach. Exit 0.
10. Weight-based figures (only past step 9):
   - position weights (value / V);
   - sleeve weights: the sum of valued instrument rows by master `sleeve`, plus every valued cash row when a sleeve has id `cash` exactly;
   - otherwise the "Cash (no sleeve)" line;
   - no-sleeve instruments counted in V and listed as gaps;
   - drift abs = w - t, rel = (w - t)/t, only for t > 0;
   - position weight at market;
   - cash buckets from valued cash rows only: permanent = floor x V, excess = cash - permanent.
11. Breaches.
   - Drift: |toBasisPoints(value)| > toBasisPoints(limit) on each band. The relative band applies only for t > 0. A limit side of 1e9 or more is skipped and shown as one fixed text.
   - Cap at market: toBasisPoints(w) > toBasisPoints(position_max_at_market).
   - Excess: a breach only with an explicit `excess_must_be_labelled: true`, plus warning `EXCESS_LABELS_UNAVAILABLE` (criterion 6).
12. Output. `succeed` with `data`, text or `--json`. Stored figures are echoed as stored strings (criterion 24). Computed figures go through `num.ts` only. Exit 0 whenever step 4 passed.

STATES (of one row at one as-of; derived on every read, stored nowhere, ADR-0017 d5)
held -> {PRICE_NEVER | FX_NEVER | FIGURE_OUT_OF_RANGE | valued}. Every transition is fixed by the reason order above. A valued row is also {ok | stale} through its close and rate ages. Transitions over time come only from new writes: `prices set` adds a close or a rate (PRICE_NEVER -> valued or FX_NEVER; FX_NEVER -> valued; stale -> ok), `positions import` changes rows, and `policy set` changes the base, thresholds or sleeves. The command outcomes are {exit 2 refusal (usage, gate, head, read fault) | exit 0 with weights | exit 0 with WEIGHTS_UNAVAILABLE}. There is no partial-weights state (ADR-0017 d9 alternatives).

INPUTS: the `--as-of` date; the policy version (base_currency, sleeves[id,target], drift_band, cash.floor, cash.excess_must_be_labelled, limits.position_max_at_market, monitoring.stale_price_days; policy figures are YAML numbers, not decimal strings); the position version (positions[account, instrument, quantity, cost_basis, currency], cash[account, currency, amount]; decimal strings); instruments.yaml (id -> sleeve); prices/<d>.yaml (closes[instrument, close, currency], fx[base, quote, rate]; decimal strings, the date is the file name).
OUTPUTS: as-of; selection with dates, ages, stale flags and the `prices=` id; V; coverage; unvalued rows (account, instrument or currency, quantity, cost basis, currency, reason; stored strings); position and sleeve weights; the "Cash (no sleeve)" line; no-sleeve gaps; drift (abs pp, rel %); cap at market; cash buckets; breaches; warnings. The `data` key layout is not ruled anywhere (SA-Q72).

RULES BUILT HERE (code at 43bc461 has none of them yet): `toBasisPoints` and the conversion function in num.ts, with the 1e13 and 1e9 constants beside LIMIT; `WEIGHTS_UNAVAILABLE` in codes.ts and docs/commands.md (codes.test.ts count +1, owner sign-off); LOCALES +sv_SE, +tr_TR. Already on main: `readPricesFile` (src/core/prices/file.ts), `readStoredPolicy`, `readVersion`, `parseVersion`, `readMaster`/`readInstruments`, the formatters, and the gate. Registered: `POLICY_HEAD_NONE`, `POSITIONS_HEAD_NONE`, `EXCESS_LABELS_UNAVAILABLE`.

INTEGRATION POINTS: src/cli/main.ts (gate and warning order); src/core/book/versions.ts (heads, versions); src/core/policy/schema.ts; src/core/positions/version.ts; src/core/instruments/master.ts; src/core/prices/file.ts; src/core/model/num.ts; src/core/codes.ts with docs/commands.md; test/helpers/determinism.ts; test/helpers/positions-book.ts (`storeLedgered`, the only way to put a position version in a test book on main, since `positions import` is CAP-017, In Analysis); downstream CAP-023 (shares the domain, `toBasisPoints` and the warning) and CAP-027/028/030 (`prices=` id, the unvalued count).
