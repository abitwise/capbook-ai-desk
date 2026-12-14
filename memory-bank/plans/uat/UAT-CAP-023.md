# UAT-CAP-023: compute concentration and coverage gaps, owner acceptance pack

- Ticket: CAP-023 (memory-bank/plans/tickets/CAP-023.md), 19 criteria. In UAT.
- Candidate: `27fc430fd8bf0054e9342f3947bf79ad06134f7d` on `grugops/qe-CAP-023`. It holds the product head `baa7e48817f11666651df5f4660fc3f939f45ff7` on `grugops/ticket-to-pr-CAP-023` and adds two QE test files (`test/cli/cap023-qe.test.ts`, 23 tests; `test/core/compute/concentration-cap023-qe.test.ts`, 4 tests) and nothing else. So `src/`, `docs/` and `examples/` at the candidate are exactly `baa7e488`'s. `baa7e488` already holds local main `e906931a` (batch 46). Local main `f77493e4` (2026-12-14) has no change under `src/`, `test/`, `docs/`, `examples/`, `package.json` or `vitest.config.ts` since `e906931a`.
- Accepting human: the owner, Olger Oeselg. Nobody else can sign this pack, and no agent signs it.
- Written by the UAT Planner on 2026-12-14 (task `cap023-uat`, context `cap-023`, routing note 3801b52d). The pack notes carry the ref `UAT-CAP-023`.
- Rehearsal: U1 to U15 were run end to end and in order by the UAT Planner on 2026-12-14 (08:35Z to 08:37Z), on fresh scratch books, under `sh` (dash) on Linux with Node v26.14.0 and npm 11.21.3. The blocks were taken out of this file as written, with only `U` and the checkout path replaced, including U1's `git archive`, `npm ci` and `npm run build`. Every expected result below was seen. All 226 lines of the expected-output blocks appear verbatim in the run's output, and every exit code, warning, id and commit count in the bullets matched. An earlier draft run of the same steps gave the same figures. For U13 only, the same book was also read by a build of local main `f77493e4` (CAP-022 alone), which showed weights. In the UAT Planner's own worktree at the candidate (`npm ci`, build), the six U15 test files also ran one at a time under `taskset -c 0`, 75/75. No suite lock was taken, and there was no heavy or full run. The rehearsal is not a sign-off.
- Time for you: about 60 minutes. Setup takes 5 to 10 minutes, depending on how fast `npm ci` runs. The 14 scenarios after it take about 50 minutes, mostly reading output. U15 (the test files) is optional and takes about 2 minutes.

## Goal

CAP-022 gave you `capdesk compute`: values, weights, drift, cash buckets and the cap at market. CAP-023 adds **concentration**: how much of the portfolio sits in each sector, each country and each currency, checked against the three limits in your policy (`sector_max`, `country_max`, `non_base_currency_max`).

A concentration figure only means something if you can see how much of the portfolio it covers. So for each of the three dimensions you also see:

- a **coverage** figure: the share of the portfolio value V whose look-through is known;
- every **gap**: each held, valued instrument that has no exposure map for that dimension in `instruments.yaml`, listed by id.

The rules you are judging:

- **Only maps you confirmed count.** Nothing is filled in. A fund with no sector map is a sector gap and adds nothing to any sector. A fund's own `currency` never stands in for a missing currency map.
- **Cash is cash.** In sector and country, cash is its own line, "Cash (no sector)" and "Cash (no country)", is never a gap, and is never tested against a limit. In currency, cash counts under its own currency.
- **A breach uses the figure you see.** The share and the limit are both rounded to two decimals of a percent first; only a share strictly above its limit after rounding is a breach. 30.01% against 30.00% is a breach; 30.00% against 30.00% is not.
- **Non-base currency is one sum.** The non-base limit is tested on the sum of every currency other than your base. Single currencies are shown, not tested.
- **Names are your text.** Sector, country and currency names are used exactly as written: `Technology` and `technology` are two sectors, and a name such as `constructor` is just a name.
- **When the value is not above 0, or a share is too large to show,** no concentration figure is shown and no concentration breach is raised, and it says why. The gap lists are still shown.

It is still a read: compute writes nothing to the book.

## Entry criteria (all met on 2026-12-14 unless marked)

- [x] Engineer: built on `grugops/ticket-to-pr-CAP-023` (8 commits from `0abf5e96`, E-1..E-5 one commit each), merged forward with main (batch 46) as `baa7e488`. Typecheck, lint, prettier, licences and build exit 0. Under the suite lock: the criterion 7 heavy child exit 0 at 1536 MiB (maxRSS 1562 MiB, child wall 32.4 s), the CAP-022 heavy child exit 0 (maxRSS 1522 MiB), and a throwaway 1280 MiB headroom copy exit 0 (maxRSS 1392 MiB). Two full runs at `baa7e488`: gate form 9124/9124 with 0 skipped and the registry clean, and `npm test -- --maxWorkers=1` 9124/9124. Notes dc1e4bce, 3710fd37, a2694c28, f48355af.
- [x] Tech Lead plan 75c472fb (senior, size L, one PR) and the Architect's ADR-0017 decision 15 (note dd5f5866).
- [x] QE/E2E PASS against criteria 1 to 6 and 8 to 19, with 27 more tests at `27fc430f`. 5 mutation checks, all caught. Single-file runs only: the engineer's files 137/137 and QE's 27/27. Criterion 2's goldens checked by hand. Gaps G-1 to G-5. Notes 489ff15b, 3de00c24, 3c3dac0b.
- [x] Security/NFR PASS_WITH_RISKS at ASVS L1, no required fix, no finding, nothing high. Risk R-023-1 LOW; INFO-1 to INFO-3. Notes bc401e1a, c20789d1.
- [x] R-023-1 accepted as LOW by the Orchestrator under your standing delegation (ecadf64c), with you as risk owner, **on condition** that a heap probe runs before merge (L1). You may overrule. Compliance: covered by the CAP-068 C5 disclosure, the same route as CAP-022 (your decision d21d5905). Orchestrator note 3801b52d.
- [ ] Not an entry condition, but needed before merge: your sign-off by name of "CAP-023 E-1..E-5" (see "Before merge").
- [ ] Not met, and not needed for UAT: the R-023-1 heap probe, a full-suite run with the 27 QE tests in it, the two gate runs of an integration batch, a run of the compute tests on a tree that also holds CAP-128, and hosted CI. They come after your answer (see "Before merge").
- [ ] You have Node 26.13.0 or later, npm, git and a POSIX shell. Write your shell down in the sign-off (`ps -p $$ -o comm=`). Nobody has run this pack in zsh or on macOS, so either is new evidence.

## Test users and data

No test user is needed: capdesk is single-user, and you act as the owner with the default `interactive` profile.

All data is synthetic. Every book is built under `~/capdesk-uat-023`, outside the repository and outside any real book. No real account, holding or person appears. Every made-up fund has a `ZZ0UAT023…` ISIN-shaped id that belongs to no real security, and the account is `UAT-X` (or `A` in U14).

| book | built from | used in |
|---|---|---|
| `book` | the example book at the candidate (`examples/book`): the passive-core preset policy, 5 instruments (BOND-EUR-CORP has no exposure maps on purpose), accounts DEMO-A-0001 and DEMO-B-0002, the closes and rate of 2026-11-27 | U2 to U4, U11 |
| `gap` | two funds, one with no sector map; then a third fund that is never priced | U5 |
| `cur` | a euro fund, EUR and USD cash; then a dollar fund with no currency map | U6 |
| `cash` | one fund split over two sectors and two countries, with cash at 5%, then at 60% | U7 |
| `sector` | a technology fund and a mixed fund, priced on three dates around the 30% sector limit | U8 |
| `ccy` | a sterling, a yen and a German fund, priced on three dates around the 80% country limit and the 20% non-base limit | U9 |
| `names` | four funds whose sector names are `constructor`, `toString`, `energy` at 0, `utilities`, `Technology` and `technology` | U10 |
| `ovd` | one fund with no sector map and an overdrawn account: V = 0, then V = 1000.00 | U11 |
| `big` | two very large funds and a very large overdraft, so V = 1.00 | U12 |
| `sleeve` | two money-market funds in the cash sleeve and a very large overdraft, so V = 1.00 | U13 |
| `all` | the criterion 17 book: three funds that raise all seven breach types | U14 |

Most small books use the policy file `policy-open.yaml` made in U5: one `equity` sleeve at 100%, very wide drift bands (100 points, 1000%) and every limit at 100%, so that no drift, cap or concentration breach gets in the way unless a step lowers a limit on purpose.

Helpers, all defined in U1:

- `bookcheck <book>` prints the book's uncommitted changes (expected: none) and its commit count;
- `quiet <command>` runs a setup command, hides its normal output and prints `exit <code>`; warnings and errors still show;
- `conc <file>` shows only the lines of a compute text output that CAP-023 adds, plus the `value:` line and the concentration breach lines;
- `jget <field> …` reads `compute --json` and prints the named fields of `data`;
- `jkeys` prints the top-level keys of `data`.

## Pass rule

A step passes when you see every listed result. These are fails:

- a different exit code;
- an extra or missing error or warning;
- a figure, name, order or line that differs from the one listed;
- a book change after a `compute` (compute must never write), or a commit count that differs;
- anything you would not want in front of you when you look at your own portfolio, even if it matches the list. Say which line, and why.

The `sha256:` ids come from file bytes alone, so they should match exactly. If one differs but every figure matches, note it and carry on. QE checks that the bytes are the same on every machine (NFR-01); it is not a business fail.

Always pass `--as-of`. Without it, compute uses today's date and the ages change.

Write down the step and what you saw.

## Scenarios

Run the blocks in one terminal, in order, from `$U/in`. Paste them as they are. They hold no `#` comments and no `!`, so zsh takes them too. The helpers and the files made in one block are used in later ones, so keep the same terminal.

### U1 Setup: build the candidate and make an empty scratch book (entry)

