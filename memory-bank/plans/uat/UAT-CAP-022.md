# UAT-CAP-022: compute, owner acceptance pack

- Ticket: CAP-022 (memory-bank/plans/tickets/CAP-022.md), 33 criteria, Ready for UAT.
- Candidate: `5636c17e58f8cdf090d79cc6f1c9669b70eec5cc` on `grugops/ticket-to-pr-CAP-022`. It already holds local main `66365c9e` (CAP-017), merged in by commit `225cc9a5`.
- Accepting human: the owner, Olger Oeselg. Nobody else can sign this pack, and no agent signs it.
- Written by the UAT Planner on 2026-12-07 (task `cap-022-uat`, context `cap-022`). The pack notes carry the ref `UAT-CAP-022`.
- Rehearsed end to end, twice, by the UAT Planner on 2026-12-07 with Node 26.12.1, npm 11.20.0, Linux, bash (`/bin/sh` = dash). Every expected result below was seen in that rehearsal. The rehearsal is not a sign-off.
- Time for the owner: about 55 minutes. Setup is about 5 to 10 minutes, depending on how fast `npm ci` runs. The 13 scenarios take about 45 minutes, most of it reading output.

## Goal

`capdesk compute` tells you where the portfolio stands against your policy on a given date, with every figure from the core and nothing guessed. You can see:

- the price used for each holding, with its date, its age in days and a stale flag;
- the portfolio value V and how many holdings could be valued (coverage);
- each holding it could not value, and why, with its quantity and cost as stored; it is never valued at cost or at zero;
- the weight of each position and each sleeve, and the drift of each sleeve against its target;
- the cash buckets: permanent cash, excess cash and any shortfall against the floor;
- the breaches: drift on either band, a position over the cap at market, and unlabelled excess cash when your policy asks for labels.

It is a read: it writes nothing to the book. It refuses when the book has no policy or no positions. When the value is not above 0 it reports no weights, and it says so.

## Entry criteria (all met on 2026-12-07 unless marked)

- [x] QE PASS at 5636c17e: claim bf0369a9. Gate 8770/8770, 0 skipped (b586cc8a). Existing-test edit audit 8ffa950f. Criteria 1 to 33 checked in 1e64bf5f. Gap G-QE3-1 recorded in d13d5f69.
- [x] Security/NFR delta PASS_WITH_RISKS at 5636c17e: 5e606e80 and 00327148. R-022-2 is closed. No finding is above INFO.
- [x] R-022-1 accepted by you (d21d5905). G-QE3-1 accepted as LOW until CAP-129 lands, under your standing delegation, with you as the risk owner (02e3d008).
- [x] Compliance: covered by the C5 disclosure in CAP-068 (your decision, d21d5905).
- [x] Signed by you already: the 24-run locale matrix lines (f620ae8d), the `check.test.ts` message line (2d8e0e50), E-2 and E-3 (fde74343), and route (a) on criterion 26 (2c0653d2).
- [ ] Not an entry condition, but needed before merge: your sign-off by name of E-1 and E-4 (see "Before merge" below).
- [ ] You have Node 24 or later, npm, git and a POSIX shell. Write your shell down in the sign-off (`ps -p $$ -o comm=`). No one has run this pack in zsh, so a zsh run is new evidence.

## Test users and data

No test user is needed: capdesk is single-user, and you act as the owner with the default `interactive` profile.

All data is synthetic. Two scratch books are built outside the repository:

| book | built from | used in |
|---|---|---|
| `book` | the example book at the candidate (`examples/book`): the passive-core preset policy, 5 instruments, accounts DEMO-A-0001 and DEMO-B-0002, and the closes and rate of `prices-2026-11-27.yaml` | U1 to U9 |
| `book2` | small numbers you can check by hand: policy `equity` 0.90 and `cash` 0.10; EQF, an equity fund at 50.00 held in two accounts (10 in UAT-X, 7 in UAT-Y); MMF, a money-market fund in the `cash` sleeve (50 at 1.00); EUR cash 100.00 in UAT-Y | U10 to U13 |

U7 adds account DEMO-C-0003 to `book`, with two made-up funds: EQ-NEVER, never priced, and EQ-GBP, priced in pounds. No real account, holding or person appears.

Book check, used after most steps. `bookcheck` prints the book's uncommitted changes (expected: none) and its commit count:

```sh
bookcheck() { git -C "$1" status --short; echo "commits: $(git -C "$1" rev-list --count HEAD)"; }
```

## Pass rule

A step passes when every listed result is seen. These are fails:

- a different exit code;
- an extra error or warning, or a missing line;
- a figure that differs from the one listed;
- a book change after a `compute` (compute must never write);
- a commit count that moves when it should not.

Write down the step and what you saw.

The ids (`sha256:…`) come from the file bytes alone, so they should match the rehearsal exactly. If an id differs but the figures match, note it and carry on. QE checks that the bytes are the same on every machine (NFR-01). It is not a business fail.

Always pass `--as-of`. Without it, compute uses today's date and the ages change.

## Scenarios

Run every command in one terminal, in order, from `$U/in`. Each scenario names the criteria it shows. Paste the blocks as they are. They hold no `#` comments, because zsh rejects those by default.

