# UAT-CAP-086: `ledger adopt` for prices files (the prices class and PRICE_CONFLICT), owner acceptance pack

- Ticket: CAP-086 (memory-bank/plans/tickets/CAP-086.md). 12 live criteria (1 to 5, 7 and 9 to 14; 6 and 8 moved to CAP-089). In UAT.
- Candidate: `e79ff21137994de44b4095b7425f8142de13a207` on `grugops/qe-CAP-086`. It holds the product head `58c767fe90fc7ded6a9886fa47ebc8ba3dcb6b52` on `grugops/ticket-to-pr-CAP-086` and adds one QE test file (`test/cli/cap086-qe.test.ts`, 23 tests) and nothing else. So `src/`, `docs/` and `examples/` at the candidate are exactly `58c767fe`'s. Base: local main `0e3cab541f629193b2fdce4575d5edf9d488dcb0`.
- Candidate update (QE delta check cap086-qe2, 2026-12-13): this pack was first written for candidate `10a71871` (product head `cefeeb2b`). On your answer "F-1 ok; L10 fix before merge" (note 39721050), the engineer made one docs-only commit `58c767fe` (note 3999d4f3), merged into the QE branch at `e79ff211`. QE checked that `git diff 10a71871 e79ff211` is exactly 2 lines of `docs/commands.md`: L10 restored to the base wording, and the F-1 sentence added verbatim under `instruments set`. Nothing under `src/`, `test/`, `examples/`, `package.json` or `vitest.config.ts` changed, so every command output below is the same at both candidates. Only U13's docs check changed.
- Accepting human: the owner, Olger Oeselg. Nobody else can sign this pack, and no agent signs it.
- Written by the UAT Planner on 2026-12-13 (task `cap086-uat`, context `cap-086`). The pack notes carry the ref `UAT-CAP-086`.
- Rehearsal: U1 to U13 were run twice, end to end and in order, by the UAT Planner on 2026-12-13 under `sh` (dash) on Linux, Node v26.14.0, npm 11.21.3, each time on a fresh scratch book. That included U1's `git archive`, `npm ci` and `npm run build` at the candidate. The second run took the blocks out of this file as written (only `U` and the checkout path replaced, and npm's output hidden). Every expected line below was seen. The same build in a separate worktree at the candidate also ran 3 test files one at a time under `taskset -c 0` (76 of 76 passed; see "On test evidence only"). Those rehearsals were at the first candidate `10a71871`. At `e79ff211` the scenarios were not re-run end to end, because the code is the same; QE checked U13's two docs `grep` lines against the file at `e79ff211` (`1` and `1`) and re-ran the test files named in "On test evidence only". The rehearsal is not a sign-off.
- Time for you: about 45 minutes. Setup takes 5 to 10 minutes, depending on how fast `npm ci` runs. The 12 scenarios after it take about 35 minutes, mostly reading output.

## Goal

A prices file is `prices/<YYYY-MM-DD>.yaml`: one file per date, holding the closes and exchange rates for that date. `capdesk prices set` writes them. Until now, if you typed a close into a prices file yourself, capdesk could not record it. `ledger adopt` refused every prices file, and the book stayed "pending" until you undid your edit.

CAP-086 lets `ledger adopt` record a prices file you wrote or edited by hand, **after the core has checked it**. The rule is **additions only**:

- a new prices file, or a new close or rate added to a recorded file, is accepted if `prices set` could have written it: a known instrument, its own currency, a positive decimal in quotes, and `source: manual`;
- a close or rate that is already recorded may never change or disappear. Any such change is refused with `PRICE_CONFLICT`. Correcting a recorded price comes later, with `prices set --correct` (CAP-045, not in M0);
- to know what was recorded, adopt reads the copy in git `HEAD`. If that copy is missing or does not match the ledger, adopt refuses ("fails closed"). It never guesses;
- if `instruments.yaml` has a pending hand edit, adopt does not trust it. A close is never checked against a master you have not recorded;
- every refusal names the file, uses fixed text (never a byte of your file in the message or hint), and changes nothing in the book.

`capdesk doctor` now also tells you, for a dated prices file, that `ledger adopt` can record it.

You are judging: is it right that a hand-typed close can now enter the record this way, are the refusals the ones you want, and can you tell from each message what to do next?

## Entry criteria (all met on 2026-12-13 unless marked)

- [x] Engineer: built at `cefeeb2b` from base `0e3cab54`, one commit, 20 files with QE's (5 `src`, 1 docs, 4 new test files, 8 edited test files, 1 golden). Gate-form full run and `npm test -- --maxWorkers=1` both green at `cefeeb2b`: 327 files, 8890/8890, 0 skipped, lines 98.75%. Lint, typecheck and build exit 0. Notes 5c160a69, 5728c6f6, 8acad316. Then the docs-only fix `58c767fe` (L10 and the F-1 sentence; note 3999d4f3): the 15 test files that read `docs/commands.md`, each run singly, 224/224.
- [x] Tech Lead plan b5fc4066, and the Architect's design rulings: the `--correct` hint wording (e56dfb40), D-086-1 option A (a pending master edit is the master fault) and P-2 (fc16dd6d).
- [x] QE/E2E PASS against all 12 live criteria, with 23 more tests at `10a71871`. 2 mutation checks turned 5 tests red. 18 single-file runs, 408/408. Notes bc537db6, 5cc4259d, 691eca03. QE delta check at `e79ff211` (cap086-qe2): the 2-line docs diff confirmed; `test/cli/cap086-qe.test.ts` and the 15 files that read `docs/commands.md`, each run singly under `taskset -c 0`, 247/247, plus the 3 files below, 76/76.
- [x] Security/NFR PASS_WITH_RISKS at ASVS L1, no required fix. NFR-10, NFR-14 and NFR-04 confirmed. Risks R-086-1 and R-086-2, each LOW. Notes 875d1677, 09a5f70e.
- [x] R-086-1 and R-086-2 accepted as LOW by the Orchestrator under your standing delegation (ecadf64c), with you as risk owner; you may overrule. The Architect's G-1 ruling (f31ae033): option (a), no CAP-086 change. Orchestrator note 42402cec. The Architect's R-086-2 ruling (35047c8e): NFR-15 covers adopt, the rating stays LOW, a measurement ticket is proposed, and CAP-086 is not changed.
- [x] Not an entry condition, but needed before merge: your sign-off by name of "CAP-086 E-1..E-10" (signed 2026-12-14) (see "Before merge").
- [ ] Not met, and not needed for UAT: a QE full-suite run with the QE file in it, the two gate runs of the integration batch, and hosted CI. They come after your answer.
- [ ] You have Node 26.13.0 or later, npm, git and a POSIX shell. Write your shell down in the sign-off (`ps -p $$ -o comm=`). Nobody has run this pack in zsh or on macOS, so either is new evidence.

## Test users and data

No test user is needed: capdesk is single-user, and you act as the owner with the default `interactive` profile.

All data is synthetic. One scratch book, `~/capdesk-uat-086/book`, is built outside the repository with the example instruments at the candidate (`examples/book/instruments.yaml`: 5 made-up funds, ZZ-prefixed ISIN-shaped ids). U2 records four of the example's five closes for 2026-11-27 and its one rate. Every other close, rate and instrument (`EQ-WORLD-Z`, `EQ-NEW`, `SECRET-086`) is made up for a step. No positions or policy are loaded; adopt does not need them. No real account, holding or person appears.

