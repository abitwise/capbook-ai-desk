---
id: 20261206T112133Z-software-engineer-decision-376cba6c
kind: decision
by: software-engineer
at: 2026-12-06T11:21:33.107Z
verified_by: 
confidence: UNKNOWN - verify
refs:
  - CAP-022
supersedes: 
seal: sha256:571e78c789c24d529c42151586ce8075cba8d2b1e54cf9aab7dce5bba1b940c0
---

Software Engineer (senior), subtask cap-022-dev, 2026-12-06. CAP-022 build decisions on branch grugops/ticket-to-pr-CAP-022 (worktree /tmp/capdesk-cap022), cut from local main 43bc461. Built against Tech Lead plan 20261206T101937Z-tech-lead-decision-4b30db7f and addendum 20261206T102147Z-tech-lead-decision-791cabbe. Every name the plan fixed is kept: toNumber, isZeroDecimal, toBasisPoints, ROW_BOUND, SHARE_BOUND (num.ts); civilDays (date.ts); buildSelection (src/core/prices/selection.ts); listPriceDates and readLatestPrices (prices/file.ts); src/core/compute/figures.ts and command.ts; computeCommand registered after pricesSetCommand; the product order (q x close) x rate and amount x rate; the text lines and fixed texts; the d14 read order; the warning order.

DEVIATIONS FROM THE PLAN (each recorded here, none changes a criterion)
1. Breach predicates. figures.ts exports driftOver(value, limit) and capOver(weight, limit), so criterion 10 runs on the breach functions as the plan's T4 asks. The cap test takes no absolute value (ADR-0002 rule 5 table: value > limit); the drift tests do.
2. Version reads. command.ts reads each head in its own function (loadPolicy, loadPositions), the loadKeyed precedent of positions/commands.ts, so the version bytes go out of scope on return (NFR-15).
3. Heavy child (criterion 18), positions shape. The plan said "cash-only, all in the base currency, at the largest row count the store accepts". Cash rows are keyed by (account, currency), so an all-base-currency version holds at most one row per account and cannot reach the bound. The test uses the positions-diff-heap builder the plan names: one-character accounts cycling every three-capital currency, 258835 rows at the P4 bound. With base EUR and the prices-heap W1 rates file, most rows are FX_NEVER, so the 258835-row unvalued list is in the output (37981036 bytes of JSON), the heavier output shape. The master is the policy-heap JSON-flow shape at the P4 bound (105240 rows); the policy is 185032 sleeves, 6291450 bytes.
4. Test order in T4. The figures module was written before its unit tests in one pass, not test-first per behaviour (quality.tdd is "encouraged"). T1, T2, T3 and T5 went red first.
5. Criterion 26, policy set. See the risk in the observation note: at 43bc461 policy set never emits EXCESS_LABELS_UNAVAILABLE. Not changed here; the message test runs on policy validate and compute.

DROPPED, as the plan dropped them: a prices index or cache, inverse or crossed rates, account ages, a floor breach, the exclusion line, an as-of refusal, partial weights, a per-row cap, filter flags, a src/index.ts export, touching the prices ZERO, any timeout raise.
