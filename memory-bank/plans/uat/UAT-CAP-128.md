# UAT-CAP-128: a master with a repeated instrument id is refused by every reader, owner acceptance pack

- Ticket: CAP-128 (memory-bank/plans/tickets/CAP-128.md). 7 criteria. In UAT.
- Candidate: `024a44da72f1a8814a2172992f151106074c0184` on `grugops/qe-CAP-128`. It holds the product head `3f113aeb723417018da77ee8be0d3fb54ad6234f` on `grugops/ticket-to-pr-CAP-128` and adds three QE test files (62 tests) and nothing else. So `src/`, `docs/` and `examples/` at the candidate are exactly `3f113aeb`'s. Base: `633230d00fbb8ebf0c91407786ae082500f15908` (local main after batch 46). Local main at `e724287b` (2026-12-14) has no change under `src/`, `test/`, `docs/`, `examples/`, `kit/`, `package.json`, `package-lock.json` or `vitest.config.ts` since the base.
- Accepting human: the owner, Olger Oeselg. Nobody else can sign this pack, and no agent signs it.
- Written by the UAT Planner on 2026-12-14 (task `cap128-uat`, context `cap-128`). The pack notes carry the ref `UAT-CAP-128`.
- Rehearsal: the UAT Planner ran U1 to U8 end to end, in order, on 2026-12-14 under `sh` (dash) on Linux, Node v26.14.0, npm 11.21.3, on a fresh scratch book. That included U1's `git archive`, `npm ci` and `npm run build` at the candidate. The blocks were taken out of this file as written (only `U` and the checkout path replaced). Every expected line below was seen. The "before CAP-128" results in the Goal, U3, U5 and U6 come from the same commands run against a build of the base `633230d0` in a separate worktree (U4's shapes were not run there). Seven CAP-128 test files also ran one at a time under `taskset -c 0` in a worktree at the candidate: 169 of 169 passed (see "On test evidence only"). The rehearsal is not a sign-off.
- Time for you: about 30 minutes. Setup takes 5 to 10 minutes, depending on how fast `npm ci` runs. The 7 scenarios after it take about 20 minutes, mostly reading output.

## Goal

`instruments.yaml` is your instrument list (the "master"): one entry per fund, with its currency and its sleeve. capdesk writes it only through `capdesk instruments set`, which never writes the same `id` twice. But you can edit the file by hand. A hand edit can leave two entries with the same `id`, for example a copy-paste that you have not finished.

Before CAP-128, each command picked its own answer from such a list, and they did not agree. The serious one is `compute`, which gives your money figures. On the example book, a second `EQ-WORLD-A` entry in the `bonds` sleeve gave this (rehearsed at the base):

| where the second entry sits | bonds | equity-global | breaches | exit |
|---|---|---|---|---|
| last in the file | 58.54% | 22.34% | 5 | 0 |
| first in the file | 24.54% | 56.34% | 1 | 0 |

Same entries, different order, different figures. Both runs ended with exit 0. The only sign was an `OUT_OF_BAND_PENDING` warning that the file differs from its record. `policy validate` said "the policy is valid". `instruments set --dry-run` showed a plan built on the copy. `positions import` refused the row with `AMBIGUOUS_ID` (what you saw in UAT-CAP-017 U12).

CAP-128 makes one rule, in the one place every command reads the master: **a master that holds an id more than once is refused, by every command, the same way.** Concretely:

- every command that reads the master (`compute`, `policy validate`, `policy set --dry-run`, `instruments set --dry-run`, `positions import --dry-run`) stops with exit 2 and exactly one error, `FILE_MODIFIED: the instrument master holds an instrument id more than once (file: instruments.yaml)`;
- no figure, sleeve, currency or mapping is printed, so the order of entries can no longer change an answer;
- the message never names the id (no text from your file is echoed);
- writes stay refused exactly as before, by the check that the file differs from its record;
- nothing is written, and no lock is taken;
- the remedy is the one you already have: restore `instruments.yaml` from git (or finish your edit).

Later commands that read the master inherit the rule (CAP-023, CAP-018, CAP-020, and the status packs through `compute`).

You are judging: is "refuse, and say why" the right answer for every command when the list repeats an id, and is the refusal clear enough for you to find and fix your edit?

## Entry criteria (all met on 2026-12-14 unless marked)