Book check, used after most steps. `bookcheck` prints the book's uncommitted changes (expected: none, unless the step says so) and its commit count:

```sh
bookcheck() { git -C "$1" status --short; echo "commits: $(git -C "$1" rev-list --count HEAD)"; }
```

Each refusal is checked the same way: the step prints `exit 2`, and the next `bookcheck` shows the commit count unchanged and no change line other than your own hand edit. That is the "byte-identical book" of the criteria: no file, ledger entry or commit was added.

## Pass rule

A step passes when you see every listed result. These are fails:

- a different exit code;
- an extra or missing error;
- a message or hint that differs from the one listed;
- a commit count that differs, above all one that moves after a refused command;
- a change line in `bookcheck` that the step does not list (above all ` M .capdesk/ledger.jsonl` after a refusal);
- anything accepted that you would not want in your record, or a refusal whose text would not tell you what to do, even if it matches the list. Say which line, and why.

The `--json` lines hold `"as_of"`, which is the day you run them. The `sha256` values come from file bytes alone, so they should match exactly. If one differs but everything else matches, note it and carry on.

Write down the step and what you saw.

## Scenarios

Run the blocks in one terminal, in order, from `$U/in`. Paste them as they are. They hold no `#` comments, so zsh takes them too. The variables `P`, `Q` and `F` and the helper `try` are set in one block and used in later ones, so keep the same terminal.

### U1 Setup: build the candidate and make an empty scratch book (entry)

```sh
U=~/capdesk-uat-086
mkdir -p "$U/src" "$U/bin" "$U/in"
cd <your capbook-ai-desk checkout>
git archive e79ff21137994de44b4095b7425f8142de13a207 | tar -x -C "$U/src"
cd "$U/src" && npm ci && npm run build
printf '#!/bin/sh\nexec node %s/dist/cli/index.js "$@"\n' "$U/src" > "$U/bin/capdesk" && chmod +x "$U/bin/capdesk"
export PATH="$U/bin:$PATH"
command -v capdesk
bookcheck() { git -C "$1" status --short; echo "commits: $(git -C "$1" rev-list --count HEAD)"; }
cd "$U/in"
capdesk init --book ../book
bookcheck ../book
```

Expected:

- `npm ci` and `npm run build` end without an error. `npm ci` may warn that `esbuild` has an install script that was not run; that is fine.
- `command -v capdesk` names `$U/bin/capdesk`.
- `init` prints `initialised a book in …/capdesk-uat-086/book`.
- `bookcheck`: no change lines, `commits: 1`.

### U2 Record the example instruments and four closes (setup for U3 to U13)

```sh
capdesk instruments set "$U/src/examples/book/instruments.yaml" --approval "UAT CAP-086: example instruments" --book ../book > /dev/null; echo "exit $?"
capdesk prices set BOND-EUR-CORP 46.07 --date 2026-11-27 --currency EUR --book ../book > /dev/null
capdesk prices set BOND-EUR-GOV 52.18 --date 2026-11-27 --currency EUR --book ../book > /dev/null
capdesk prices set EQ-EM-USD 32.78 --date 2026-11-27 --currency USD --book ../book > /dev/null
capdesk prices set EQ-WORLD-A 162.35 --date 2026-11-27 --currency EUR --book ../book > /dev/null
capdesk prices set USD/EUR 0.915 --date 2026-11-27 --currency EUR --book ../book; echo "exit $?"
grep -c '"instrument"' ../book/prices/2026-11-27.yaml
capdesk doctor --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

- The instruments: the warning `capdesk: SLEEVES_UNCHECKED: the book has no policy head, so no sleeve was checked` with its hint (no policy is loaded in this pack; that is fine), then `exit 0`.
- The rate: `ledger entry: 7`, `file: prices/2026-11-27.yaml`, `exit 0`.
- `4`: four closes are recorded for 2026-11-27. `EQ-WORLD-B` is left out on purpose: you add it by hand in U4.
- `no findings (7 ledger entries, 7 ledgered paths)`, `exit 0`.
- `commits: 7`.

### U3 A new prices file typed by hand is recorded (criteria 4 and 12; NFR-04)

```sh
printf 'closes:\n  - { instrument: EQ-WORLD-A, close: "170.00", currency: EUR, source: manual }\nfx: []\n' > ../book/prices/2026-11-28.yaml
capdesk doctor --book ../book; echo "exit $?"
capdesk ledger adopt prices/2026-11-28.yaml --book ../book; echo "exit $?"
bookcheck ../book
capdesk ledger adopt prices/2026-11-28.yaml --approval "UAT CAP-086: new close 2026-11-28" --book ../book; echo "exit $?"
tail -n 1 ../book/.capdesk/ledger.jsonl | grep -oE '"items":\[[^]]*\]|"command":"ledger adopt"|"run":null'
shasum -a 256 ../book/prices/2026-11-28.yaml
capdesk doctor --book ../book; echo "exit $?"
capdesk prices set EQ-WORLD-B 49.10 --date 2026-11-28 --currency EUR --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
capdesk: FILE_UNTRACKED: the entry is not in the ledger (file: prices/2026-11-28.yaml)
  hint: the core manages this location: record it with capdesk ledger adopt, or move it out of the book
exit 2
capdesk: APPROVAL_REQUIRED: this write needs the owner's approval
  hint: pass the owner's instruction with --approval <text> or --approval-file <path>
exit 2
?? prices/2026-11-28.yaml
commits: 7
adopted 1 path in ledger entry 8
  path: prices/2026-11-28.yaml
exit 0
"items":[{"id":"prices/2026-11-28.yaml@sha256:09517b539a77b5bdab82633d013bee14b15158d000570e2cdeb58d6078aeb922","kind":"adopt"}]
"command":"ledger adopt"
"run":null
09517b539a77b5bdab82633d013bee14b15158d000570e2cdeb58d6078aeb922  ../book/prices/2026-11-28.yaml
no findings (8 ledger entries, 8 ledgered paths)
exit 0
ledger entry: 9
file: prices/2026-11-28.yaml
exit 0
commits: 9
```

What to judge:

- Doctor's hint now offers `ledger adopt` for a dated prices file (T2).
- Without `--approval` nothing is written: adopt stays a gated write.
- Your approval records exactly one item, the path and the hash of the bytes on disk. The two hashes match. The entry has `run: null`, because no desk run made it.
- `prices set` then adds to the file you adopted. So what adopt accepts, the prices reader reads (the QE "reader accepts" check).

### U4 A close added by hand to a recorded file is recorded (criteria 3 and 12)

You now type the missing `EQ-WORLD-B` close into the file `prices set` wrote in U2. `awk` adds one line just before `"fx":`, as you would in an editor.

```sh
P=../book/prices/2026-11-27.yaml
awk '/^"fx":/{print "  - { instrument: EQ-WORLD-B, close: \"48.70\", currency: EUR, source: manual }"}1' $P > edit.yaml && cat edit.yaml > $P
git -C ../book diff --stat | cat
capdesk doctor --book ../book; echo "exit $?"
capdesk ledger adopt prices/2026-11-27.yaml --approval "UAT CAP-086: EQ-WORLD-B close typed by hand" --book ../book; echo "exit $?"
tail -n 1 ../book/.capdesk/ledger.jsonl | grep -oE '"items":\[[^]]*\]'
shasum -a 256 $P
capdesk doctor --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
 prices/2026-11-27.yaml | 1 +
 1 file changed, 1 insertion(+)
