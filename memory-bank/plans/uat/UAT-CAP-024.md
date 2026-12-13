# UAT-CAP-024: run manifests (run start, run finish, run status), owner acceptance pack

- Ticket: CAP-024 (memory-bank/plans/tickets/CAP-024.md), 24 criteria, In UAT.
- Candidate: `39b243ccc0253f2ae49f9518dee72ec25592aff6` on `grugops/qe-CAP-024`. It holds the product head `cd26d704665765db6991508c7dd7cc7e99bd0572` on `grugops/ticket-to-pr-CAP-024` and adds two QE test files and nothing else. So `src/`, `kit/`, `examples/` and `docs/` at the candidate are exactly `cd26d704`'s.
- Accepting human: the owner, Olger Oeselg. Nobody else can sign this pack, and no agent signs it.
- Written by the UAT Planner on 2026-12-13 (task `cap024-uat`, context `cap-024`). The pack notes carry the ref `UAT-CAP-024`.
- Rehearsal: U2 to U13 were run once, end to end and in order, by the UAT Planner on 2026-12-13 under `sh` (dash) on Linux, Node v26.14.0. Every expected line below was seen. The rehearsal used the build in the engineer's worktree at `cd26d704` (built 16:53Z, after the last `src/` commit). It did not run U1's `npm ci` and `npm run build` at the candidate: `UNKNOWN - verify`. It is the same U1 block that UAT-CAP-022 rehearsed. No test was run. The rehearsal is not a sign-off.
- Time for you: about 50 minutes. Setup is 5 to 10 minutes, depending on how fast `npm ci` runs. The 12 scenarios take about 40 minutes, most of it reading output.

## Goal

Every report and proposal the desk makes must be traceable to exactly what produced it. CAP-024 adds the record of that: the **run manifest**. A run is one piece of desk work (a `setup`, an `update` or a `status`). When it starts, capdesk writes `runs/<NNNN>-<workflow>/manifest.yaml` into the book. The manifest says:

- which workflow it is, when it started, and the as-of date it works to;
- how the roles are run (`spawn`: separate role agents, or `role-load`: one agent that loads each role in turn), and whether the book's setting forced that;
- which harness ran it (free text, record only);
- the exact policy version, position version and price selection it worked from, by id. The price id is the same one `compute` reports, so a status figure can be traced back to the exact closes used;
- later, the roles, artifacts, proposals and verdicts of the run (empty for now; CAP-026 fills them).

Three commands:

- `capdesk run start --workflow <setup|update|status> [--dispatch spawn|role-load] [--harness <text>]` opens a run;
- `capdesk run finish <id>` closes it;
- `capdesk run status [<id>]` lists the runs, or says whether one is finished and whether it has a verified artifact.

Every write is one ledger entry and one git commit, and the ledger entry names the run. Every refusal writes nothing.

You are judging: does a run record what you need to trace the desk's work, do the commands refuse what they should, and is it right that a wrong command never changes the book?

## Entry criteria (all met on 2026-12-13 unless marked)

- [x] Engineer: implemented at `04c013cf`, test fixes at `daa3d9ac` and `dd42f2d3`, heavy-child timeouts at `cd26d704`. Gate-form full run and `npm test -- --maxWorkers=1` both green at `dd42f2d3`: 333 files, 8910/8910, 0 skipped, coverage 98.07 / 94.52 / 98.59 / 98.7. Heavy file 2/2 at `cd26d704`. Notes 07d728e7, 7f9c347d, 6d1abcfa, 74c770b0, bcaffbe9.
- [x] Tech Lead ruling on the heavy-file timeouts, and criterion 20 as one ordered test accepted: f3937f49.
- [x] QE/E2E PASS against criteria 1 to 24 and ADR-0030 decisions 1 to 9, with 30 more tests at `39b243cc`. 3 mutation checks each turned tests red. Engineer deviations accepted LOW. Notes bdf74e61, 23e7edf1, d0a78425, claim 7f421c75.
- [x] Security/NFR PASS_WITH_RISKS at ASVS L1, no required fix. NFR-10, NFR-14 and NFR-15 PASS. Risks R-024-1 to R-024-3, each LOW. Notes c1e94f17, fc850568, 24c726ec.
- [x] R-024-1 and R-024-2 accepted as LOW by the Orchestrator under your standing delegation, with you as risk owner; you may overrule. Compliance recorded as covered by CAP-015 C5 (placed in CAP-068), on the CAP-022 precedent; you may ask for a separate check. Orchestrator note 8ab12d16.
- [ ] Not an entry condition, but needed before merge: your sign-off by name of E-1 to E-3 (see "Before merge").
- [ ] Not met, and not needed for UAT: the two gate runs of the integration batch, and hosted CI. They come after your answer.
- [ ] You have Node 24 or later, npm, git and a POSIX shell. Write your shell down in the sign-off (`ps -p $$ -o comm=`). Nobody has run this pack in zsh or on macOS, so either is new evidence.

## Test users and data