- [x] Engineer: built on `grugops/ticket-to-pr-CAP-128` (T1 one check in `readMaster`, T2 and T3 tests, E-1 to E-3, T5 docs), then merged with main batch 46 at `3f113aeb`. Both full runs green at `3f113aeb`: gate form and `npm test -- --maxWorkers=1`, 341 files, 9117/9117, 0 skipped, skip registry clean. Typecheck, eslint and prettier clean. Notes c20524e6, 538fc42c, 4d10ab17, 307b974c.
- [x] Tech Lead plan 668803ba. Architect ruling R1 (decision 2abdd2f9, ADRs in f2e753c8). You kept R1 on 2026-12-13 ("keep R1", Orchestrator note 08c66515).
- [x] QE/E2E PASS against all 7 criteria, with 62 more tests at `024a44da`. Two mutation checks caught (62 red and 2 red). Single-file runs: 62/62 at the candidate, 51 failed at the base; the wider set of 24 files 425/425. Notes 431ec8e4, 95516573, 6a0378bd.
- [x] Security/NFR PASS_WITH_RISKS at ASVS L1, no required fix. Four LOW risks R-128-1 to R-128-4. NFR-15 measured by probe: the id check holds 5.0 MiB at the largest master the reader accepts, about 0.4% of the read's memory. Notes 6372198c, 6f67ac56.
- [x] R-128-2, R-128-3 and R-128-4 accepted as LOW by the Orchestrator under your standing delegation (ecadf64c), with you as risk owner; you may overrule. R-128-1 is yours already ("keep R1"). Compliance: covered by the CAP-022 and CAP-024 precedent (CAP-015 C5 in CAP-068); no new data category, recipient, call or stored field. Orchestrator note 4ce0b8b8.
- [x] Not an entry condition, but needed before merge: your sign-off by name of "CAP-128 E-1..E-3" (signed 2026-12-14) (see "Before merge").
- [ ] Not met, and not needed for UAT: a full-suite run with the QE files in it, the two gate runs of the integration batch, and hosted CI. They come after your answer.
- [ ] You have Node 26.13.0 or later, npm, git and a POSIX shell. Write your shell down in the sign-off (`ps -p $$ -o comm=`). Nobody has run this pack in zsh or on macOS, so either is new evidence.

## Test users and data

No test user is needed: capdesk is single-user, and you act as the owner with the default `interactive` profile.

All data is synthetic. One scratch book, `~/capdesk-uat-128/book`, is built outside the repository from the example book at the candidate: the preset policy `kit/presets/passive-core`, the 5 example instruments (made-up funds, ZZ-prefixed ISIN-shaped ids), the two example accounts `DEMO-A-0001` and `DEMO-B-0002`, and the example closes and rate for 2026-11-27. The "second entry" lines you type in U3 to U5 are made up for this pack (`Atlas World twin`, the sleeve `gold`, the ISIN-shaped `ZZ0UAT000099` and the symbol `WRLU`). `EQ-NEW` is a made-up new fund. No real account, holding or person appears.

Book check, used after most steps. `bookcheck` prints the book's uncommitted changes (expected: none, unless the step says so) and its commit count:

```sh
bookcheck() { git -C "$1" status --short; echo "commits: $(git -C "$1" rev-list --count HEAD)"; }
```

Each refusal is checked the same way: the step prints `exit 2`, and the next `bookcheck` shows `commits: 11` and no change line other than your own hand edit ` M instruments.yaml`. That is the "byte-identical book" of the criteria: no file, ledger entry or commit was added.

## Pass rule

A step passes when you see every listed result. These are fails:

- a different exit code;
- an extra or missing error, or any figure, sleeve or mapping line printed while the master repeats an id;
- a message or hint that differs from the one listed;
- `DIFFERENT` where the step expects `same`;
- a count other than `0` where the step counts your id in the output;
- a commit count that moves, or a change line in `bookcheck` that the step does not list;
- anything you would not want, even if it matches the list: a refusal whose text would not tell you what to do, or a case where you would rather get an answer. Say which line, and why.

The `--json` lines of `compute` carry `"as_of":"2026-11-27"`, the date you pass, so they should match exactly. The one `policy validate --json` line in U5 carries `"as_of"` as the day you run it.

Write down the step and what you saw.

## Scenarios

Run the blocks in one terminal, in order, from `$U/in`. Paste them as they are. They hold no `#` comments, so zsh takes them too. The variables `U` and `POL` and the helpers `bookcheck`, `shape` and `readers` are set in one block and used in later ones, so keep the same terminal.

### U1 Setup: build the candidate and make an empty scratch book (entry)