```sh
U=~/capdesk-uat-023
mkdir -p "$U/src" "$U/bin" "$U/in"
cd <your capbook-ai-desk checkout>
git archive 27fc430fd8bf0054e9342f3947bf79ad06134f7d | tar -x -C "$U/src"
cd "$U/src" && npm ci && npm run build
printf '#!/bin/sh\nexec node %s/dist/cli/index.js "$@"\n' "$U/src" > "$U/bin/capdesk" && chmod +x "$U/bin/capdesk"
export PATH="$U/bin:$PATH"
command -v capdesk
bookcheck() { git -C "$1" status --short; echo "commits: $(git -C "$1" rev-list --count HEAD)"; }
quiet() { "$@" > /dev/null; echo "exit $?"; }
conc() { grep -E '^(value|concentration|sector|country|currency|Cash \(no (sector|country)\)|non-base|breach: (sector|country|non_base))' "$1"; }
jget() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const d=JSON.parse(s).data;for(const k of process.argv.slice(1)){let v=d;for(const p of k.split("."))v=v==null?v:v[p];console.log(k+" = "+JSON.stringify(v))}})' "$@"; }
jkeys() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(Object.keys(JSON.parse(s).data).join(" ")))'; }
cd "$U/in"
capdesk init --book ../book
bookcheck ../book
```

Expected:
- `npm ci` and `npm run build` end without an error. npm may print `install-scripts` warnings about esbuild; they are not errors.
- `command -v capdesk` names `$U/bin/capdesk`.
- `init` prints `initialised a book in …/capdesk-uat-023/book`.
- `bookcheck`: no change lines, `commits: 1`.

### U2 Load the example book (setup for U3, U4 and U11)

```sh
cp "$U/src/examples/book/account-a.csv" "$U/src/examples/book/account-b.csv" .
quiet capdesk policy set "$U/src/kit/presets/passive-core/policy.yaml" --approval "UAT CAP-023: preset policy" --book ../book
quiet capdesk instruments set "$U/src/examples/book/instruments.yaml" --approval "UAT CAP-023: example instruments" --book ../book
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --expect-head none --approval "UAT CAP-023: account A" --book ../book; echo "exit $?"
capdesk positions import account-b.csv --account DEMO-B-0002 --as-of 2026-11-27 --expect-head sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc --approval "UAT CAP-023: account B" --book ../book; echo "exit $?"
quiet capdesk prices set BOND-EUR-CORP 46.07 --date 2026-11-27 --currency EUR --book ../book
quiet capdesk prices set BOND-EUR-GOV 52.18 --date 2026-11-27 --currency EUR --book ../book
quiet capdesk prices set EQ-EM-USD 32.78 --date 2026-11-27 --currency USD --book ../book
quiet capdesk prices set EQ-WORLD-A 162.35 --date 2026-11-27 --currency EUR --book ../book
quiet capdesk prices set EQ-WORLD-B 48.70 --date 2026-11-27 --currency EUR --book ../book
quiet capdesk prices set USD/EUR 0.915 --date 2026-11-27 --currency EUR --book ../book
bookcheck ../book
```

Expected:
- `exit 0` for the policy and for the instruments.
- Account A prints `id: sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc`, `file: positions/0001-3777859fada7f662.yaml` and `exit 0`.
- Account B prints `id: sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090`, `file: positions/0002-52a4eebb784f74b4.yaml` and `exit 0`.
- Six more `exit 0` lines, one per close or rate.
- `commits: 11`.

### U3 The example book's concentration (criteria 2 and 16)

```sh
capdesk compute --as-of 2026-11-27 --book ../book > example.txt; echo "exit $?"
diff example.txt "$U/src/test/fixtures/compute/example.golden.txt"
grep -A1 '^limits:' example.txt
conc example.txt
capdesk compute --as-of 2026-11-27 --json --book ../book | jget exposure_gaps limits
```

Expected:
- `exit 0`.
- `diff` shows exactly one changed line, line 2: the golden file has `positions: sha256:660fa2c6…` because the test suite builds its position version directly rather than through `positions import`. Every other line, every figure included, is the same as the golden file.
- `grep -A1` shows CAP-022's `limits:` line unchanged, with exactly one new line after it carrying your three concentration limits (criterion 16):

```text
limits: drift abs 5.00 pp, drift rel 25.00%, position max at market 65.00%
concentration limits: sector max 30.00%, country max 50.00%, non-base currency max 75.00%
```

- `conc` shows these lines:

```text
value: 200551.67 EUR
concentration limits: sector max 30.00%, country max 50.00%, non-base currency max 75.00%
sector: "consumer", value: 27059.28, share: 13.49%
sector: "energy", value: 8257.14, share: 4.12%
sector: "financials", value: 27820.53, share: 13.87%
sector: "government", value: 30196.57, share: 15.06%
sector: "healthcare", value: 13558.92, share: 6.76%
sector: "industrials", value: 15306.54, share: 7.63%
sector: "materials", value: 2159.55, share: 1.08%
sector: "other", value: 15668.33, share: 7.81%
sector: "technology", value: 33510.23, share: 16.71%
Cash (no sector): value: 11350.80, share: 5.66%
sector coverage: 92.19%, gaps: 1
country: "CN", value: 8098.30, share: 4.04%
country: "DE", value: 13903.29, share: 6.93%
country: "ES", value: 6039.31, share: 3.01%
country: "FR", value: 13903.29, share: 6.93%
country: "GB", value: 4967.68, share: 2.48%
country: "IN", value: 5398.87, share: 2.69%
country: "IT", value: 7381.38, share: 3.68%
country: "JP", value: 7227.50, share: 3.60%
country: "TW", value: 4589.04, share: 2.29%
country: "US", value: 68262.26, share: 34.04%
country: "other", value: 33766.15, share: 16.84%
Cash (no country): value: 11350.80, share: 5.66%
country coverage: 92.19%, gaps: 1
currency: "CNY", value: 8098.30, share: 4.04%
currency: "EUR", value: 61617.36, share: 30.72%
currency: "GBP", value: 4967.68, share: 2.48%
currency: "INR", value: 5398.87, share: 2.69%
currency: "JPY", value: 7227.50, share: 3.60%
currency: "TWD", value: 4589.04, share: 2.29%
currency: "USD", value: 68262.26, share: 34.04%
currency: "other", value: 24726.87, share: 12.33%
currency coverage: 92.19%, gaps: 1
non-base currency: 61.47%
sector gaps: 1
sector gap: BOND-EUR-CORP
country gaps: 1
country gap: BOND-EUR-CORP
currency gaps: 1
currency gap: BOND-EUR-CORP
```

- `jget` prints:

```text
exposure_gaps = {"country":["BOND-EUR-CORP"],"currency":["BOND-EUR-CORP"],"sector":["BOND-EUR-CORP"]}
limits = {"country_max_pct":"50.00","drift_abs_pp":"5.00","drift_rel_pct":"25.00","non_base_currency_max_pct":"75.00","position_max_at_market_pct":"65.00","sector_max_pct":"30.00"}
```

Check by hand, against U4 of the CAP-022 pack and `examples/book/instruments.yaml`:
- BOND-EUR-CORP has no exposure maps, so it is the one gap in all three dimensions. Its weight is 7.81%, and each coverage is 100% − 7.81% = 92.19%.
- The nine sector shares add up to 86.53%. With "Cash (no sector)" at 5.66% (the cash weight, 11350.80 of V) that is 92.19%, the coverage. The same holds for country.
- In currency, cash counts under EUR, so there is no cash line. Non-base currency 61.47% is the currency coverage 92.19% minus EUR's 30.72%.
- `other` is a name the example master uses for "the rest". It is a name like any other, not a gap.
- No concentration breach: the largest sector, `technology`, is 16.71% against 30%; the largest country, `US`, is 34.04% against 50%; non-base is 61.47% against 75%. The one breach in the file is still CAP-022's `breach: drift_rel, sleeve: "equity-em"`.

### U4 The same answer every time, and compute never writes (NFR-01)

```sh
capdesk compute --as-of 2026-11-27 --json --book ../book > run1.json
TZ=Pacific/Auckland LANG=tr_TR.UTF-8 capdesk compute --as-of 2026-11-27 --json --book ../book > run2.json
capdesk compute --as-of 2026-11-27 --json --profile readonly --book ../book > run3.json
cmp run1.json run2.json && cmp run1.json run3.json && echo ALL-SAME
sha256sum run1.json
bookcheck ../book
```

Expected:
- `ALL-SAME`: a second run, a run in another time zone and locale, and a run under the read-only profile give the same bytes. The Turkish locale does not need to be installed.
- `sha256sum` prints `24126f74d5d9b44b5e3cb5a717108775af810f4cb89a8cf1793994bbdb2834c7  run1.json`. On macOS use `shasum -a 256 run1.json`.
- `bookcheck`: no change lines, `commits: 11`.

### U5 A fund with no sector map is a gap; a fund with no price is not (criteria 1 and 12)

MAPPED (800.00) has all three maps. NO-SECTOR (200.00) has a country and a currency map but no sector map. NEVER-PRICED has no maps at all and is never priced; it is held only in the second step.

```sh
cat > policy-open.yaml <<'EOF'
schema: 1
base_currency: EUR
sleeves:
  - { id: equity, target: 1.00 }
drift_band: { abs_pp: 100, rel_pct: 1000 }
cash: { floor: 0, excess_must_be_labelled: false }
limits:
  position_max_at_cost: 1.00
  position_max_at_market: 1.00
  sector_max: 1.00
  country_max: 1.00
  non_base_currency_max: 1.00
EOF
cat > funds-gap.yaml <<'EOF'
- id: MAPPED
  name: Mapped Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023001
  symbol: MAPD
  exposures:
    sector: { industrials: 1 }
    country: { DE: 1 }
    currency: { EUR: 1 }
- id: NO-SECTOR
  name: No Sector Map Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023002
  symbol: NSEC
  exposures:
    country: { FR: 1 }
    currency: { EUR: 1 }
- id: NEVER-PRICED
  name: Never Priced Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023003
  symbol: NVRP
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023001,MAPD,8,800.00,EUR,\nUAT-X,position,ZZ0UAT023002,NSEC,2,200.00,EUR,\n' > gap.csv
capdesk init --book ../gap > /dev/null
quiet capdesk policy set policy-open.yaml --approval "UAT CAP-023: open limits" --book ../gap
quiet capdesk instruments set funds-gap.yaml --approval "UAT CAP-023: gap funds" --book ../gap
capdesk positions import gap.csv --account UAT-X --as-of 2026-11-27 --expect-head none --approval "UAT CAP-023: gap book" --book ../gap; echo "exit $?"
quiet capdesk prices set MAPPED 100.00 --date 2026-11-27 --currency EUR --book ../gap
quiet capdesk prices set NO-SECTOR 100.00 --date 2026-11-27 --currency EUR --book ../gap
capdesk compute --as-of 2026-11-27 --book ../gap > gap.txt; echo "exit $?"
conc gap.txt
capdesk compute --as-of 2026-11-27 --json --book ../gap | jget exposure_gaps.sector concentration.sector.coverage_pct
bookcheck ../gap
```