capdesk: FILE_MODIFIED: the file differs from its ledger entry (file: prices/2026-11-27.yaml)
  hint: restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt
exit 2
adopted 1 path in ledger entry 10
  path: prices/2026-11-27.yaml
exit 0
"items":[{"id":"prices/2026-11-27.yaml@sha256:1d2ebe6382f036af08433f82e3cc3321df24adb61c0a688d4ce3cd966afeaa28","kind":"adopt"}]
1d2ebe6382f036af08433f82e3cc3321df24adb61c0a688d4ce3cd966afeaa28  ../book/prices/2026-11-27.yaml
no findings (10 ledger entries, 8 ledgered paths)
exit 0
commits: 10
```

What to judge: the edited file gets the "fix any fault, then record it" hint (G2), as `.capdesk/config.yaml` does. The line you typed is in a different style from the rest of the file (one line in braces). That is fine: adopt compares entries, not layout, and records your bytes as they are.

### U5 A recorded price changed or removed is refused (criteria 1, 2, 13 (a) and 11 (e))

Each edit below is undone with git before the next one.

```sh
sed 's/"46.07"/"46.10"/' $P > edit.yaml && cat edit.yaml > $P
capdesk ledger adopt prices/2026-11-27.yaml --approval "UAT CAP-086: a changed close" --book ../book; echo "exit $?"
capdesk ledger adopt prices/2026-11-27.yaml --approval "UAT CAP-086: a changed close" --json --book ../book; echo "exit $?"
git -C ../book checkout -- prices/2026-11-27.yaml
grep -v EQ-WORLD-B $P > edit.yaml && cat edit.yaml > $P
capdesk ledger adopt prices/2026-11-27.yaml --approval "UAT CAP-086: a removed close" --book ../book; echo "exit $?"
git -C ../book checkout -- prices/2026-11-27.yaml
sed 's/"52.18"/"52.180"/' $P > edit.yaml && cat edit.yaml > $P
capdesk ledger adopt prices/2026-11-27.yaml --approval "UAT CAP-086: 52.18 written as 52.180" --book ../book; echo "exit $?"
git -C ../book checkout -- prices/2026-11-27.yaml
sed 's/"0.915"/"0.920"/' $P > edit.yaml && cat edit.yaml > $P
capdesk ledger adopt prices/2026-11-27.yaml --approval "UAT CAP-086: a changed rate" --book ../book; echo "exit $?"
git -C ../book checkout -- prices/2026-11-27.yaml
sed 's/"46.07"/"46.10"/' $P | awk '/^"fx":/{print "  - { instrument: EQ-WORLD-Z, close: \"10.00\", currency: EUR, source: manual }"}1' > edit.yaml && cat edit.yaml > $P
capdesk ledger adopt prices/2026-11-27.yaml --approval "UAT CAP-086: a change and an unknown id" --book ../book; echo "exit $?"
bookcheck ../book
git -C ../book checkout -- prices/2026-11-27.yaml
bookcheck ../book
```

Expected: four times, for a changed close (46.07 to 46.10), the `--json` form of the same, a removed close (the `EQ-WORLD-B` you adopted in U4), `"52.18"` written as `"52.180"`, and a changed rate:

```
capdesk: PRICE_CONFLICT: an existing price in this file was changed or removed (file: prices/2026-11-27.yaml)
  hint: restore the file from git; add new prices with capdesk prices set
exit 2
```

with the `--json` line, after the first, being:

```
{"as_of":"<today>","command":"ledger adopt","data":{},"errors":[{"code":"PRICE_CONFLICT","file":"prices/2026-11-27.yaml","hint":"restore the file from git; add new prices with capdesk prices set","message":"an existing price in this file was changed or removed"}],"ok":false,"warnings":[]}
exit 2
```

Then, for a changed close plus an unknown instrument in the same file:

```
capdesk: INSTRUMENT_UNKNOWN: the instrument is not in instruments.yaml (file: prices/2026-11-27.yaml, field: closes[5].instrument)
  hint: correct the file, or restore it from git and add prices with capdesk prices set; then run the command again
exit 2
 M prices/2026-11-27.yaml
commits: 10
commits: 10
```

What to judge:

- One error per refusal, naming the file, with no line or field (the JSON shows it has neither). The hint does not mention `prices set --correct`: that flag does not exist in M0.
- `"52.180"` is the same number as `"52.18"`, but it is refused. "Equal" means the same text, exactly as `prices set` compares a re-set. Is that strict enough, or too strict, for you?
- With two faults in one file, only the first in the stage order is reported: a fault in the file itself (the unknown id) comes before the comparison with the record. You fix it, and then see the conflict.
- After every refusal the ledger and the commit count are unchanged.

### U6 Faults in a new prices file (criteria 7, 11 (c), 11 (d), 13 (b), 13 (c) and 12)

`try` writes one candidate file `prices/2026-11-29.yaml` and adopts it.

```sh
try() { printf "$1" > ../book/prices/2026-11-29.yaml; capdesk ledger adopt prices/2026-11-29.yaml --approval "UAT CAP-086: a faulty file" --book ../book; echo "exit $?"; }
try 'closes: [\nfx: []\n'
try 'closes:\n  - { instrument: EQ-WORLD-A, close: "170.00", source: manual }\nfx: []\n'
try 'closes:\n  - { instrument: EQ-WORLD-A, close: "0", currency: EUR, source: manual }\nfx: []\n'
try 'closes:\n  - { instrument: EQ-WORLD-A, close: 170.00, currency: EUR, source: manual }\nfx: []\n'
try 'closes:\n  - { instrument: EQ-WORLD-Z, close: "170.00", currency: EUR, source: manual }\nfx: []\n'
try 'closes:\n  - { instrument: EQ-WORLD-A, close: "170.00", currency: EUR, source: provider }\nfx: []\n'
try 'closes:\n  - { instrument: EQ-EM-USD, close: "33.10", currency: EUR, source: manual }\nfx: []\n'
try 'closes:\n  - { instrument: EQ-WORLD-A, close: "170.00", currency: EUR, source: manual }\n  - { instrument: EQ-WORLD-A, close: "171.00", currency: EUR, source: manual }\nfx: []\n'
try 'closes: []\nfx:\n  - { base: EUR, quote: EUR, rate: "1", source: manual }\n'
try 'closes: []\nfx:\n  - { base: eur, quote: USD, rate: "1.09", source: manual }\n'
rm ../book/prices/2026-11-29.yaml
printf 'closes: []\nfx: []\n' > ../book/prices/2026-02-30.yaml
printf 'closes: []\nfx: []\n' > ../book/prices/notes.yaml
capdesk doctor --book ../book; echo "exit $?"
capdesk ledger adopt prices/2026-02-30.yaml --approval "UAT CAP-086: a date that does not exist" --book ../book; echo "exit $?"
rm ../book/prices/2026-02-30.yaml ../book/prices/notes.yaml
bookcheck ../book
```

Expected: ten refusals, each `exit 2` with the same hint

```
  hint: correct the file, or restore it from git and add prices with capdesk prices set; then run the command again