```sh
U=~/capdesk-uat-128
mkdir -p "$U/src" "$U/bin" "$U/in"
cd <your capbook-ai-desk checkout>
git archive 024a44da72f1a8814a2172992f151106074c0184 | tar -x -C "$U/src"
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

- `npm ci` and `npm run build` end without an error. `npm ci` may warn that `esbuild` has an install script that was not run; that is fine.
- `command -v capdesk` names `$U/bin/capdesk`.
- `init` prints `initialised a book in …/capdesk-uat-128/book`.
- `bookcheck`: no change lines, `commits: 1`.

### U2 Load the example book and keep its answer (setup for U3 to U7)

```sh
POL="$U/src/kit/presets/passive-core/policy.yaml"
capdesk policy set "$POL" --approval "UAT CAP-128: preset policy" --book ../book > /dev/null; echo "exit $?"
capdesk instruments set "$U/src/examples/book/instruments.yaml" --approval "UAT CAP-128: example instruments" --book ../book > /dev/null; echo "exit $?"
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --expect-head none --approval "UAT CAP-128: account A" --book ../book > /dev/null; echo "exit $?"
capdesk positions import account-b.csv --account DEMO-B-0002 --as-of 2026-11-27 --expect-head sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc --approval "UAT CAP-128: account B" --book ../book > /dev/null; echo "exit $?"
capdesk prices set BOND-EUR-CORP 46.07 --date 2026-11-27 --currency EUR --book ../book > /dev/null
capdesk prices set BOND-EUR-GOV 52.18 --date 2026-11-27 --currency EUR --book ../book > /dev/null
capdesk prices set EQ-EM-USD 32.78 --date 2026-11-27 --currency USD --book ../book > /dev/null
capdesk prices set EQ-WORLD-A 162.35 --date 2026-11-27 --currency EUR --book ../book > /dev/null
capdesk prices set EQ-WORLD-B 48.70 --date 2026-11-27 --currency EUR --book ../book > /dev/null
capdesk prices set USD/EUR 0.915 --date 2026-11-27 --currency EUR --book ../book > /dev/null; echo "exit $?"
capdesk compute --as-of 2026-11-27 --book ../book > before.txt; echo "exit $?"
capdesk compute --as-of 2026-11-27 --json --book ../book > before.json; echo "exit $?"
grep -E '^(value|sleeve|breach)' before.txt
cp ../book/instruments.yaml recorded.yaml
bookcheck ../book
```

Expected:

```
exit 0
exit 0
exit 0
exit 0
exit 0
exit 0
exit 0
value: 200551.67 EUR
sleeve: "bonds", target: 25.00%, value: 49215.54, weight: 24.54%, drift: -0.46 pp, drift rel: -1.84%
sleeve: "cash", target: 5.00%, value: 11350.80, weight: 5.66%, drift: 0.66 pp, drift rel: 13.20%
sleeve: "equity-em", target: 10.00%, value: 26994.33, weight: 13.46%, drift: 3.46 pp, drift rel: 34.60%
sleeve: "equity-global", target: 60.00%, value: 112991.00, weight: 56.34%, drift: -3.66 pp, drift rel: -6.10%
breach: drift_rel, sleeve: "equity-em"
commits: 11
```

What to judge: nothing new yet. These are the example book's designed figures (`examples/book/README.md`), with its one intended breach. `before.txt` and `before.json` keep this answer for U7, and `recorded.yaml` is a copy of the recorded master that U3 to U6 build on.

### U3 The problem case: a second `EQ-WORLD-A` in `bonds`, last and then first (criteria 1 and 2; NFR-01, NFR-10, NFR-14)

You type a second `EQ-WORLD-A` entry into the master, in the `bonds` sleeve. First at the end of the file, then at the top.

```sh
printf -- '- { id: EQ-WORLD-A, name: Atlas World twin, type: etf, currency: EUR, sleeve: bonds }\n' > twin-bonds.yaml
cat recorded.yaml twin-bonds.yaml > ../book/instruments.yaml
capdesk compute --as-of 2026-11-27 --book ../book > last.txt 2>&1; echo "exit $?"
capdesk compute --as-of 2026-11-27 --json --book ../book > last.json 2>&1; echo "exit $?"
cat twin-bonds.yaml recorded.yaml > ../book/instruments.yaml
capdesk compute --as-of 2026-11-27 --book ../book > first.txt 2>&1; echo "exit $?"
capdesk compute --as-of 2026-11-27 --json --book ../book > first.json 2>&1; echo "exit $?"
cat last.txt last.json
cmp -s last.txt first.txt && echo "text: same" || echo "text: DIFFERENT"
cmp -s last.json first.json && echo "json: same" || echo "json: DIFFERENT"
cat last.txt last.json first.txt first.json | grep -c -e EQ-WORLD-A -e sleeve -e weight
bookcheck ../book
```

Expected:

```
exit 2
exit 2
exit 2
exit 2
capdesk: FILE_MODIFIED: the instrument master holds an instrument id more than once (file: instruments.yaml)
  hint: restore the file from git; positions/*, policy/* and state.yaml cannot be adopted
capdesk: OUT_OF_BAND_PENDING: FILE_MODIFIED: the file differs from its ledger entry (file: instruments.yaml)
  hint: restore it from git; ledger adopt cannot record a change to this file
{"as_of":"2026-11-27","command":"compute","data":{},"errors":[{"code":"FILE_MODIFIED","file":"instruments.yaml","hint":"restore the file from git; positions/*, policy/* and state.yaml cannot be adopted","message":"the instrument master holds an instrument id more than once"}],"ok":false,"warnings":[{"code":"OUT_OF_BAND_PENDING","file":"instruments.yaml","hint":"restore it from git; ledger adopt cannot record a change to this file","message":"FILE_MODIFIED: the file differs from its ledger entry"}]}
text: same
json: same
0
 M instruments.yaml
commits: 11
```

What to judge:

- Before CAP-128, these same two files gave bonds 58.54% (last) against 24.54% (first), both with exit 0 (the table in the Goal). Now both give the same refusal and no figure at all.
- One error and one warning. The error says what is wrong; the warning is the existing one that says the file differs from its record.
- The message does not say which id is repeated. That is by design: no text from your file is echoed (NFR-14). U7 shows how to find your edit.
- The hint is the existing hint for a book file that has been changed: "restore the file from git" is the remedy, but its second half names `positions/*, policy/* and state.yaml`, not `instruments.yaml` (L5). Is that clear enough for you?
- The `0`: neither the id, nor any sleeve or weight line, appears in any of the four outputs.

### U4 Other shapes of the same mistake give the same answer (criteria 1 and 2: M3, M4, M5 and M6)

Three more second entries for `EQ-WORLD-A`: one with no sleeve, one in a sleeve `gold` that your policy does not have, and one in USD with its own ISIN and symbol. Each is tried last and first. `shape` compares each `--json` answer with U3's.

```sh
printf -- '- { id: EQ-WORLD-A, name: Atlas World twin, type: etf, currency: EUR }\n' > twin-nosleeve.yaml
printf -- '- { id: EQ-WORLD-A, name: Atlas World twin, type: etf, currency: EUR, sleeve: gold }\n' > twin-gold.yaml
printf -- '- { id: EQ-WORLD-A, name: Atlas World USD twin, type: etf, currency: USD, sleeve: equity-global, isin: ZZ0UAT000099, symbol: WRLU }\n' > twin-usd.yaml
shape() { cat "$1" "$2" > ../book/instruments.yaml; capdesk compute --as-of 2026-11-27 --json --book ../book > shape.json 2>&1; r=$?; cmp -s shape.json last.json && echo "exit $r same" || echo "exit $r DIFFERENT"; }
shape recorded.yaml twin-nosleeve.yaml
shape twin-nosleeve.yaml recorded.yaml
shape recorded.yaml twin-gold.yaml
shape twin-gold.yaml recorded.yaml
shape recorded.yaml twin-usd.yaml
shape twin-usd.yaml recorded.yaml
bookcheck ../book
```

Expected:

```
exit 2 same
exit 2 same
exit 2 same
exit 2 same
exit 2 same
exit 2 same
 M instruments.yaml
commits: 11
```

What to judge: whatever the second entry says, and wherever it sits, the answer is the same refusal, byte for byte. The repeat is found before anything looks at the entry's sleeve or currency, so a sleeve your policy lacks (`gold`) gets this refusal and not a sleeve error. (These shapes were not run at the base for this pack.)

### U5 Every other command that reads the master refuses the same way (criterion 3)

`readers` runs the eight read-only forms: `policy validate` three ways, `policy set --dry-run`, `instruments set --dry-run` with a draft that does not name `EQ-WORLD-A` (`EQ-NEW`) and with one that does (the example list), and `positions import --dry-run` with account A (whose first row is `EQ-WORLD-A` by ISIN) and with a one-row file that names the USD twin's symbol `WRLU`. You run them over the `bonds` twin last, the `bonds` twin first, and the USD twin last.

```sh
printf -- '- { id: EQ-NEW, name: New Fund, type: etf, currency: EUR, sleeve: equity-global }\n' > new-fund.yaml
printf 'account,type,isin,symbol,quantity,cost_basis,currency,amount\nDEMO-A-0001,position,,WRLU,10,1500.00,USD,\n' > twin.csv
readers() {
  echo "== policy validate"; capdesk policy validate --book ../book; echo "exit $?"
  echo "== policy validate <file>"; capdesk policy validate "$POL" --book ../book; echo "exit $?"
  echo "== policy validate <file> --instruments"; capdesk policy validate "$POL" --instruments new-fund.yaml --book ../book; echo "exit $?"
  echo "== policy set --dry-run"; capdesk policy set "$POL" --dry-run --book ../book; echo "exit $?"
  echo "== instruments set --dry-run, EQ-NEW"; capdesk instruments set new-fund.yaml --dry-run --book ../book; echo "exit $?"
  echo "== instruments set --dry-run, the example list"; capdesk instruments set "$U/src/examples/book/instruments.yaml" --dry-run --book ../book; echo "exit $?"
  echo "== positions import --dry-run, account A"; capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-28 --dry-run --book ../book; echo "exit $?"
  echo "== positions import --dry-run, by symbol"; capdesk positions import twin.csv --account DEMO-A-0001 --as-of 2026-11-28 --dry-run --book ../book; echo "exit $?"
}
cat recorded.yaml twin-bonds.yaml > ../book/instruments.yaml
readers > r-last.txt 2>&1
cat twin-bonds.yaml recorded.yaml > ../book/instruments.yaml
readers > r-first.txt 2>&1
cat recorded.yaml twin-usd.yaml > ../book/instruments.yaml
readers > r-usd.txt 2>&1
cat r-last.txt
cmp -s r-last.txt r-first.txt && echo "last against first: same" || echo "last against first: DIFFERENT"
cmp -s r-last.txt r-usd.txt && echo "bonds twin against USD twin: same" || echo "bonds twin against USD twin: DIFFERENT"
cat r-last.txt r-first.txt r-usd.txt | grep -c -e EQ-WORLD-A -e WRLU -e AMBIGUOUS_ID -e unmapped -e 'is valid' -e 'instrument added'
capdesk policy validate --json --book ../book; echo "exit $?"
bookcheck ../book
```

Expected: `cat r-last.txt` shows eight times the same four lines and `exit 2`, each after its `==` label:

```
== policy validate
capdesk: FILE_MODIFIED: the instrument master holds an instrument id more than once (file: instruments.yaml)
  hint: restore the file from git; positions/*, policy/* and state.yaml cannot be adopted
capdesk: OUT_OF_BAND_PENDING: FILE_MODIFIED: the file differs from its ledger entry (file: instruments.yaml)
  hint: restore it from git; ledger adopt cannot record a change to this file
exit 2
== policy validate <file>
(the same four lines)
exit 2
```

and so on for `policy validate <file> --instruments`, `policy set --dry-run`, both `instruments set --dry-run` lines and both `positions import --dry-run` lines. Then:

```
last against first: same
bonds twin against USD twin: same
0
{"as_of":"<today>","command":"policy validate","data":{"errors_total":1},"errors":[{"code":"FILE_MODIFIED","file":"instruments.yaml","hint":"restore the file from git; positions/*, policy/* and state.yaml cannot be adopted","message":"the instrument master holds an instrument id more than once"}],"ok":false,"warnings":[{"code":"OUT_OF_BAND_PENDING","file":"instruments.yaml","hint":"restore it from git; ledger adopt cannot record a change to this file","message":"FILE_MODIFIED: the file differs from its ledger entry"}]}
exit 2
 M instruments.yaml
commits: 11
```

What to judge:

- Before CAP-128 (rehearsed at the base, `bonds` twin last): `policy validate` and `policy validate <file>` printed `the policy is valid` with exit 0; `policy set --dry-run` showed the head it would write, exit 0; `instruments set --dry-run` exited 0 with a plan (with the example list, `instrument changed: EQ-WORLD-A; fields: name, sleeve, isin, symbol, …`); `positions import --dry-run` refused account A's first row with `ROW_UNMAPPED`, `reason AMBIGUOUS_ID`. Now all eight give the one refusal.
- **This changes what you accepted in UAT-CAP-017 U12.** There, a row that maps to a repeated id was refused per row with `AMBIGUOUS_ID` and an `add:` line. Now the whole import is refused at the master, before any row is read, so you get no `unmapped` list and no retry command. The three existing tests that pinned the old outcome are E-1 to E-3, which you sign separately (see "Before merge"). `AMBIGUOUS_ID` stays in the code as a guard the command line cannot reach, and `docs/commands.md` says so (U8).
- The policy commands carry `"data":{"errors_total":1}` (the shape they already use for a master fault); the others carry `"data":{}` (U3).
- The `0`: no id, symbol, `AMBIGUOUS_ID`, `unmapped` line, "is valid" or planned change appears in any of the 24 outputs (the `==` labels avoid those words on purpose).

### U6 Writes stay refused, exactly as before (criterion 5)

With the `bonds` twin in the file, you try the four commands that write: a policy, an instrument, an import and a close.

```sh
cat recorded.yaml twin-bonds.yaml > ../book/instruments.yaml
capdesk policy set "$POL" --approval "UAT CAP-128: a write over the twin" --book ../book; echo "exit $?"
capdesk instruments set new-fund.yaml --approval "UAT CAP-128: a write over the twin" --book ../book; echo "exit $?"
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-28 --expect-head sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090 --approval "UAT CAP-128: a write over the twin" --book ../book; echo "exit $?"
capdesk prices set EQ-WORLD-A 163.00 --date 2026-11-28 --currency EUR --book ../book; echo "exit $?"
bookcheck ../book
```

Expected, four times:

```
capdesk: FILE_MODIFIED: the file differs from its ledger entry (file: instruments.yaml)
  hint: restore it from git; ledger adopt cannot record a change to this file
capdesk: OUT_OF_BAND_PENDING: nothing was written: changes made outside capdesk are pending
  hint: run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again
exit 2
```

then:

```
 M instruments.yaml
commits: 11
```

What to judge: every write is stopped before it reads anything, because the master differs from its record. That is the existing guard, and its text is the same as before CAP-128 (rehearsed at the base: byte-equal for all four). The repeat message does not appear here: the write never gets that far. `prices set` never reaches the instrument's currency.

### U7 Find your edit, restore it, and get the same answer back (R-128-1 remedy; NFR-01, NFR-10)

```sh
capdesk doctor --book ../book; echo "exit $?"
git -C ../book diff --stat | cat
git -C ../book diff -U0 | tail -n 1
git -C ../book checkout -- instruments.yaml
capdesk compute --as-of 2026-11-27 --book ../book > after.txt; echo "exit $?"
capdesk compute --as-of 2026-11-27 --json --book ../book > after.json; echo "exit $?"
cmp -s before.txt after.txt && echo "text: same as U2" || echo "text: DIFFERENT"
cmp -s before.json after.json && echo "json: same as U2" || echo "json: DIFFERENT"
capdesk doctor --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
capdesk: FILE_MODIFIED: the file differs from its ledger entry (file: instruments.yaml)
  hint: restore it from git; ledger adopt cannot record a change to this file
exit 2
 instruments.yaml | 1 +
 1 file changed, 1 insertion(+)
+- { id: EQ-WORLD-A, name: Atlas World twin, type: etf, currency: EUR, sleeve: bonds }
exit 0
exit 0
text: same as U2
json: same as U2
no findings (11 ledger entries, 13 ledgered paths)
exit 0
commits: 11
```

What to judge:

- The refusal does not name the id, but `git diff` shows your hand edit line by line, so you can find the repeat.
- After the restore, `compute` gives exactly the U2 answer, byte for byte, and doctor is clean. None of the refused commands in U3 to U6 left anything behind: still `commits: 11`.
- This is the cost you accepted with "keep R1" (R-128-1): while your hand edit repeats an id, every read stops until you restore the file or remove the repeat. It no longer gives a wrong figure instead.

### U8 The docs say it (criterion 6)

```sh
grep -c 'holds an instrument id more than once' "$U/src/docs/commands.md"
grep -c 'so `AMBIGUOUS_ID` is not reached through the CLI' "$U/src/docs/commands.md"
grep -c 'including one that repeats an id, the out-of-band scan refuses the write first' "$U/src/docs/commands.md"
```

Expected:

```
4
1
1
```

What to judge: the `4` is one sentence each under `compute`, the shared `policy validate …, policy show, policy set …` section, `instruments set` and `positions import`. The first `1` is the clause in the `positions import` `reason` list; the list keeps all five reasons. The second `1` is the sentence under `prices set`. QE's docs test checks each sentence once in its own section; you may read them in `docs/commands.md`.

### On test evidence only (not re-run in this pack)

- **Criterion 4 (unique ids unchanged):** the engineer's two full runs at `3f113aeb`, 9117/9117 each, 0 skipped: every compute golden file and every existing case on a master with unique ids passed without edits. The only existing-test edits are E-1 to E-3. U2 and U7 show the example book's figures unchanged.
- **Criterion 7 (one check in the shared reader):** the unit cases for two and three entries with one id (one error, not two), a master that also fails the schema (the schema message wins), unique ids (same entries and hash as at the base), and no byte of the book in the message. QE adds a repeat at the end of 2001 entries, two pairs of repeats, quoted and plain YAML ids (`'QA-1'` and `QA-1` are the same id), and `FX-A` / `FX-A.` (two different ids, no refusal).
- **Criterion 2, read order:** a missing `state.yaml`, policy version or positions version is reported first; a damaged or unreadable `prices/` is never reached. **3(c):** `instruments set --dry-run` refuses before its draft, `unknowns.yaml` or the policy head is read, even when the draft is missing or broken. **3(a), (b):** a policy file with its own fault still gets that fault first. **3(d):** a CSV that fails the header stage still gets `COLUMN_*`.
- **NFR-10, no lock:** with a live book lock held, every read still gives the refusal, never `BOOK_LOCKED` (QE; reads took no lock before CAP-128 either, G-4).
- **NFR-15:** the five heavy memory tests (compute, instruments, policy, prices, positions import) passed in the engineer's gate run; Security's probe measured the id check at 5.0 MiB at the largest master the reader accepts (R-128-3).

If you want to see these tests pass yourself, this optional step runs the seven CAP-128 files, one at a time on one core. The UAT Planner ran exactly these on 2026-12-14 at the candidate in a separate worktree: 21, 6, 26, 50, 6, 30 and 30 passed (169 of 169). Run it in `$U/src` after U1. Do not run the full suite here: it needs the suite lock, and the integration batch runs it.

```sh
taskset -c 0 timeout 600 npx vitest run test/core/instruments/master.test.ts
taskset -c 0 timeout 600 npx vitest run test/core/instruments/master-cap128-qe.test.ts
taskset -c 0 timeout 600 npx vitest run test/cli/cap128-repeated-id.test.ts
taskset -c 0 timeout 600 npx vitest run test/cli/cap128-qe.test.ts
taskset -c 0 timeout 600 npx vitest run test/cli/cap128-docs-qe.test.ts
taskset -c 0 timeout 600 npx vitest run test/core/positions/import.test.ts
taskset -c 0 timeout 600 npx vitest run test/cli/positions-import-rules.test.ts
```

On macOS there is no `taskset` and `timeout` is `gtimeout`; leave both out.

## Criteria coverage

- Shown by a scenario: 1, order does not change the answer, JSON and text (U3, U4, U5); 2, `compute` refuses M1 to M5 and the USD twin, no figure (U3, U4); 3 (a), (b), (c) both drafts, (d) by ISIN and by symbol, byte-equal across orders and shapes, no currency, sleeve or mapping (U5); 5, the four writes, codes as at the base, `prices set` never reaches the currency (U6); 6, the docs (U8); NFR-01 (U3 to U5, U7); NFR-10, the book unchanged after every refusal (every `bookcheck`, U7); NFR-14, the id never echoed (U3, U5).
- On engineer, QE and Security evidence only: 2, the read order and the CAP-023 bullet (G-3, see "Before merge"); 3 (a), (b), (c), (d), the earlier-stage faults; 4; 7; NFR-10, no lock; NFR-15. QE checked all 7 criteria (431ec8e4). Security/NFR covers NFR-01, NFR-10, NFR-14, NFR-15 and ASVS L1 (6372198c).

## Known limitations and out of scope (read before you answer)

None is a CAP-128 fail. Each has an owner and a place where it is closed.

- **L1. R-128-1 (LOW, yours: "keep R1", 2026-12-13): while a hand edit repeats an id, every read stops answering** (U3 to U5, U7). Before, it answered, with figures that depended on entry order. The remedy is a git restore (ADR-0011) or removing the repeat.
- **L2. R-128-2 (LOW, closes at merge): until CAP-128 is on main, `compute` over such a master gives figures that depend on entry order** (the Goal's table). The `OUT_OF_BAND_PENDING` warning is shown and writes are refused.
- **L3. R-128-3 (LOW, accepted under your delegation; Tech Lead): the id check's memory cost is measured but not pinned in a test.** Security's probe: 5.0 MiB at the largest master the reader accepts (205,676 ids), about 0.4% of the read's memory, 38 ms. The five heavy memory tests guard the limit. No new heavy test was planned.
- **L4. R-128-4 (LOW, accepted under your delegation; Orchestrator): CAP-023's new master reader and CAP-086's adopt reader inherit the rule by code read only** (QE G-3, Security). Both call the same reader and pass its fault on unchanged. It becomes a merge condition (see "Before merge", item 4).
- **L5. The hint is the existing `FILE_MODIFIED` hint for a changed book file: `restore the file from git; positions/*, policy/* and state.yaml cannot be adopted`.** Its remedy ("restore the file from git") is right, but it names three other files and not `instruments.yaml`. The warning beneath it and `doctor` say `ledger adopt cannot record a change to this file`. The ticket chose the existing hint on purpose: no new code or hint, and the codes registry is unchanged. If you want a hint that names `instruments.yaml`, say so in your notes; it would be a small follow-up ticket for every master fault, not a CAP-128 change.
- **L6. The refusal does not say which id is repeated, or where** (NFR-14: no text from your file is echoed). In a long master you find it with `git diff` (U7).
- **L7. UAT-CAP-017 U12 no longer holds as you accepted it.** The per-row `AMBIGUOUS_ID` refusal with its `add:` line is replaced by the one master refusal before any row is read (U5). The three tests that pinned the old outcome are E-1 to E-3. The `resolveRows` unit case still pins `AMBIGUOUS_ID` as a guard. The docs keep all five `reason` values and add the clause (U8).
- **L8. QE gap G-1 and not run yet:** QE's 62 cases have not run inside a full suite; the engineer's two full runs at `3f113aeb` (9117/9117) predate them. No QE full or heavy run was made, because CAP-023 held the suite lock. Hosted CI on Linux and macOS has not run. All come after your answer, in the integration batch.
- **L9. QE gap G-4:** the "takes no lock" cases are regression guards. Reads took no lock before CAP-128 either.
- **L10. Engineer deviations, all within the plan's floor, read by QE:** the criterion 2 read-order case removes the positions version file and checks `FILE_MISSING` with `data.missing`; the criterion 5 `prices set` case runs without `--approval`, because `prices set` is not gated; the policy section of `docs/commands.md` also names the message beside the P4 message.
- **L11. Compliance:** a refusal only. No new data category, recipient, network call or stored field. Covered by the CAP-022 and CAP-024 precedent (CAP-015 C5 in CAP-068), Orchestrator note 4ce0b8b8.
- **L12. Out of scope:** repairing the master for you (you restore it from git; `instruments.yaml` can never be adopted); a repeated `isin` or `symbol` across different ids (CAP-017's `AMBIGUOUS_ISIN` and `AMBIGUOUS_SYMBOL`, unchanged); any change to the out-of-band scan; a per-command rule (R2, rejected by the Architect, and you kept R1).
- **L13. Not rehearsed, `UNKNOWN - verify`:** zsh (the blocks have no `#` comments and no bash-only syntax); macOS (the blocks use `printf`, `cat`, `cmp`, `grep` and `git`, which macOS has; leave `taskset` and `timeout` out of the optional step).

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator takes CAP-128 to an integration batch only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **"CAP-128 E-1..E-3", signed by you by name.** CAP-128 edits 2 existing test files in 3 places, so that they expect the new master refusal in place of `AMBIGUOUS_ID`. Your UAT answer does not sign them. To see them:

   ```sh
   git -C <your capbook-ai-desk checkout> diff --stat 633230d00fbb8ebf0c91407786ae082500f15908 3f113aeb723417018da77ee8be0d3fb54ad6234f -- test/core/positions/import.test.ts test/cli/positions-import-rules.test.ts
   git -C <your capbook-ai-desk checkout> show 577c5e3344828390d47ce622807381ee8076622f 269435cec08ceb89edf0c3d5298713ad9ce0c4c5 38d8c2638d15c244e675bbaae9d76bae82906669
   ```

   Expected: the first ends `2 files changed, 24 insertions(+), 29 deletions(-)`. The second shows the three commits, one per E-line. The engineer's note c20524e6 gives the old and new text of each. In short:
   - E-1 (`577c5e33`), `test/core/positions/import.test.ts:331-370`: "AMBIGUOUS_ID: map_command null, the fixed hint and an unchanged book" becomes "a repeated master id: the master read refuses it, no unmapped, an unchanged book". The expected result is the one refusal with `data: {}`. The book compare stays.
   - E-2 (`269435ce`), `test/cli/positions-import-rules.test.ts:259-279`: the three rows (by cell, ISIN and symbol) become exit 2 with the refusal and no `unmapped`. `OUT_OF_BAND_PENDING` and the book compare stay. The unused hint constant is replaced by the refusal constant.
   - E-3 (`38d8c263`), the same file :281-298: only the dry-run half changes, from exit 0 with no errors to exit 2 with the refusal. The apply half is unchanged.
   - Not edited: the `resolveRows` unit case (`import.test.ts:106-122`), which keeps `AMBIGUOUS_ID`.

   QE confirmed these are exactly the declared lines and nothing else in an existing test changed. You may sign them in the same reply as your UAT answer, but as a separate line.
3. **Gate:** the full suite with coverage runs twice in the integration batch, green both times, 0 skipped, with the three QE files inside it (closes L8). One full run at a time, under the suite lock.
4. **R-128-4:** the first tree that joins CAP-128 with CAP-023 or with CAP-086 (the integration batch, or whichever merges second) runs the CAP-128 files `cap128-repeated-id`, `cap128-qe`, `master-cap128-qe` and `cap128-docs-qe` in its gate-form run, at 0 skipped. That also checks criterion 2's CAP-023 bullet (QE G-3). Neither CAP-023 nor CAP-086 may add a test that pins which entry wins for a repeated id: Security's grep of both branches found none, and the UAT-CAP-086 pack confirms none for CAP-086.
5. **Merge order with CAP-023 and CAP-086:** free. All three touch `docs/commands.md`, and CAP-023 also adds a function to `src/core/instruments/master.ts`. Trial merges by the UAT Planner on 2026-12-14 (`git merge-tree`) of the candidate `024a44da` with `grugops/ticket-to-pr-CAP-023` at `baa7e488`, with `grugops/qe-CAP-086` at `e79ff211`, and with local main at `e724287b` are all clean. Whichever merges second merges forward and re-checks; an E-line that moves is declared again and you sign it again.
6. **Base drift:** none from `633230d0` to local main `e724287b` under `src/`, `test/`, `docs/`, `examples/`, `kit/`, `package.json`, `package-lock.json` or `vitest.config.ts` (2026-12-14). At merge time: `UNKNOWN - verify`.
7. **Hosted CI** is green on the pushed main before CAP-128 moves to Done. Then the two CAP-128 branches are deleted (your standing rule).

## Exit criteria

- U1 to U8 each pass, or you accept a named difference in your notes.
- You have read L1 to L13 and the before-merge list.
- Your answer is recorded with your name, the date and your shell.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions above. On "hold", CAP-128 stays In UAT and the step you name goes back to the role that owns it.

## Rollback

- UAT: everything runs in `~/capdesk-uat-128`, outside the repository and outside any real book. To undo all of it, run `rm -rf ~/capdesk-uat-128`. No branch, ticket, board or real book is touched. U7 restores the hand-edited master.
- If you hold or reject, the candidate stays unmerged on its branches, CAP-128 stays In UAT, and the Orchestrator routes a fix round. Nothing needs reverting.
- After a merge to local main, a later rollback is a revert of the CAP-128 merge commit. It is your call. CAP-128 writes nothing new into a book (it only refuses a read), so a reverted core reads every book as before, and the order-dependent figures of L2 come back. The revert would also need E-1 to E-3 reverted with it, which the merge commit carries.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 setup built and `init` gave `commits: 1`
- [ ] U2 the example book loaded, its designed figures shown, `commits: 11`
- [ ] U3 a `bonds` twin last and first: `compute` refuses both, same bytes in text and JSON, no figure, the id not shown
- [ ] U4 three more twin shapes, last and first: six times `exit 2 same`
- [ ] U5 eight read-only commands refuse the same way over three masters; the change from UAT-CAP-017 U12 understood
- [ ] U6 four writes refused as before, nothing written
- [ ] U7 `git diff` finds the edit; after the restore, `compute` gives the U2 answer and doctor is clean
- [ ] U8 the docs sentences: `4`, `1`, `1`
- [ ] Limitations L1 to L13 read and accepted, including R-128-2 to R-128-4 (LOW, under your delegation) and the hint wording (L5)
- [ ] Before-merge conditions understood (E-1..E-3 by name, gate twice, R-128-4, merge order with CAP-023 and CAP-086, drift, hosted CI)

Acceptance question:

"Olger, do you accept CAP-128 (a master with a repeated instrument id is refused by every reader with one FILE_MODIFIED, R1) at candidate 024a44da72f1a8814a2172992f151106074c0184 on grugops/qe-CAP-128 (product head 3f113aeb723417018da77ee8be0d3fb54ad6234f on grugops/ticket-to-pr-CAP-128), on the evidence of scenarios U1 to U8, with limitations L1 to L13 (R-128-1 yours as kept, R-128-2 to R-128-4 accepted LOW, the existing FILE_MODIFIED hint kept as worded, and the UAT-CAP-017 U12 AMBIGUOUS_ID outcome replaced by the master refusal)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell. Sign "CAP-128 E-1..E-3" on a separate line."

| Field | Value |
|---|---|
| Answer | accept (verbatim: "CAP-128 accept, sign E-1..E-3 – Olger") |
| Name | Olger Oeselg |
| Date | 2026-12-14 |
| Shell | not stated |
| E-1 to E-3 | signed (same message) |
| Notes | Recorded by the Orchestrator from chat. Joins integration batch 47 with CAP-086, CAP-133 and CAP-136 (merged at 39120703). |