Expected:
- `exit 0` twice; the import prints `id: sha256:faf4fae3ff5860c760f8bbfd0e98e1301f8e21d01acf1b9b32e04a8af51397e1`, `file: positions/0001-faf4fae3ff5860c7.yaml` and `exit 0`; then `exit 0` twice, and compute `exit 0`.
- `conc`:

```text
value: 1000.00 EUR
concentration limits: sector max 100.00%, country max 100.00%, non-base currency max 100.00%
sector: "industrials", value: 800.00, share: 80.00%
Cash (no sector): value: 0.00, share: 0.00%
sector coverage: 80.00%, gaps: 1
country: "DE", value: 800.00, share: 80.00%
country: "FR", value: 200.00, share: 20.00%
Cash (no country): value: 0.00, share: 0.00%
country coverage: 100.00%, gaps: 0
currency: "EUR", value: 1000.00, share: 100.00%
currency coverage: 100.00%, gaps: 0
non-base currency: 0.00%
sector gaps: 1
sector gap: NO-SECTOR
country gaps: 0
currency gaps: 0
```

- `jget`: `exposure_gaps.sector = ["NO-SECTOR"]` and `concentration.sector.coverage_pct = "80.00"`.
- `commits: 6`.
- What it means: NO-SECTOR adds nothing to any sector (no sector is guessed for it), so sector coverage is (1000 − 200) / 1000 = 80.00% with 1 gap. Its country and currency maps still count, so those dimensions are complete. The cash line is shown at 0.00 even with no cash.

Now the account also holds 5 units of NEVER-PRICED, which has no close at all:

```sh
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023001,MAPD,8,800.00,EUR,\nUAT-X,position,ZZ0UAT023002,NSEC,2,200.00,EUR,\nUAT-X,position,ZZ0UAT023003,NVRP,5,500.00,EUR,\n' > gap2.csv
capdesk positions import gap2.csv --account UAT-X --as-of 2026-11-27 --expect-head sha256:faf4fae3ff5860c760f8bbfd0e98e1301f8e21d01acf1b9b32e04a8af51397e1 --approval "UAT CAP-023: add a fund with no price" --book ../gap; echo "exit $?"
capdesk compute --as-of 2026-11-27 --book ../gap > gap2.txt; echo "exit $?"
grep -E '^(coverage|unvalued)' gap2.txt
conc gap2.txt | grep -E '^(value|sector)'
bookcheck ../gap
```

Expected:
- The import prints `id: sha256:4885e9a3ccce1fede11e448875cb59ccdfc035c5d0727d48e7db819eba9bcfcf`, `file: positions/0002-4885e9a3ccce1fed.yaml` and `exit 0`. Compute `exit 0`.
- The filtered lines:

```text
coverage: valued 2 of 3 holdings (66.67%)
unvalued position: account: "UAT-X", instrument: NEVER-PRICED, quantity: 5, cost basis: 500.00, currency: EUR, reason: PRICE_NEVER
value: 1000.00 EUR
sector: "industrials", value: 800.00, share: 80.00%
sector coverage: 80.00%, gaps: 1
sector gaps: 1
sector gap: NO-SECTOR
```

- `commits: 7`.
- What it means: NEVER-PRICED has no sector map either, but it is not a sector gap and the count stays 1. A holding that cannot be valued is outside the portfolio value V, so it is outside concentration too; the valuation `coverage:` line (66.67%) and its `unvalued position:` line already tell you about it.

### U6 Currency: cash counts under its own currency; a fund's own currency is no map (criteria 8 and 10)

Base EUR. EUR-FUND (800.00) is mapped to EUR. The account holds EUR cash 100.00 and USD cash 200.00, which at a USD/EUR rate of 0.50 is 100.00 EUR. USD-FUND is a fund whose master `currency` is USD but which has **no** currency map; it is held only in the second step.

```sh
cat > funds-cur.yaml <<'EOF'
- id: EUR-FUND
  name: Euro Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023011
  symbol: EURF
  exposures:
    sector: { industrials: 1 }
    country: { DE: 1 }
    currency: { EUR: 1 }
- id: USD-FUND
  name: Dollar Fund, no currency map (synthetic)
  type: fund
  currency: USD
  sleeve: equity
  isin: ZZ0UAT023012
  symbol: USDF
  exposures:
    sector: { technology: 1 }
    country: { US: 1 }
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023011,EURF,8,800.00,EUR,\nUAT-X,cash,,,,,EUR,100.00\nUAT-X,cash,,,,,USD,200.00\n' > cur.csv
capdesk init --book ../cur > /dev/null
quiet capdesk policy set policy-open.yaml --approval "UAT CAP-023: open limits" --book ../cur
quiet capdesk instruments set funds-cur.yaml --approval "UAT CAP-023: currency funds" --book ../cur
capdesk positions import cur.csv --account UAT-X --as-of 2026-11-27 --expect-head none --approval "UAT CAP-023: currency book" --book ../cur; echo "exit $?"
quiet capdesk prices set EUR-FUND 100.00 --date 2026-11-27 --currency EUR --book ../cur
quiet capdesk prices set USD-FUND 1.00 --date 2026-11-27 --currency USD --book ../cur
quiet capdesk prices set USD/EUR 0.50 --date 2026-11-27 --currency EUR --book ../cur
capdesk compute --as-of 2026-11-27 --book ../cur > cur.txt; echo "exit $?"
conc cur.txt
capdesk compute --as-of 2026-11-27 --json --book ../cur | jget concentration.currency exposure_gaps.currency
```

Expected:
- `exit 0` twice; the import prints `id: sha256:c11b3fad0e2ba21868dcd651eecc95db72777fcf106a44f0de43218d1f5ba9de`, `file: positions/0001-c11b3fad0e2ba218.yaml` and `exit 0`; three more `exit 0`, and compute `exit 0`.
- `conc`:

```text
value: 1000.00 EUR
concentration limits: sector max 100.00%, country max 100.00%, non-base currency max 100.00%
sector: "industrials", value: 800.00, share: 80.00%
Cash (no sector): value: 200.00, share: 20.00%
sector coverage: 100.00%, gaps: 0
country: "DE", value: 800.00, share: 80.00%
Cash (no country): value: 200.00, share: 20.00%
country coverage: 100.00%, gaps: 0
currency: "EUR", value: 900.00, share: 90.00%
currency: "USD", value: 100.00, share: 10.00%
currency coverage: 100.00%, gaps: 0
non-base currency: 10.00%
sector gaps: 0
country gaps: 0
currency gaps: 0
```

- `jget`:

```text
concentration.currency = {"coverage_pct":"100.00","names":[{"name":"EUR","share_pct":"90.00","value":"900.00"},{"name":"USD","share_pct":"10.00","value":"100.00"}]}
exposure_gaps.currency = []
```

- What it means: USD cash is listed under USD at 10.00%, and that is the whole non-base share. Cash is not a currency gap, and `currency` has no cash field. In sector and country, both cash rows together are the cash line (200.00, 20.00%).

Now the account also holds 200 units of USD-FUND at 1.00 USD (100.00 EUR):

```sh
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023011,EURF,8,800.00,EUR,\nUAT-X,position,ZZ0UAT023012,USDF,200,200.00,USD,\nUAT-X,cash,,,,,EUR,100.00\nUAT-X,cash,,,,,USD,200.00\n' > cur2.csv
capdesk positions import cur2.csv --account UAT-X --as-of 2026-11-27 --expect-head sha256:c11b3fad0e2ba21868dcd651eecc95db72777fcf106a44f0de43218d1f5ba9de --approval "UAT CAP-023: add the dollar fund" --book ../cur; echo "exit $?"
capdesk compute --as-of 2026-11-27 --book ../cur > cur2.txt; echo "exit $?"
conc cur2.txt | grep -E '^(value|currency|non-base)'
grep -E '^(sector|country) coverage' cur2.txt
bookcheck ../cur
```

Expected:
- The import prints `id: sha256:bf2934b702ebdb76fb6622364433c183068aed327d29ed93d97f460b6de42a78`, `file: positions/0002-bf2934b702ebdb76.yaml` and `exit 0`. Compute `exit 0`.
- The filtered lines:

```text
value: 1100.00 EUR
currency: "EUR", value: 900.00, share: 81.82%
currency: "USD", value: 100.00, share: 9.09%
currency coverage: 90.91%, gaps: 1
non-base currency: 9.09%
currency gaps: 1
currency gap: USD-FUND
sector coverage: 100.00%, gaps: 0
country coverage: 100.00%, gaps: 0
```

- `commits: 8`.
- What it means: USD-FUND's master says USD, but that is the currency it is priced in, not a look-through you confirmed. So it is a currency gap, and USD stays at the cash's 100.00. The non-base share is 100.00 / 1100.00 = 9.09%: the share computed without that fund in the numerator. Its sector and country maps still count.

### U7 Cash in sector and country is its own line and is never tested (criterion 9)

The policy lowers `sector_max` and `country_max` to 50%. SPLIT-FUND is half `energy`, half `utilities`, half DE, half FR. First with EUR cash 50.00 of V 1000.00, then with cash 600.00.

