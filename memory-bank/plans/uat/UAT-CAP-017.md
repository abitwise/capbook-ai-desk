# UAT-CAP-017: positions import, owner acceptance pack

- Ticket: CAP-017 (memory-bank/plans/tickets/CAP-017.md), 34 criteria, Ready for UAT.
- Candidate: `8c06b4081623135b88150bbe7d73150a3e229587` on `grugops/ticket-to-pr-CAP-017`, cut from local main `43bc461`.
- Accepting human: the owner, Olger Oeselg. Nobody else can sign this pack, and no agent signs it.
- Written by the UAT Planner on 2026-12-06 (task `cap-017-uat-pack`, context `cap-017`). The pack notes carry the ref `UAT-CAP-017`.
- Rehearsed end to end by the UAT Planner on 2026-12-06 with Node 26.12.1, npm 11.20.0, Linux, `/bin/sh` = dash. Every expected result below was seen in that rehearsal. The rehearsal is not a sign-off.
- Time for the owner: about 45 minutes. Setup is about 5 minutes and depends on how fast `npm ci` runs. The 12 scenarios take about 40 minutes, most of it reading output.

## The hold: read this first

CAP-017 stays In UAT until CAP-123 is on local main (ticket, Dependencies; CAP-123, "Hold condition"; Orchestrator decision gf-plan92).

- Why: CAP-123 provides the evidence for the import at the write bounds. That covers `VERSION_TOO_LARGE` on the dry run and the apply, and the NFR-15 heap test in a 1536 MiB process. It is the acceptance condition of the earlier risk R-074-1, and it checks that F-074-1 holds in the code. This pack does not test either one.
- The order: CAP-123 can only be built after CAP-017 is merged to local main (a hard prerequisite in CAP-123). So the order is:
  1. you accept CAP-017 with this pack;
  2. CAP-017 is merged to local main;
  3. CAP-123 is planned, built, gated and merged to local main;
  4. only then can CAP-017 leave In UAT.
- What your answer does now: an accept authorises merging the candidate to local main, as with CAP-014, CAP-021 and CAP-122 (Orchestrator note 88700e80). It does not close CAP-017.
- When acceptance closes: lean mode. The Orchestrator moves CAP-017 to Done once all of these hold:
  - your accept is on record;
  - CAP-123 is on local main;
  - you have merged and pushed;
  - hosted CI is green.
  CAP-123 is in Backlog today, so expect days, not hours.
- If CAP-123 forces a change to CAP-017's code (for example a heap fault in `src/core/positions/import.ts`), the candidate changes. Your accept then covers only the scenarios that change did not touch. The UAT Planner names the scenarios to run again before the close.

## Goal

You can update one account's holdings from a broker CSV export. The import:

- shows a dry run first and writes nothing;
- is applied only with your approval and the head you saw in the dry run;
- is applied whole or not at all;
- leaves every other account untouched;
- never guesses an instrument.

When it refuses, it lists every bad row and gives you a command that repeats the dry run. The two fix-round cases are included:

- G-1: the repeat command works for a file name or account that starts with `-`.
- G-2: a hand-edited instrument list that gives one id to two entries is refused, never silently picked.

## Entry criteria (all met on 2026-12-06)

- [x] QE pass at 8c06b40: notes 9a5bb569 (gate 8604/8604, 0 skipped), 9df483c9 (criteria 22, 23, 36 and 37 end to end) and 573e1584 (non-blocking T-1, W-1). Round 1 notes: 1a6721c7 and 1c71e88b.
- [x] Security/NFR PASS_WITH_RISKS: d3275519 and c1743028. The delta check at 8c06b40 passed: 5f89c82a and 7855c858.
- [x] R-017-1 and R-017-2 accepted by you, with you as the risk owner (e38bebcc).
- [x] Compliance check done (9b3cf04b, aa257dc4). Its owner item was accepted, with CC-017-1 moved to CAP-029 (e38bebcc).
- [x] Every prerequisite ticket is on local main 43bc461 (Tech Lead note f5ca42ca).
- [ ] You have Node 24 or later, npm, git and a POSIX shell. Write your shell down in the sign-off (`ps -p $$ -o comm=`). No one has measured zsh yet, so a zsh run here is new evidence.

## Test data

