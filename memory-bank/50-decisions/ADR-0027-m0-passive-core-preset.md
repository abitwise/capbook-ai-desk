# ADR-0027: The M0 passive-core preset — sleeves, targets, bands, cash floor, limits

## Status

accepted — approved by the owner (Olger Oeselg) on 2026-11-27 without adjustments; recorded by the Orchestrator in context `owner-decisions`. Original proposal text follows.

Was: proposed — awaiting owner approval (2026-11-27, Architect/Design, subtask gf-arch8). Owner decision 2A of the second set (context `owner-decisions`, note 20261127T224416Z-orchestrator-decision-1ca3a5ae): the Architect proposes the preset values, and the owner approves or adjusts them in one pass. Nothing here is accepted until the owner answers. When the owner approves, the Orchestrator records the answer, and this status becomes `accepted` with the owner's adjustments written in place. Once accepted, it unblocks CAP-013, CAP-014, CAP-037, CAP-043 and CAP-049.

The structural rule this preset depends on (cash rows count in the sleeve `cash`) is not part of this proposal. It is ADR-0017 decision 8 (gf-arch8), accepted on Architect authority, because any policy with a `cash` sleeve needs it, the design 9.1 example included.

## Context

Design 17 M0 ships one preset. Design 9.1 says its example values "are examples, not defaults to ship", and design 18 leaves preset default thresholds to the builder. CAP-013 chose passive core because it holds no single stocks, so the Challenger question and exploration do not arise at M0 setup.

The preset must use exactly the M0 policy schema 1 (ADR-0006, ADR-0017):
- `schema`, `base_currency`;
- `sleeves[] {id, target, vehicles?}`, targets summing to 1 within 1e-9;
- `drift_band {abs_pp, rel_pct}`;
- `cash {floor, excess_must_be_labelled}`;
- `limits {position_max_at_cost, position_max_at_market, sector_max, country_max, non_base_currency_max}`;
- `monitoring {stale_price_days, stale_positions_days}`.

Values already fixed by the owner: `excess_must_be_labelled: false` (decision 13), `stale_price_days: 7` and `stale_positions_days: 45` (decision 14).

The Strategist bar (design 6.3, CAP-013 criterion 2): every policy field names the one strategy sentence that states it.

Copying the design 9.1 example would not work for passive core. It has a `stocks` sleeve. Its position caps (0.06 at cost, 0.10 at market) would breach on day one for a single global index fund. Its country cap (0.20) and non-base-currency cap (0.30) would breach for any euro investor holding a global equity fund, because such a fund is mostly non-euro and has one dominant country. A preset that breaches at target teaches the owner to ignore breaches, and that costs owner time (NFR-11).

## Decision

**1. Files.** `kit/presets/passive-core/strategy.md` (the strategy text) and `kit/presets/passive-core/policy.yaml` (the policy draft). How a policy field cites its sentence (for example a YAML comment holding a sentence label) is CAP-013's choice. `policy set` re-serialises the stored version, so comments in the draft never reach the book.

**2. The policy draft.**

```yaml
schema: 1
base_currency: EUR
sleeves:
  - { id: equity-global, target: 0.60 }
  - { id: equity-em,     target: 0.10 }
  - { id: bonds,         target: 0.25 }
  - { id: cash,          target: 0.05 }
drift_band: { abs_pp: 5, rel_pct: 25 }
cash: { floor: 0.05, excess_must_be_labelled: false }
limits:
  position_max_at_cost: 0.60
  position_max_at_market: 0.65
  sector_max: 0.30
  country_max: 0.50
  non_base_currency_max: 0.75
monitoring: { stale_price_days: 7, stale_positions_days: 45 }
```

The targets sum to exactly 1.00. No sleeve names `vehicles`.

**3. The strategy sentences each field cites.** The preset `strategy.md` states at least these sentences (wording may be polished in CAP-013, meaning may not):

| Field | Strategy sentence |
|---|---|
| (whole preset) | "This portfolio is a passive core: it holds broad index funds and no single stocks." |
| `base_currency` | "The portfolio is measured in euros." |
| `sleeves[equity-global]` | "Sixty percent is held in broad global equity index funds." |
| `sleeves[equity-em]` | "Ten percent is held in emerging-markets equity index funds." |
| `sleeves[bonds]` | "Twenty-five percent is held in euro government and investment-grade bond funds." |
| `sleeves[cash]`, `cash.floor` | "Five percent is held as cash, a permanent reserve that is never invested." |
| `cash.excess_must_be_labelled` | "Cash above the reserve is reported, and needs no written plan yet." |
| `drift_band` | "A sleeve is out of balance when it is more than 5 percentage points from its target, or more than a quarter of its target away from it, whichever comes first." |
| `limits.position_max_at_market` | "No single fund is more than 65% of the portfolio at market value." |
| `limits.position_max_at_cost` | "No purchase takes a single fund above 60% of the portfolio at cost." |
| `limits.sector_max` | "No single sector is more than 30% of the portfolio, looking through the funds." |
| `limits.country_max` | "No single country is more than half of the portfolio, looking through the funds." |
| `limits.non_base_currency_max` | "Bonds and cash are held in euros. Currency risk is taken only through equities, and at most 75% of the portfolio is outside the euro." |
| `monitoring` | "Prices older than 7 days and account positions older than 45 days are flagged as stale." |
| `schema` | none: a format field, not a strategy choice. CAP-013's criterion 2 check exempts it. |