```sh
sed -e 's/sector_max: 1.00/sector_max: 0.50/' -e 's/country_max: 1.00/country_max: 0.50/' policy-open.yaml > policy-half.yaml
cat > funds-cash.yaml <<'EOF'
- id: SPLIT-FUND
  name: Split Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023021
  symbol: SPLT
  exposures:
    sector: { energy: 0.5, utilities: 0.5 }
    country: { DE: 0.5, FR: 0.5 }
    currency: { EUR: 1 }
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023021,SPLT,950,950.00,EUR,\nUAT-X,cash,,,,,EUR,50.00\n' > cash.csv
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023021,SPLT,400,400.00,EUR,\nUAT-X,cash,,,,,EUR,600.00\n' > cash2.csv
capdesk init --book ../cash > /dev/null
quiet capdesk policy set policy-half.yaml --approval "UAT CAP-023: sector and country max 50%" --book ../cash
quiet capdesk instruments set funds-cash.yaml --approval "UAT CAP-023: split fund" --book ../cash
capdesk positions import cash.csv --account UAT-X --as-of 2026-11-27 --expect-head none --approval "UAT CAP-023: cash 5%" --book ../cash; echo "exit $?"
quiet capdesk prices set SPLIT-FUND 1.00 --date 2026-11-27 --currency EUR --book ../cash
capdesk compute --as-of 2026-11-27 --book ../cash > cash.txt; echo "exit $?"
conc cash.txt | grep -E '^(value|concentration|sector|country|Cash|breach)'
capdesk compute --as-of 2026-11-27 --json --book ../cash | jget concentration.sector.cash concentration.country.cash exposure_gaps.sector
capdesk positions import cash2.csv --account UAT-X --as-of 2026-11-27 --expect-head sha256:e4552e09184f3e0c18fb14b42e22f01b80675a8055ad3b88a419ec694e0bd6a4 --approval "UAT CAP-023: cash 60%" --book ../cash; echo "exit $?"
capdesk compute --as-of 2026-11-27 --book ../cash > cash2.txt; echo "exit $?"
grep -E '^(value|sector|country|Cash \(no (sector|country)\)|breach)' cash2.txt
bookcheck ../cash
```

Expected:
- `exit 0` twice; the first import prints `id: sha256:e4552e09184f3e0c18fb14b42e22f01b80675a8055ad3b88a419ec694e0bd6a4`, `file: positions/0001-e4552e09184f3e0c.yaml` and `exit 0`; one more `exit 0`, and compute `exit 0`.
- The first `conc` (cash 5%):

```text
value: 1000.00 EUR
concentration limits: sector max 50.00%, country max 50.00%, non-base currency max 100.00%
sector: "energy", value: 475.00, share: 47.50%
sector: "utilities", value: 475.00, share: 47.50%
Cash (no sector): value: 50.00, share: 5.00%
sector coverage: 100.00%, gaps: 0
country: "DE", value: 475.00, share: 47.50%
country: "FR", value: 475.00, share: 47.50%
Cash (no country): value: 50.00, share: 5.00%
country coverage: 100.00%, gaps: 0
sector gaps: 0
country gaps: 0
```

- `jget`:

```text
concentration.sector.cash = {"share_pct":"5.00","value":"50.00"}
concentration.country.cash = {"share_pct":"5.00","value":"50.00"}
exposure_gaps.sector = []
```

- The second import prints `id: sha256:06315510be4d79e9ac88e0bb11486a3021c213bbc4eec5d2aeab4c9792e14982`, `file: positions/0002-06315510be4d79e9.yaml` and `exit 0`. Compute `exit 0`, and the lines (cash 60%):

```text
value: 1000.00 EUR
sector: "energy", value: 200.00, share: 20.00%
sector: "utilities", value: 200.00, share: 20.00%
Cash (no sector): value: 600.00, share: 60.00%
sector coverage: 100.00%, gaps: 0
country: "DE", value: 200.00, share: 20.00%
country: "FR", value: 200.00, share: 20.00%
Cash (no country): value: 600.00, share: 60.00%
country coverage: 100.00%, gaps: 0
sector gaps: 0
country gaps: 0
breaches: none
```

- `commits: 6`.
- What it means: each time, the names plus the cash line add up to the coverage (47.50 + 47.50 + 5.00 = 100.00; 20 + 20 + 60 = 100). Cash at 60% is above the 50% sector and country limits and raises no breach: cash is not a sector or a country.

### U8 The sector limit uses the figure you see (criteria 3 and 4)

`sector_max` is 30%. TECH-FUND is all `technology`; MIXED-FUND is spread over four other sectors. V is 1000000.00 on each of three dates. Technology is 40%, then 30.0051%, then 30.0049%.

```sh
sed 's/sector_max: 1.00/sector_max: 0.30/' policy-open.yaml > policy-sector.yaml
cat > funds-sector.yaml <<'EOF'
- id: TECH-FUND
  name: Technology Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023031
  symbol: TECF
  exposures:
    sector: { technology: 1 }
    country: { US: 1 }
    currency: { EUR: 1 }
- id: MIXED-FUND
  name: Mixed Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023032
  symbol: MIXF
  exposures:
    sector: { energy: 0.25, financials: 0.25, healthcare: 0.25, utilities: 0.25 }
    country: { DE: 1 }
    currency: { EUR: 1 }
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023031,TECF,1,300000.00,EUR,\nUAT-X,position,ZZ0UAT023032,MIXF,1,700000.00,EUR,\n' > sector.csv
capdesk init --book ../sector > /dev/null
quiet capdesk policy set policy-sector.yaml --approval "UAT CAP-023: sector max 30%" --book ../sector
quiet capdesk instruments set funds-sector.yaml --approval "UAT CAP-023: sector funds" --book ../sector
quiet capdesk positions import sector.csv --account UAT-X --as-of 2026-11-27 --expect-head none --approval "UAT CAP-023: sector book" --book ../sector
quiet capdesk prices set TECH-FUND 400000.00 --date 2026-11-27 --currency EUR --book ../sector
quiet capdesk prices set MIXED-FUND 600000.00 --date 2026-11-27 --currency EUR --book ../sector
quiet capdesk prices set TECH-FUND 300051.00 --date 2026-11-28 --currency EUR --book ../sector
quiet capdesk prices set MIXED-FUND 699949.00 --date 2026-11-28 --currency EUR --book ../sector
quiet capdesk prices set TECH-FUND 300049.00 --date 2026-11-29 --currency EUR --book ../sector
quiet capdesk prices set MIXED-FUND 699951.00 --date 2026-11-29 --currency EUR --book ../sector
for d in 2026-11-27 2026-11-28 2026-11-29; do capdesk compute --as-of $d --book ../sector > sector-$d.txt; echo "$d exit $?"; grep -E '^(value|sector: "technology"|breach)' sector-$d.txt; done
capdesk compute --as-of 2026-11-27 --json --book ../sector | jget breaches
bookcheck ../sector
```

Expected:
- Nine `exit 0` lines for the setup.
- The three dates:

```text
2026-11-27 exit 0
value: 1000000.00 EUR
sector: "technology", value: 400000.00, share: 40.00%
breach: sector_max, sector: "technology"
2026-11-28 exit 0
value: 1000000.00 EUR
sector: "technology", value: 300051.00, share: 30.01%
breach: sector_max, sector: "technology"
2026-11-29 exit 0
value: 1000000.00 EUR
sector: "technology", value: 300049.00, share: 30.00%
breaches: none
```

- `jget` prints the one breach of 2026-11-27 in full:

```text
breaches = [{"account":null,"country":null,"instrument":null,"sector":"technology","sleeve":null,"type":"sector_max"}]
```

- `commits: 10`.
- What it means: 40% is a breach and names its sector. 30.0051% shows as 30.01%, above 30.00%, so it is a breach. 30.0049% shows as 30.00%, equal to the limit, so it is not. You never see a breach that the figure on screen does not explain. MIXED-FUND's four sectors (15.00% to 17.50%) stay under the limit throughout.

### U9 The country limit, and the non-base limit on the sum (criteria 5 and 13)

`country_max` is 80% and `non_base_currency_max` is 20%. GBP-FUND is all GB and GBP, JPY-FUND all JP and JPY, DE-FUND all DE and EUR. V is 10000.00 on each of three dates.

```sh
sed -e 's/country_max: 1.00/country_max: 0.80/' -e 's/non_base_currency_max: 1.00/non_base_currency_max: 0.20/' policy-open.yaml > policy-ccy.yaml
cat > funds-ccy.yaml <<'EOF'
- id: GBP-FUND
  name: Sterling Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023041
  symbol: GBPF
  exposures:
    sector: { other: 1 }
    country: { GB: 1 }
    currency: { GBP: 1 }
- id: JPY-FUND
  name: Yen Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023042
  symbol: JPYF
  exposures:
    sector: { other: 1 }
    country: { JP: 1 }
    currency: { JPY: 1 }
- id: DE-FUND
  name: German Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023043
  symbol: DEUF
  exposures:
    sector: { other: 1 }
    country: { DE: 1 }
    currency: { EUR: 1 }
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023041,GBPF,1,1000.00,EUR,\nUAT-X,position,ZZ0UAT023042,JPYF,1,1000.00,EUR,\nUAT-X,position,ZZ0UAT023043,DEUF,1,8000.00,EUR,\n' > ccy.csv
capdesk init --book ../ccy > /dev/null
quiet capdesk policy set policy-ccy.yaml --approval "UAT CAP-023: country max 80%, non-base max 20%" --book ../ccy
quiet capdesk instruments set funds-ccy.yaml --approval "UAT CAP-023: three funds" --book ../ccy
quiet capdesk positions import ccy.csv --account UAT-X --as-of 2026-11-27 --expect-head none --approval "UAT CAP-023: currency limit book" --book ../ccy
quiet capdesk prices set GBP-FUND 1000.00 --date 2026-11-27 --currency EUR --book ../ccy
quiet capdesk prices set JPY-FUND 1000.00 --date 2026-11-27 --currency EUR --book ../ccy
quiet capdesk prices set DE-FUND 8000.00 --date 2026-11-27 --currency EUR --book ../ccy
quiet capdesk prices set JPY-FUND 1001.00 --date 2026-11-28 --currency EUR --book ../ccy
quiet capdesk prices set DE-FUND 7999.00 --date 2026-11-28 --currency EUR --book ../ccy
quiet capdesk prices set GBP-FUND 999.00 --date 2026-11-29 --currency EUR --book ../ccy
quiet capdesk prices set JPY-FUND 1000.00 --date 2026-11-29 --currency EUR --book ../ccy
quiet capdesk prices set DE-FUND 8001.00 --date 2026-11-29 --currency EUR --book ../ccy
for d in 2026-11-27 2026-11-28 2026-11-29; do capdesk compute --as-of $d --book ../ccy > ccy-$d.txt; echo "$d exit $?"; grep -E '^(value|country: "DE"|currency: |non-base|breach)' ccy-$d.txt; done
capdesk compute --as-of 2026-11-28 --json --book ../ccy | jget breaches
capdesk compute --as-of 2026-11-29 --json --book ../ccy | jget breaches
bookcheck ../ccy
```

Expected:
- Eleven `exit 0` lines for the setup.
- The three dates:

```text
2026-11-27 exit 0
value: 10000.00 EUR
country: "DE", value: 8000.00, share: 80.00%
currency: "EUR", value: 8000.00, share: 80.00%
currency: "GBP", value: 1000.00, share: 10.00%
currency: "JPY", value: 1000.00, share: 10.00%
non-base currency: 20.00%
breaches: none
2026-11-28 exit 0
value: 10000.00 EUR
country: "DE", value: 7999.00, share: 79.99%
currency: "EUR", value: 7999.00, share: 79.99%
currency: "GBP", value: 1000.00, share: 10.00%
currency: "JPY", value: 1001.00, share: 10.01%
non-base currency: 20.01%
breach: non_base_currency_max
2026-11-29 exit 0
value: 10000.00 EUR
country: "DE", value: 8001.00, share: 80.01%
currency: "EUR", value: 8001.00, share: 80.01%
currency: "GBP", value: 999.00, share: 9.99%
currency: "JPY", value: 1000.00, share: 10.00%
non-base currency: 19.99%
breach: country_max, country: "DE"
```

- `jget`:

```text
breaches = [{"account":null,"country":null,"instrument":null,"sector":null,"sleeve":null,"type":"non_base_currency_max"}]
breaches = [{"account":null,"country":"DE","instrument":null,"sector":null,"sleeve":null,"type":"country_max"}]
```

- `commits: 12`.
- What it means:
  - 2026-11-27: DE at exactly 80.00% and non-base at exactly 20.00% are each equal to their limit, so neither is a breach.
  - 2026-11-28: GBP 10.00% and JPY 10.01% are each far under 20%, but together they are 20.01%, 1 point of a hundredth above the limit: exactly one breach, on the sum, naming no currency. No single currency is ever tested.
  - 2026-11-29: DE at 80.01% is 1 point of a hundredth above its limit: exactly one breach, naming DE.

### U10 Names are your text, used exactly as written (criteria 6 and 19)

Four funds of 250.00 each. OBJ-FUND's sectors are `constructor` (60%) and `toString` (40%): names that are also programming words. UTIL-FUND lists `energy` at 0 and `utilities` at 1. TECH-UPPER is `Technology` and TECH-LOWER is `technology`.

```sh
cat > funds-names.yaml <<'EOF'
- id: OBJ-FUND
  name: Odd Names Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023051
  symbol: OBJF
  exposures:
    sector: { constructor: 0.6, toString: 0.4 }
    country: { DE: 1 }
    currency: { EUR: 1 }
- id: UTIL-FUND
  name: Utilities Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023052
  symbol: UTLF
  exposures:
    sector: { energy: 0, utilities: 1 }
    country: { DE: 1 }
    currency: { EUR: 1 }
- id: TECH-UPPER
  name: Upper Case Tech Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023053
  symbol: TECU
  exposures:
    sector: { Technology: 1 }
    country: { DE: 1 }
    currency: { EUR: 1 }
- id: TECH-LOWER
  name: Lower Case Tech Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023054
  symbol: TECL
  exposures:
    sector: { technology: 1 }
    country: { DE: 1 }
    currency: { EUR: 1 }
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023051,OBJF,1,250.00,EUR,\nUAT-X,position,ZZ0UAT023052,UTLF,1,250.00,EUR,\nUAT-X,position,ZZ0UAT023053,TECU,1,250.00,EUR,\nUAT-X,position,ZZ0UAT023054,TECL,1,250.00,EUR,\n' > names.csv
capdesk init --book ../names > /dev/null
quiet capdesk policy set policy-open.yaml --approval "UAT CAP-023: open limits" --book ../names
quiet capdesk instruments set funds-names.yaml --approval "UAT CAP-023: name funds" --book ../names
quiet capdesk positions import names.csv --account UAT-X --as-of 2026-11-27 --expect-head none --approval "UAT CAP-023: names book" --book ../names
for f in OBJ-FUND UTIL-FUND TECH-UPPER TECH-LOWER; do quiet capdesk prices set $f 250.00 --date 2026-11-27 --currency EUR --book ../names; done
capdesk compute --as-of 2026-11-27 --book ../names > names.txt; echo "exit $?"
grep -E '^(value|sector)' names.txt
capdesk compute --as-of 2026-11-27 --json --book ../names | jget concentration.sector.names
bookcheck ../names
```

Expected:
- Seven `exit 0` lines for the setup, then compute `exit 0`.
- The lines:

```text
value: 1000.00 EUR
sector: "Technology", value: 250.00, share: 25.00%
sector: "constructor", value: 150.00, share: 15.00%
sector: "energy", value: 0.00, share: 0.00%
sector: "technology", value: 250.00, share: 25.00%
sector: "toString", value: 100.00, share: 10.00%
sector: "utilities", value: 250.00, share: 25.00%
sector coverage: 100.00%, gaps: 0
sector gaps: 0
```

- `jget`:

```text
concentration.sector.names = [{"name":"Technology","share_pct":"25.00","value":"250.00"},{"name":"constructor","share_pct":"15.00","value":"150.00"},{"name":"energy","share_pct":"0.00","value":"0.00"},{"name":"technology","share_pct":"25.00","value":"250.00"},{"name":"toString","share_pct":"10.00","value":"100.00"},{"name":"utilities","share_pct":"25.00","value":"250.00"}]
```

- `commits: 8`.
- What it means: `constructor` and `toString` are ordinary sectors with their share of OBJ-FUND (150.00 and 100.00). `Technology` and `technology` are two sectors and are never merged. `energy` is listed at 0.00 because you named it. The order is a fixed character order (capitals before lower case), the same on every machine, not alphabetical as a dictionary would sort.

### U11 No value, and coverage below zero (criteria 14 and 18)

NOSEC-FUND has no sector map. First it is worth 1000.00 and the account is overdrawn by 1000.00, so V is 0. Then it is worth 5000.00 against an overdraft of 4000.00, so V is 1000.00.

```sh
cat > funds-ovd.yaml <<'EOF'
- id: NOSEC-FUND
  name: Fund without a sector map (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023061
  symbol: NSCF
  exposures:
    country: { DE: 1 }
    currency: { EUR: 1 }
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023061,NSCF,1,1000.00,EUR,\nUAT-X,cash,,,,,EUR,-1000.00\n' > ovd.csv
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023061,NSCF,5,5000.00,EUR,\nUAT-X,cash,,,,,EUR,-4000.00\n' > ovd2.csv
capdesk init --book ../ovd > /dev/null
quiet capdesk policy set policy-open.yaml --approval "UAT CAP-023: open limits" --book ../ovd
quiet capdesk instruments set funds-ovd.yaml --approval "UAT CAP-023: one fund" --book ../ovd
capdesk positions import ovd.csv --account UAT-X --as-of 2026-11-27 --expect-head none --approval "UAT CAP-023: V is 0" --book ../ovd; echo "exit $?"
quiet capdesk prices set NOSEC-FUND 1000.00 --date 2026-11-27 --currency EUR --book ../ovd
capdesk compute --as-of 2026-11-27 --book ../ovd > ovd.txt; echo "exit $?"
grep -E '^(value|limits|concentration|weights|cash buckets|sector|country|currency|non-base|breach)' ovd.txt
capdesk compute --as-of 2026-11-27 --json --book ../ovd | jget concentration exposure_gaps breaches limits.sector_max_pct
capdesk compute --as-of 2026-11-27 --json --book ../ovd | jkeys
capdesk compute --as-of 2026-11-27 --json --book ../book | jkeys
capdesk positions import ovd2.csv --account UAT-X --as-of 2026-11-27 --expect-head sha256:88a020af86f82bfdb579961cc84e8d40e7273ce9da367d4c02aa8fe7a108af90 --approval "UAT CAP-023: overdraft, V 1000" --book ../ovd; echo "exit $?"
capdesk compute --as-of 2026-11-27 --book ../ovd > ovd2.txt; echo "exit $?"
grep -E '^(value|sector|Cash \(no sector\))' ovd2.txt
capdesk compute --as-of 2026-11-27 --json --book ../ovd | jget concentration.sector.coverage_pct exposure_gaps.sector
bookcheck ../ovd
```

Expected:
- `exit 0` twice. The first import prints `id: sha256:88a020af86f82bfdb579961cc84e8d40e7273ce9da367d4c02aa8fe7a108af90`, `file: positions/0001-88a020af86f82bfd.yaml`, the warning `capdesk: CASH_NEGATIVE: the cash amount is negative for account UAT-X in EUR (file: ovd.csv, line: 3)` and `exit 0`. One more `exit 0`.
- The first compute prints the warning `capdesk: WEIGHTS_UNAVAILABLE: portfolio value is not above 0, so no weight-based figure is computed`, then `exit 0`, and the lines:

```text
value: 0.00 EUR
limits: drift abs 100.00 pp, drift rel 1000.00%, position max at market 100.00%
concentration limits: sector max 100.00%, country max 100.00%, non-base currency max 100.00%
weights: not computed (see warnings)
cash buckets: not computed (see warnings)
concentration: not computed (see warnings)
sector gaps: 1
sector gap: NOSEC-FUND
country gaps: 0
currency gaps: 0
```

- `jget`:

```text
concentration = null
exposure_gaps = {"country":[],"currency":[],"sector":["NOSEC-FUND"]}
breaches = []
limits.sector_max_pct = "100.00"
```

- The two `jkeys` lines are the same: `base_currency breaches cash_buckets concentration coverage exposure_gaps inputs limits no_sleeve prices unvalued value weights`. A program reading `--json` finds the same keys whether or not the figures could be computed.
- The second import prints `id: sha256:3568ff82f9a45f86cd0c4b42820d173c305e0c687de6f764025a0eb8c9073916`, `file: positions/0002-3568ff82f9a45f86.yaml`, the `CASH_NEGATIVE` warning for `ovd2.csv` line 3, and `exit 0`. The second compute prints `exit 0` with no `WEIGHTS_UNAVAILABLE`, and:

```text
value: 1000.00 EUR
Cash (no sector): value: -4000.00, share: -400.00%
sector coverage: -400.00%, gaps: 1
sector gaps: 1
sector gap: NOSEC-FUND
```

- `jget`: `concentration.sector.coverage_pct = "-400.00"` and `exposure_gaps.sector = ["NOSEC-FUND"]`.
- `commits: 6`.
- What it means: with V at 0, no share can be computed, so none is shown and no concentration breach is raised, and the warning says why; the gap is still listed. With V at 1000.00, the gap is worth 5000.00, five times V, so coverage is (1000 − 5000) / 1000 = −400.00%. It is shown as computed, like a weight above 100% in the same book, rather than hidden or capped (ADR-0017 decision 15 (d)).