All synthetic. The data is the example book at the candidate (examples/book): `instruments.yaml` (5 instruments), `account-a.csv` (DEMO-A-0001: 2 positions and 1 cash row) and `account-b.csv` (DEMO-B-0002: 3 positions and 1 cash row). The steps derive five more files with `sed` and `printf`, so their bytes match the rehearsal:

| file | what it is |
|---|---|
| `account-a-2026-11-28.csv` | account A with EQ-WORLD-A at 430 instead of 420 |
| `account-a-new-fund.csv` | that file plus line 5, a fund the instrument list does not hold (ISIN ZZ0DEMO00090, symbol NEWF) |
| `-statement.csv` | that file plus line 6, another unknown fund (ZZ0DEMO00099, NEWG); its name starts with `-` (G-1) |
| `dash-account.csv` | one row for account `-A` with an unknown fund (ZZ0DEMO00098, DSHA) (G-1) |
| `twin.csv` | one account A row that names only the symbol WRLU (G-2) |

No real account, holding or person appears. No test user is needed: capdesk is single-user, and you act as the owner, with the default `interactive` profile.

Book check, used after most steps. `bookcheck` prints the book's uncommitted changes (expected: none) and its commit count:

```sh
bookcheck() { git -C "$U/book" status --short; echo "commits: $(git -C "$U/book" rev-list --count HEAD)"; }
```

## Pass rule

A step passes when every listed result is seen. A different exit code, an extra error, a missing line, a book change after a refusal or dry run, or a commit count that moves when it should not is a fail. Write down the step and what you saw.

The ids (`sha256:…`) come from the file bytes alone, so they should match the rehearsal exactly. If an id differs but the dry run and the apply agree with each other, note it and carry on. QE and Security/NFR check that the bytes are the same on every machine (NFR-01). It is not a business fail.

## Scenarios

Run every command in one terminal, in order, from `$U/in`. Each scenario names the criteria it shows.

### U1 Setup: a scratch book built from the example book (entry)

```sh
U=~/capdesk-uat-017
mkdir -p "$U/src" "$U/bin" "$U/book" "$U/in"
cd <your capbook-ai-desk checkout>
git archive 8c06b4081623135b88150bbe7d73150a3e229587 | tar -x -C "$U/src"
cd "$U/src" && npm ci && npm run build
printf '#!/bin/sh\nexec node %s/dist/cli/index.js "$@"\n' "$U/src" > "$U/bin/capdesk" && chmod +x "$U/bin/capdesk"
export PATH="$U/bin:$PATH"
command -v capdesk
bookcheck() { git -C "$U/book" status --short; echo "commits: $(git -C "$U/book" rev-list --count HEAD)"; }
cd "$U/in" && cp "$U/src/examples/book/account-a.csv" "$U/src/examples/book/account-b.csv" .
capdesk init --book ../book
capdesk instruments set "$U/src/examples/book/instruments.yaml" --book ../book --approval "UAT setup: example instruments"
bookcheck
```

Expected:
- `command -v capdesk` names `$U/bin/capdesk`.
- `init` prints `initialised a book in …/book`.
- `instruments set` prints `ledger entry: 2` and `instrument added:` for BOND-EUR-CORP, BOND-EUR-GOV, EQ-EM-USD, EQ-WORLD-A and EQ-WORLD-B. It also prints three `unknown added:` lines for BOND-EUR-CORP and a `SLEEVES_UNCHECKED` warning, because the scratch book has no policy. The warning is expected.
- `bookcheck` prints `commits: 2`.

### U2 Dry run: see the change, nothing written (criteria 2 and 30, NFR-10)

```sh
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --dry-run --book ../book; echo "exit $?"
bookcheck
```

Expected:
- `head: none`.
- `id: sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc`.
- Two `positions added:` lines, for BOND-EUR-GOV (643) and EQ-WORLD-A (420).
- `cash added: … EUR, amount: 7740.00`.
- `accounts added: account: DEMO-A-0001, as_of: 2026-11-27`.
- `exit 0`.
- `bookcheck`: no change lines, `commits: 2`.

### U3 The apply will not run without the head or your approval (criteria 12 and 33, ADR-0012)

```sh
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --approval "x" --book ../book; echo "exit $?"
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --expect-head none --book ../book; echo "exit $?"
bookcheck
```