```

and these first lines, in order (each one is `capdesk: <code>: <message> (file: prices/2026-11-29.yaml, <where>)`):

| Case | Code | Message | Where |
|---|---|---|---|
| not YAML (an unclosed `[`) | `YAML_MALFORMED` | `the prices file is not valid YAML` | `line: 2` |
| a close with no currency | `VALUE_MISSING` | `a required value is missing or empty` | `field: closes[0].currency` |
| `close: "0"` | `VALUE_INVALID` | `the value must be a decimal string greater than 0, in quotes` | `field: closes[0].close` |
| `close: 170.00` without quotes | `VALUE_INVALID` | `the value must be a decimal string greater than 0, in quotes` | `field: closes[0].close` |
| an instrument not in the master | `INSTRUMENT_UNKNOWN` | `the instrument is not in instruments.yaml` | `field: closes[0].instrument` |
| `source: provider` | `VALUE_INVALID` | `the value must be manual` | `field: closes[0].source` |
| `EQ-EM-USD` (a USD fund) in EUR | `CURRENCY_MISMATCH` | `the currency is not the instrument's currency in the master` | `field: closes[0].currency` |
| the same instrument twice | `VALUE_INVALID` | `the instrument already has a close earlier in this file` | `field: closes[1].instrument` |
| a rate EUR to EUR | `VALUE_INVALID` | `the quote must differ from the base` | `field: fx[0].quote` |
| a rate with base `eur` | `VALUE_INVALID` | `the value must be an ISO 4217 code, three capitals` | `field: fx[0].base` |

Then doctor:

```
capdesk: FILE_UNTRACKED: the entry is not in the ledger (file: prices/2026-02-30.yaml)
  hint: the core manages this location: record it with capdesk ledger adopt, or move it out of the book
capdesk: FILE_UNTRACKED: the entry is not in the ledger (file: prices/notes.yaml)
  hint: the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again
exit 2
capdesk: NOT_ADOPTABLE: this path cannot be adopted (file: prices/2026-02-30.yaml)
  hint: restore it from git, or move it out of the book
exit 2
commits: 10
```

What to judge:

- Each message says what is wrong and where (`field`), without quoting your file.
- An unquoted `170.00` is refused. In YAML, an unquoted number is a number, not text, and `prices set` always writes the quoted form. If you type closes by hand, this is the fault you are most likely to meet.
- `CURRENCY_MISMATCH` refuses more than the ADR-0011 table names: a close must be in its instrument's master currency, as `prices set` requires. Security confirmed it accepts nothing new.
- February 30th gets the "record it with capdesk ledger adopt" hint from doctor, and then adopt refuses it. That is by design: doctor's hint looks at the shape of the name only, and adopt's own error names the fault (L7). `notes.yaml` is not a dated name, so doctor does not offer adopt for it.

### U7 A file that cannot be read, and the size limit (criteria 11 (a) and 11 (b))

```sh
mkfifo ../book/prices/2026-11-29.yaml
capdesk ledger adopt prices/2026-11-29.yaml --approval "UAT CAP-086: a pipe" --book ../book; echo "exit $?"
rm ../book/prices/2026-11-29.yaml
head -c 16777217 /dev/zero > ../book/prices/2026-11-29.yaml
capdesk ledger adopt prices/2026-11-29.yaml --approval "UAT CAP-086: one byte over" --book ../book; echo "exit $?"
head -c 16777216 /dev/zero > ../book/prices/2026-11-29.yaml
capdesk ledger adopt prices/2026-11-29.yaml --approval "UAT CAP-086: at the limit" --book ../book; echo "exit $?"
rm ../book/prices/2026-11-29.yaml
bookcheck ../book
```

Expected, each within a second (if the first command does not return, press Ctrl-C: that is a fail):

```
capdesk: NOT_ADOPTABLE: this file is not a regular file that can be read (file: prices/2026-11-29.yaml)
  hint: restore it from git, or move it out of the book, then run the command again
exit 2
capdesk: NOT_ADOPTABLE: this file is larger than 16777216 bytes (file: prices/2026-11-29.yaml)
  hint: the limit is 16777216 bytes; restore it from git, or move it out of the book
exit 2
capdesk: VALUE_INVALID: the prices file is not a YAML map (file: prices/2026-11-29.yaml)
  hint: correct the file, or restore it from git and add prices with capdesk prices set; then run the command again
exit 2
commits: 10
```

What to judge: a named pipe (which could make a reader wait forever) is refused at once. The limit is 16 MiB: one byte over is refused before the file is read; a file exactly at the limit is read and then refused for its content (here, 16 MiB of zero bytes). This step uses the real 16777216-byte limit; the engineer's tests use a small one (L5).

### U8 One refusal stops the whole command (criterion 9; NFR-10)

You adopt three paths at once: a valid new `strategy.md`, the changed close from U5 and a mapping file.

```sh
printf '# My strategy\n\nHold a global equity core and a euro bond sleeve.\n' > ../book/strategy.md
printf 'schema: 1\nentries: []\n' > ../book/imports/mappings/broker-a.yaml
sed 's/"46.07"/"46.10"/' $P > edit.yaml && cat edit.yaml > $P
capdesk ledger adopt strategy.md prices/2026-11-27.yaml imports/mappings/broker-a.yaml --approval "UAT CAP-086: three at once" --book ../book; echo "exit $?"
bookcheck ../book
git -C ../book checkout -- prices/2026-11-27.yaml
rm ../book/imports/mappings/broker-a.yaml
capdesk ledger adopt strategy.md --approval "UAT CAP-086: my strategy" --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
capdesk: NOT_ADOPTABLE: adopting mapping files is not supported in this version (file: imports/mappings/broker-a.yaml)
  hint: restore it from git, or move it out of the book, then run the command again
capdesk: PRICE_CONFLICT: an existing price in this file was changed or removed (file: prices/2026-11-27.yaml)
  hint: restore the file from git; add new prices with capdesk prices set
exit 2
 M prices/2026-11-27.yaml
?? imports/
?? strategy.md
commits: 10
adopted 1 path in ledger entry 11
  path: strategy.md
exit 0
commits: 11
```

What to judge: both faults are listed together, sorted by path, and `strategy.md` is not adopted, although it was valid. All or nothing. Once the two faulty paths are gone, `strategy.md` alone is accepted. Mapping files stay refused until CAP-089 (L9).

### U9 A hand-edited master decides nothing (criterion 11 (g) and the FX-only case)

You type a new instrument `EQ-NEW` into `instruments.yaml` by hand, and then a close for it.

```sh
printf -- '- { id: EQ-NEW, name: New Fund, type: etf, currency: EUR, sleeve: equity-global }\n' >> ../book/instruments.yaml
printf 'closes:\n  - { instrument: EQ-NEW, close: "10.00", currency: EUR, source: manual }\nfx: []\n' > ../book/prices/2026-11-29.yaml
capdesk ledger adopt prices/2026-11-29.yaml --approval "UAT CAP-086: a close for an id I typed into the master" --book ../book; echo "exit $?"
capdesk ledger adopt prices/2026-11-29.yaml --approval "UAT CAP-086: a close for an id I typed into the master" --json --book ../book; echo "exit $?"
bookcheck ../book
printf 'closes: []\nfx:\n  - { base: GBP, quote: EUR, rate: "1.18", source: manual }\n' > ../book/prices/2026-11-29.yaml
capdesk ledger adopt prices/2026-11-29.yaml --approval "UAT CAP-086: a rate only" --book ../book; echo "exit $?"
capdesk doctor --book ../book; echo "exit $?"
git -C ../book checkout -- instruments.yaml
capdesk doctor --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
capdesk: FILE_MODIFIED: the file differs from its ledger entry (file: instruments.yaml)
  hint: restore it from git; ledger adopt cannot record a change to this file
exit 2
{"as_of":"<today>","command":"ledger adopt","data":{},"errors":[{"code":"FILE_MODIFIED","file":"instruments.yaml","hint":"restore it from git; ledger adopt cannot record a change to this file","message":"the file differs from its ledger entry"}],"ok":false,"warnings":[]}
exit 2
 M instruments.yaml
?? prices/2026-11-29.yaml
commits: 11
adopted 1 path in ledger entry 12
  path: prices/2026-11-29.yaml
exit 0
capdesk: FILE_MODIFIED: the file differs from its ledger entry (file: instruments.yaml)
  hint: restore it from git; ledger adopt cannot record a change to this file
exit 2
no findings (12 ledger entries, 10 ledgered paths)
exit 0
commits: 12
```

What to judge:

- The close for `EQ-NEW` is refused, and the one error is the pending edit of the master, as doctor reports it. No error names the prices file. The master can change only through `capdesk instruments set`. So a close can never be recorded against an instrument you did not record (D-086-1 option A).
- A file with rates only does not need the master, so it is accepted even while the master edit is pending. Doctor still lists the master until you restore it.

### U10 Without the recorded version in git, an edit is refused (criterion 5 (b))

You add one more close to `prices/2026-11-28.yaml` by hand, and then hide the book's git folder for one command.

```sh
Q=../book/prices/2026-11-28.yaml
awk '/^"fx":/{print "  - { instrument: EQ-EM-USD, close: \"33.05\", currency: USD, source: manual }"}1' $Q > edit.yaml && cat edit.yaml > $Q
mv ../book/.git ../book.git.away
capdesk ledger adopt prices/2026-11-28.yaml --approval "UAT CAP-086: no git" --book ../book; echo "exit $?"
mv ../book.git.away ../book/.git
bookcheck ../book
capdesk ledger adopt prices/2026-11-28.yaml --approval "UAT CAP-086: EQ-EM-USD close typed by hand" --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
capdesk: NOT_ADOPTABLE: the recorded version of this prices file is not in git HEAD, so the edit cannot be checked (file: prices/2026-11-28.yaml)
  hint: undo the hand edit, then add new prices with capdesk prices set
exit 2
 M prices/2026-11-28.yaml
commits: 12
adopted 1 path in ledger entry 13
  path: prices/2026-11-28.yaml
exit 0
commits: 13
```

What to judge: without git, adopt cannot tell an addition from a change, so it refuses. It never reports a conflict it cannot prove, and it never accepts unchecked. With `.git` back, the same edit is accepted. Do not skip the second `mv`.

### U11 With `git.autocommit: false`, an edit is refused until git holds the record (criterion 5 (a))

Some owners turn off capdesk's automatic commits. Then git `HEAD` lags behind the ledger, and adopt cannot check an edit.

```sh
sed 's/"autocommit": true/"autocommit": false/' ../book/.capdesk/config.yaml > config.new && cat config.new > ../book/.capdesk/config.yaml
capdesk ledger adopt .capdesk/config.yaml --approval "UAT CAP-086: autocommit off" --book ../book; echo "exit $?"
capdesk prices set BOND-EUR-GOV 52.20 --date 2026-11-28 --currency EUR --book ../book; echo "exit $?"
awk '/^"fx":/{print "  - { instrument: BOND-EUR-CORP, close: \"46.10\", currency: EUR, source: manual }"}1' $Q > edit.yaml && cat edit.yaml > $Q
bookcheck ../book
capdesk ledger adopt prices/2026-11-28.yaml --approval "UAT CAP-086: autocommit off" --book ../book; echo "exit $?"
bookcheck ../book
grep -v BOND-EUR-CORP $Q > edit.yaml && cat edit.yaml > $Q
capdesk doctor --book ../book; echo "exit $?"
sed 's/"autocommit": false/"autocommit": true/' ../book/.capdesk/config.yaml > config.new && cat config.new > ../book/.capdesk/config.yaml
capdesk ledger adopt .capdesk/config.yaml --approval "UAT CAP-086: autocommit on" --book ../book; echo "exit $?"
bookcheck ../book
awk '/^"fx":/{print "  - { instrument: BOND-EUR-CORP, close: \"46.10\", currency: EUR, source: manual }"}1' $Q > edit.yaml && cat edit.yaml > $Q
capdesk ledger adopt prices/2026-11-28.yaml --approval "UAT CAP-086: BOND-EUR-CORP close typed by hand" --book ../book; echo "exit $?"
capdesk doctor --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
adopted 1 path in ledger entry 14
  path: .capdesk/config.yaml
exit 0
ledger entry: 15
file: prices/2026-11-28.yaml
exit 0
 M .capdesk/config.yaml
 M .capdesk/ledger.jsonl
 M prices/2026-11-28.yaml
commits: 13
capdesk: NOT_ADOPTABLE: the recorded version of this prices file is not in git HEAD, so the edit cannot be checked (file: prices/2026-11-28.yaml)
  hint: undo the hand edit, then add new prices with capdesk prices set
exit 2
 M .capdesk/config.yaml
 M .capdesk/ledger.jsonl
 M prices/2026-11-28.yaml
commits: 13
no findings (15 ledger entries, 10 ledgered paths)
exit 0
adopted 1 path in ledger entry 16
  path: .capdesk/config.yaml
exit 0
commits: 14
adopted 1 path in ledger entry 17
  path: prices/2026-11-28.yaml
exit 0
no findings (17 ledger entries, 10 ledgered paths)
exit 0
commits: 15
```

What to judge:

- With autocommit off, the `prices set` of 52.20 is in the ledger but not in a commit, so `HEAD`'s copy does not match the record. Your hand addition is refused, with the same fixed text as in U10.
- "Undo the hand edit" here means removing the line you typed. `git checkout` would not do it, because it would also throw away the 52.20 that git never received. After you remove the line, doctor is clean.
- Turning autocommit back on commits everything pending, and the same addition is then accepted.
- See L8: with autocommit off, no hand edit of a recorded prices file can be adopted until git holds the record.

### U12 Text from your file is never shown (criterion 14; NFR-14; R-086-1)

The made-up word `SECRET-086` stands for anything in a file that you would not want echoed: here it is an instrument id and a comment in one file, and then a key in another.

```sh
F=../book/prices/2026-11-30.yaml
printf 'closes:\n  - { instrument: SECRET-086, close: "170.00", currency: EUR, source: manual }\nfx: []\n# SECRET-086 in a comment\n' > $F
capdesk ledger adopt prices/2026-11-30.yaml --approval "UAT CAP-086: marker" --book ../book > out.txt 2>&1; echo "exit $?"
capdesk ledger adopt prices/2026-11-30.yaml --approval "UAT CAP-086: marker" --json --book ../book >> out.txt 2>&1; echo "exit $?"
wc -l < out.txt
grep -c SECRET out.txt
printf 'closes:\n  - { instrument: EQ-WORLD-A, close: "170.00", currency: EUR, source: manual, SECRET-086: x }\nfx: []\n' > $F
capdesk ledger adopt prices/2026-11-30.yaml --approval "UAT CAP-086: an unknown key" --book ../book; echo "exit $?"
rm $F
bookcheck ../book
```

Expected:

```
exit 2
exit 2
3
0
capdesk: VALUE_INVALID: unknown key; allowed keys: instrument, close, currency, source (file: prices/2026-11-30.yaml, field: closes[0].SECRET-086)
  hint: correct the file, or restore it from git and add prices with capdesk prices set; then run the command again
exit 2
commits: 15
```

(On macOS, `wc -l` prints `3` with spaces before it.)

What to judge:

- The two refusals wrote 3 lines (two lines of text, one JSON line), and the word appears in none of them: neither as the unknown instrument nor from the comment.
- One exception, by design: a key that is not allowed is named in `field`, cut to 64 characters, so you can find it. Control characters in it are shown as escapes (Security probe), but letters are shown as written. That is R-086-1 (L1).

### U13 What you can see of the known limits (G-1, its docs sentence F-1, and the fixed docs typo L10)

`instruments set` may change an instrument's currency (the Architect's ruling on G-1). Here `EQ-WORLD-B` moves from EUR to USD, while 2026-11-27 still holds its EUR close from U4.