### U12 A share too large to show (criterion 15)

No cash sleeve in the policy. BIG-1 and BIG-2 have no sleeve and are all `technology`, with no country or currency map. Each is worth 500000000.25; the account is overdrawn by 999999999.50, so V is 1.00. Each fund's weight (about 5 × 10^8 times V) and the cash line are still inside the range compute can show, so CAP-022 alone shows weights for this book. Only the technology share (about 10^9 times V) is outside.

```sh
cat > funds-big.yaml <<'EOF'
- id: BIG-1
  name: Large Fund One (synthetic)
  type: fund
  currency: EUR
  isin: ZZ0UAT023071
  symbol: BIG1
  exposures:
    sector: { technology: 1 }
- id: BIG-2
  name: Large Fund Two (synthetic)
  type: fund
  currency: EUR
  isin: ZZ0UAT023072
  symbol: BIG2
  exposures:
    sector: { technology: 1 }
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023071,BIG1,1,1.00,EUR,\nUAT-X,position,ZZ0UAT023072,BIG2,1,1.00,EUR,\nUAT-X,cash,,,,,EUR,-999999999.50\n' > big.csv
capdesk init --book ../big > /dev/null
quiet capdesk policy set policy-open.yaml --approval "UAT CAP-023: open limits" --book ../big
quiet capdesk instruments set funds-big.yaml --approval "UAT CAP-023: two large funds" --book ../big
quiet capdesk positions import big.csv --account UAT-X --as-of 2026-11-27 --expect-head none --approval "UAT CAP-023: V is 1.00" --book ../big
quiet capdesk prices set BIG-1 500000000.25 --date 2026-11-27 --currency EUR --book ../big
quiet capdesk prices set BIG-2 500000000.25 --date 2026-11-27 --currency EUR --book ../big
capdesk compute --as-of 2026-11-27 --book ../big > big.txt; echo "exit $?"
grep -E '^(value|no sleeve|weights|cash buckets|concentration|sector|country|currency|non-base|breach)' big.txt
capdesk compute --as-of 2026-11-27 --json --book ../big | jget weights cash_buckets concentration breaches exposure_gaps
bookcheck ../big
```

Expected:
- `exit 0` twice, then the warning `capdesk: CASH_NEGATIVE: the cash amount is negative for account UAT-X in EUR (file: big.csv, line: 4)` and `exit 0`, then `exit 0` twice.
- Compute prints the warning `capdesk: WEIGHTS_UNAVAILABLE: a share is out of the range compute can show, so no weight-based figure is computed`, then `exit 0`, and the lines:

```text
value: 1.00 EUR
no sleeve: BIG-1
no sleeve: BIG-2
concentration limits: sector max 100.00%, country max 100.00%, non-base currency max 100.00%
weights: not computed (see warnings)
cash buckets: not computed (see warnings)
concentration: not computed (see warnings)
sector gaps: 0
country gaps: 2
country gap: BIG-1
country gap: BIG-2
currency gaps: 2
currency gap: BIG-1
currency gap: BIG-2
```

- `jget`:

```text
weights = null
cash_buckets = null
concentration = null
breaches = []
exposure_gaps = {"country":["BIG-1","BIG-2"],"currency":["BIG-1","BIG-2"],"sector":[]}
```

- `commits: 6`.
- What it means: one figure that cannot be shown turns off every weight-based figure, CAP-022's included, with a fixed message. The gap lists are still shown. Nothing shown is wrong; less is shown.

### U13 The cash line in a cash-sleeve book (INFO-2, a behaviour change from CAP-022)

The policy has one `cash` sleeve. MMF-P and MMF-Q are money-market funds in that sleeve, 600000000.00 each, fully mapped. The account is overdrawn by 1199999999.00, so V is 1.00. Every fund weight, every name share and the cash sleeve's weight (100%) are inside the range. Only the "Cash (no sector)" line, the overdraft over V, is outside.

```sh
cat > policy-cash.yaml <<'EOF'
schema: 1
base_currency: EUR
sleeves:
  - { id: cash, target: 1.00 }
drift_band: { abs_pp: 100, rel_pct: 1000 }
cash: { floor: 0, excess_must_be_labelled: false }
limits:
  position_max_at_cost: 1.00
  position_max_at_market: 1.00
  sector_max: 1.00
  country_max: 1.00
  non_base_currency_max: 1.00
EOF
cat > funds-sleeve.yaml <<'EOF'
- id: MMF-P
  name: Money Market Fund P (synthetic)
  type: fund
  currency: EUR
  sleeve: cash
  isin: ZZ0UAT023081
  symbol: MMFP
  exposures:
    sector: { a: 1 }
    country: { DE: 1 }
    currency: { EUR: 1 }
- id: MMF-Q
  name: Money Market Fund Q (synthetic)
  type: fund
  currency: EUR
  sleeve: cash
  isin: ZZ0UAT023082
  symbol: MMFQ
  exposures:
    sector: { b: 1 }
    country: { FR: 1 }
    currency: { EUR: 1 }
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT023081,MMFP,1,1.00,EUR,\nUAT-X,position,ZZ0UAT023082,MMFQ,1,1.00,EUR,\nUAT-X,cash,,,,,EUR,-1199999999.00\n' > sleeve.csv
capdesk init --book ../sleeve > /dev/null
quiet capdesk policy set policy-cash.yaml --approval "UAT CAP-023: cash sleeve only" --book ../sleeve
quiet capdesk instruments set funds-sleeve.yaml --approval "UAT CAP-023: two money market funds" --book ../sleeve
quiet capdesk positions import sleeve.csv --account UAT-X --as-of 2026-11-27 --expect-head none --approval "UAT CAP-023: cash line alone out of range" --book ../sleeve
quiet capdesk prices set MMF-P 600000000.00 --date 2026-11-27 --currency EUR --book ../sleeve
quiet capdesk prices set MMF-Q 600000000.00 --date 2026-11-27 --currency EUR --book ../sleeve
capdesk compute --as-of 2026-11-27 --book ../sleeve > sleeve.txt; echo "exit $?"
grep -E '^(value|weights|cash buckets|concentration|sector|country|currency|breach)' sleeve.txt
bookcheck ../sleeve
```

Expected:
- `exit 0` twice, then the warning `capdesk: CASH_NEGATIVE: the cash amount is negative for account UAT-X in EUR (file: sleeve.csv, line: 4)` and `exit 0`, then `exit 0` twice.
- Compute prints the warning `capdesk: WEIGHTS_UNAVAILABLE: a share is out of the range compute can show, so no weight-based figure is computed`, then `exit 0`, and the lines:

```text
value: 1.00 EUR
concentration limits: sector max 100.00%, country max 100.00%, non-base currency max 100.00%
weights: not computed (see warnings)
cash buckets: not computed (see warnings)
concentration: not computed (see warnings)
sector gaps: 0
country gaps: 0
currency gaps: 0
```

- `commits: 6`.
- What it means, and why it is listed (L2): under CAP-022 alone this same book shows its weights. In the rehearsal, the build of local main `f77493e4` printed `sleeve: "cash", target: 100.00%, value: 1.00, weight: 100.00%` and the two fund weights for this book. CAP-023 adds the cash line to the figures that must be in range, as ADR-0017 decision 15 rules for every policy, so now all weights give way to the fixed warning. It fails safe: less is shown, and nothing shown is wrong. It needs an overdraft of about 10^9 times the portfolio value. You may judge it as designed, or ask for a change in your answer.

### U14 All seven breach types in one book, in a fixed order (criterion 17)

This is the engineer's criterion 17 book, built through the commands: V 10000.00; T1 6600.00 (equity sleeve; `Technology`, US, USD), E1 700.00 (em; `energy`, DE, EUR), B1 2600.00 (bonds; 60% `energy`, 40% `financials`, FR, EUR); EUR cash 100.00. Limits: cap at market 50%, `sector_max` 20%, `country_max` 50%, `non_base_currency_max` 50%; excess cash must be labelled.

```sh
cat > policy-all.yaml <<'EOF'
schema: 1
base_currency: EUR
sleeves:
  - { id: equity, target: 0.6 }
  - { id: em, target: 0.1 }
  - { id: bonds, target: 0.3 }
drift_band: { abs_pp: 5, rel_pct: 25 }
cash: { floor: 0.005, excess_must_be_labelled: true }
limits:
  position_max_at_cost: 1
  position_max_at_market: 0.5
  sector_max: 0.2
  country_max: 0.5
  non_base_currency_max: 0.5
monitoring: { stale_price_days: 7, stale_positions_days: 45 }
EOF
cat > funds-all.yaml <<'EOF'
- id: T1
  name: n
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT023091
  symbol: TONE
  exposures:
    sector: { Technology: 1 }
    country: { US: 1 }
    currency: { USD: 1 }
- id: E1
  name: n
  type: fund
  currency: EUR
  sleeve: em
  isin: ZZ0UAT023092
  symbol: EONE
  exposures:
    sector: { energy: 1 }
    country: { DE: 1 }
    currency: { EUR: 1 }
- id: B1
  name: n
  type: fund
  currency: EUR
  sleeve: bonds
  isin: ZZ0UAT023093
  symbol: BONE
  exposures:
    sector: { energy: 0.6, financials: 0.4 }
    country: { FR: 1 }
    currency: { EUR: 1 }
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nA,position,ZZ0UAT023091,TONE,1,1.00,EUR,\nA,position,ZZ0UAT023092,EONE,1,1.00,EUR,\nA,position,ZZ0UAT023093,BONE,1,1.00,EUR,\nA,cash,,,,,EUR,100.00\n' > all.csv
capdesk init --book ../all > /dev/null
quiet capdesk policy set policy-all.yaml --approval "UAT CAP-023: seven breach types" --book ../all
quiet capdesk instruments set funds-all.yaml --approval "UAT CAP-023: T1, E1, B1" --book ../all
quiet capdesk positions import all.csv --account A --as-of 2026-11-27 --expect-head none --approval "UAT CAP-023: all breaches book" --book ../all
quiet capdesk prices set T1 6600.00 --date 2026-11-24 --currency EUR --book ../all
quiet capdesk prices set E1 700.00 --date 2026-11-24 --currency EUR --book ../all
quiet capdesk prices set B1 2600.00 --date 2026-11-24 --currency EUR --book ../all
capdesk compute --as-of 2026-11-27 --book ../all > all.txt; echo "exit $?"
diff all.txt "$U/src/test/fixtures/compute/concentration.golden.txt"
grep -E '^breach' all.txt
capdesk compute --as-of 2026-11-27 --json --book ../all | jget breaches
bookcheck ../all
```