### U1 Setup: build the candidate and make an empty scratch book (entry)

```sh
U=~/capdesk-uat-022
mkdir -p "$U/src" "$U/bin" "$U/in"
cd <your capbook-ai-desk checkout>
git archive 5636c17e58f8cdf090d79cc6f1c9669b70eec5cc | tar -x -C "$U/src"
cd "$U/src" && npm ci && npm run build
printf '#!/bin/sh\nexec node %s/dist/cli/index.js "$@"\n' "$U/src" > "$U/bin/capdesk" && chmod +x "$U/bin/capdesk"
export PATH="$U/bin:$PATH"
command -v capdesk
bookcheck() { git -C "$1" status --short; echo "commits: $(git -C "$1" rev-list --count HEAD)"; }
cd "$U/in" && cp "$U/src/examples/book/account-a.csv" "$U/src/examples/book/account-b.csv" .
capdesk init --book ../book
bookcheck ../book
```

Expected:
- `npm ci` and `npm run build` end without an error.
- `command -v capdesk` names `$U/bin/capdesk`.
- `init` prints `initialised a book in …/capdesk-uat-022/book`.
- `bookcheck`: no change lines, `commits: 1`.

### U2 No policy or no positions: compute refuses and writes nothing (criterion 7)

```sh
capdesk compute --as-of 2026-11-27 --book ../book; echo "exit $?"
capdesk policy set "$U/src/kit/presets/passive-core/policy.yaml" --approval "UAT CAP-022: preset policy" --book ../book; echo "exit $?"
capdesk compute --as-of 2026-11-27 --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:
- The first compute prints two errors, in this order, then `exit 2`:
  - `capdesk: POLICY_HEAD_NONE: the book has no policy head`, hint `set a policy with capdesk policy set <file> --approval <text>`;
  - `capdesk: POSITIONS_HEAD_NONE: the book holds no position version yet`, hint `load positions with capdesk positions import`.
- `policy set` prints `head: sha256:823df19f43907dfbaee0edd3fbb2b639dda997a57599c6c1181bd67c6c4c6240`, `file: policy/0001-823df19f43907dfb.yaml` and `exit 0`.
- The second compute prints only the `POSITIONS_HEAD_NONE` error and its hint, then `exit 2`.
- `commits: 2`: the policy set made one commit, and neither compute wrote anything.

### U3 Load the example book (setup for U4 to U9)

```sh
capdesk instruments set "$U/src/examples/book/instruments.yaml" --approval "UAT CAP-022: example instruments" --book ../book; echo "exit $?"
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --expect-head none --approval "UAT CAP-022: account A" --book ../book; echo "exit $?"
capdesk positions import account-b.csv --account DEMO-B-0002 --as-of 2026-11-27 --expect-head sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc --approval "UAT CAP-022: account B" --book ../book; echo "exit $?"
capdesk prices set BOND-EUR-CORP 46.07 --date 2026-11-27 --currency EUR --book ../book
capdesk prices set BOND-EUR-GOV 52.18 --date 2026-11-27 --currency EUR --book ../book
capdesk prices set EQ-EM-USD 32.78 --date 2026-11-27 --currency USD --book ../book
capdesk prices set EQ-WORLD-A 162.35 --date 2026-11-27 --currency EUR --book ../book
capdesk prices set EQ-WORLD-B 48.70 --date 2026-11-27 --currency EUR --book ../book
capdesk prices set USD/EUR 0.915 --date 2026-11-27 --currency EUR --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:
- `instruments set` prints `ledger entry: 3` and `instrument added:` for BOND-EUR-CORP, BOND-EUR-GOV, EQ-EM-USD, EQ-WORLD-A and EQ-WORLD-B. It also prints three `unknown added:` lines for BOND-EUR-CORP (it has no exposures), then `exit 0`. There is no `SLEEVES_UNCHECKED` warning, because the book now has a policy.
- Account A prints `id: sha256:3777859f…` and `file: positions/0001-3777859fada7f662.yaml`, then `exit 0`.
- Account B prints `id: sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090` and `file: positions/0002-52a4eebb784f74b4.yaml`, then `exit 0`.
- The six `prices set` commands print `ledger entry: 6` to `ledger entry: 11`, each with `file: prices/2026-11-27.yaml`. The last one ends `exit 0`.
- `commits: 11`.

### U4 The example book's figures (criteria 2 and 12; criterion 4, the "Excludes" part)

```sh
capdesk compute --as-of 2026-11-27 --book ../book > example.txt; echo "exit $?"
cat example.txt
diff example.txt "$U/src/test/fixtures/compute/example.golden.txt"
grep -c Excludes example.txt
```

Expected `exit 0`, then exactly these 24 lines:

```text
policy: sha256:823df19f43907dfbaee0edd3fbb2b639dda997a57599c6c1181bd67c6c4c6240
positions: sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090
prices: sha256:7321b662bd6e7610d23d556de95a66ad4223ca471d9a0b9da4e13a785150c6d9
base currency: EUR
close: BOND-EUR-CORP, date: 2026-11-27, close: 46.07, currency: EUR, age: 0, stale: no
close: BOND-EUR-GOV, date: 2026-11-27, close: 52.18, currency: EUR, age: 0, stale: no
close: EQ-EM-USD, date: 2026-11-27, close: 32.78, currency: USD, age: 0, stale: no
close: EQ-WORLD-A, date: 2026-11-27, close: 162.35, currency: EUR, age: 0, stale: no
close: EQ-WORLD-B, date: 2026-11-27, close: 48.70, currency: EUR, age: 0, stale: no
rate: USD/EUR, date: 2026-11-27, rate: 0.915, age: 0, stale: no
value: 200551.67 EUR
coverage: valued 7 of 7 holdings (100.00%)
limits: drift abs 5.00 pp, drift rel 25.00%, position max at market 65.00%
position: BOND-EUR-CORP, value: 15663.80, weight: 7.81%
position: BOND-EUR-GOV, value: 33551.74, weight: 16.73%
position: EQ-EM-USD, value: 26994.33, weight: 13.46%
position: EQ-WORLD-A, value: 68187.00, weight: 34.00%
position: EQ-WORLD-B, value: 44804.00, weight: 22.34%
sleeve: "bonds", target: 25.00%, value: 49215.54, weight: 24.54%, drift: -0.46 pp, drift rel: -1.84%
sleeve: "cash", target: 5.00%, value: 11350.80, weight: 5.66%, drift: 0.66 pp, drift rel: 13.20%
sleeve: "equity-em", target: 10.00%, value: 26994.33, weight: 13.46%, drift: 3.46 pp, drift rel: 34.60%
sleeve: "equity-global", target: 60.00%, value: 112991.00, weight: 56.34%, drift: -3.66 pp, drift rel: -6.10%
cash buckets: cash 11350.80, permanent 10027.58, excess 1323.22, shortfall 0.00
breach: drift_rel, sleeve: "equity-em"
```

