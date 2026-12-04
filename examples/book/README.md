# Example book (synthetic)

The shared synthetic inputs behind the M0 exit, the golden files and the public demo. Every name, account, identifier and amount is invented; nothing here is a real holding, account or person. The ISIN-shaped ids start with `ZZ`, a user-assigned prefix, so no real security matches them.

These are inputs that setup turns into a book. They are laid out to be copied as a whole into a fresh book's `.capdesk/scratch/inputs/`. They are not a book, and they hold no adapter output.

As of: 2026-11-27

Preset: `kit/presets/passive-core` (ADR-0027). The preset ships in the kit; it is not copied here.

## Files

- `README.md` this file.
- `instruments.yaml` the instrument list: 5 instruments, each with `isin`, `symbol` and a preset `sleeve`. `BOND-EUR-CORP` has no exposures (the coverage gap). `EQ-EM-USD` is a USD fund (the second currency).
- `account-a.csv` the generic CSV export of account `DEMO-A-0001`: 2 positions and 1 cash row.
- `account-b.csv` the generic CSV export of account `DEMO-B-0002`: 3 positions and 1 cash row.
- `prices-2026-11-27.yaml` manual closes for all 5 instruments and the one FX rate, in the form `prices set` writes. The Bookkeeper transcribes it with `prices set`; it is never copied into `prices/`.

The CSV rows name holdings by `isin` and `symbol`, never by the capdesk `instrument` id, so the first import of each account adds mapping entries (ADR-0014).

## Designed state

At the as-of, every holding is valued (full coverage). Weights are of V, the total EUR value, to 4 dp.

| sleeve | weight |
| --- | --- |
| equity-global | 0.5634 |
| equity-em | 0.1346 |
| bonds | 0.2454 |
| cash | 0.0566 |

Cash share of V: 0.0566

The 4 weights sum to 1.0000. Cash is above the 0.05 floor, so excess cash is shown with no breach, and inside the `cash` sleeve's band (0.0375 to 0.0625). Every other sleeve is inside both bands. No limit is breached.

## Intended breach

- `equity-em` is out of balance on the relative band: its weight 0.1346 is 34.6% above its 0.10 target, against the 25% relative band, while its absolute drift of 3.46 points is inside the 5-point band. It is here on purpose, so the status pack, the golden files and the agent evaluations see one real breach figure computed by the core, and so setup is shown to store the facts and report the breach.

## Hand working

Rate: 1 USD = 0.915 EUR (the direct pair `USD` to `EUR`; valuation never inverts a rate). EUR value = quantity x close x rate.

| holding | account | sleeve | quantity | close | rate | EUR value |
| --- | --- | --- | --- | --- | --- | --- |
| `EQ-WORLD-A` | A | equity-global | 420 | 162.35 EUR | 1 | 68187.00 |
| `BOND-EUR-GOV` | A | bonds | 643 | 52.18 EUR | 1 | 33551.74 |
| cash | A | cash | | | 1 | 7740.00 |
| `EQ-WORLD-B` | B | equity-global | 920 | 48.70 EUR | 1 | 44804.00 |
| `EQ-EM-USD` | B | equity-em | 900 | 32.78 USD | 0.915 | 26994.33 |
| `BOND-EUR-CORP` | B | bonds | 340 | 46.07 EUR | 1 | 15663.80 |
| cash | B | cash | | | 1 | 3610.80 |

Total value V: 200551.67 EUR

- equity-global: 68187.00 + 44804.00 = 112991.00, 112991.00 / 200551.67 = 0.563401, so 0.5634.
- equity-em: 900 x 32.78 = 29502.00 USD, x 0.915 = 26994.33, 26994.33 / 200551.67 = 0.134600, so 0.1346.
- bonds: 33551.74 + 15663.80 = 49215.54, 49215.54 / 200551.67 = 0.245401, so 0.2454.
- cash: 7740.00 + 3610.80 = 11350.80, 11350.80 / 200551.67 = 0.056598, so 0.0566.
- equity-em drift: (0.134600 - 0.10) / 0.10 = +34.6% relative, +3.46 points absolute.
- largest single instrument: `EQ-WORLD-A`, 68187.00 / 200551.67 = 0.3400 at market (limit 0.65); at cost 61250.00 / 189429.30 = 0.3233 (limit 0.60).

Look-through maxima use the exposures in `instruments.yaml`. The reading is ADR-0017 decision 10: a gap adds 0 to every name, and the denominator is V. `BOND-EUR-CORP` has no exposures, so it is the one gap (15663.80 of V). The "gap counted as zero" column is `compute`'s figure.

| measure | gap counted as zero (compute's figure) | gap excluded (stricter check, not compute's reading) | limit |
| --- | --- | --- | --- |
| largest sector (technology: 33510.23) | 0.1671 | 0.1812 | 0.30 |
| largest country (US: 68262.26) | 0.3404 | 0.3692 | 0.50 |
| non-euro share (123270.51) | 0.6147 | 0.6667 | 0.75 |

The "gap excluded" column divides by V less 15663.80, which is 184887.87. It is a stricter sanity bound only: it shows the limits still hold if the gap were removed from the denominator. `compute` does not report it.

Coverage of each look-through dimension is a share of V: (V - 15663.80) / V = 184887.87 / 200551.67 = 0.9219, with 1 gap (`BOND-EUR-CORP`).

Cash rows are known data, not gaps:

- Sector and country each show one fixed line for cash, with its share of V: "Cash (no sector)" 0.0566 and "Cash (no country)" 0.0566. Neither line is a name, and neither is ever tested against a limit.
- The sector names plus "Cash (no sector)" equal the coverage 0.9219, and so do the country names plus "Cash (no country)".
- In currency, cash counts under its own currency. All the cash here is EUR, so the non-euro share stays 0.6147; USD cash would add to it.

Largest sector value: 68187.00 x 0.24 + 44804.00 x 0.22 + 26994.33 x 0.27. Largest country value: 68187.00 x 0.62 + 44804.00 x 0.58. Non-euro value: 68187.00 x 0.86 + 44804.00 x 0.84 + 26994.33 x 1.