No test user is needed: capdesk is single-user, and you act as the owner with the default `interactive` profile. U9 uses the `readonly` profile.

All data is synthetic. One scratch book, `~/capdesk-uat-024/book`, is built outside the repository from the example book at the candidate (`examples/book`): the passive-core preset policy, 5 instruments, accounts DEMO-A-0001 and DEMO-B-0002, and the closes and rate of 2026-11-27. U7 adds one made-up later close (EQ-WORLD-A 170.00 on 2026-11-28). No real account, holding or person appears.

Book check, used after most steps. `bookcheck` prints the book's uncommitted changes (expected: none, unless the step says so) and its commit count:

```sh
bookcheck() { git -C "$1" status --short; echo "commits: $(git -C "$1" rev-list --count HEAD)"; }
```

## Pass rule

A step passes when you see every listed result. These are fails:

- a different exit code;
- an extra or missing error or warning;
- a manifest line that differs from the one listed (times excepted, see below);
- a commit count that differs, above all one that moves after a refused command;
- anything a run records that you would not want recorded, or something missing that you need to trace the desk's work, even if it matches the list. Say which line, and why.

Times (`started_at`, `finished_at`) are the time you run the command, so they differ from the rehearsal. The `sha256:` ids come from the file bytes alone, so they should match exactly. If an id differs but everything else matches, note it and carry on.

Write down the step and what you saw.

## Scenarios

Run the blocks in one terminal, in order, from `$U/in`. Paste them as they are. They hold no `#` comments, so zsh takes them too.

### U1 Setup: build the candidate and make an empty scratch book (entry)

```sh
U=~/capdesk-uat-024
mkdir -p "$U/src" "$U/bin" "$U/in"
cd <your capbook-ai-desk checkout>
git archive 39b243ccc0253f2ae49f9518dee72ec25592aff6 | tar -x -C "$U/src"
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
- `init` prints `initialised a book in …/capdesk-uat-024/book`.
- `bookcheck`: no change lines, `commits: 1`.

A new book's setting is `dispatch: auto`: every `run start` must say `--dispatch spawn` or `--dispatch role-load`. U12 changes it.

### U2 Wrong commands are refused and write nothing (criteria 5, 8 and 17)

```sh
capdesk run start --dispatch spawn --book ../book; echo "exit $?"
capdesk run start --workflow a/b --dispatch spawn --book ../book; echo "exit $?"
capdesk run start --workflow Setup --dispatch spawn --book ../book; echo "exit $?"
capdesk run start --workflow setup --dispatch maybe --book ../book; echo "exit $?"
capdesk run start --workflow setup --book ../book; echo "exit $?"
capdesk run status --book ../book; echo "exit $?"
bookcheck ../book
```

Expected, each refusal a single error and `exit 2`:

```
capdesk: FLAG_MISSING: run start requires --workflow (field: workflow)
  hint: pass --workflow <value>
exit 2
capdesk: FLAG_VALUE_INVALID: --workflow must be setup, update or status (field: workflow)
exit 2
capdesk: FLAG_VALUE_INVALID: --workflow must be setup, update or status (field: workflow)
exit 2
capdesk: FLAG_VALUE_INVALID: --dispatch must be spawn or role-load (field: dispatch)
exit 2
capdesk: DISPATCH_REQUIRED: the book's dispatch setting is auto, so run start needs --dispatch (field: dispatch)
  hint: pass --dispatch spawn or --dispatch role-load
exit 2
no runs
exit 0
commits: 1
```

Why it matters: the workflow name becomes a folder name, so `a/b` must never reach the disk. The message never repeats what you typed. `Setup` with a capital is refused too: only the three exact names are runs.

### U3 Open a run on a fresh book (criteria 1 and 7; NFR-03)

```sh
capdesk run start --workflow setup --dispatch spawn --harness claude-code --as-of 2026-11-27 --book ../book; echo "exit $?"
cat ../book/runs/0001-setup/manifest.yaml
tail -n 1 ../book/.capdesk/ledger.jsonl | grep -oE '"command":"run start"|"path":"runs/0001-setup/manifest.yaml"|"run":"0001-setup"'
bookcheck ../book
```

Expected: `run: 0001-setup`, `dispatch mode: spawn`, `exit 0`, then this manifest (your `started_at` differs):

```
"run": "0001-setup"
"workflow": "setup"
"status": "open"
"started_at": "2026-12-13T17:15:38.735Z"
"finished_at": null
"as_of": "2026-11-27"
"profile": "interactive"
"dispatch_mode": "spawn"
"dispatch_forced": false
"harness": "claude-code"
"model": null
"core_version": "0.0.0"
"kit_version": null
"policy": null
"positions": null
"prices": null
"roles":
  []
"artifacts":
  []
"proposals":
  []
"verdicts":
  []