Expected:
- `policy set` prints the warning `capdesk: EXCESS_LABELS_UNAVAILABLE: cash excess labels arrive in M1; until then any excess cash is reported as a breach (file: policy-all.yaml, field: cash.excess_must_be_labelled)` and `exit 0`. Five more `exit 0` lines.
- Compute prints the same warning with `file: policy/0001-d8d28b569ab58108.yaml`, then `exit 0`.
- `diff` shows exactly one changed line, line 2, the `positions:` id (golden `sha256:eff2b66c…`, built by the test helper). The policy id, the prices id and every figure are the same as the golden file.
- The breach lines, in this order:

```text
breach: drift_abs, sleeve: "equity"
breach: drift_rel, sleeve: "em"
breach: cap_at_market, instrument: T1
breach: cash_excess
breach: sector_max, sector: "Technology"
breach: sector_max, sector: "energy"
breach: country_max, country: "US"
breach: non_base_currency_max
```

- `jget` prints the same 8 entries as one list. Each has exactly the six fields `account`, `country`, `instrument`, `sector`, `sleeve` and `type`; the four CAP-022 entries carry `"country":null` and `"sector":null`:

```text
breaches = [{"account":null,"country":null,"instrument":null,"sector":null,"sleeve":"equity","type":"drift_abs"},{"account":null,"country":null,"instrument":null,"sector":null,"sleeve":"em","type":"drift_rel"},{"account":null,"country":null,"instrument":"T1","sector":null,"sleeve":null,"type":"cap_at_market"},{"account":null,"country":null,"instrument":null,"sector":null,"sleeve":null,"type":"cash_excess"},{"account":null,"country":null,"instrument":null,"sector":"Technology","sleeve":null,"type":"sector_max"},{"account":null,"country":null,"instrument":null,"sector":"energy","sleeve":null,"type":"sector_max"},{"account":null,"country":"US","instrument":null,"sector":null,"sleeve":null,"type":"country_max"},{"account":null,"country":null,"instrument":null,"sector":null,"sleeve":null,"type":"non_base_currency_max"}]
```

- `commits: 7`.
- What it means: CAP-022's four breach lines keep their exact wording. The three new types follow in a fixed order. Within a type, entries are in the fixed character order (`Technology` before `energy`). `energy` is 22.60% (E1's 700.00 plus 60% of B1's 2600.00), above 20%.

### U15 (optional) The ticket's tests, one file at a time (test evidence)

This runs, in the tree you built, the engineer's and QE's light test files for CAP-023. Leave out `taskset -c 0` on macOS.

```sh
cd "$U/src"
for f in test/cli/compute-concentration.test.ts test/cli/cap023-qe.test.ts test/core/compute/concentration-cap023-qe.test.ts test/core/compute/concentration.test.ts test/core/instruments/master-held.test.ts test/cli/compute-golden.test.ts; do taskset -c 0 npx vitest run "$f" --coverage.enabled=false > "$U/vitest.log" 2>&1; echo "$f exit $?"; grep -E '^ +Tests ' "$U/vitest.log"; done
cd "$U/in"
```

Expected, after about 2 minutes, for each file an `exit 0` line and a `Tests` line:
- `test/cli/compute-concentration.test.ts`: `Tests  15 passed (15)`;
- `test/cli/cap023-qe.test.ts`: `Tests  23 passed (23)`;
- `test/core/compute/concentration-cap023-qe.test.ts`: `Tests  4 passed (4)`;
- `test/core/compute/concentration.test.ts`: `Tests  20 passed (20)`;
- `test/core/instruments/master-held.test.ts`: `Tests  4 passed (4)`;
- `test/cli/compute-golden.test.ts`: `Tests  9 passed (9)`.

That is 75 of 75. The times are never checked.

### On test evidence only (not shown by a scenario)

- **Criterion 7 (NFR-15, the 1536 MiB heap child):** rests on the engineer's run (f48355af): exit 0 at 1536 MiB, maxRSS 1562 MiB, and a 1280 MiB headroom copy exit 0, maxRSS 1392 MiB. QE did not re-run it (G-1), and the integration batch gate re-runs it. It needs the suite lock, so no UAT step runs it. See L1 for what it does not cover.
- **Criterion 11 and the count rule:** QE's CLI cases. Five funds with the unmapped one at 60% of V read coverage 40.00% with 1 gap. A gap of 0.01 in V 1000000.00 reads "100.00" with 1 gap, because "below 100%" is decided on the count of gaps, never on the rounded share.
- **NFR-01 over master entry order, map key order, row order, clock and environment:** QE's CLI case and a fast-check property; U4 shows time zone, locale and profile. macOS and the CI matrix: hosted CI (G-3).
- **Text quoting of a name holding `"`, `\`, a line break or a tab:** QE's CLI case. Names such as `__defineGetter__`, `hasOwnProperty` and `10` before `2`: QE's CLI case and Security's probes (bc401e1a).
- **Four properties over random books (QE):** the gaps are exactly the priced, unmapped ids; a breach is raised exactly when the displayed share is above the displayed limit; names are unique and ordered, and a gap-free dimension reads exactly "100.00"; the names plus the cash line equal the coverage within 1e-9.

## Criteria coverage

- Shown by a scenario:
  - 1 (U5);
  - 2 (U3);
  - 3 (U8);
  - 4 (U8);
  - 5, country and non-base (U9);
  - 6 (U10);
  - 8 (U6);
  - 9 (U7, and the cash line in U3);
  - 10 (U6);
  - 12 (U5);
  - 13 (U9);
  - 14 (U11);
  - 15 (U12);
  - 16 (U3; also U5 and U11);
  - 17 (U14);
  - 18 (U11);
  - 19 (U10);
  - NFR-01, time zone, locale and profile (U4).
- On engineer, QE and Security/NFR evidence only: 7 (heavy child) and 11 (five funds, 40.00%), plus the items listed above. QE checked criteria 1 to 6 and 8 to 19 at `baa7e488` with 27 more tests (3c3dac0b); Security/NFR covered ASVS L1, NFR-01, NFR-04, NFR-10, NFR-14 and NFR-15 (bc401e1a, c20789d1).

## Known limitations and out of scope (read before you answer)

None is a CAP-023 fail. Each has an owner and a place where it is closed.

- **L1. R-023-1 (LOW, accepted under your delegation ecadf64c, you are risk owner), with a heap probe before merge: memory use with held exposure maps is not measured.** The criterion 7 heavy child holds only cash rows, so it measures reading a map-heavy `instruments.yaml`, but no held instrument keeps its map and no name is computed. Not measured: a held, valued instrument whose map has as many names as the writer allows (about 906000). Security's scaled probes estimate a peak of about 1240 to 1368 MiB against the 1536 MiB heap limit, and 0.3 to 0.55 GiB while writing the output. It probably passes, but the headroom may fall below the band you approved (256 to 384 MiB). `UNKNOWN - verify`. If compute ran out of memory, the command would stop with the book unchanged: compute writes nothing.
  - **The condition (Orchestrator 3801b52d):** before merge, one probe runs under the suite lock, scheduled by the Orchestrator after integration batch 47: a throwaway copy of `test/cli/compute-concentration-heap.test.ts` with the book Security named (c20789d1: the CAP-022 criterion 18 book with one held instrument A beside the cash rows; a master with one entry A whose sector map has the most names the bounds allow, one name at 1 and the rest at 0; the W1 rates file and an earlier prices file with A's close in EUR), run as two children, at 1536 MiB and at 1280 MiB. maxRSS and wall time are recorded, not asserted. The engineer has built the probe outside the repository (task `cap023-dev3`, notes a4a4080a and e7fd9b90). Their probe's sector map holds about 906000 names. At a thousandth of full size, both children exited 0, and a deliberately tiny heap showed that an abort is reported rather than hidden. The full-size run (estimated at 6 to 10 minutes, `UNKNOWN - verify`) is the Orchestrator's, under the lock. No product file or committed test changes.
  - **What the result means:** a 1536 MiB abort is an NFR-15 finding for the Architect, and CAP-023 does not merge until it is ruled. An abort at 1280 MiB only is an item for you on the headroom band. Neither is ever fixed by editing a test.
  - Not run yet. Your UAT answer does not depend on it, but the merge does.
- **L2. INFO-2: in a book with a `cash` sleeve, the cash line now counts toward the range check** (U13). ADR-0017 decision 15 (its line 247) and the ticket Scope rule it. In an extreme overdraft, where the cash line alone is 10^9 times V or more, every weight-based figure gives way to the `WEIGHTS_UNAVAILABLE` warning, where CAP-022 alone showed weights. It fails safe; the gap lists stay. QE pins it, and Security reviewed it. No action is planned. If you want CAP-022's behaviour kept for cash-sleeve books, say so in your answer: that is an ADR-0017 change, not a fix to this candidate.
- **L3. CAP-128 G-3 / QE G-4 / Security INFO-3: a repeated instrument id, checked on the tree that holds both tickets.** At this candidate, an `instruments.yaml` that repeats an id (only possible by hand; `instruments set` refuses it, and the hand edit raises `OUT_OF_BAND_PENDING`) is merged per dimension: each of sector, country and currency comes from the last entry that has that map. CAP-128, which you accepted (c50ed46a) and which is in integration batch 47, makes every master reader refuse a repeated id, so this merge becomes unreachable once both are on main. No CAP-023 or QE test pins a repeated id (QE's search), so the CAP-128 no-pick condition holds. In the rehearsal, a read-only `git merge-tree` of the candidate with `grugops/integration-batch-47` (`b2eff887`, which holds CAP-128) and with `grugops/qe-CAP-128` (`024a44da`) found no conflict. **Not done yet:** the CAP-023 compute test files have not run on a tree that holds both. `UNKNOWN - verify` until the batch gate runs them (before merge, item 5).
- **L4. "CAP-023 E-1..E-5" need your name before merge** (see "Before merge", item 2). Your UAT answer does not sign them.
- **L5. QE gaps G-1 to G-3, and runs not made yet:** criterion 7 was not re-run by QE (G-1; L1 and "On test evidence only"); the 27 QE tests have not run in a gate or full run (G-2), because the suite lock was held; NFR-01 on macOS and the CI matrix is left to hosted CI (G-3). All come after your answer, in an integration batch.
- **L6. INFO-1, hand edits only:** in a hand-edited `instruments.yaml`, a `__proto__` sector name at share 0 is dropped by the schema check and so not listed, and an unquoted `1.0` key reads as the name `1`. `instruments set` refuses `__proto__` and quotes number-like names, so a master written by capdesk never hits either. The figures do not change, and there is no security effect (Security, bc401e1a).
- **L7. As designed, and maybe surprising:**
  - coverage can be below 0% (U11) or, in the same kind of book, any figure can exceed 100%; it is shown as computed;
  - single currencies are shown but never tested; only the non-base sum is (U9);
  - the cash lines are never tested against a limit (U7);
  - names are never normalised: `Technology` and `technology`, or `US` and `us`, are two names, and the order is the fixed character order (U10);
  - a holding that cannot be valued is neither a gap nor a name (U5); the valuation coverage line tells you about it;
  - a name such as `other` in your maps is a name like any other (U3).
- **L8. Out of scope:** automated look-through sources (M4); the "Excludes …" line and the coverage section in the status pack (CAP-030); the rule for a repeated id (CAP-128, L3).
- **L9. Compliance:** compute derives sector, country and currency figures from your own master. No new store, recipient, network call or telemetry. Covered by the CAP-068 C5 disclosure, as for CAP-022 (d21d5905; Security c20789d1; Orchestrator 3801b52d).
- **L10. Not rehearsed, `UNKNOWN - verify`:** zsh (the blocks have no `#` comments, no `!` and no bash-only syntax); macOS (use `shasum -a 256` in U4 and leave out `taskset -c 0` in U15).

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator takes CAP-023 to an integration batch only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **"CAP-023 E-1..E-5", signed by you by name.** CAP-023 changes existing test files, golden files and the docs so that they expect the two new `data` keys, the three new `limits` fields and the two new breach fields. Each is one commit on `grugops/ticket-to-pr-CAP-023`: E-1 `614c7091`, E-2 `d53ff5ad`, E-3 `75ea9a3f`, E-4 `8c317cee`, E-5 `31e3ec71`. To see them:

   ```sh
   git -C <your capbook-ai-desk checkout> diff --stat e906931af25facfda1be5e464122e5cf605849f0 baa7e48817f11666651df5f4660fc3f939f45ff7 -- test/fixtures/compute/example.golden.json test/fixtures/compute/cash-sleeve.golden.json test/fixtures/compute/no-cash-sleeve.golden.json test/fixtures/compute/example.golden.txt test/cli/compute.test.ts test/cli/compute-golden.test.ts test/core/compute/figures.test.ts docs/commands.md
   git -C <your capbook-ai-desk checkout> log --no-merges --format='%h %s' e906931af25facfda1be5e464122e5cf605849f0..baa7e48817f11666651df5f4660fc3f939f45ff7 -- test/fixtures/compute test/cli/compute.test.ts test/cli/compute-golden.test.ts test/core/compute/figures.test.ts docs/commands.md
   ```

   Expected: the first ends `8 files changed, 139 insertions(+), 16 deletions(-)`, which is exactly the sum of the five E-commits. The second lists the five E-commits and, for `test/fixtures/compute`, the commit `0773d313` that adds the new criterion 17 golden pair (new files, not an edit). In short (line numbers at `e906931a`):
   - E-1, the three compute golden JSON files and `example.golden.txt`: each JSON file gains `concentration`, `exposure_gaps`, the three `limits` fields and `sector`/`country` (null) on every breach; parsed, each equals its old form once those additions are removed (checked by the engineer and by QE). `example.golden.txt` only gains 41 lines; every old line keeps its bytes (U3 shows them).
   - E-2, `test/cli/compute.test.ts`: `concentration` and `exposure_gaps` added to the `KEYS` list (around :77); the `cash_excess` pin (:228) and the `cap_at_market` pin (:768) gain `sector: null, country: null`; the `data.limits` pin gains three `"100.00"` fields (after :499). The text `limits:` pin does not change.
   - E-3, `test/cli/compute-golden.test.ts`: the example book's breach pin gains the two fields (:105), and so do the three breach-type pins (:162, :183, :195).
   - E-4, `test/core/compute/figures.test.ts`: five breach pins (:356, :375, :685, :763, :789) gain `sector: null, country: null`, and the `limits` pin gains three fields (after :585).
   - E-5, `docs/commands.md`, the `compute` section: the two keys, the three `limits` fields, the two breach fields and the three breach types, and the text lines.

   QE found no other edit to an existing test (no E-6). You may sign them in the same reply as your UAT answer, but as a separate line.