```sh
sed '/"id": "EQ-WORLD-B"/,/"sleeve"/s/"currency": "EUR"/"currency": "USD"/' ../book/instruments.yaml > instruments.new
capdesk instruments set instruments.new --approval "UAT CAP-086: EQ-WORLD-B now quoted in USD" --book ../book 2>/dev/null; echo "exit $?"
printf '  - { base: GBP, quote: EUR, rate: "1.18", source: manual }\n' >> $P
capdesk ledger adopt prices/2026-11-27.yaml --approval "UAT CAP-086: GBP rate typed by hand" --book ../book; echo "exit $?"
git -C ../book checkout -- prices/2026-11-27.yaml
capdesk prices set GBP/EUR 1.18 --date 2026-11-27 --currency EUR --book ../book; echo "exit $?"
grep -c 'the rows above), and ' "$U/src/docs/commands.md"
grep -c 'Recorded closes keep the currency they were written in.' "$U/src/docs/commands.md"
bookcheck ../book
```

Expected:

```
ledger entry: 18
instrument changed: EQ-WORLD-B; fields: currency
exit 0
capdesk: CURRENCY_MISMATCH: the currency is not the instrument's currency in the master (file: prices/2026-11-27.yaml, field: closes[4].currency)
  hint: correct the file, or restore it from git and add prices with capdesk prices set; then run the command again
exit 2
ledger entry: 19
file: prices/2026-11-27.yaml
exit 0
1
1
commits: 17
```