```

Then the three ledger pieces, one per line: `"command":"run start"`, `"path":"runs/0001-setup/manifest.yaml"` and `"run":"0001-setup"`. Then `commits: 2`.

What to judge:

- A book fresh from `init` has no policy and no positions yet. That is normal at setup, so the run is not refused: it records `null` for the policy, the positions and the prices.
- `prices` is `null` exactly when the policy or the positions are missing, because a price selection needs both.
- The ledger entry for this write names the run. Every write in a run's name carries its id.
- `kit_version` is `null` until a book records which kit it was set up with (CAP-041). `core_version` is the capdesk package version, `0.0.0` before the first release. `model` is always `null` for now. See L9.

### U4 List, read and finish a run (criteria 2 and 3)

```sh
capdesk run status --book ../book; echo "exit $?"
capdesk run status 0001-setup --book ../book; echo "exit $?"
capdesk run finish 0001-setup --book ../book; echo "exit $?"
grep -E '^"(status|finished_at)"' ../book/runs/0001-setup/manifest.yaml
capdesk run status 0001-setup --json --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
0001-setup
exit 0
run: 0001-setup
status: open
verified artifact: no
exit 0
run: 0001-setup
status: finished
exit 0
"status": "finished"
"finished_at": "<the time you ran finish>"
```

Then one JSON line with `"ok":true`, `"errors":[]`, `"warnings":[]`, and in `data`: `"run":"0001-setup"`, `"workflow":"setup"`, `"status":"finished"`, `"started_at"` and `"finished_at"` equal to the manifest's, and `"verified_artifact":false`. Then `exit 0` and `commits: 3`.

`verified artifact: no` is right: nothing has been stored for this run. "Yes" needs a stored artifact of the run whose latest verdict is PASS. QE showed that case with a test (ADR-0021).

### U5 Only a policy: the run records what is there (criterion 13)

```sh
capdesk policy set "$U/src/kit/presets/passive-core/policy.yaml" --approval "UAT CAP-024: preset policy" --book ../book; echo "exit $?"
capdesk run start --workflow status --dispatch role-load --book ../book; echo "exit $?"
grep -E '^"(policy|positions|prices)"' ../book/runs/0002-status/manifest.yaml
capdesk run finish 0002-status --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

- `policy set` prints `head: sha256:823df19f43907dfbaee0edd3fbb2b639dda997a57599c6c1181bd67c6c4c6240`, `file: policy/0001-823df19f43907dfb.yaml`, `exit 0`.
- `run start` prints `run: 0002-status`, `dispatch mode: role-load`, `exit 0`. The number goes on from 0001.
- The manifest lines:

```
"policy": "sha256:823df19f43907dfbaee0edd3fbb2b639dda997a57599c6c1181bd67c6c4c6240"
"positions": null
"prices": null
```

- `run finish` prints `run: 0002-status`, `status: finished`, `exit 0`.
- `commits: 6`.

### U6 Load the example book (setup for U7 to U13)

