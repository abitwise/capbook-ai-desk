# UAT-CAP-145: `run start --harness` refuses text the run reader cannot read, `RUN_NOT_OPEN` and the shared open-run check, and the run-manifest writer self-check (S24-1), owner acceptance pack

- Ticket: CAP-145 (memory-bank/plans/tickets/CAP-145.md). 6 criteria. Size S, P1. Ready for UAT.
- Candidate: `b32e5a69c2a2bd5f94f054e0ca6d924ebe7e4677` on `grugops/qe-CAP-145`. It holds the product head `3edf5351ee720baf0dda820833aabc023b41e266` on `grugops/ticket-to-pr-CAP-145`. That is one commit with 9 files: `src/core/codes.ts`, `src/core/run/manifest.ts`, `src/core/run/commands.ts`, `src/cli/commands.ts`, `docs/commands.md`, 3 new test files and the one edited test `test/core/codes.test.ts` (E-1). The QE commit on top (`b32e5a69`) adds two test files, `test/core/run/cap145-qe.test.ts` (38 cases) and `test/cli/cap145-qe.test.ts` (6 cases), and nothing else. So `src/` and `docs/` at the candidate are exactly `3edf5351`'s. Base: `8d00af880530d012bd017549e759c03a0158c159`, whose `src/`, `test/`, `docs/` and `package.json` are identical to local main `f77493e4`.
- Accepting human: the owner, Olger Oeselg. Nobody else can sign this pack, and no agent signs it.
- Written by the UAT Planner on 2026-12-14 (task `cap145-uat`, routing note a9143bca). The pack notes carry the ref `UAT-CAP-145`.
- Rehearsal: U1 to U5 were run twice by the UAT Planner on 2026-12-14, end to end and in order, on Linux with Node v26.14.0 and npm 11.21.3. The first run used `sh` (dash) and the second used bash, each in its own fresh scratch folder outside the repository. The blocks were taken out of this file as written; only `U` and the checkout path were replaced, and npm's output was hidden. Each run included U1's `git archive`, `npm ci` and `npm run build` at the candidate. Each run's output was compared line by line with the expected blocks below, with only `<today>`, the `fp` hash and `head` filled in, and both matched. The optional step of "On test evidence only" also ran on that build: the six CAP-145 test files, one at a time under `taskset -c 0`, passed 2, 38, 8, 3, 6 and 18. The rehearsal is not a sign-off.
- Time for you: about 20 minutes. Setup takes 5 to 10 minutes, depending on how fast `npm ci` runs. The 4 scenarios after it take about 10 minutes, mostly reading short output.

## Goal

A run is the record of one desk session: `capdesk run start` writes `runs/<NNNN>-<workflow>/manifest.yaml`, and `run status` and `run finish` read it back. CAP-145 closes three gaps that CAP-024 left (risk R-024-1). Once CAP-025 allows only one open run, one unreadable manifest would block every later `run start`.