What to judge:

- After the currency change, adopting a new rate typed into the 2026-11-27 file is refused, because of the old EUR close of `EQ-WORLD-B` that is already recorded there (`closes[4]`), not because of the rate you added. The hint's remedy works: `prices set` adds the same rate. Nothing wrong is accepted. That is G-1 (L3).
- The first `1`: the `ledger adopt` "Accepted:" sentence in `docs/commands.md` reads `the rows above), and ` again, as on the base. The first candidate had `the rows above),, ` there (L10, now fixed at `58c767fe`).
- The second `1`: the F-1 sentence under `instruments set` ("Replacing an entry may change its `currency`. Recorded closes keep the currency they were written in."), added by your approval (note 39721050). It tells a reader why the refusal above happens.

### On test evidence only (not re-run in this pack)

- **Criterion 5 (c) and (d):** HEAD holding no copy of the file at that path, and HEAD's copy over the size limit. Both need git surgery or a 16 MiB recorded file; the tests use real git and a small limit passed in. Each gives the U10 refusal. A timed-out git read gives the same refusal (the seam test file).
- **Criterion 11 (b) with a small limit**, and **11 (f):** a master that no longer parses, with two prices paths in one command, gives exactly one `FILE_MODIFIED` at `instruments.yaml`. U9 shows the same rule with a master that still parses.
- **P-2:** HEAD's copy matches the ledger but is itself broken. That needs a ledger entry no command writes, so the test builds it with the test write helpers. It fails closed with the U10 text, never `PRICE_CONFLICT`.
- **Criterion 10 (test integrity):** E-1 to E-10 (see "Before merge"), red-first runs, `PRICE_CONFLICT` and the five other codes already registered (no registry change), lint, typecheck, build, the engineer's two full runs (8890/8890, 0 skipped), the skip registry check.
- **Criterion 12, last bullets:** a guarded write lists the same hints; doctor and adopt use the one shape definition; the docs guards pass unedited.
- **QE extras:** a re-adopt of an adopted file; entries reordered, re-quoted or re-styled but equal are accepted, and a comment-only edit is accepted; a rate replaced by its reverse pair is a conflict; a symlink at the path is refused without following it; the marker in more places (a currency, a close value, beside a broken byte, after a YAML error).

If you want to see these tests pass yourself, this optional step runs the three CAP-086 files that hold them, one at a time on one core. The UAT Planner ran exactly these on 2026-12-13 at the first candidate `10a71871`: 27, 4 and 45 passed. QE re-ran them at `e79ff211`: 27, 4 and 45 passed. Run it in `$U/src` after U1. Do not run the full suite here: it needs the suite lock, and the integration batch runs it.

```sh
taskset -c 0 timeout 300 npx vitest run test/cli/cap086-adopt-prices.test.ts
taskset -c 0 timeout 300 npx vitest run test/cli/cap086-seam-timeout.test.ts
taskset -c 0 timeout 300 npx vitest run test/core/book/adopt-prices.test.ts
```

On macOS there is no `taskset`; leave it out.

## Criteria coverage

- Shown by a scenario: 1 (U5); 2 (U5); 3 (U4); 4 (U3); 5 (a) (U11) and (b) (U10); 7 (U6); 9 (U8); 11 (a) (U7), (b) at the real limit (U7), (c), (d) (U6), (e) (U5), (g) (U9); 12, the T2, G2 and T1 hints and the misdated case (U3, U4, U6); 13 (a) (U5), (b), (c) (U6); 14, the marker and fixed text (U12, and every refusal above); NFR-04 (U3); NFR-10 (every `bookcheck`; U8). The Test-notes extras: the FX-only file while a master edit is pending (U9) and `prices set` after adopt (U3).
- On QE and Security evidence only: 5 (c), (d); 10; 11 (b) with a small limit, 11 (f); 12, the guarded-write, shared-definition and docs-guard bullets; P-2; the seam timeouts. QE checked all 12 live criteria (bc537db6). Security/NFR covers ASVS L1, NFR-04, NFR-10 and NFR-14 (875d1677).

## Known limitations and out of scope (read before you answer)

None is a CAP-086 fail. Each has an owner and a place where it is closed.