```sh
capdesk instruments set "$U/src/examples/book/instruments.yaml" --approval "UAT CAP-024: example instruments" --book ../book > /dev/null; echo "exit $?"
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --expect-head none --approval "UAT CAP-024: account A" --book ../book; echo "exit $?"
capdesk positions import account-b.csv --account DEMO-B-0002 --as-of 2026-11-27 --expect-head sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc --approval "UAT CAP-024: account B" --book ../book; echo "exit $?"
capdesk prices set BOND-EUR-CORP 46.07 --date 2026-11-27 --currency EUR --book ../book > /dev/null
capdesk prices set BOND-EUR-GOV 52.18 --date 2026-11-27 --currency EUR --book ../book > /dev/null
capdesk prices set EQ-EM-USD 32.78 --date 2026-11-27 --currency USD --book ../book > /dev/null
capdesk prices set EQ-WORLD-A 162.35 --date 2026-11-27 --currency EUR --book ../book > /dev/null
capdesk prices set EQ-WORLD-B 48.70 --date 2026-11-27 --currency EUR --book ../book > /dev/null
capdesk prices set USD/EUR 0.915 --date 2026-11-27 --currency EUR --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

- `exit 0` for the instruments.
- Account A: `id: sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc`, `file: positions/0001-3777859fada7f662.yaml`, `exit 0`.
- Account B: `id: sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090`, `file: positions/0002-52a4eebb784f74b4.yaml`, `exit 0`.
- The last price: `ledger entry: 15`, `file: prices/2026-11-27.yaml`, `exit 0`.
- `commits: 15`.

### U7 The run records the same price selection `compute` uses, and keeps it (criteria 1 and 12)

```sh
capdesk run start --workflow status --dispatch role-load --as-of 2026-11-27 --book ../book; echo "exit $?"
grep -E '^"(policy|positions|prices)"' ../book/runs/0003-status/manifest.yaml
capdesk compute --as-of 2026-11-27 --book ../book | head -n 3
capdesk run finish 0003-status --book ../book > /dev/null; echo "exit $?"
capdesk prices set EQ-WORLD-A 170.00 --date 2026-11-28 --currency EUR --book ../book > /dev/null; echo "exit $?"
capdesk run start --workflow status --dispatch role-load --as-of 2026-11-27 --book ../book; echo "exit $?"
grep '^"prices"' ../book/runs/0004-status/manifest.yaml
capdesk run finish 0004-status --book ../book > /dev/null; echo "exit $?"
capdesk run start --workflow update --dispatch spawn --as-of 2026-11-28 --book ../book; echo "exit $?"
grep '^"prices"' ../book/runs/0005-update/manifest.yaml
capdesk compute --as-of 2026-11-28 --book ../book | sed -n 3p
bookcheck ../book
```

Expected:

- `run: 0003-status`, `dispatch mode: role-load`, `exit 0`, then the run's three ids, then `compute`'s first three lines. The three ids are the same in both:

```
"policy": "sha256:823df19f43907dfbaee0edd3fbb2b639dda997a57599c6c1181bd67c6c4c6240"
"positions": "sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090"
"prices": "sha256:7321b662bd6e7610d23d556de95a66ad4223ca471d9a0b9da4e13a785150c6d9"
policy: sha256:823df19f43907dfbaee0edd3fbb2b639dda997a57599c6c1181bd67c6c4c6240
positions: sha256:52a4eebb784f74b45f2bdc3b609fe3a3eea7be6d521904aa5799d343ec243090
prices: sha256:7321b662bd6e7610d23d556de95a66ad4223ca471d9a0b9da4e13a785150c6d9
```

  The prices id is also the one in UAT-CAP-022 U4 for the same book.
- `exit 0`, `exit 0` (finish, then the later close).
- `run: 0004-status`, `dispatch mode: role-load`, `exit 0`, and `"prices": "sha256:7321b662bd6e7610d23d556de95a66ad4223ca471d9a0b9da4e13a785150c6d9"`: the same id. A close dated after the as-of does not change what a run on 2026-11-27 worked from.
- `exit 0` (finish).
- `run: 0005-update`, `dispatch mode: spawn`, `exit 0`, and `"prices": "sha256:dcc7cb967b40e12a61eecd5201f81324c2ca8eb7d8263993800b03a4484fe82d"`, then compute's line `prices: sha256:dcc7cb967b40e12a61eecd5201f81324c2ca8eb7d8263993800b03a4484fe82d`. A run on 2026-11-28 sees the new close, and again agrees with `compute`.
- `commits: 21`. Run 0005-update stays open for U9.

### U8 An unknown or malformed run id is refused and touches nothing (criterion 4)

```sh
for id in 0009-status ../x 0001-other 1-status 0005-Update; do capdesk run finish "$id" --book ../book; echo "exit $?"; done
capdesk run status 0009-status --json --book ../book; echo "exit $?"
bookcheck ../book
```

Expected: five times exactly

```
capdesk: RUN_NOT_FOUND: the book has no run with this id (field: id)
  hint: list the runs with capdesk run status
exit 2
```

then one JSON line with `"data":{"run":"0009-status"}`, one error `"code":"RUN_NOT_FOUND"`, `"field":"id"`, the same message and hint, `"ok":false`, then `exit 2` and `commits: 21`.

The id is checked for its shape (digits, a dash, one of the three workflow names) before any file is opened. So `../x` can never be used to reach a path outside `runs/`. The id you gave comes back only in the JSON `data.run`, escaped (Security probe P6).

### U9 The read-only profile writes nothing, and `run status` still reads (criterion 10; NFR-04)

```sh
capdesk --profile readonly run start --workflow status --dispatch spawn --book ../book; echo "exit $?"
capdesk run start --workflow status --dispatch role-load --profile interactive --profile readonly --book ../book; echo "exit $?"
capdesk run finish 0005-update --profile readonly --book ../book; echo "exit $?"
capdesk run status 0005-update --profile readonly --book ../book; echo "exit $?"
bookcheck ../book
```

Expected: three times

```
capdesk: PROFILE_DENIED: the readonly profile denies every write (field: profile)
  hint: run the command without --profile readonly