1. **`run start --harness` refuses text the reader cannot read.** Before this change, a `--harness` value holding a lone surrogate (a broken half of a Unicode character) was written into the manifest. `run start` said exit 0, and the reader then refused the run as `not valid YAML`. Now `run start` refuses the value first: exit 2, one `FLAG_VALUE_INVALID` on `field: harness`, with fixed text, and nothing is written. The check reads only the command line, so it fires before capdesk even looks for a book.
2. **`RUN_NOT_OPEN` and the shared open-run check.** This adds the new code `RUN_NOT_OPEN` (exit 2) and one check that the next four tickets call: CAP-025 `run finish` and `run abandon`, CAP-026 `context --run`, CAP-033 `artifact submit --run` and CAP-050 dry runs. An id that is malformed or unknown gives `RUN_NOT_FOUND` on the caller's field. A run that exists but is finished or abandoned gives `RUN_NOT_OPEN`. An open run passes. **No command calls the check yet**, so U4 calls it through a stand-in command (see L4).
3. **The writer self-check (S24-1).** Every run-manifest writer (`run start`, `run finish` and the library's `addToRun`) now checks the manifest it built against the reader's own rules before it writes. If the reader would refuse it, the answer is exit 1, one `INTERNAL_ERROR` `the core built a run manifest that its own reader would refuse`, and nothing is written. No command line can make the core build such a manifest any more, so this is shown on test evidence (L5).

You are judging two things. Are the refusals plain, single and free of your input text? Does the book stay byte for byte the same after each one?

## Entry criteria (all met on 2026-12-14 unless marked)

- [x] Tech Lead plan 88201b95: senior, size S, tasks T1 to T6. One E-line, E-1 in `test/core/codes.test.ts` (79 to 80).
- [x] Engineer (notes 1792b316, 4b487599): `3edf5351`. Of 13 new tests, 12 were red at the base; the 13th is a well-formed control that passes at the base by design. All 13 are green at the candidate, and a light regression of 20 files (326 tests) passes. Typecheck and eslint exit 0.
- [x] Orchestrator lock-chain gate at `3edf5351` (note 0a1d9b77): 9097/9097 in 343 files, 0 skipped (N=0), coverage 98.11/94.59/99.04/98.77. Lint, typecheck, build, licences, the skip registry and `npm test` are green. `test/cli/run-heap.test.ts` (the heavy file) ran alone under the lock: 2/2 (QE a16c38e3).
- [x] QE/E2E PASS on criteria 1 to 6 (notes 64191f12, f69c3dd4, a16c38e3): 44 new tests on `grugops/qe-CAP-145`, 42 of them red at the base. The 2 that pass at the base are well-formed controls. All 44 are green at the candidate, and no merged test was edited by QE. Gaps G1 to G6 are named; none is a defect.
- [x] Security/NFR PASS_WITH_RISKS at ASVS L1, no required fix (note df462ad2, review `.grugops/context/cap145-sec/cap145-sec-review.md`). S24-1 is met and R-024-1 retires on merge. NFR-10, NFR-14 and NFR-15 pass. There are three LOW items, SN145-1 to SN145-3, and the Orchestrator ruled on each (note a9143bca). See L1 to L3; you may overrule.
- [ ] Not met, and not needed for UAT: your signature on "CAP-145 E-1", a gate run at `b32e5a69` with the QE files inside it, the integration batch gate and hosted CI. They come after your answer (see "Before merge").
- [ ] You have Node 26.13.0 or later, npm, git and a POSIX shell. Write your shell down in the sign-off (`ps -p $$ -o comm=`). Nobody has run this pack in zsh or on macOS, so either is new evidence.

## Test users and data

No test user is needed. capdesk is single-user, and you act as the owner with the default `interactive` profile.

All data is synthetic. One scratch book, `~/capdesk-uat-145/book`, is made empty by `capdesk init`, outside the repository. `run start` needs nothing else, because with no policy or positions head it records them as `null`. No instrument, account, holding or person appears. U3 also uses an empty folder, `~/capdesk-uat-145/in/notabook`, which is not a book.

The "bad" input is a lone surrogate. Your keyboard and shell cannot type one, and a POSIX command line cannot carry one: U3 shows that the bytes turn into harmless `�` replacement characters on the way in. So the steps write it as a placeholder, `<D800>` or `<DC00>`, and a helper swaps in the real character inside Node, just before it calls capdesk.

U1 sets these helpers:

- `capx` runs capdesk's real command runner, `run()` in `dist/cli/main.js`, with the arguments you give it, after it swaps `<D800>` and `<DC00>` for the lone surrogates U+D800 and U+DC00. It is the same call that `dist/cli/index.js` (the `capdesk` command) makes; only the swap is added.
- `probe run <id> ...` and `probe id <id> ...` run the shared open-run check through the same `run()`, with one stand-in command (`probe open`) that does nothing else. This is a test seam: capdesk has no command that calls the check yet (L4). The stand-in is the same shape as the one in QE's test `test/cli/cap145-qe.test.ts`. `run` and `id` are the field the caller names (`--run` flag or positional id).
- `bookcheck` prints any change to a file the book records (expected: none), the number of files the book does not record (`untracked:`), and the commit count.
- `fp` prints a fingerprint of the whole book: the number of files outside `.git` and one hash over all their names and bytes, then the git `HEAD`. If any byte, file or commit changes, the fingerprint changes. U2 and U4 save it to `before.txt`, and U3 and U4 compare against it.

## Pass rule

A step passes when you see every listed result. These are fails:

- a different exit code;
- more than one error, or a different code, `field`, message or hint;
- any of your input text (`agent`, the run id in a message line) inside an error message;
- `fp` printing a difference instead of `book unchanged`;
- a commit count that moves on a refusal, or a line before `untracked:` in `bookcheck`;
- anything you would not want, even if it matches the list. Say which line, and why.

The `--json` answers hold `"as_of"`, the day you run them; it is shown below as `<today>`. The `fp` hash and `head` differ on every run; only the comparison matters.

Write down the step and what you saw.

## Scenarios

Run the blocks in one terminal, in order, from `$U/in`. Paste them as they are. They hold no `#` comments, so zsh takes them too. The variable `U` and the helpers are set in U1 and used later, so keep the same terminal.

### U1 Setup: build the candidate, set the helpers, make an empty scratch book (entry)

```sh
U=~/capdesk-uat-145
mkdir -p "$U/src" "$U/bin" "$U/in"
cd <your capbook-ai-desk checkout>
git archive b32e5a69c2a2bd5f94f054e0ca6d924ebe7e4677 | tar -x -C "$U/src"
cd "$U/src" && npm ci && npm run build
printf '#!/bin/sh\nexec node %s/dist/cli/index.js "$@"\n' "$U/src" > "$U/bin/capdesk" && chmod +x "$U/bin/capdesk"
export PATH="$U/bin:$PATH"
command -v capdesk
cat > "$U/x.mjs" <<'JS'
import { hostname } from "node:os";
const [src, field, ...argv] = process.argv.slice(2);
const { run } = await import(src + "/dist/cli/main.js");
const { fail, succeed } = await import(src + "/dist/core/result.js");
const { readOpenRun } = await import(src + "/dist/core/run/manifest.js");
const probe = {
  name: "probe open", summary: "the open-run check", takesAsOf: true, opensBook: true,
  mutates: false, options: {}, positionals: { min: 1, max: 1 },
  run: (a) => {
    const r = readOpenRun(a.book, a.positionals[0], field);
    return r.ok ? succeed("probe open", a.asOf, { run: r.manifest.run }) : fail("probe open", a.asOf, r.errors, r.data ?? {});
  },
  text: (r) => "open run: " + r.data.run + "\n",
};
const args = argv.map((a) => a.replaceAll("<D800>", "\uD800").replaceAll("<DC00>", "\uDC00"));
process.env.GIT_NO_LAZY_FETCH = "1";
process.env.GIT_NO_REPLACE_OBJECTS = "1";
const io = { now: new Date(), env: process.env, cwd: process.cwd(), host: hostname(), pid: process.pid };
const r = await run(field === "-" ? args : ["probe", "open", ...args], io, field === "-" ? undefined : [probe]);
process.stdout.write(r.stdout);
process.stderr.write(r.stderr);
process.exitCode = r.code;
JS
capx() { node "$U/x.mjs" "$U/src" - "$@"; }
probe() { node "$U/x.mjs" "$U/src" "$@"; }
bookcheck() { git -C "$1" status --short --untracked-files=no; echo "untracked: $(git -C "$1" ls-files --others --exclude-standard | wc -l | tr -d ' ')"; echo "commits: $(git -C "$1" rev-list --count HEAD)"; }
fp() { node -e '
const fs = require("fs"), path = require("path"), h = require("crypto").createHash("sha256"), top = process.argv[1];
const walk = (d) => fs.readdirSync(d).sort().flatMap((n) => d === top && n === ".git" ? [] : fs.lstatSync(path.join(d, n)).isDirectory() ? walk(path.join(d, n)) : [path.join(d, n)]);
const files = walk(top);
for (const f of files) h.update(path.relative(top, f) + "\0").update(fs.readFileSync(f));
console.log("files: " + files.length + ", sha256: " + h.digest("hex").slice(0, 16));' "$1"; echo "head: $(git -C "$1" rev-parse --short HEAD)"; }
cd "$U/in"
capdesk init --book ../book
bookcheck ../book
```

Expected:

- `npm ci` and `npm run build` end without an error. `npm ci` may warn that `esbuild` has an install script that was not run; that is fine.
- `command -v capdesk` names `$U/bin/capdesk`.
- `init` prints `initialised a book in …/capdesk-uat-145/book`.
- `bookcheck`: `untracked: 0`, `commits: 1`, nothing else.

### U2 A normal run, and the fingerprint before the refusals (setup; the "good" picture)

```sh
capdesk run start --workflow status --dispatch role-load --harness uat-shell --book ../book; echo "exit $?"
capdesk run status 0001-status --book ../book; echo "exit $?"
grep '^"harness":' ../book/runs/0001-status/manifest.yaml
bookcheck ../book
fp ../book > before.txt; cat before.txt
```

Expected:

```
run: 0001-status
dispatch mode: role-load
exit 0
run: 0001-status
status: open
verified artifact: no
exit 0
"harness": "uat-shell"
untracked: 0
commits: 2
files: 8, sha256: <16 hex digits>
head: <7 hex digits>
```

What to judge: a well-formed `--harness` still opens the run and is recorded exactly as given. This is your control for U3.

### U3 `run start --harness` with a lone surrogate: one refusal, nothing written (criterion 5; NFR-10, NFR-14)

The first line shows why the helper is needed: the shell's bytes for U+D800 reach Node as three `�` characters, which are well-formed. Then three refusals follow: JSON in the book, text in the book with a low surrogate, and JSON in a folder that is not a book.

```sh
node -e 'const h = process.argv[1]; console.log(JSON.stringify(h), "well-formed:", h.isWellFormed())' "$(printf 'agent\355\240\200x')"
capx run start --workflow status --dispatch role-load --harness 'agent<D800>x' --json --book ../book; echo "exit $?"
capx run start --workflow status --dispatch role-load --harness '<DC00>agent' --book ../book; echo "exit $?"
mkdir -p notabook
capx run start --workflow status --dispatch role-load --harness 'agent<D800>x' --json --book notabook; echo "exit $?"
ls -A notabook | wc -l
ls ../book/runs
fp ../book | diff before.txt - && echo "book unchanged"
bookcheck ../book
```

Expected:

```
"agent���x" well-formed: true
{"as_of":"<today>","command":"run start","data":{},"errors":[{"code":"FLAG_VALUE_INVALID","field":"harness","message":"--harness must be well-formed Unicode text"}],"ok":false,"warnings":[]}
exit 2
capdesk: FLAG_VALUE_INVALID: --harness must be well-formed Unicode text (field: harness)
exit 2
{"as_of":"<today>","command":"run start","data":{},"errors":[{"code":"FLAG_VALUE_INVALID","field":"harness","message":"--harness must be well-formed Unicode text"}],"ok":false,"warnings":[]}
exit 2
0
0001-status
book unchanged
untracked: 0
commits: 2
```

What to judge:

- Each refusal is exactly one error, exit 2, on `field: harness`, with fixed text. Neither `agent` nor a broken character is echoed back.
- In `notabook` the answer is the same single error, not `NOT_A_BOOK`: the check reads only the command line, so it comes first. Nothing was created in `notabook`, which still has `0` entries.
- `runs/` still holds only `0001-status`, and the fingerprint is unchanged: no file, byte or commit moved.
- **Before CAP-145**, the UAT Planner ran the same `capx` line on 2026-12-14 at the base `8d00af88`, on its own scratch book (this is not a step for you). It answered exit 0, `"ok":true`, `"run":"0001-status"` and made a commit. Then `capdesk run status 0001-status` refused that run: `capdesk: FILE_MODIFIED: the run manifest is not valid YAML (file: runs/0001-status/manifest.yaml)`, exit 2. In `notabook` the base answered `NOT_A_BOOK`. That unreadable run is R-024-1, which this ticket retires.

### U4 `RUN_NOT_OPEN` and `RUN_NOT_FOUND` from the shared open-run check (criteria 1, 2 and 3; NFR-10, NFR-14)

The first two lines show the new code in the docs Codes table and in the code registry. Then `probe` calls the check on the open run (it passes), `run finish` closes the run (a real write, `commits: 3`), and `probe` calls the check again on the finished run with each field, as JSON and as text. The last two `probe` lines use an unknown id and a malformed one.

```sh
grep -c '^| `RUN_NOT_OPEN` *| error *| 2 ' "$U/src/docs/commands.md"
node -e 'import(process.argv[1] + "/dist/core/codes.js").then((m) => console.log(JSON.stringify(m.CODES.RUN_NOT_OPEN)))' "$U/src"
probe run 0001-status --book ../book; echo "exit $?"
capdesk run finish 0001-status --book ../book; echo "exit $?"
fp ../book > before.txt
probe run 0001-status --json --book ../book; echo "exit $?"
probe id 0001-status --json --book ../book; echo "exit $?"
probe run 0001-status --book ../book; echo "exit $?"
probe run 0002-status --json --book ../book; echo "exit $?"
probe id ../x --json --book ../book; echo "exit $?"
fp ../book | diff before.txt - && echo "book unchanged"
bookcheck ../book
```

Expected:

```
1
{"kind":"error","exit":2}
open run: 0001-status
exit 0
run: 0001-status
status: finished
exit 0
{"as_of":"<today>","command":"probe open","data":{"run":"0001-status"},"errors":[{"code":"RUN_NOT_OPEN","field":"run","hint":"start a new run with capdesk run start","message":"the run is not open"}],"ok":false,"warnings":[]}
exit 2
{"as_of":"<today>","command":"probe open","data":{"run":"0001-status"},"errors":[{"code":"RUN_NOT_OPEN","field":"id","hint":"start a new run with capdesk run start","message":"the run is not open"}],"ok":false,"warnings":[]}
exit 2
capdesk: RUN_NOT_OPEN: the run is not open (field: run)
  hint: start a new run with capdesk run start
exit 2
{"as_of":"<today>","command":"probe open","data":{"run":"0002-status"},"errors":[{"code":"RUN_NOT_FOUND","field":"run","hint":"list the runs with capdesk run status","message":"the book has no run with this id"}],"ok":false,"warnings":[]}
exit 2
{"as_of":"<today>","command":"probe open","data":{"run":"../x"},"errors":[{"code":"RUN_NOT_FOUND","field":"id","hint":"list the runs with capdesk run status","message":"the book has no run with this id"}],"ok":false,"warnings":[]}
exit 2
book unchanged
untracked: 0
commits: 3
```

What to judge:

- `RUN_NOT_OPEN` is registered with exit 2 and has its row in `docs/commands.md` (criterion 1). The row says that no command calls it yet.
- An open run passes. A finished run gives exactly one `RUN_NOT_OPEN`, exit 2, on the field the caller named (`run` or `id`). The id is only in `data.run`: the text form's two lines do not contain `0001-status` (NFR-14).
- An unknown id and the malformed `../x` give one `RUN_NOT_FOUND` on the caller's field, with the given id in `data.run` only. The malformed id is rejected by its form before any file is opened; the "0 file opens" count is test evidence (L5).
- None of the five refusals changed the book (`book unchanged`, `commits: 3`, the 3rd commit being your `run finish`).
- `"command":"probe open"` is the stand-in's name, not a capdesk command. In CAP-025 and CAP-026 the same answer comes from `run finish`, `run abandon` and `context --run`.

### U5 The book after every refusal: still healthy, and no run number used (clean-up check)

```sh
capdesk run status 0001-status --book ../book; echo "exit $?"
capdesk run start --workflow status --dispatch role-load --harness uat-shell-2 --book ../book; echo "exit $?"
capdesk doctor --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
run: 0001-status
status: finished
verified artifact: no
exit 0
run: 0002-status
dispatch mode: role-load
exit 0
no findings (4 ledger entries, 8 ledgered paths)
exit 0
untracked: 0
commits: 4
```

What to judge: the next run is `0002-status`, so the three refused `run start`s of U3 used no run number. `doctor` finds nothing, and every commit is one you made on purpose: init, two run starts and one run finish.

### On test evidence only (not re-run in this pack)

- **The writer self-check S24-1 (criterion 4).** No command line can make the core build a manifest its reader would refuse any more: U3 closes the one CLI path. So the self-check is shown by tests that call the writers directly:
  - `addToRun` with a `roles[]` entry that has an extra key, and with one whose `role` holds U+D800. Each gives exactly 1 `INTERNAL_ERROR`, `the core built a run manifest that its own reader would refuse`, with no file, line, field, data or hint. The manifest bytes, the ledger, `HEAD` and the `runs/0001-status/` listing are unchanged, and no `.capdesk/lock` is left. `run status 0001-status --json` then exits 0. Through `run()` the same refusal is exit 1 with no `stack:` line (engineer, `test/core/run/cap145-self-check.test.ts`, 2 cases).
  - 14 more bad entries over all 4 lists (`roles`, `artifacts`, `proposals`, `verdicts`), plus the same refusal from `startRun` and `finishRun`. In each case the self-check runs before the size check, the lock is released and the book is byte-identical (QE, `test/core/run/cap145-qe.test.ts`). 37 of its 38 cases were red at the base.
- **Criterion 2, the "0 file opens" count:** 13 malformed ids (including `../x`, `0001-other`, `1-status`) give `RUN_NOT_FOUND` with 0 `node:fs` calls recorded by a seam (engineer and QE).
- **Criterion 3, the cases U4 does not set up:** an abandoned run and a failed run give `RUN_NOT_OPEN`. A run whose manifest was replaced, with its ledger entry, by text that is not YAML gives one `FILE_MODIFIED` (`the run manifest is not valid YAML`) and no `RUN_NOT_OPEN`. Each needs a test helper to write a ledgered manifest, which you cannot do by hand without making the book out of band.
- **Criterion 6, no regression:** CAP-024's run tests pass unedited. That includes the heavy `test/cli/run-heap.test.ts`, 2/2 under its 1536 MiB child (maxRSS 1467 MiB), in the Orchestrator's lock run (gate 0a1d9b77, QE a16c38e3).
- **Red at the base `8d00af88`:** the engineer's tests went 12 of 13 red and QE's 42 of 44. The passes are well-formed controls.

If you want to see these tests pass yourself, this optional step runs the six CAP-145 files one at a time on one core. The UAT Planner ran exactly these on 2026-12-14 at the candidate: 2, 38, 8, 3, 6 and 18 passed. Run it in `$U/src` after U1. Do not run the full suite or `run-heap.test.ts` here: they need the suite lock, and the integration batch runs them.

```sh
cd "$U/src"
taskset -c 0 timeout 300 npx vitest run test/core/run/cap145-self-check.test.ts --coverage.enabled=false --maxWorkers=1
taskset -c 0 timeout 300 npx vitest run test/core/run/cap145-qe.test.ts --coverage.enabled=false --maxWorkers=1
taskset -c 0 timeout 300 npx vitest run test/core/run/cap145-open-run.test.ts --coverage.enabled=false --maxWorkers=1
taskset -c 0 timeout 300 npx vitest run test/cli/cap145-harness.test.ts --coverage.enabled=false --maxWorkers=1
taskset -c 0 timeout 300 npx vitest run test/cli/cap145-qe.test.ts --coverage.enabled=false --maxWorkers=1
taskset -c 0 timeout 300 npx vitest run test/core/codes.test.ts --coverage.enabled=false --maxWorkers=1
```

On macOS there is no `taskset`; leave it out.

## Criteria coverage

- Shown by a scenario:
  - 1: U4, the registry entry and the docs row.
  - 2: U4, `RUN_NOT_FOUND` on field `run` and on field `id`, and for the malformed `../x`.
  - 3: U4, a finished run gives `RUN_NOT_OPEN` on both fields, with the id kept out of the message; an open run passes.
  - 5: U3, in a book and in a folder that is not a book, as JSON and as text, with a high and a low lone surrogate.
  - NFR-10: every refusal leaves the book byte-identical (`fp` in U3 and U4, `bookcheck` throughout, the run number in U5).
  - NFR-14: no input text appears in any message (U3, U4).
- On engineer, QE and Security evidence only:
  - 1: the count pin rising by 1 (E-1).
  - 2: the 0-file-opens seam.
  - 3: the abandoned, failed and damaged-manifest cases.
  - 4: S24-1, in full.
  - 6: the CAP-024 run tests unedited, `run-heap` and NFR-15.
- QE checked criteria 1 to 6 (64191f12). Security/NFR covered ASVS L1, S24-1, NFR-10, NFR-14 and NFR-15 (df462ad2).

## Known limitations and out of scope (read before you answer)

None of these is a CAP-145 fail.

- **L1. SN145-1 (LOW, accepted by the Orchestrator under your low-item delegation ecadf64c, note a9143bca; risk owner: you).** By ADR-0030 decision 15, S24-1 is the reader's schema plus a check that every string is well-formed. It is not a full write-then-re-read. So the writer could still produce text that the reader refuses only if the YAML library's own write and read disagree on a value that passes both checks. QE pushed 52 tricky strings through (control characters, `null`, `---`, a BOM, astral text, a 5000-character string). All came back identical, but that probe is not exhaustive. Reach: none known. If it happened, one run could not be read, and after CAP-025 that would block `run start` until that run's commit is reset. Condition: re-run the round-trip probe on any change of the `yaml` package version. You may overrule the acceptance.
- **L2. SN145-2 (LOW, carried as R-024-3, unchanged; owner: Tech Lead, NFR-15).** The heavy test's largest child has not had its heap headroom measured. It passed 2/2 at a 1536 MiB heap limit with maxRSS 1467 MiB, but RSS is not heap. Security measured the self-check itself on a 14 MB manifest at 159 ms with no measurable extra RSS, so this change does not move that peak. No action on CAP-145. An exit 134 or a timeout kill in that test is an Architect stop.
- **L3. SN145-3 (LOW, advisory to the next tickets; owner: the Tech Lead of each caller).** The open-run check takes no lock of its own. A writing caller (CAP-025, CAP-033, CAP-050) must call it inside its locked write, or a parallel process could finish the run between the check and the write. Those tickets' plans must say so. Nothing changes in CAP-145.
- **L4. No command calls the open-run check yet (QE G1).** U4 reaches it through a stand-in command plugged into capdesk's real `run()`. The real command forms (`run finish`, `run abandon`, `context --run`, `artifact submit --run`, dry runs) are tested and accepted in CAP-025, CAP-026, CAP-033 and CAP-050.
- **L5. Test evidence only:** S24-1 (criterion 4), the 0-file-opens seam (criterion 2), the abandoned, failed and damaged-manifest cases (criterion 3), and `run-heap` (criterion 6). See "On test evidence only". The S24-1 message does not say which rule failed. That is deliberate (decision 15, NFR-14). It means a core bug that trips it has to be reproduced to be found. Security accepted this without a finding.
- **L6. U3's lone surrogate goes in through `run()`, not the shell.** A POSIX command line cannot carry one: its bytes arrive as `�` (U3, first line), which is well-formed and is stored as given. The check protects every caller that hands capdesk a JS string. The engineer's and QE's tests take the same route (QE claim 7f421c75).
- **L7. QE gaps, not defects:**
  - G3: the key half of the string walk cannot be reached, because the schema admits only fixed ASCII keys. It is defence in depth.
  - G4: a bad `--harness` together with another bad flag in one command is not pinned by the ticket and is not tested.
  - G5: in a test, `finishRun`'s self-check is reached only through an injected clock.
- **L8. No full-suite run at `b32e5a69` yet (QE G6, `UNKNOWN - verify`).** The gate at `3edf5351` passed (9097/9097, N=0). With QE's two files it should count 345 files and 9141 tests, N=0. The integration batch gate measures it, after your answer. Hosted CI has not run.
- **L9. One existing test is edited (E-1), and you sign it separately.** `test/core/codes.test.ts`: a `CAP145 = ["RUN_NOT_OPEN"]` list, the test title extended with "and the RUN_NOT_OPEN code", the registry count pin `79` to `80`, and `...CAP145` added to the expected list. That is exactly the Tech Lead's declared E-1 (QE checked the hunks against plan 88201b95). It passes 18/18 at the candidate. When CAP-026 is re-planned, its own E-1 becomes 80 to 81.
- **L10. Merge order.** S24-1 binds this ticket, so CAP-145 merges before CAP-025 and CAP-026. The Orchestrator enforces this at dispatch.
- **L11. Out of scope:**
  - `RUN_OPEN`, `outcome_reasons`, `--reason` and S24-2 (`run finish` refusing a run that is not open) belong to CAP-025.
  - `context --run` and packs belong to CAP-026.
  - A new error code for S24-1, and a write-then-re-read self-check, were rejected by ADR-0030 decision 15.
  - A length limit on `--harness` was dropped by the Tech Lead.
- **L12. Compliance:** no new data, recipient, network call or telemetry. The change adds a check and a code. Security found no compliance hand-off (`compliance_regime: []`).
- **L13. Rehearsed in dash and bash on Linux only. Not rehearsed, `UNKNOWN - verify`:** zsh (the blocks have no `#` comments, and every `<D800>` is inside quotes, so zsh does not treat it as a glob) and macOS (leave `taskset` out of the optional step). U3's first line prints three `�` characters; a terminal without UTF-8 may show other symbols there, and that is fine.

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator takes CAP-145 to an integration batch only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **E-1 signed:** you write "CAP-145 E-1" **on a separate line**, apart from your answer. That signs the one edited existing test, `test/core/codes.test.ts` (79 to 80; L9). Without that line, CAP-145 does not merge, even if you accept.
3. **The QE files ride with the ticket:** the batch merges `grugops/qe-CAP-145` (`b32e5a69`), so `test/core/run/cap145-qe.test.ts` and `test/cli/cap145-qe.test.ts` merge with the product commit.
4. **Batch gate:** the full suite with coverage runs twice in the integration batch, green both times, with 0 skipped and all six CAP-145 test files inside it. The expected count is +2 files and +44 tests over gate 0a1d9b77 (L8). `run-heap.test.ts` runs in the heavy group.
5. **Merge order:** CAP-145 merges before CAP-025 and CAP-026 (L10).
6. **Overlap:** a trial merge (`git merge-tree`) of `b32e5a69` is clean with local main `f77493e4` and with `grugops/integration-batch-47` (`eb430dec`) (UAT Planner, 2026-12-14). The Tech Lead found textual overlap only, with CAP-023 (`src/cli/commands.ts`, separate hunks; `docs/commands.md`), CAP-086 and CAP-128 (docs). Whichever merges second merges forward and re-checks.
7. **Hosted CI** is green on the pushed main before CAP-145 moves to Done. Then the two CAP-145 branches are deleted (your standing rule).

## Exit criteria

- U1 to U5 each pass, or you accept a named difference in your notes.
- You have read L1 to L13 and the before-merge list.
- Your answer is recorded with your name, the date and your shell, and "CAP-145 E-1" is signed on its own line or explicitly withheld.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions above. On "hold", CAP-145 stays In UAT, and the step you name goes back to the role that owns it.

## Rollback

- UAT: everything runs in `~/capdesk-uat-145`, outside the repository and outside any real book. To undo all of it, run `rm -rf ~/capdesk-uat-145`. No branch, ticket, board or real book is touched.
- If you hold, the candidate stays unmerged on its branches, CAP-145 stays In UAT, and the Orchestrator routes a fix round. Nothing needs reverting.
- After a merge, a rollback is a revert of the CAP-145 merge commit. `run start` would again accept a lone-surrogate `--harness` from `run()` callers, `RUN_NOT_OPEN` would leave the registry, and the writers would lose their self-check (R-024-1 reopens). The revert takes the E-1 edit and the CAP-145 test files with it, so `codes.test.ts` goes back to 79 in the same step. CAP-025 and CAP-026 build on this ticket, so once either has merged, a revert of CAP-145 alone is not possible. The change writes no new kind of data to a book, so no book needs repair.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 setup built and `init` gave `commits: 1`
- [ ] U2 a normal `run start` opened `0001-status` with `"harness": "uat-shell"` (`commits: 2`)
- [ ] U3 the lone-surrogate `--harness`: one `FLAG_VALUE_INVALID` on `field: harness`, exit 2, in the book (JSON and text) and in `notabook` (no `NOT_A_BOOK`); `book unchanged`, `commits: 2`
- [ ] U4 `RUN_NOT_OPEN` is in the registry (exit 2) and in the docs; the finished run gives one `RUN_NOT_OPEN` on `run` and on `id`, the id only in `data`; unknown and malformed ids give one `RUN_NOT_FOUND`; `book unchanged`
- [ ] U5 the next run is `0002-status`, doctor is clean, `commits: 4`
- [ ] Limitations L1 to L13 read and accepted, including SN145-1 (LOW, accepted under your delegation), SN145-2 (R-024-3 carried) and SN145-3 (advisory to CAP-025, CAP-033 and CAP-050)
- [ ] Before-merge conditions understood: "CAP-145 E-1" on its own line, QE files ride along, batch gate twice, merge before CAP-025 and CAP-026, hosted CI

Acceptance question:

"Olger, do you accept CAP-145 (run start --harness refuses text that is not well-formed; RUN_NOT_OPEN and the shared open-run check; the run-manifest writer self-check S24-1, which retires R-024-1) at candidate b32e5a69c2a2bd5f94f054e0ca6d924ebe7e4677 on grugops/qe-CAP-145 (product head 3edf5351ee720baf0dda820833aabc023b41e266 on grugops/ticket-to-pr-CAP-145)? This is on the evidence of scenarios U1 to U5 and of S24-1 and the other cases on test evidence, with limitations L1 to L13: SN145-1 LOW accepted under your delegation, SN145-2 carried as R-024-3, SN145-3 advisory, and no gate run at b32e5a69 yet. Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell. Separately, on its own line, sign "CAP-145 E-1" for the codes.test.ts edit (79 to 80), or say that you withhold it."

| Field | Value |
|---|---|
| Answer | accept (verbatim: "CAP-145 accept, CAP-145 E-1 – Olger") |
| E-1 | signed (same message, as its own clause) |
| Name | Olger Oeselg |
| Date | 2026-12-14 |
| Shell | not stated |
| Notes | Recorded by the Orchestrator from chat. Joins integration batch 48 (after batch 47 lands), with CAP-023 and CAP-146; merges before CAP-025 and CAP-026. |