- **L1. R-086-1 (LOW, accepted under your delegation, you are risk owner): an unknown key in a refused file is shown in `field`, cut to 64 characters** (U12). Control characters and the ADR-0002 escape set are escaped in text and JSON (Security probe: 0 raw control bytes). Printable non-ASCII and look-alike letters are shown as written. They cannot start a line, move the cursor or reorder text. The policy and instruments checks work the same way (ADR-0011). If you want `field` to be ASCII only, that is an ADR-0011 or ADR-0002 change for every checker, not a CAP-086 fix.
- **L2. R-086-2 (LOW, `UNKNOWN - verify`, accepted under your delegation): memory use of one adopt is not measured.** Adopting an edited prices file may parse three files in turn: your file (up to 16 MiB), the master, and HEAD's copy (up to 16 MiB). It keeps more in memory at its peak than `prices set`, whose own measured peak (process memory) was 1419 to 1531 MiB against the 1536 MiB heap limit. If adopt ran out of memory, the command would stop before any write, with the book unchanged. The in-target case is one date with about 190000 to 200000 entries, far beyond a one-person book. The Architect ruled (note 35047c8e) that NFR-15 already covers `ledger adopt` of prices files. The rating stays LOW and CAP-086 is not changed. Proposed, for BA/PM to cut: a size S test-only ticket after CAP-086 merges, on the M0 exit path, adding one heavy test with two cases (the closes shape with the largest master, and the rates shape). Also drafted: one line for NFR-15 "Applies to", which waits for your approval. You may instead ask to fold the measurement into CAP-086 before merge, but that changes this candidate, and the Architect does not recommend it.
- **L3. G-1 (Architect ruling f31ae033, option (a), no CAP-086 change): after `instruments set` changes a currency, a hand addition to an older date file holding that instrument's old close is refused** (U13). Fail-closed, and `prices set` is the working remedy. Two follow-ups were proposed. F-1 (docs only) you approved (note 39721050): its sentence under `instruments set` in `docs/commands.md` is in this candidate (`58c767fe`, QE-checked, U13), and its ADR-0009 pointer is applied by the Architect on `grugops/planning` at `acf4948f` (cap086-arch3, verbatim from note f31ae033), a planning-only commit, not part of this candidate. F-2 (narrow the check to added closes; optional, the Architect does not recommend it now) is not placed; your call, later.
- **L4. "Equal" is the same text.** `"52.18"` changed to `"52.180"` is a conflict (U5). This is the ADR-0011 rule (gf-arch81), as `prices set` compares.
- **L5. QE gap G-3: criteria 5 (d) and 11 (b) are tested with a small limit through the library, not the command line**, so those two rows have no marker check on output. Security showed neither row can carry file bytes: a too-large file or copy is never decoded. U7 adds the real 16777216-byte limit through the command line for your file on disk; HEAD's copy at the real limit is not shown anywhere.
- **L6. QE gap G-5 and not run yet:** the QE file (23 tests) has not run inside a full suite; the engineer's two full runs at `cefeeb2b` (8890/8890) predate it and the docs-only fix `58c767fe`. No QE full-suite or heavy run was made, because integration batch 46 holds the suite lock. Hosted CI on Linux and macOS has not run at all. All come after your answer, in the integration batch.
- **L7. Doctor offers adopt for every dated name** (U6). `prices/2026-02-30.yaml` gets the "record it with capdesk ledger adopt" hint, and adopt then refuses it with its own error. That is the ADR-0011 "same shape test" (gf-arch58): doctor looks at the name only.
- **L8. With `git.autocommit: false`, no hand edit of a recorded prices file can be adopted** until git holds the record (U11). This is the fail-closed rule as designed (ADR-0011). Commit with autocommit on, or by hand, first.
- **L9. Not in CAP-086 (later tickets):** mapping files (`imports/mappings/`) stay refused with `adopting mapping files is not supported in this version` (CAP-089); `prices set --correct` and correcting a recorded price (CAP-045, M2). `instruments.yaml` can never be adopted; change it with `instruments set`.
- **L10. A docs typo, fixed (QE-checked):** `docs/commands.md`, the `ledger adopt` "Accepted:" sentence, read `the rows above),, ` at the first candidate where the base read `the rows above), and `. On your answer "L10 fix before merge" (note 39721050) it was restored to the base wording at `58c767fe`; QE checked the delta at `e79ff211` (cap086-qe2). U13 shows it.
- **L11. Engineer deviations, all within the plan's floor, read by QE:** stage 1 sits in `adopt.ts` (to avoid an import cycle); fixtures written with the test write helpers; E-4 moved a prices row into its own case; E-8 renamed a test constant (`MODIFIED_HINT` to `G2_HINT`); E-3 drops CAP-009 criterion 3's "no field" check for the prices error, because that error now carries `field: fx` (QE G-4). Red-first for two of the four new files is at module level only (the module did not exist yet).
- **L12. Compliance:** adopt reads only your own prices files, the master and git; no new data category, recipient or network call. Security found no compliance hand-off (`compliance_regime: []`).
- **L13. Not rehearsed, `UNKNOWN - verify`:** zsh (the blocks have no `#` comments and no bash-only syntax); macOS (the blocks use `shasum -a 256`, `head -c`, `mkfifo`, `awk` and `sed` without `-i`, which macOS has; leave `taskset` out of the optional step).

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator takes CAP-086 to an integration batch only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **"CAP-086 E-1..E-10", signed by you by name.** CAP-086 edits 8 existing test files and 1 golden file so that they expect the new hints and the narrowed mapping refusal. Each site is marked `CAP-086 declared integrity edit E-n` in the code. Your UAT answer does not sign them. To see them:

   ```sh
   git -C <your capbook-ai-desk checkout> diff --stat 0e3cab541f629193b2fdce4575d5edf9d488dcb0 58c767fe90fc7ded6a9886fa47ebc8ba3dcb6b52 -- test/core/book/adopt.test.ts test/cli/ledger-adopt.test.ts test/cli/cap097-hints.test.ts test/core/book/cap097-adopt-untracked.test.ts test/cli/cap097-qe.test.ts test/cli/cap105-hints.test.ts test/cli/doctor-unsearchable.test.ts test/cli/positions-diff.test.ts test/fixtures/cap129/scan-parity.golden.json
   git -C <your capbook-ai-desk checkout> diff 0e3cab541f629193b2fdce4575d5edf9d488dcb0 58c767fe90fc7ded6a9886fa47ebc8ba3dcb6b52 -- test/core/book/adopt.test.ts test/cli/ledger-adopt.test.ts test/cli/cap097-hints.test.ts test/core/book/cap097-adopt-untracked.test.ts test/cli/cap097-qe.test.ts test/cli/cap105-hints.test.ts test/cli/doctor-unsearchable.test.ts test/cli/positions-diff.test.ts test/fixtures/cap129/scan-parity.golden.json
   ```

   Expected: the first ends `9 files changed, 128 insertions(+), 57 deletions(-)` (the same at `cefeeb2b`; the docs fix touches none of these files). The engineer's note 5728c6f6 gives the old and new text of each line. In short:
   - E-1, `adopt.test.ts`: the mapping refusal text becomes `adopting mapping files is not supported in this version`.
   - E-2, the same file, "rule 4" test: only the mapping path keeps that refusal; `prices/9999-99-99.yaml` gets `this path cannot be adopted`; `prices/2026-11-27.yaml` (never written) gets `this file is not a regular file that can be read`. The title changes.
   - E-3, `ledger-adopt.test.ts`: the refusal text as in E-1; CAP-009's criterion 3 test now expects `VALUE_MISSING` at `field: fx` for its prices path, and the narrowed text for its mapping path. Its "no field" check is now per error (QE G-4, L11).
   - E-4, `cap097-hints.test.ts`: the refusal text; the prices row leaves the T1 table and the T4 table; a new case expects G2 for an edited prices file.
   - E-5, `cap097-adopt-untracked.test.ts`: the prices hints T1 to T2 and T4 to G2; the mapping line is unchanged.
   - E-6, `cap097-qe.test.ts`: the prices cases now expect hints that offer adopt and `adoptable: true`, with valid file content (rates only).
   - E-7, `cap105-hints.test.ts`: the prices row T4 to G2.
   - E-8, `doctor-unsearchable.test.ts`: the constant `MODIFIED_HINT` becomes `G2_HINT` with the G2 text.
   - E-9, `positions-diff.test.ts`: a new helper with the T2 hint for one untracked prices warning; the shared helper is unchanged.
   - E-10, `scan-parity.golden.json`: 21 hint strings T4 to G2 at `prices/2026-10-26.yaml`, no other byte changed.

   QE confirmed these are exactly the declared lines and nothing else in an existing test changed. You may sign them in the same reply as your UAT answer, but as a separate line.