exit 2
```

then `run: 0005-update`, `status: open`, `verified artifact: no`, `exit 0`, and `commits: 21`. When `--profile` is given twice, the stricter one wins.

### U10 Text from the command line is stored safely (criterion 11; NFR-14)

`H` below is a harness text that holds three invisible characters: a right-to-left override (U+202E), a zero-width space (U+200B) and a "next line" control (U+0085). Such characters can make a file look different from what it holds.

```sh
capdesk run finish 0005-update --book ../book > /dev/null; echo "exit $?"
H=$(printf 'left\342\200\256right\342\200\213end\302\205x')
capdesk run start --workflow status --dispatch role-load --harness "$H" --book ../book; echo "exit $?"
grep '^"harness"' ../book/runs/0006-status/manifest.yaml
grep -c "$(printf '\342\200\256')" ../book/runs/0006-status/manifest.yaml
capdesk run finish 0006-status --book ../book; echo "exit $?"
capdesk run start --workflow status --dispatch role-load --harness NO --book ../book > /dev/null; echo "exit $?"
grep '^"harness"' ../book/runs/0007-status/manifest.yaml
bookcheck ../book
```

Expected:

- `exit 0`, then `run: 0006-status`, `dispatch mode: role-load`, `exit 0`.
- `"harness": "left‮right​end\u0085x"`: each invisible character is written as a visible escape. Reading the file back gives the exact text you passed.
- `0`: the raw override character is nowhere in the file.
- `run: 0006-status`, `status: finished`, `exit 0`: the reader accepts what the writer wrote.
- `exit 0`, then `"harness": "NO"`: in double quotes, so no YAML reader can take it for the value "false".
- `commits: 25`. Run 0007-status stays open for U11.

### U11 A hand edit of a manifest is caught (ADR-0011 step 2a; NFR-10)

```sh
echo >> ../book/runs/0007-status/manifest.yaml
capdesk run finish 0007-status --book ../book; echo "exit $?"
capdesk run status 0007-status --book ../book; echo "exit $?"
bookcheck ../book
git -C ../book checkout -- runs/0007-status/manifest.yaml
capdesk run finish 0007-status --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
capdesk: FILE_MODIFIED: the file differs from its ledger entry (file: runs/0007-status/manifest.yaml)
  hint: restore it from git; ledger adopt cannot record a change to this file
capdesk: OUT_OF_BAND_PENDING: nothing was written: changes made outside capdesk are pending
  hint: run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again
exit 2
run: 0007-status
status: open
verified artifact: no
capdesk: OUT_OF_BAND_PENDING: FILE_MODIFIED: the file differs from its ledger entry (file: runs/0007-status/manifest.yaml)
  hint: restore it from git; ledger adopt cannot record a change to this file
exit 0
 M runs/0007-status/manifest.yaml
commits: 25
run: 0007-status
status: finished
exit 0
commits: 26
```

What to judge:

- One added blank line is enough: the write is refused, and nothing is written.
- A manifest cannot be adopted after a hand edit. The only way back is git, and after the restore `run finish` works.
- `run status` is a read, so it still answers, with the warning. This is how every read treats a pending hand edit (as `compute` does, UAT-CAP-022 R-022-1). See L10.

### U12 The book's dispatch setting (criteria 5 and 9)

The book's setting lives in `.capdesk/config.yaml`. To change it you edit the file and then record the edit with your approval.

```sh
sed 's/"dispatch": "auto"/"dispatch": "role-load"/' ../book/.capdesk/config.yaml > config.new && cat config.new > ../book/.capdesk/config.yaml
capdesk run start --workflow status --book ../book; echo "exit $?"
bookcheck ../book
capdesk ledger adopt .capdesk/config.yaml --approval "UAT CAP-024: dispatch role-load" --book ../book; echo "exit $?"
capdesk run start --workflow status --dispatch spawn --book ../book; echo "exit $?"
grep -E '^"(dispatch_mode|dispatch_forced)"' ../book/runs/0008-status/manifest.yaml
capdesk run finish 0008-status --book ../book > /dev/null; echo "exit $?"
capdesk run start --workflow status --book ../book; echo "exit $?"
grep -E '^"(dispatch_mode|dispatch_forced)"' ../book/runs/0009-status/manifest.yaml
bookcheck ../book
```

Expected:

- Before the adopt, the edit is pending, so `run start` is refused with `FILE_MODIFIED` (`file: .capdesk/config.yaml`, hint `restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt`), then the same `OUT_OF_BAND_PENDING` lines as U11, `exit 2`. There is no `DISPATCH_REQUIRED`, even though `--dispatch` is missing: the hand edit is reported first, and nothing else.
- ` M .capdesk/config.yaml`, `commits: 26`.
- `adopted 1 path in ledger entry 27`, `path: .capdesk/config.yaml`, `exit 0`.
- `run: 0008-status`, `dispatch mode: role-load`, the warning `capdesk: DISPATCH_FORCED: the book's dispatch setting forces role-load mode (field: dispatch)`, `exit 0`, then `"dispatch_mode": "role-load"` and `"dispatch_forced": true`. You asked for `spawn`; the book's setting wins, you are told, and the manifest says so.
- `exit 0`, then `run: 0009-status`, `dispatch mode: role-load`, `exit 0`, with `"dispatch_forced": false`. Under `role-load`, `--dispatch` is not needed.
- `commits: 30`.

Together with U2 to U7 this shows 5 of the 6 rows of the dispatch table. The sixth (`role-load` setting with `--dispatch role-load`) is in the engineer's tests.

### U13 What you can see of the known limits (R-024-2, CAP-025 scope, the write check)