**4. Why each value.**
- **EUR base.** The design's only worked example uses EUR. The preset is a starting point: the owner changes the base currency at gate 1, and the Strategist rewrites the currency sentence with it.
- **Four sleeves: 60 / 10 / 25 / 5.** A plain global equity, emerging-markets, bond and cash split, 70% equity. Two sleeves exercise the relative band: equity-em (10% target, so a quarter of it is 2.5 pp, tighter than 5 pp) and cash (1.25 pp). The other two exercise the absolute band: equity-global (5 pp is tighter than 15 pp) and bonds (5 pp is tighter than 6.25 pp). So the example book can show both band types without a contrived policy.
- **No vehicles.** Vehicles must name instruments in the owner's own master (ADR-0006), so a preset cannot know them. M0 has no solvers, which are the only readers of vehicles (design 10.2, M1). The Strategist adds vehicles at gate 1 only when the owner names the funds.
- **Drift band 5 pp or 25% relative.** The design example's band, also the widely used "5/25" rebalancing rule of thumb for passive portfolios. Either trigger breaches (design 9.1).
- **Cash floor 0.05, equal to the cash target.** The reserve is the whole cash sleeve, so one sentence states both fields. Cash above 5% is excess and, with labelling off in M0, is shown as an amount with no breach (ADR-0017). It also shows as cash-sleeve drift once it passes the relative band. That is the honest signal that new money is waiting to be invested.
- **Position caps 0.65 at market, 0.60 at cost.** In a passive core, one global fund can hold the whole largest sleeve. At market the cap sits at the largest target plus its absolute band, so it breaches when that sleeve breaches and not earlier. At cost the cap equals the largest target, so a buy never takes one fund past its sleeve's target. The cap at cost is checked on buys only (design 9.1), so M0 never evaluates it, but schema 1 requires the field.
- **Sector 0.30, country 0.50.** High enough that a portfolio at target, holding broad index funds, does not breach. Low enough to catch a sector or country tilt the owner did not intend. The look-through shares of any real index fund are the owner's to confirm (ADR-0006 `exposures`). Whether a given world index stays under 50% in one country is `UNKNOWN - verify` against the owner's actual funds. The owner adjusts the figure at gate 1 if not.
- **Non-base currency 0.75.** The equity sleeves total 0.70 and may be entirely non-euro. Bonds and cash are euro. The cap is equity's share plus its 5 pp band.
- **Monitoring 7 and 45.** Owner decision 14, written explicitly as ADR-0017 requires.

**5. The example book (CAP-014), as constraints only.** The fixture is BA/PM's ticket. This ADR fixes only what follows from the preset:
- every fixture instrument's `sleeve` is one of `equity-global`, `equity-em`, `bonds`, `cash`;
- the example policy is the preset as approved, so `policy validate` passes on it;
- a holding in a second currency (CAP-014) is a non-euro fund, which also gives `non_base_currency_max` something to measure.

Whether the example is built to show a deliberate breach (for example equity-em outside its relative band) is for BA/PM with the CAP-014 and CAP-022 golden files.

## Alternatives

- **The design 9.1 example values.** Rejected (Context): a stocks sleeve, and caps that breach for a single index fund.
- **Three sleeves (equity, bonds, cash) or a two-fund 80/20.** Simpler, but no sleeve below 20% target, so the relative band would never trigger first on the example book, and that rendering path would go untested.
- **Cash target 0 with a floor.** A sleeve with target 0 is judged on the absolute band only (FEAT-004), so held cash would read as drift away from zero every month. A 5% cash target matches the floor and reads as intended.
- **Vehicles in the preset.** Rejected: they would name instruments the owner may not hold, and nothing in M0 reads them.
- **The owner supplies every value.** The owner chose option A (the Architect proposes, the owner approves in one pass), to save owner time.

## Consequences

- On approval: CAP-013 writes the two files from sections 2 and 3, and its criteria 1 and 2 become checkable. CAP-014 gets its sleeve ids. CAP-037, CAP-043 and CAP-049 lose their preset blocker.
- Every value is a starting point the owner changes at setup gate 1 (FEAT-002). After setup, a change is a policy change through `policy set` (M0) or the decision journal (M1).
- A schema change that breaks the preset fails CI (CAP-013 test notes).
- No new code, field or ADR rule. NFR-09 is untouched: the preset is plain markdown and YAML.

## Rollback

The preset is kit data. Before M7: edit the two files, regenerate the example book's golden files, and amend this ADR. A book already set up from the preset is not affected, because its policy versions are immutable and carry every field explicitly (ADR-0017).