3. **Gate:** the full suite with coverage runs twice in the integration batch, green both times, 0 skipped, with the QE file inside it (closes L6). One full run at a time, under the suite lock.
4. **CAP-128 (Orchestrator note 25309bc8):** CAP-086 must not add a test that pins which entry wins when the master holds the same instrument id twice. The UAT Planner read the master fixtures of the five CAP-086 test files: each master has distinct ids, and no test builds a repeated id. Merge order with CAP-128 is free. CAP-128 also edits `docs/commands.md`; a trial merge of the candidate with `grugops/ticket-to-pr-CAP-128` at `8d595636` has no conflict, and QE's trial merge (`git merge-tree`) of `e79ff211` with its head `3f113aeb` has none either. Whichever merges second merges forward and re-checks.
5. **CAP-023 (Tech Lead plan):** no order is required. Both edit `docs/commands.md` in different places; a trial merge with `grugops/ticket-to-pr-CAP-023` at `d6702c50` has no conflict (re-checked by QE at `e79ff211`), and no E-file is shared. The second to merge merges forward and re-declares any E-line that moved, which you would sign again.
6. **Integration batch 46 (CAP-024, CAP-039, CAP-068, CAP-140), in flight:** it also edits `docs/commands.md` and `src/core/book/writer.ts`. A trial merge of the candidate with `grugops/integration-batch-46` at `633230d0` has no conflict, and no E-file is shared. Update (QE, cap086-qe2): batch 46 has since landed; local main `13df09c3` contains `633230d0`, and a trial merge of `e79ff211` with `13df09c3` has no conflict. CAP-086 merges forward onto that main, and QE checks the result as a delta.
7. **Base drift:** the branch was cut from `0e3cab54`. Local main at `6d1a8303` (2026-12-13) has no change under `src/`, `test/`, `docs/`, `package.json` or `vitest.config.ts` since then. At merge time: `UNKNOWN - verify`.
8. **L10, the docs typo:** fixed before merge, as you chose (note 39721050): `58c767fe`, QE-checked at `e79ff211` (cap086-qe2). Met.
9. **Hosted CI** is green on the pushed main before CAP-086 moves to Done. Then the two CAP-086 branches are deleted (your standing rule).

## Exit criteria

- U1 to U13 each pass, or you accept a named difference in your notes.
- You have read L1 to L13 and the before-merge list.
- Your answer is recorded with your name, the date and your shell.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions above. On "hold", CAP-086 stays In UAT and the step you name goes back to the role that owns it.

## Rollback

- UAT: everything runs in `~/capdesk-uat-086`, outside the repository and outside any real book. To undo all of it, run `rm -rf ~/capdesk-uat-086`. No branch, ticket, board or real book is touched. U7 writes two 16 MiB files and removes them in the same block.
- If you hold or reject, the candidate stays unmerged on its branches, CAP-086 stays In UAT, and the Orchestrator routes a fix round. Nothing needs reverting.
- After a merge to local main, a later rollback is a revert of the CAP-086 merge commit. It is your call. A book in which a prices file was adopted keeps that ledger entry (`command: ledger adopt`, item kind `adopt`). That entry kind already exists (CAP-009, for `strategy.md` and the config), so a reverted core should read the book. `UNKNOWN - verify`: no one has run a reverted core on such a book. Until CAP-086 is on main and hosted CI is green, use `ledger adopt` on prices files only in scratch books.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 setup built and `init` gave `commits: 1`
- [ ] U2 example instruments and four closes recorded, doctor clean (`commits: 7`)
- [ ] U3 a new hand-typed file: doctor offers adopt, no approval writes nothing, adopt records one item with the file's hash, `prices set` then adds to it
- [ ] U4 a close added to a recorded file is accepted; doctor shows the G2 hint before
- [ ] U5 a changed, removed or re-written (`52.180`) price is `PRICE_CONFLICT`, book unchanged
- [ ] U6 ten faults in a new file each give one clear error with `field`; February 30th refused
- [ ] U7 a pipe refused at once; one byte over 16 MiB refused before reading
- [ ] U8 one fault stops all three paths; `strategy.md` alone then accepted
- [ ] U9 a hand-edited master is the one error; a rates-only file is still accepted
- [ ] U10 without `.git`, the edit is refused, never a conflict
- [ ] U11 with autocommit off, refused until git holds the record; accepted after
- [ ] U12 the marker never appears; an unknown key is named in `field` (R-086-1)
- [ ] U13 the G-1 refusal and its remedy; the F-1 sentence and the fixed docs typo (L10)
- [ ] Limitations L1 to L13 read and accepted, including R-086-1 and R-086-2 (LOW, under your delegation)
- [ ] Before-merge conditions understood (E-1..E-10 by name, gate twice, CAP-128, CAP-023 and batch 46 order, drift, hosted CI)

Acceptance question:

"Olger, do you accept CAP-086 (`ledger adopt` for prices files: the prices class, additions only, PRICE_CONFLICT) at candidate e79ff21137994de44b4095b7425f8142de13a207 on grugops/qe-CAP-086 (product head 58c767fe90fc7ded6a9886fa47ebc8ba3dcb6b52 on grugops/ticket-to-pr-CAP-086), on the evidence of scenarios U1 to U13, with limitations L1 to L13 (risks R-086-1 and R-086-2 accepted LOW, the R-086-2 memory measurement as a follow-up ticket after merge, G-1 left as the Architect ruled with the F-1 sentence added as you approved, the docs typo L10 fixed at 58c767fe)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell. Sign "CAP-086 E-1..E-10" on a separate line."

| Field | Value |
|---|---|
| Answer | accept (verbatim: "CAP-086 accept – Olger") |
| Name | Olger Oeselg |
| Date | 2026-12-14 |
| Shell | not stated |
| E-1 to E-10 | signed (verbatim: "CAP-086 E-1..E-10 – Olger") |
| L10 docs typo | Fixed at `58c767fe` on your "L10 fix before merge" (note 39721050); QE-checked at `e79ff211` (cap086-qe2) |
| Notes | Recorded by the Orchestrator from chat. Joins integration batch 47; the batch gate waits for the suite lock (the overnight candidate chain holds it until about 09:05Z). |