```sh
wc -c ../book/runs/0003-status/manifest.yaml
grep '^"finished_at"' ../book/runs/0007-status/manifest.yaml
capdesk run finish 0007-status --book ../book; echo "exit $?"
grep '^"finished_at"' ../book/runs/0007-status/manifest.yaml
capdesk run start --workflow update --dispatch role-load --book ../book; echo "exit $?"
mkdir ../book/runs/0042-x
capdesk run start --workflow status --dispatch role-load --book ../book; echo "exit $?"
capdesk run status --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

- `643 ../book/runs/0003-status/manifest.yaml`: a full manifest is about 0.6 KB. The write check refuses a new manifest over 15728640 bytes (15 MiB) at start and on additions, and over 16777216 bytes (16 MiB) at finish. No command can grow a manifest that far yet (see L8).
- Two different `finished_at` lines around `run finish 0007-status`, and the finish says `exit 0`: finishing a finished run is accepted and moves `finished_at`. That is R-024-2 (L2).
- `run: 0010-update`, `exit 0`, and then `run: 0043-status`, `exit 0`. Two runs are now open at once: one open run per book is CAP-025's rule (L9). The number after the folder `0042-x` is 0043, because any folder whose name starts with a number counts, so a number is never handed out twice (ADR-0030 decision 4).
- The list: `0001-setup` to `0010-update` in order, one per line, then `0043-status`, then `exit 0`. `0042-x` is not listed, because it is not a run id.
- `commits: 33`. The empty folder `0042-x` is not a change git sees.

### On engineer, QE and Security evidence only (not re-run in this pack)

- **The write check (ADR-0030 decision 7, criteria 20 to 24).** It is the last step before every manifest write, bytes first, then parse work. A manifest at exactly a limit is written; one above it is refused with a single `VERSION_TOO_LARGE`, and nothing is written. Its purpose: a run that is filling up is refused at 15 MiB while it adds records, so `run finish` always has room to close it within the 16 MiB the reader accepts. Criterion 20 shows exactly that with real 15 MiB manifests in a heavy test: an addition refused, then `run finish` succeeds, then `run status` reads it. Criteria 21 to 24 use smaller test limits. QE added a reserve test, and a mutation (additions using the full tier) turned it red.
- **Faults while reading** (criteria 14 to 16 and 18): a damaged prices file, a folder that cannot be listed, and each fault case of the manifest reader gives one error, the same one `compute` gives where it applies, and leave the book byte-identical. These need faults injected at the file layer, which a hand edit cannot make (a hand edit is caught first, as U11 shows).
- **Library additions** (criterion 6): adding a proposal or a verdict to an open run. No command calls them until CAP-026.
- **Order of checks** (criterion 15), **the 1536 MiB heap child** (criterion 19; NFR-15), **the registered spec has no `profile` option** (criterion 10, first half), **the seam counts** (criteria 4, 7 and 13: no file opened for a malformed id; nothing under `policy/`, `positions/` or `prices/` read when a head is missing).

If you want to see the write-check tests pass yourself, this optional step runs the three light write-check files one at a time on one core. The UAT Planner did not run them (no test runs in this task), so the counts are the engineer's and QE's: 12, 2 and 1 passed. Run it in `$U/src` after U1. Do not run the heavy file `test/cli/run-heap.test.ts` or the full suite here: they need the suite lock, and the integration batch runs them.

```sh
taskset -c 0 timeout 300 npx vitest run test/core/run/write-check.test.ts
taskset -c 0 timeout 300 npx vitest run test/cli/run-cap.test.ts
taskset -c 0 timeout 300 npx vitest run test/core/run/cap024-qe-reserve.test.ts
```

On macOS there is no `taskset`; leave it out.

## Criteria coverage

- Shown by a scenario: 1 (U3, U7); 2 (U4); 3 (U4); 4, the refusal half (U8); 5, 5 of 6 rows (U2, U3, U7, U12); 7, the first half (U3); 8 (U2); 9, the pending-edit half, with a valid value (U12); 10, the second half (U9); 11 (U10); 12 (U7); 13, the first half (U5); 16, the numbering part (U13); 17, two of three values (U2).
- On QE and Security evidence only: 6; 9 second half; 10 first half; 14; 15; 16 fault part; 18; 19; 20 to 24; the seam halves of 4, 7 and 13. QE checked all 24 criteria at `cd26d704` with 30 more tests at `39b243cc` (bdf74e61). Security/NFR covers ASVS L1, NFR-10, NFR-14 and NFR-15 (c1e94f17).

## Known limitations and out of scope (read before you answer)

None is a CAP-024 fail. Each has an owner and a place where it is closed.

- **L1. R-024-1 (LOW, accepted under your delegation, you are risk owner): the manifest writer can write a manifest its own reader then refuses.** Three ways: a harness text holding a broken character (a "lone surrogate"), an addition outside the manifest schema, or a library caller passing a workflow outside the list. None is reachable through the shipped command line on Linux: a broken byte arrives as U+FFFD, which round-trips (Security P2). macOS: `UNKNOWN - verify`. If it happened, that run could not be finished or read, and the hint "restore from git" would not help. Recovery: reset the run's commit with git. No data is lost. Fix owner: the Tech Lead of whichever of CAP-025 and CAP-026 merges first, under condition S24-1 (the writer checks the built manifest against its own reader before the first byte; a broken `--harness` becomes a usage error).
- **L2. R-024-2 (LOW, accepted under your delegation): `run finish` on a finished run is accepted and moves `finished_at`** (U13). Both writes are in the ledger and git, so nothing is lost. Fix owner: CAP-025's Tech Lead, condition S24-2 (`run finish` refuses a run that is not open with `RUN_NOT_OPEN`).
- **L3. R-024-3 (LOW, owner Tech Lead): memory headroom of the largest `run start` is not measured.** The heap test passed 3 of 3 times under the 1536 MiB limit. The process peak (RSS) was 1444 to 1610 MiB; that counts more than the limited heap, so it is not a breach. It sits in the band you already approved for `compute` (gf-arch44 P3, CAP-022). An optional `--trace-gc` run, when the suite lock is free, would put a number on it. Hosted CI records each child's peak; an out-of-memory abort or a kill at 240 s stops the ticket for the Architect.
- **L4. QE gap 2 (part of L1): an addition outside the schema is written.** No caller in CAP-024. CAP-026 must validate, and S24-1 makes the writer refuse it.
- **L5. QE gaps 4 and 5 (LOW): two test halves are thinner than the criterion text.** Criterion 7's seam half checks "no listing of `prices/`" but not `prices: null` in that same manifest (another test shows `prices: null` on the same book shape). Criterion 21's full 16 MiB tier through the command line is shown with test limits only (accepted, Orchestrator eb72859b).
- **L6. Engineer deviations, all accepted LOW by QE:** tests written after the code (offset by 4 mutation checks that each turned tests red); criterion 20 as one ordered test (a failure in its first step hides the next two); a shared test helper; small internal API shapes for CAP-025 and CAP-026; `docs/commands.md` not reformatted (main's copy already fails the formatter).
- **L7. Not run yet:** the full suite and coverage at the candidate (last green at `dd42f2d3`, 8910/8910; `cd26d704` changed three timeout numbers and one comment in one test file; `39b243cc` adds two test files); the heavy file on hosted CI; hosted CI at all. All come after your answer.
- **L8. The write check cannot be seen by hand.** A command-line argument cannot make a manifest anywhere near 15 MiB, and the additions that grow a manifest have no command until CAP-026. You accept it on test evidence (above).
- **L9. Not in CAP-024 (later tickets):** one open run per book, `run abandon`, the finish outcome and `RUN_OPEN` (CAP-025); `RUN_NOT_OPEN`, the open-run check and the commands that add roles, packs, artifacts, proposals and verdicts (CAP-026); `kit_version` from the install record (CAP-041). `model` is always `null`, and `--harness` has no grammar (dropped by the plan). `instruments.yaml` is never read by `run start`.
- **L10. As designed: a read shows a hand-edited manifest with a warning** (U11). Writes are refused until git restores the file.
- **L11. Compliance:** `run start` reads the same financial data `compute` reads and stores only ids, a hash, the harness text and times in the private book. No new data category, recipient or network call. Recorded as covered by CAP-015 C5 (CAP-068). You may ask for a separate check.
- **L12. Not rehearsed, `UNKNOWN - verify`:** U1's `npm ci` and build at this candidate (U2 to U13 ran on the engineer's build of the same source); zsh (no `#` comments and no bash-only syntax in the blocks); macOS (the blocks avoid GNU-only flags; leave out `taskset` in the optional step).

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator takes CAP-024 to an integration batch only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **E-1 to E-3, signed by you by name.** CAP-024 edits three existing test files, each only to add the new commands and code. Your UAT answer does not sign them. To see them:

   ```sh
   git -C <your capbook-ai-desk checkout> diff --stat 19c8c6719d06c57967bfa182eb5f897832ccb696 cd26d704665765db6991508c7dd7cc7e99bd0572 -- test/core/codes.test.ts test/cli/book.test.ts test/cli/out-of-band-write.test.ts
   git -C <your capbook-ai-desk checkout> diff 19c8c6719d06c57967bfa182eb5f897832ccb696 cd26d704665765db6991508c7dd7cc7e99bd0572 -- test/core/codes.test.ts test/cli/book.test.ts test/cli/out-of-band-write.test.ts
   ```

   Expected: the first ends `3 files changed, 12 insertions(+), 2 deletions(-)`. The second shows:
   - E-1, `test/core/codes.test.ts`: a comment and `const CAP024 = ["RUN_NOT_FOUND"];` added after the `CAP017` list; the registry test title ends `…, the WEIGHTS_UNAVAILABLE code and the RUN_NOT_FOUND code`; `toHaveLength(78)` becomes `toHaveLength(79)`; `...CAP024,` added to the list.
   - E-2, `test/cli/book.test.ts`: `workflow: "status",` added to the flags; three rows `["run start", true, true]`, `["run finish", true, true]`, `["run status", true, false]`; `"run start"` and `"run finish"` added to the list of writes.
   - E-3, `test/cli/out-of-band-write.test.ts`: `workflow: "status",` added.

   QE confirmed these are exactly the planned lines and nothing else in an existing test changed. You may sign them in the same reply as your UAT answer, but as a separate line.