Expected:
- The first command prints `capdesk: FLAG_MISSING: positions import requires --expect-head without --dry-run (field: expect-head)` and `exit 2`.
- The second prints `capdesk: APPROVAL_REQUIRED: this write needs the owner's approval` and `exit 2`.
- `bookcheck`: `commits: 2`, no change lines.

### U4 Apply with approval: one version, the raw file kept (criteria 3, 26 and 30)

```sh
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --expect-head none --approval "UAT CAP-017: load account A" --book ../book; echo "exit $?"
bookcheck
git -C ../book log --oneline -1
cmp account-a.csv ../book/imports/540c14699881b059.csv && echo SAME-BYTES
sed -n '/origin/,/source/p' ../book/positions/0001-3777859fada7f662.yaml
```

Expected:
- The output shows `id: sha256:3777859f…` (the same id as the dry run), `file: positions/0001-3777859fada7f662.yaml` and `exit 0`.
- `commits: 3`. The last commit is `capdesk: positions import`.
- `SAME-BYTES`: the export is stored once, byte for byte.
- The origin lines read `"kind": "import"`, `"account": "DEMO-A-0001"`, `"file": "sha256:540c1469…"`, `"format": "csv"` and `"source": "generic"`. They hold no file name.

### U5 A second account is added and the first is not touched (criterion 3)

```sh
capdesk positions import account-b.csv --account DEMO-B-0002 --as-of 2026-11-27 --dry-run --book ../book; echo "exit $?"
capdesk positions import account-b.csv --account DEMO-B-0002 --as-of 2026-11-27 --expect-head sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc --approval "UAT CAP-017: load account B" --book ../book; echo "exit $?"
bookcheck
```

Expected:
- The dry run shows `head: sha256:3777859f…` (paste the `head:` line you see into `--expect-head`).
- It shows three `positions added:` lines for DEMO-B-0002 (BOND-EUR-CORP, EQ-EM-USD in USD, EQ-WORLD-B), one `cash added:` line, one `accounts added:` line, and no line for DEMO-A-0001.
- The apply prints `file: positions/0002-52a4eebb784f74b4.yaml` and `exit 0`.
- `commits: 4`.

### U6 A stale head is refused (criterion 4)

The head has moved since U4. Apply with U4's head:

```sh
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --expect-head sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc --approval "UAT stale" --book ../book; echo "exit $?"
bookcheck
```

Expected:
- The output reads `capdesk: HEAD_MOVED: the positions head moved since the dry run (field: expect-head)`, with the hint `run the dry run again and pass its data.head`.
- `exit 2`.
- `commits: 4`.

### U7 The same export again changes nothing (criterion 5)

```sh
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --dry-run --book ../book; echo "exit $?"
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --expect-head sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090 --approval "UAT no change" --book ../book; echo "exit $?"
bookcheck
```

Expected:
- Both print `no changes` and `capdesk: NO_CHANGE: no change; nothing was written`, then `exit 0`.
- The dry run also prints `id: none`.
- `commits: 4`. No second file appears under `../book/imports/`.

### U8 A later export replaces only that account (criteria 3 and 31)

```sh
sed 's/,420,/,430,/' account-a.csv > account-a-2026-11-28.csv
capdesk positions import account-a-2026-11-28.csv --account DEMO-A-0001 --as-of 2026-11-28 --dry-run --book ../book; echo "exit $?"
capdesk positions import account-a-2026-11-28.csv --account DEMO-A-0001 --as-of 2026-11-28 --expect-head sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090 --approval "UAT CAP-017: account A update" --book ../book; echo "exit $?"
capdesk positions diff --book ../book
bookcheck
```

Expected:
- The dry run, and later `positions diff`, show exactly two lines:
  - `positions changed: account: DEMO-A-0001, instrument: EQ-WORLD-A, quantity: 420 -> 430, …`
  - `accounts changed: account: DEMO-A-0001, as_of: 2026-11-27 -> 2026-11-28`
- Nothing for DEMO-B-0002.
- The apply prints `file: positions/0003-2d1e02a41e9f92af.yaml`.
- `commits: 5`.

### U9 A refused import: all or nothing (criteria 1, 2 and 7, NFR-10)