3. **R-023-1's heap probe** has run, and neither child aborted at 1536 MiB (L1). An abort at 1280 MiB only comes back to you.
4. **Gate:** the full suite with coverage runs twice in the integration batch, green both times, 0 skipped, with the 27 QE tests and the criterion 7 heavy child inside it (closes G-2). One full run at a time, under the suite lock.
5. **CAP-128 (L3):** the CAP-023 compute tests run on the tree that holds both CAP-023 and CAP-128, which the batch gate does if CAP-023 joins a batch after batch 47 lands. A trial merge with batch 47 has no conflict. Whichever lands second merges forward; any E-line that moves is re-declared, and you would sign it again.
6. **Base drift:** no product change on main since `e906931a` at `f77493e4`. Batch 47 (CAP-086, CAP-128, CAP-133, CAP-136) is between its cut and its landing; CAP-023 merges forward onto the main it leaves, and QE checks the result as a delta. At merge time: `UNKNOWN - verify`.
7. **Hosted CI** is green on the pushed main, Linux and macOS (closes G-3), before CAP-023 moves to Done. Then the CAP-023 branches are deleted (your standing rule).

## Rollback

- UAT: everything runs in `~/capdesk-uat-023`, outside the repository and outside any real book. To undo all of it, run `rm -rf ~/capdesk-uat-023`. No branch, ticket, board or real book is touched.
- If you hold or reject, the candidate stays unmerged on its branches, CAP-023 stays In UAT, and the Orchestrator routes a fix round. Nothing needs reverting.
- After a merge to local main, a later rollback is a revert of the CAP-023 merge commit. It is your call. compute writes nothing, so no book data depends on CAP-023; a reverted core reads every book as before. A program that reads `compute --json` would lose the two new keys and the new fields.

## Exit criteria

1. U1 to U14 each pass, or each fail is written down with the scenario and what you saw. U15 is optional.
2. You have read L1 to L10 and the before-merge list.
3. You answer the acceptance question below with one of: **accept**; **accept with notes** (the notes become follow-up tickets, not fixes to this candidate); or **hold** (name the scenario). Give your name, the date and your shell.
4. The UAT Planner or the Orchestrator records your reply as a note with refs `CAP-023` and `UAT-CAP-023`. No agent signs for you.
5. Lean mode: an accept authorises the merge conditions above, not a merge on its own. The Orchestrator closes CAP-023 only when your accept is on record, E-1..E-5 carry your name, the R-023-1 probe has run without a 1536 MiB abort, the batch gate is green twice, you have merged and pushed, and hosted CI is green.

## Acceptance question

> Olger, do you accept CAP-023 (compute: concentration by sector, country and non-base currency, each with its coverage and every gap listed, and the three concentration limits) at candidate `27fc430fd8bf0054e9342f3947bf79ad06134f7d` on `grugops/qe-CAP-023` (product head `baa7e48817f11666651df5f4660fc3f939f45ff7` on `grugops/ticket-to-pr-CAP-023`), on the evidence of scenarios U1 to U14, with limitations L1 to L10 (R-023-1 accepted LOW on condition that the heap probe runs before merge; INFO-2, the cash line in cash-sleeve books, as designed; CAP-128 G-3/G-4, the compute tests still to run on the tree that holds both tickets)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell. Sign "CAP-023 E-1..E-5" on a separate line.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] Accepting human: Olger Oeselg, owner.
- [ ] Candidate run: `27fc430fd8bf0054e9342f3947bf79ad06134f7d`.
- [ ] Shell and Node used: ____________
- [ ] U1 setup built and `init` gave `commits: 1`
- [ ] U2 example book loaded (`commits: 11`)
- [ ] U3 example concentration equals the golden file; coverage 92.19% with BOND-EUR-CORP the one gap; the new limits line
- [ ] U4 same bytes across runs, time zone, locale and profile; compute wrote nothing
- [ ] U5 no sector map is a gap (80.00%, 1 gap); a never-priced fund is not
- [ ] U6 USD cash under USD (10.00%); a fund's own currency is no map (currency gap, non-base 9.09%)
- [ ] U7 the cash lines are their own field and never breach, at 5% and at 60%
- [ ] U8 40.00% and 30.01% breach; 30.00% does not
- [ ] U9 at the limit no breach; the non-base sum 20.01% breaches once; DE 80.01% breaches
- [ ] U10 `constructor`, `toString`, `energy` at 0, `Technology` and `technology` listed as written
- [ ] U11 V = 0: no concentration, gaps listed, same keys; V 1000: coverage −400.00%
- [ ] U12 a share too large to show: one fixed warning, gaps listed
- [ ] U13 INFO-2: the cash line alone turns off the weights in a cash-sleeve book (judged as designed, or noted)
- [ ] U14 eight breaches in the fixed order, six fields each, equal to the golden file
- [ ] U15 (optional) 75 of 75 tests
- [ ] Limitations L1 to L10 read, including R-023-1 (LOW, with its probe before merge), INFO-2 and CAP-128 G-3/G-4
- [ ] Before-merge conditions understood (E-1..E-5 by name, the heap probe, gate twice, CAP-128 tree, drift, hosted CI)
- [x] Answer: accept (verbatim: "CAP-023: accept") by Olger Oeselg. Date: 2026-12-14. Shell: not stated. Recorded by the Orchestrator from chat.
- [x] "CAP-023 E-1..E-5" signed on a separate line: verbatim `"CAP-023 E-1..E-5": accept - Olger` (2026-12-14). Probe R-023-1 ran without a 1536 MiB abort (note 192ba3c1); goes into batch 48 after batch 47 closes.