3. **Gate:** the full suite with coverage runs twice in the integration batch, green both times, 0 skipped, the heavy file included. One full run at a time, under the suite lock.
4. **CAP-136 merge order (Orchestrator note 1606978b):** whichever of CAP-136 and CAP-024 merges second adds the other's layout names to the CAP-136 test (for CAP-024: `runs/<NNNN>-<workflow>/manifest.yaml`). If CAP-024 is second, that is a code change after this UAT, and QE checks it as a delta.
5. **Other merge order (Tech Lead plan):** CAP-023 also edits `src/core/compute/command.ts`, and CAP-086 touches `src/core/codes.ts` and `docs/commands.md`. The second to merge merges forward and re-declares any E-line that moved, which you would sign again.
6. **Base drift:** the branch was cut from `19c8c671`. Local main at `0abf5e96` (2026-12-13) has no change under `src/`, `test/`, `docs/` or `package.json` since then. At merge time: `UNKNOWN - verify`.
7. **Hosted CI** is green on the pushed main, with each heavy child's wall time and peak memory recorded per platform, before CAP-024 moves to Done. Then the two CAP-024 branches are deleted (your standing rule).

S24-1 and S24-2 bind CAP-025 and CAP-026, not CAP-024. BA/PM is adding them to those tickets (task cap024-ba-follow).