```sh
{ cat account-a-2026-11-28.csv; echo 'DEMO-A-0001,position,ZZ0DEMO00090,NEWF,25,2500.00,EUR,'; } > account-a-new-fund.csv
capdesk positions import account-a-new-fund.csv --account DEMO-A-0001 --as-of 2026-11-29 --dry-run --book ../book; echo "exit $?"
capdesk positions import account-a-new-fund.csv --account DEMO-A-0001 --as-of 2026-11-29 --expect-head sha256:2d1e02a41e9f92af82a11fbc399b7d1c8f347ada7c616d4631bc8da20d9711e0 --approval "UAT refused" --book ../book; echo "exit $?"
bookcheck
```

Expected, for the dry run and the apply alike:
- `capdesk: ROW_UNMAPPED: the row maps to no single instrument in the instrument master (file: account-a-new-fund.csv, line: 5, field: instrument)`.
- The hint names the add, map and retry commands.
- `unmapped: line 5, reason NOT_IN_MASTER`, `isin: "ZZ0DEMO00090"` and `symbol: "NEWF"`.
- `add: capdesk instruments set .capdesk/scratch/instruments-add.yaml --dry-run`.
- A `map:` line and a `draft:` line (with id, name, type and sleeve `null`, never guessed).
- `retry: capdesk positions import account-a-new-fund.csv '--account=DEMO-A-0001' '--as-of=2026-11-29' --dry-run`.
- `exit 2`.
- Lines 2 to 4 are good, but nothing is stored: `commits: 5`, no change lines.

### U10 The retry command, and fixing the cause (criteria 1 and 25; owner decision 8)

Copy the `retry:` line from U9 and add ` --book ../book` to its end. That is the only change. Then try the `map:` line, add the fund to the instrument list from the draft, and run the retry again:

```sh
capdesk positions import account-a-new-fund.csv '--account=DEMO-A-0001' '--as-of=2026-11-29' --dry-run --book ../book; echo "exit $?"
capdesk positions import account-a-new-fund.csv '--account=DEMO-A-0001' '--as-of=2026-11-29' '--map=isin:ZZ0DEMO00090=<instrument-id>' --dry-run --book ../book; echo "exit $?"
cat > ../book/.capdesk/scratch/instruments-add.yaml <<'EOF'
- id: EQ-NEW-FUND
  name: Juniper New Fund (synthetic)
  type: fund
  currency: EUR
  sleeve: equity-global
  isin: ZZ0DEMO00090
  symbol: NEWF
EOF
(cd ../book && capdesk instruments set .capdesk/scratch/instruments-add.yaml --dry-run && capdesk instruments set .capdesk/scratch/instruments-add.yaml --approval "UAT CAP-017: add the new fund")
capdesk positions import account-a-new-fund.csv '--account=DEMO-A-0001' '--as-of=2026-11-29' --dry-run --book ../book; echo "exit $?"
capdesk positions import account-a-new-fund.csv --account DEMO-A-0001 --as-of 2026-11-29 --expect-head sha256:2d1e02a41e9f92af82a11fbc399b7d1c8f347ada7c616d4631bc8da20d9711e0 --approval "UAT CAP-017: account A with the new fund" --book ../book; echo "exit $?"
bookcheck
```

Expected:
- The first retry repeats U9's refusal exactly, with `exit 2`.
- The map command prints `capdesk: FLAG_UNKNOWN: unknown flag --map (field: map)` and `exit 2`. This is the interim result until CAP-018 (see Limitations). It writes nothing.
- The add command (the draft with its four blanks filled) prints `instrument added: EQ-NEW-FUND` on the dry run and again on the apply, which also prints `ledger entry: 6`.
- The second retry now passes. It prints `positions added: … EQ-NEW-FUND, quantity: 25, …` and `accounts changed: … as_of: 2026-11-28 -> 2026-11-29`, then `exit 0`.
- The apply prints `file: positions/0004-e14b9b8aaae9dd14.yaml`.
- `commits: 7`.

### U11 G-1: the retry works for names that start with `-` (criterion 36)

```sh
{ cat account-a-new-fund.csv; echo 'DEMO-A-0001,position,ZZ0DEMO00099,NEWG,10,1000.00,EUR,'; } > ./-statement.csv
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\n-A,position,ZZ0DEMO00098,DSHA,5,500.00,EUR,\n' > dash-account.csv
capdesk positions import --account=DEMO-A-0001 --as-of=2026-11-30 --dry-run --book ../book -- -statement.csv; echo "exit $?"
capdesk positions import dash-account.csv --account=-A --as-of=2026-11-30 --dry-run --book ../book; echo "exit $?"
```