Check against `examples/book/README.md` (section "Designed state" and "Hand working"):
- V is 200551.67 EUR, and the sleeve weights are 56.34%, 13.46%, 24.54% and 5.66% (the README's 0.5634, 0.1346, 0.2454 and 0.0566).
- Exactly one breach: `equity-em` on the relative band (34.60% against 25%). Its absolute drift, 3.46 points, is inside the 5-point band.
- No breach for `equity-global`, `bonds` or `cash`. Cash at 5.66% is inside the `cash` band (3.75% to 6.25%).
- No cap-at-market breach: the largest position, EQ-WORLD-A, is 34.00% against 65.00%.
- Excess cash 1323.22 is reported, with no breach (the preset has `excess_must_be_labelled: false`). Permanent cash is the floor, 5% of V.

Then:
- `diff` shows exactly one changed line, line 2. The golden file has `positions: sha256:660fa2c6…`, because the test suite builds its position version directly rather than through `positions import`. Every figure line is the same.
- `grep -c Excludes` prints `0`. The "Excludes N unvalued holdings" line belongs to the status pack (CAP-030), not to compute.

### U5 The same answer every time, and compute never writes (criteria 1 and 16; NFR-01)

```sh
capdesk compute --as-of 2026-11-27 --json --book ../book > run1.json
capdesk compute --as-of 2026-11-27 --json --book ../book > run2.json
TZ=Pacific/Auckland LANG=tr_TR.UTF-8 capdesk compute --as-of 2026-11-27 --json --book ../book > run3.json
capdesk compute --as-of 2026-11-27 --json --profile readonly --book ../book > run4.json
cmp run1.json run2.json && cmp run1.json run3.json && cmp run1.json run4.json && echo ALL-SAME
sha256sum run1.json
bookcheck ../book
```

Expected:
- `ALL-SAME`. Two runs, a run in another time zone and locale, and a run under the read-only profile give the same bytes. The Turkish locale does not need to be installed.
- `sha256sum` prints `18307bf72e4800a26b2a1bb29e4b65552271d88bc6d025e0de47eb157ffe7bc6  run1.json`. On macOS use `shasum -a 256 run1.json`.
- `bookcheck`: no change lines, `commits: 11`.

### U6 Prices: date, age, the stale flag, and which close is used (criteria 3 and 15)

The policy's `stale_price_days` is 7. A newer close for EQ-WORLD-A is recorded for 2026-11-28, then one for 2026-12-06, which is after the as-of used first.

```sh
capdesk prices set EQ-WORLD-A 163.10 --date 2026-11-28 --currency EUR --book ../book
capdesk compute --as-of 2026-12-05 --book ../book > dec05.txt; echo "exit $?"
head -11 dec05.txt
capdesk prices set EQ-WORLD-A 165.00 --date 2026-12-06 --currency EUR --book ../book
capdesk compute --as-of 2026-12-05 --book ../book > dec05-again.txt
diff dec05.txt dec05-again.txt && echo UNCHANGED
capdesk compute --as-of 2026-12-06 --book ../book > dec06.txt
grep -E '^(prices|close: EQ-WORLD-A|value)' dec06.txt
bookcheck ../book
```

Expected:
- The first `prices set` prints `ledger entry: 12` and `file: prices/2026-11-28.yaml`. Compute prints `exit 0`.
- `head -11` shows:
  - `prices: sha256:50f614ca795eb71ddf09ad08f1b8b659068bd1a94ef80b9fe3ce004b5102c70a`;
  - EQ-WORLD-A: `date: 2026-11-28, close: 163.10, …, age: 7, stale: no` (the newer close is used; 7 days is not more than 7);
  - BOND-EUR-CORP, BOND-EUR-GOV, EQ-EM-USD and EQ-WORLD-B: `date: 2026-11-27`, `age: 8, stale: yes`;
  - `rate: USD/EUR, date: 2026-11-27, rate: 0.915, age: 8, stale: yes`;
  - `value: 200866.67 EUR`. The stale prices are still used.
- The second `prices set` prints `ledger entry: 13` and `file: prices/2026-12-06.yaml`.
- `UNCHANGED`: a close dated after the as-of is never used, and the `prices:` id stays the same.
- At 2026-12-06 the later close is used:
  - `prices: sha256:20b9e69d3eeec600af57ba273450558519bfcaa87d1a956beb2ec1f8a852fe95` (a new id);
  - `close: EQ-WORLD-A, date: 2026-12-06, close: 165.00, currency: EUR, age: 0, stale: no`;
  - `value: 201664.67 EUR`.
- `commits: 13`.

### U7 Holdings it cannot value: never priced, and no rate (criteria 4, 5 and 14)

Two made-up funds are added, and account DEMO-C-0003 holds both, plus 50.00 in pounds. EQ-GBP has a close in GBP, but the book has no GBP rate yet.

```sh
cat > funds.yaml <<'EOF'
- id: EQ-NEVER
  name: Never Priced Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity-global
  isin: ZZ0UAT022001
  symbol: NEVR
- id: EQ-GBP
  name: Sterling Fund (synthetic)
  type: fund
  currency: GBP
  sleeve: equity-global
  isin: ZZ0UAT022002
  symbol: GBPF
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nDEMO-C-0003,position,ZZ0UAT022001,NEVR,10,1000.00,EUR,\nDEMO-C-0003,position,ZZ0UAT022002,GBPF,100,900.00,GBP,\nDEMO-C-0003,cash,,,,,GBP,50.00\n' > account-c.csv
capdesk instruments set funds.yaml --approval "UAT CAP-022: two test funds" --book ../book; echo "exit $?"
capdesk prices set EQ-GBP 10.00 --date 2026-11-27 --currency GBP --book ../book
capdesk positions import account-c.csv --account DEMO-C-0003 --as-of 2026-11-27 --expect-head sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090 --approval "UAT CAP-022: account C" --book ../book; echo "exit $?"
capdesk compute --as-of 2026-11-27 --book ../book > gaps.txt; echo "exit $?"
grep -E '^(rate|value|coverage|unvalued|position:)' gaps.txt
grep -c Excludes gaps.txt
```

Expected:
- `instruments set` prints `ledger entry: 14`, `instrument added: EQ-GBP`, `instrument added: EQ-NEVER`, six `unknown added:` lines (no exposures) and `exit 0`.
- `prices set` prints `ledger entry: 15`. The import prints `file: positions/0003-9af995e8d1392303.yaml` and `exit 0`.
- Compute prints `exit 0`, and the filtered lines are:

```text
rate: USD/EUR, date: 2026-11-27, rate: 0.915, age: 0, stale: no
value: 200551.67 EUR
coverage: valued 7 of 10 holdings (70.00%)
unvalued position: account: "DEMO-C-0003", instrument: EQ-GBP, quantity: 100, cost basis: 900.00, currency: GBP, reason: FX_NEVER
unvalued position: account: "DEMO-C-0003", instrument: EQ-NEVER, quantity: 10, cost basis: 1000.00, currency: EUR, reason: PRICE_NEVER
unvalued cash: account: "DEMO-C-0003", currency: GBP, amount: 50.00, reason: FX_NEVER
position: BOND-EUR-CORP, value: 15663.80, weight: 7.81%
position: BOND-EUR-GOV, value: 33551.74, weight: 16.73%
position: EQ-EM-USD, value: 26994.33, weight: 13.46%
position: EQ-WORLD-A, value: 68187.00, weight: 34.00%
position: EQ-WORLD-B, value: 44804.00, weight: 22.34%
```

- V and every weight are exactly U4's: the three unvalued rows are left out of both sides, never valued at cost or at zero. Each unvalued row shows its quantity, cost basis or amount as stored.
- `grep -c Excludes` prints `0`.

Now record the reverse rate (1 EUR = 0.85 GBP), and then the right one (1 GBP = 1.17 EUR):

```sh
capdesk prices set EUR/GBP 0.85 --date 2026-11-27 --currency GBP --book ../book
capdesk compute --as-of 2026-11-27 --book ../book | grep -E '^(value|coverage|unvalued)'
capdesk prices set GBP/EUR 1.17 --date 2026-11-27 --currency EUR --book ../book
capdesk compute --as-of 2026-11-27 --book ../book | grep -E '^(value|coverage|unvalued)|GBP'
bookcheck ../book
```

Expected:
- With only EUR/GBP (`ledger entry: 17`) nothing changes: still `valued 7 of 10 holdings (70.00%)`, and both GBP rows are `FX_NEVER`. capdesk never turns a rate around.
- With GBP/EUR (`ledger entry: 18`):
  - `close: EQ-GBP, date: 2026-11-27, close: 10.00, currency: GBP, age: 0, stale: no`;
  - `rate: GBP/EUR, date: 2026-11-27, rate: 1.17, age: 0, stale: no`;
  - `value: 201780.17 EUR` (200551.67 + 100 x 10.00 x 1.17 + 50.00 x 1.17);
  - `coverage: valued 9 of 10 holdings (90.00%)`;
  - one unvalued line left, EQ-NEVER with `PRICE_NEVER`;
  - `position: EQ-GBP, value: 1170.00, weight: 0.58%`.
- `commits: 18`.

### U8 A damaged or stray prices file (criteria 17 and 30; NFR-10)

You damage a ledgered prices file by hand, then put two stray files into `prices/`.

```sh
capdesk compute --as-of 2026-12-06 --book ../book > clean-dec06.txt; echo "exit $?"
capdesk compute --as-of 2026-11-27 --book ../book > clean-nov27.txt; echo "exit $?"
printf 'closes: [\n' >> ../book/prices/2026-11-28.yaml
capdesk compute --as-of 2026-12-06 --book ../book; echo "exit $?"
capdesk compute --as-of 2026-11-27 --book ../book > damaged-nov27.txt; echo "exit $?"
cmp clean-nov27.txt damaged-nov27.txt && echo SAME-FIGURES
git -C ../book checkout -- prices/2026-11-28.yaml
printf 'closes: [\n' > ../book/prices/2026-12-31.yaml
echo 'my notes' > ../book/prices/notes.txt
capdesk compute --as-of 2026-12-06 --book ../book > stray-dec06.txt; echo "exit $?"
cmp clean-dec06.txt stray-dec06.txt && echo SAME-FIGURES
rm ../book/prices/2026-12-31.yaml ../book/prices/notes.txt
bookcheck ../book
```

Expected:
- The two clean runs print `exit 0`.
- At 2026-12-06 the damaged file is refused, although its only close (EQ-WORLD-A, 163.10) has been replaced by the 2026-12-06 close. compute fails closed. It prints no figure, only:
  - `capdesk: FILE_MODIFIED: the prices file is not valid YAML (file: prices/2026-11-28.yaml)`, hint `restore the file from git; positions/*, policy/* and state.yaml cannot be adopted`;
  - `capdesk: OUT_OF_BAND_PENDING: FILE_MODIFIED: the file differs from its ledger entry (file: prices/2026-11-28.yaml)`, hint `restore it from git; ledger adopt cannot record a change to this file`;
  - `exit 2`.
- At 2026-11-27 the damaged file is dated after the as-of, so it is not read. You see only the `OUT_OF_BAND_PENDING` warning, then `exit 0` and `SAME-FIGURES`.
- With the two stray files you see two warnings, `OUT_OF_BAND_PENDING: FILE_UNTRACKED: the entry is not in the ledger`, one for `prices/2026-12-31.yaml` and one for `prices/notes.txt`. Each has the hint `the core manages this location … move it out of the book, then run the command again`. Then `exit 0` and `SAME-FIGURES`: a file dated after the as-of and a file that is not named by a date are never read.
- `bookcheck`: no change lines, `commits: 18`. compute changed nothing, and your hand edits are undone.

### U9 compute reads the `prices/` folder once (criterion 33, at core level)

Criterion 33 is about compute's own reads. You run the test that pins it: a book with 64 dated prices files, compared with a book with 1.

```sh
(cd "$U/src" && npx vitest run test/core/compute/prices-listing-once.test.ts --reporter=verbose); echo "exit $?"
```

Expected:
- One line with a check mark: `test/core/compute/prices-listing-once.test.ts > R-022-2: compute lists prices/ once (ADR-0017 decision 14) > lists prices/ exactly once with 64 dated files, and lists no more directories than with 1`, followed by a time in ms.
- `Test Files  1 passed (1)`, `Tests  1 passed (1)` and `exit 0`. The time is never checked.
- The test also checks that the latest of the 64 closes ("64.00") is the one used.
- End to end, the book check that every command runs first still reads `prices/` once per ledgered prices file. That is G-QE3-1, a listed limitation, tracked by CAP-129.

### U10 A second book you can check by hand (criterion 8)

```sh
cat > policy-b2.yaml <<'EOF'
schema: 1
base_currency: EUR
sleeves:
  - { id: equity, target: 0.90 }
  - { id: cash, target: 0.10 }
drift_band: { abs_pp: 5, rel_pct: 25 }
cash: { floor: 0.05, excess_must_be_labelled: false }
limits:
  position_max_at_cost: 1.00
  position_max_at_market: 1.00
  sector_max: 1.00
  country_max: 1.00
  non_base_currency_max: 1.00
EOF
cat > funds-b2.yaml <<'EOF'
- id: EQF
  name: Equity Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity
  isin: ZZ0UAT022101
  symbol: EQF
- id: MMF
  name: Money Market Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: cash
  isin: ZZ0UAT022102
  symbol: MMF
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-X,position,ZZ0UAT022101,EQF,10,480.00,EUR,\nUAT-X,position,ZZ0UAT022102,MMF,50,50.00,EUR,\n' > account-x.csv
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nUAT-Y,position,ZZ0UAT022101,EQF,7,340.00,EUR,\nUAT-Y,cash,,,,,EUR,100.00\n' > account-y.csv
capdesk init --book ../book2
capdesk policy set policy-b2.yaml --approval "UAT CAP-022: book 2 policy" --book ../book2
capdesk instruments set funds-b2.yaml --approval "UAT CAP-022: book 2 funds" --book ../book2
capdesk positions import account-x.csv --account UAT-X --as-of 2026-11-27 --expect-head none --approval "UAT CAP-022: account X" --book ../book2
capdesk positions import account-y.csv --account UAT-Y --as-of 2026-11-27 --expect-head sha256:59f94eadb6b16fc36ac0b9bc72c48dbf050af4532136214c7ea1c8066b0b71f9 --approval "UAT CAP-022: account Y" --book ../book2
capdesk prices set EQF 50.00 --date 2026-11-27 --currency EUR --book ../book2
capdesk prices set MMF 1.00 --date 2026-11-27 --currency EUR --book ../book2
capdesk compute --as-of 2026-11-27 --book ../book2; echo "exit $?"
bookcheck ../book2
```

Expected:
- Setup output: `head: sha256:da4c0e900f0f4dc2…` and `file: policy/0001-da4c0e900f0f4dc2.yaml`; `instrument added: EQF`, `instrument added: MMF` and six `unknown added:` lines; account X `file: positions/0001-59f94eadb6b16fc3.yaml`; account Y `id: sha256:43e973e22fcd2cff764eeae0f306444b5c07d0e65c148e8770b3573c5f1a637e`; then `ledger entry: 6` and `ledger entry: 7`.
- Compute, `exit 0`, ends with these lines:

```text
value: 1000.00 EUR
coverage: valued 4 of 4 holdings (100.00%)
limits: drift abs 5.00 pp, drift rel 25.00%, position max at market 100.00%
position: EQF, value: 850.00, weight: 85.00%
position: MMF, value: 50.00, weight: 5.00%
sleeve: "cash", target: 10.00%, value: 150.00, weight: 15.00%, drift: 5.00 pp, drift rel: 50.00%
sleeve: "equity", target: 90.00%, value: 850.00, weight: 85.00%, drift: -5.00 pp, drift rel: -5.56%
cash buckets: cash 100.00, permanent 50.00, excess 50.00, shortfall 0.00
breach: drift_rel, sleeve: "cash"
```

By hand:
- V = 500 + 350 (EQF) + 50 (MMF) + 100 (cash) = 1000.00.
- The `cash` sleeve is the cash row plus the money-market fund: 150.00, 15%. That is +5 points and +50% against the 10% target. Only the relative band (25%) is broken. The absolute drift equals its 5-point band, which is not a breach.
- The cash buckets use the cash row alone, not the fund. Permanent is the floor, 5% of 1000 = 50.00. Excess is 100 - 50 = 50.00. Shortfall is 0.00.
- `equity` at 85% (-5 points, -5.56%) raises no breach.
- `commits: 7`.

### U11 The cap at market adds up one fund across accounts (criterion 31)

Lower the cap at market to 80%. EQF is 50% of V in account X and 35% in account Y. Neither row alone is over 80%, but the fund is.

```sh
sed 's/position_max_at_market: 1.00/position_max_at_market: 0.80/' policy-b2.yaml > policy-b2-cap.yaml
capdesk policy set policy-b2-cap.yaml --approval "UAT CAP-022: cap at market 80%" --book ../book2
capdesk compute --as-of 2026-11-27 --book ../book2 > cap.txt; echo "exit $?"
grep -E '^(limits|position:|breach)' cap.txt
```

Expected:
- `policy set` prints `file: policy/0002-f4d95a1dfd9db20c.yaml`. Compute prints `exit 0`.
- The filtered lines:

```text
limits: drift abs 5.00 pp, drift rel 25.00%, position max at market 80.00%
position: EQF, value: 850.00, weight: 85.00%
position: MMF, value: 50.00, weight: 5.00%
breach: drift_rel, sleeve: "cash"
breach: cap_at_market, instrument: EQF
```

- One position line per fund, not per account, and the cap breach names the fund. Cash is never tested against the cap.

### U12 "Excess cash must be labelled": the new message and the breach (criteria 6 and 26)

```sh
sed 's/excess_must_be_labelled: false/excess_must_be_labelled: true/' policy-b2-cap.yaml > policy-b2-labels.yaml
capdesk policy set policy-b2-labels.yaml --dry-run --book ../book2 > /dev/null; echo "exit $?"
capdesk policy set policy-b2-labels.yaml --approval "UAT CAP-022: excess must be labelled" --book ../book2; echo "exit $?"
capdesk policy validate --book ../book2; echo "exit $?"
capdesk compute --as-of 2026-11-27 --book ../book2 > labels.txt; echo "exit $?"
grep -E '^(cash buckets|breach)' labels.txt
bookcheck ../book2
```

Expected:
- All four commands carry the same warning, word for word: `capdesk: EXCESS_LABELS_UNAVAILABLE: cash excess labels arrive in M1; until then any excess cash is reported as a breach (file: …, field: cash.excess_must_be_labelled)`. Each then prints `exit 0`.
  - On the dry run and the apply, `file:` is `policy-b2-labels.yaml`. The apply also prints `file: policy/0003-c36654794aae1e32.yaml`.
  - On `policy validate` (after `the policy is valid`) and on compute, `file:` is the stored version, `policy/0003-c36654794aae1e32.yaml`.
  - The old wording (`… until then no excess cash is checked`) appears nowhere.
- The filtered compute lines:

```text
cash buckets: cash 100.00, permanent 50.00, excess 50.00, shortfall 0.00
breach: drift_rel, sleeve: "cash"
breach: cap_at_market, instrument: EQF
breach: cash_excess
```

- There is one `cash_excess` breach for the book, not one per cash row. Breaches are listed in the fixed order: drift, then cap, then cash.
- `commits: 9`.

### U13 No value, no weights, and the warning order (criteria 21 and 26)

Account Y is overdrawn by 900.00, so V is 0. A stray file in `prices/` adds a book-check warning.

```sh
sed 's/,100.00$/,-900.00/' account-y.csv > account-y-overdrawn.csv
capdesk positions import account-y-overdrawn.csv --account UAT-Y --as-of 2026-11-28 --expect-head sha256:43e973e22fcd2cff764eeae0f306444b5c07d0e65c148e8770b3573c5f1a637e --approval "UAT CAP-022: account Y overdrawn" --book ../book2; echo "exit $?"
echo 'my notes' > ../book2/prices/notes.txt
capdesk compute --as-of 2026-11-28 --book ../book2; echo "exit $?"
rm ../book2/prices/notes.txt
bookcheck ../book2
```

Expected:
- The import prints `file: positions/0003-c4369f781a74a662.yaml` and the warning `capdesk: CASH_NEGATIVE: the cash amount is negative for account UAT-Y in EUR (file: account-y-overdrawn.csv, line: 3)`, then `exit 0`.
- Compute prints:
  - the two closes with `age: 1, stale: no`;
  - `value: 0.00 EUR` and `coverage: valued 4 of 4 holdings (100.00%)`;
  - the `limits:` line;
  - `weights: not computed (see warnings)` and `cash buckets: not computed (see warnings)`;
  - no `position:`, `sleeve:` or `breach` line.
- Then three warnings, in this order:
  1. `capdesk: OUT_OF_BAND_PENDING: FILE_UNTRACKED: the entry is not in the ledger (file: prices/notes.txt)`, with its hint;
  2. `capdesk: EXCESS_LABELS_UNAVAILABLE: cash excess labels arrive in M1; until then any excess cash is reported as a breach (file: policy/0003-c36654794aae1e32.yaml, field: cash.excess_must_be_labelled)`;
  3. `capdesk: WEIGHTS_UNAVAILABLE: portfolio value is not above 0, so no weight-based figure is computed`.
- `exit 0`. A missing answer is a warning, not a refusal.
- `bookcheck`: no change lines, `commits: 10`.

## Before merge, separate from this acceptance: E-1 and E-4

CAP-022 changes two existing test files in a way you must sign by name before merge (ticket, Scope "Registration"; Tech Lead e9f9a22b; QE 8ffa950f found nothing else). Your UAT answer does not sign them. To see them:

```sh
git -C <your capbook-ai-desk checkout> diff --stat 66365c9e 5636c17e -- test/core/codes.test.ts test/cli/book.test.ts
git -C <your capbook-ai-desk checkout> diff 66365c9e 5636c17e -- test/core/codes.test.ts test/cli/book.test.ts
```

Expected: the first command ends `2 files changed, 24 insertions(+), 2 deletions(-)`. The second shows:
- E-1, `test/core/codes.test.ts`:
  - the `CAP022` list is added at :134-135;
  - the :169 title ends with `the 9 CAP-017 codes and the WEIGHTS_UNAVAILABLE code`;
  - :179 `77` becomes `78`;
  - `...CAP022,` is added at :195;
  - `"WEIGHTS_UNAVAILABLE",` is added at :395.
  The new `it` at :419 is a new test, not an edit.
- E-4, `test/cli/book.test.ts`: `["compute", true, false],` is added at :188.

You may sign them in the same reply as your UAT answer, but as a separate line.

## Criteria coverage

The scenarios show the behaviour you can see. The other criteria are evidence you accept on QE's and Security/NFR's word, not by running them here.

- Covered by a scenario:
  - 1 (U5);
  - 2 (U4);
  - 3 (U6);
  - 4 (U4 and U7);
  - 5 (U7);
  - 6, the `true` case (U12);
  - 7, the first two cases (U2);
  - 8 (U10);
  - 12 (U4);
  - 14 (U7, with GBP in place of USD);
  - 15 (U6);
  - 16, the read-only part (U5);
  - 17 (a), including the superseded file (U8);
  - 21, the V = 0 case (U13);
  - 26 (U12 and U13);
  - 30, the later file and a stray name (U8);
  - 31 (U11);
  - 33, at core level (U9).
- On QE and Security/NFR evidence only:
  - rounding and limits: 9, 10, 11, 22 and 28;
  - edge figures: 19, 20, 23, 24 and 25;
  - data shape and ids: 27 and 29;
  - as-of and reading: 32, 7 (the third case), 16 (the strategy.md part), 17 (b) and the instruments case, and 30 (no `prices/`, and an unlistable `prices/`);
  - the 24-run matrix (13) and the 1536 MiB heap child (18).
  QE checked all 33 criteria at 5636c17e, gate 8770/8770, 0 skipped (bf0369a9, 1e64bf5f, b586cc8a). Security/NFR covers ASVS L1, NFR-01, NFR-10 and NFR-15 (5e606e80, 00327148).

## Known limitations and out of scope (agreed before sign-off)

- **R-022-1 (LOW, accepted by you, d21d5905).** A *valid* prices file or `instruments.yaml` edited by hand and not adopted is used in the figures. You are told only by an `OUT_OF_BAND_PENDING` warning. U8 shows the warning; a damaged file is refused.
- **G-QE3-1 (LOW, accepted until CAP-129 lands; 02e3d008).** compute's own read lists `prices/` once (U9). But the book check that every command runs first still lists it once per ledgered prices file. So end to end, a book with many years of daily prices gets slower faster than linearly. Measured by Security/NFR (indicative): `compute` about 0.95 s at 1000 files, 4.0 s at 3650 and 10.9 s at 7300. At about 3 years of daily prices the book check adds about 0.3 s. CAP-129 fixes the book check for every command.
- **Not rehearsed, UNKNOWN - verify:**
  - zsh: the blocks avoid bash-only syntax and `#` comments, but nobody has run them in zsh;
  - Node 24.11: it runs in CI on demand only (ADR-0016 gf-arch88) and is still an open owner item (02e3d008);
  - macOS: covered by the branch's CI run, not by this rehearsal.
- **Not CAP-022's:**
  - a hand-edited `instruments.yaml` that repeats an instrument id makes compute take the last entry with a sleeve, with only the `OUT_OF_BAND_PENDING` warning; CAP-128;
  - concentration and exposure coverage: CAP-023;
  - the "Excludes …" line and the coverage section in the status pack: CAP-030;
  - zones (FEAT-020) and account ages (FEAT-006);
  - a cash-floor breach: in M0 a shortfall is an amount only.
- **Odd but as designed:** when V is only just above 0, weights can be very large numbers (QE saw `10000000060.77`%). Only V at or below 0, or a share of 1e9 or more, gives `WEIGHTS_UNAVAILABLE`.
- **Text output is for reading;** `--json` is the exact form. The golden-file id difference in U4 is the test helper's, not a figure difference.

## Rollback

- Everything here runs in `~/capdesk-uat-022`, outside the repository and outside any real book. To undo all of it, run `rm -rf ~/capdesk-uat-022`.
- No branch, ticket, board or real book is changed by the run.
- If you hold or reject, the candidate stays unmerged on its branch, CAP-022 stays in UAT, and the Orchestrator routes a fix round. Nothing needs reverting.
- After a merge to local main, a later rollback is a revert of the CAP-022 merge commit. It is your call. compute writes nothing, so no book data depends on it.

## Exit criteria

1. Every scenario U1 to U13 passes, or each fail is written down with the scenario and what you saw.
2. You answer the acceptance question below with one of these:
   - **accept**;
   - **accept with notes**: the notes become follow-up tickets, not fixes to this candidate;
   - **hold**: name the scenario that failed.
   Give your name, the date and your shell.
3. The UAT Planner records your reply as a note with refs `CAP-022` and `UAT-CAP-022`. No agent signs for you.
4. Lean mode: an accept authorises merging the candidate to local main. The Orchestrator closes CAP-022 only when all of these hold:
   - your accept is on record;
   - E-1 and E-4 carry your name;
   - you have merged and pushed;
   - hosted CI is green.

## Acceptance question

> Olger, do you accept CAP-022 (compute: weights, drift, cash buckets and cap at market) at candidate `5636c17e58f8cdf090d79cc6f1c9669b70eec5cc` on `grugops/ticket-to-pr-CAP-022`, on the evidence of scenarios U1 to U13, with the limitations listed in UAT-CAP-022 (R-022-1 accepted; G-QE3-1 accepted until CAP-129; zsh and Node 24.11 not rehearsed)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell.

## Sign-off checklist

- [ ] Accepting human: Olger Oeselg, owner.
- [ ] Candidate run: `5636c17e58f8cdf090d79cc6f1c9669b70eec5cc`.
- [ ] Shell and Node used: ____________
- [ ] U1 ☐ U2 ☐ U3 ☐ U4 ☐ U5 ☐ U6 ☐ U7 ☐ U8 ☐ U9 ☐ U10 ☐ U11 ☐ U12 ☐ U13 ☐
- [ ] The limitations above were read before signing.
- [ ] I understand that the accept authorises merging to local main, and that E-1 and E-4 need my name separately before the merge.
- [ ] Answer: accept / accept with notes / hold (scenario: ____). Date: ________