## Exit criteria

- U1 to U13 each pass, or you accept a named difference in your notes.
- You have read L1 to L12 and the before-merge list.
- Your answer is recorded with your name, the date and your shell.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions above. On "hold", CAP-024 stays In UAT and the step you name goes back to the role that owns it.

## Rollback

- UAT: everything runs in `~/capdesk-uat-024`, outside the repository and outside any real book. To undo all of it, run `rm -rf ~/capdesk-uat-024`. No branch, ticket, board or real book is touched.
- If you hold or reject, the candidate stays unmerged on its branches, CAP-024 stays In UAT, and the Orchestrator routes a fix round. Nothing needs reverting.
- After a merge to local main, a later rollback is a revert of the CAP-024 merge commit. It is your call. A book in which `run start` was used would keep its `runs/` folders and ledger entries that name a run. Whether the reverted core reads such a book cleanly is `UNKNOWN - verify`. So until CAP-024 is on main and hosted CI is green, use `run start` only on scratch books.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 setup built and `init` gave `commits: 1`
- [ ] U2 every wrong command refused with one error, book unchanged
- [ ] U3 the manifest holds what you need to trace a run; the ledger entry names the run
- [ ] U4 list, read and finish work; "verified artifact: no" is right
- [ ] U5 one head only: the policy is recorded, positions and prices are `null`
- [ ] U6 the example book loaded (`commits: 15`)
- [ ] U7 the run's price id equals `compute`'s and does not move with a later close
- [ ] U8 unknown and malformed ids refused, book unchanged
- [ ] U9 read-only writes nothing; `run status` reads
- [ ] U10 invisible characters stored as visible escapes, `NO` quoted
- [ ] U11 a hand-edited manifest is refused until git restores it
- [ ] U12 the dispatch setting: a pending edit is refused; after adopt, `role-load` is forced and the manifest says so
- [ ] U13 the limits you can see: re-finish, two open runs, numbering, manifest size
- [ ] Limitations L1 to L12 read and accepted, including R-024-1 to R-024-3 and the write check on test evidence
- [ ] Before-merge conditions understood (E-1 to E-3 by name, gate twice, CAP-136 and other merge order, drift, hosted CI)

Acceptance question:

"Olger, do you accept CAP-024 (run manifests with run start, finish and status) at candidate 39b243ccc0253f2ae49f9518dee72ec25592aff6 on grugops/qe-CAP-024 (product head cd26d704665765db6991508c7dd7cc7e99bd0572 on grugops/ticket-to-pr-CAP-024), on the evidence of scenarios U1 to U13, with limitations L1 to L12 (risks R-024-1 to R-024-3 accepted LOW, the write check accepted on test evidence)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell. Sign E-1 to E-3 on a separate line."

| Field | Value |
|---|---|
| Answer | accept (verbatim: "CAP-024 accept – Olger") |
| Name | Olger Oeselg |
| Date | 2026-12-13 |
| Shell | not stated |
| E-1 to E-3 | signed (verbatim: "CAP-024 E-1..E-3 – Olger") |
| E-4 | signed 2026-12-13 (verbatim: "CAP-024 E-4 – Olger"): drop `as null` at `test/core/book/unknowns.test.ts:159` and update its comment; found by the batch 46 lint (note 88e609fe) |
| Notes | Recorded by the Orchestrator from chat. Joins integration batch 46 with CAP-140 and CAP-039. |