Then copy each `retry:` line, add ` --book ../book` to its end and run it:

```sh
capdesk positions import ./-statement.csv '--account=DEMO-A-0001' '--as-of=2026-11-30' --dry-run --book ../book; echo "exit $?"
capdesk positions import dash-account.csv '--account=-A' '--as-of=2026-11-30' --dry-run --book ../book; echo "exit $?"
bookcheck
```

Expected:
- The file case refuses line 6 (`NOT_IN_MASTER`, NEWG). Its `retry:` line is `capdesk positions import ./-statement.csv '--account=DEMO-A-0001' '--as-of=2026-11-30' --dry-run`: `./` is put in front of the file name, and there is no `--`.
- The account case refuses line 2 (`NOT_IN_MASTER`, DSHA). Its `retry:` line holds `'--account=-A'`.
- Each pasted retry gives the same `ROW_UNMAPPED`, line and reason as its first run, with `exit 2`.
  - The file case's error shows `file: ./-statement.csv`, and its own `retry:` line is unchanged (`./` is added once).
  - Neither gives `FLAG_VALUE_INVALID` or `FLAG_UNKNOWN`. Those were the G-1 fault.
- `commits: 7`.

### U12 G-2: a hand-edited instrument list with a repeated id (criterion 37)

Add, by hand, a second entry with the existing id EQ-WORLD-A:

```sh
cat >> ../book/instruments.yaml <<'EOF'
- id: EQ-WORLD-A
  name: Atlas World Index ETF USD (hand-added twin)
  type: etf
  currency: USD
  sleeve: equity-global
  isin: ZZ0UAT000099
  symbol: WRLU
EOF
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nDEMO-A-0001,position,,WRLU,10,1500.00,USD,\n' > twin.csv
capdesk positions import twin.csv --account DEMO-A-0001 --as-of 2026-11-30 --dry-run --book ../book; echo "exit $?"
capdesk positions import account-a-new-fund.csv --account DEMO-A-0001 --as-of 2026-11-29 --dry-run --book ../book; echo "exit $?"
capdesk positions import twin.csv --account DEMO-A-0001 --as-of 2026-11-30 --expect-head sha256:e14b9b8aaae9dd14cfba8796d6dbddb1e9074dce3a268cf6d3f2cb600f04c9df --approval "UAT twin" --book ../book; echo "exit $?"
git -C ../book checkout -- instruments.yaml
capdesk positions import account-a-new-fund.csv '--account=DEMO-A-0001' '--as-of=2026-11-29' --dry-run --book ../book; echo "exit $?"
capdesk doctor --book ../book
bookcheck
```

Expected:
- Both dry runs refuse with `ROW_UNMAPPED` and `exit 2`:
  - `twin.csv` on line 2;
  - your normal file on line 2, the EQ-WORLD-A row that U10 applied without trouble.
- The hint on both: `the instrument master holds more than one entry with the id this row maps to; restore the instrument master from git and run the retry command`.
- Both show `unmapped: line 2, reason AMBIGUOUS_ID`, an `add:` line and **no `map:` line**.
- Both show the warning `OUT_OF_BAND_PENDING: FILE_MODIFIED … (file: instruments.yaml)`.
- No silent pick of either entry.
- The apply refuses before any row is read: `capdesk: FILE_MODIFIED: the file differs from its ledger entry (file: instruments.yaml)`, then `OUT_OF_BAND_PENDING: nothing was written …`, then `exit 2`.
- After the restore, the retry prints `no changes` and `NO_CHANGE`, with `exit 0`.
- `doctor` prints `no findings (7 ledger entries, 14 ledgered paths)`.
- `bookcheck`: no change lines, `commits: 7`.

## Criteria coverage

The scenarios show the owner-visible behaviour. The other criteria are evidence that you accept on QE's and Security/NFR's word, not by running them here:

- Covered by a scenario: 1, 2, 3, 4, 5, 12 (partly), 25 (the draft), 26 (origin), 30, 31 (the diff shows the new `as_of`), 33 (the apply needs the head), 36 and 37.
- On QE and Security/NFR evidence only:
  - row rules: 6-10, 13 and 32;
  - usage and flags: 11, 12 (the rest) and 33 (the rest);
  - input safety: 14 and 16-24;
  - edge rules: 15, 34 and 35.
  QE checked all 34 criteria at 8c06b40, gate 8604/8604, 0 skipped (9a5bb569, 9df483c9). Security/NFR covers L1, L3-L5 and NFR-14 (d3275519, 5f89c82a).
- Moved out of CAP-017: criterion 27 went to CAP-122 (Done); criteria 28 and 29 went to CAP-123 (the hold).

## Known limitations and out of scope (agreed before sign-off)

- **The hold:** CAP-123 owns the write-bound and heap (NFR-15) evidence. CAP-017 cannot close before CAP-123 is on local main.
- **`--map` does not exist yet:** CAP-018 adds it. Until then the `map:` command exits 2 with `FLAG_UNKNOWN` and writes nothing (U10). BA/PM accepted this for M0.
- **No saved mappings:** examples/book/README.md says the first import "adds mapping entries". At this candidate no mapping is written, because the rows map by their unique ISIN. Mappings are CAP-018.
- **Not built here:** `--run` and proposals (CAP-050), JSON import (CAP-019), and reconciliation (M1).
- **Accepted risks, with you as the risk owner (e38bebcc):**
  - R-017-1: your `--account` text can appear in the `CASH_NEGATIVE` message.
  - R-017-2 (A5): a file changed between the dry run and the apply is applied as read. `origin.file` records its hash.
- **Accepted by you, A4 (61daf04d):** a mistyped future `--as-of` locks the account against later true dates, with no M0 undo. The dry-run diff shows the new date before you approve (U8).
- **Commands copied from text mode:** the `retry:`, `map:` and `draft:` lines are escaped for display. A copied line re-runs exactly only when its arguments are plain ASCII, as in this pack. `--json` gives the exact value.
- **Not measured, UNKNOWN - verify:**
  - zsh and macOS for the quoting and the G-1 round trip;
  - Node 24.11.
  If your shell is zsh, U10 and U11 are the first zsh evidence. Record the shell.
- **Non-blocking QE items:**
  - T-1: four checks are confirmed by QE's probe but not asserted by the suite;
  - W-1: a wording nit in docs/commands.md.
- **Not CAP-017's:** whether other readers (`prices set`, the policy check, `compute`) silently pick the first entry for a repeated id is UNKNOWN - verify, open for a later Architect pass.
- **Merge order with CAP-022:** whichever ticket merges second presents its owner test edits (codes.test.ts) again. If the rebase changes `import.ts`, `writer.ts` or `commands.ts` beyond the registry line, Security/NFR checks that diff. Your accept covers the behaviour at 8c06b40.

## Rollback

- Everything here runs in `~/capdesk-uat-017`, outside the repository and outside any real book. To undo all of it, run `rm -rf ~/capdesk-uat-017`.
- No branch, ticket, board or real book is changed by the run.
- If you hold or reject, the candidate stays unmerged on its branch, CAP-017 stays in UAT, and the Orchestrator routes a fix round. Nothing needs reverting.
- After a merge to local main, a later rollback is a revert of the CAP-017 merge commit. It is your call, and no book data depends on it, because no released book holds an import yet.

## Exit criteria

1. Every scenario U1 to U12 passes, or each fail is written down with the scenario and what you saw.
2. You reply with one of these:
   - **accept**;
   - **accept with notes**: the notes become follow-up tickets, not fixes to this candidate;
   - **hold**: name the scenario that failed.
   Give your name, the candidate SHA, the date and your shell.
3. The UAT Planner records your reply as a note with refs `CAP-017` and `UAT-CAP-017`. No agent signs for you.
4. CAP-017 stays In UAT until CAP-123 is on local main, then waits for the lean close (the hold section above).

## Sign-off checklist

- [ ] Accepting human: Olger Oeselg, owner.
- [ ] Candidate run: `8c06b4081623135b88150bbe7d73150a3e229587`.
- [ ] Shell and Node used: ____________
- [ ] U1 ☐ U2 ☐ U3 ☐ U4 ☐ U5 ☐ U6 ☐ U7 ☐ U8 ☐ U9 ☐ U10 ☐ U11 ☐ U12 ☐
- [ ] The limitations above were read before signing.
- [ ] I understand that the accept authorises merging to local main, and that CAP-017 closes only after CAP-123 is on local main.
- [ ] Answer: accept / accept with notes / hold (scenario: ____). Date: ________
