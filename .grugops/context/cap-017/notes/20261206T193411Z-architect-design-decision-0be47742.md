---
id: 20261206T193411Z-architect-design-decision-0be47742
kind: decision
by: architect-design
at: 2026-12-06T19:34:11.614Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - FR-02
  - NFR-01
  - NFR-10
  - ADR-0007
  - ADR-0014
  - ASVS-V1.2.5
  - 182f3d4427390438c2d0d2224673db3ac164557f
  - 20261206T115325Z-qe-e2e-observation-1c71e88b
  - 20261206T192559Z-orchestrator-decision-e38bebcc
  - 20261206T121556Z-security-nfr-decision-d3275519
  - 20261206T121602Z-security-nfr-observation-c1743028
  - 20261206T101624Z-tech-lead-decision-f5ca42ca
supersedes: 
seal: sha256:808f51a4e63b99d68e5fdd54006a4599109637cb892489c6b1f6d6f3167045e0
---

Architect/Design, subtask cap-017-arch2, 2026-12-06. Rulings on QE gaps G-1 and G-2 (note 20261206T115325Z-qe-e2e-observation-1c71e88b) for the CAP-017 candidate 182f3d4. These are for one engineer fix round.

Basis:
- the owner's decision to fix G-1 (Orchestrator note 20261206T192559Z-orchestrator-decision-e38bebcc);
- Security/NFR notes d3275519 (section 5, the G-1 probes and the forward condition) and c1743028;
- Tech Lead plan f5ca42ca;
- code read at 182f3d4 with git show: src/core/positions/import.ts, src/core/model/shell.ts, src/cli/main.ts and src/core/instruments/master.ts;
- the kit charters kit/roles/desk-lead.md section 5 and kit/roles/bookkeeper.md;
- two probes with the candidate binary /tmp/capdesk-cap017/dist on a scratch book under the scratchpad (Node v26.12.1, Linux, /bin/sh = dash). The worktree was only read.

The ADR edits are marked "(cap-017-arch2)" in ADR-0007 (Status, the Output quoting rule, Refused import, Alternatives, Consequences and Rollback) and in ADR-0014 (Status, steps 1, 2 and 4, Alternatives, Consequences and Rollback).

## G-1: the argument form of the exact commands. RULED in ADR-0007 Output, under the gf-arch18 quoting bullet
Why it failed: quoting already makes the shell pass the right arguments. The fault is in the parse. node:util parseArgs takes a separate argument that starts with `-` as an option, so it is never read as the value after `--account` or as the file.

The form. Each exact command is built this way, then quoted by the unchanged gf-arch18 rule (joinCommand):
1. Every option that takes a value is one argument, `--<flag>=<value>`. The rule holds for every valued option, so no flag needs its own decision.
2. A file argument that starts with `-` gets `./` in front of it. Every other file argument is written as given.
3. No `--` end-of-options marker.
4. The argument order is unchanged.

Why `./` and not QE's `--`: callers add flags to the end of a returned command. Examples are `--json` and `--book` (E12), and in the kit `--run`, `--expect-head` and `--approval-file` (Desk Lead charter section 5: "Change only this: remove --dry-run; add ..."). After a `--`, parseArgs reads each of those as a file argument. My first probe showed this: `--book` and `--json` added after `-- <file>` became positionals.

Security/NFR's forward condition named `--flag=value` and `--`. This ruling keeps `--flag=value` and puts `./` where `--` was. Security/NFR's delta check is asked to confirm this (hand-off note).

Measured at 182f3d4, with the commands written in this form, run through /bin/sh, and `--book <scratch>` and `--json` added to the end of each:
- 14 cases ran the same import as the original call (the same codes, fields and reasons, with the file shown as `./<name>` where it was prefixed);
- the account cases were `-A`, `--dry-run`, `-`, `A=B` and `A 1`;
- the file cases were `-f.csv`, `--book=x`, `--help`, `--version`, `--`, `--json`, `--expect-head=none`, `-` and `--approval=x`;
- `-` is not read as stdin;
- `--map=isin:…=<instrument-id>` was read as `--map`, so it gives `FLAG_UNKNOWN map` until CAP-018, as before;
- a `--run R1` added at the end was read as a flag (`FLAG_UNKNOWN run`), not as a positional.

Binds now, for every exact command:
- At this date the only exact commands are CAP-017's. `joinCommand` is used only in import.ts, at 182f3d4 and on the CAP-022 branch 641a23b.
- `add_command` already fits the form. It has no option value, and its fixed path does not start with `-`. Its bytes do not change.
- Later exact commands are built to this form when their tickets are built, with no new ruling: CAP-020 (the positions add refusal), CAP-018 (`--map` saves) and CAP-050 (a run's dry runs). This meets Security/NFR's forward condition.
- A later command that needs an argument that is not a file and can start with `-` amends ADR-0007 first, because `./` does not apply there. Security/NFR then re-rates it.

## What the engineer builds for G-1 (src/core/positions/import.ts only)
- `importArgs(input)` returns these arguments, in this order:
  - `capdesk`, `positions`, `import`;
  - F, where F is `./` + `input.given` when `input.given` starts with `-`, and `input.given` otherwise;
  - `--account=` + `input.account`;
  - `--source=` + `input.source`, only when `--source` was given;
  - `--as-of=` + `input.asOf`.
- `retry_command` is `joinCommand([...importArgs(input), "--dry-run"])`. The JSON value is, for example, `capdesk positions import account-a.csv '--account=DEMO-A-0001' '--as-of=2026-11-27' --dry-run`.
- `map_command` is `joinCommand([...importArgs(input), "--map=" + kind + ":" + value + "=<instrument-id>", "--dry-run"])`. That gives one argument, `'--map=isin:ZZ0DEMO00017=<instrument-id>'`, in place of the two arguments `--map 'isin:…'`.
- Keep these as they are: `add_command`, shell.ts (`quoteArg` and the bare set), the text-mode `  retry: ` and `  map: ` lines (still value-escaped), and `errors[].file` (the argument as given in this call).
- docs/commands.md: the `retry_command` line in `### positions import` gets the new form, and a sentence on the `./` prefix.
- Tests: these are CAP-017's new test files on the branch, not test files on main, so no owner sign-off applies. The stderr-lines O-10 row uses fixed data and does not change.
  - Update every assertion of `retry_command` and `map_command` strings. Criterion 23 is one: its `'A 1'` account becomes `'--account=A 1'`, and the `--map` value becomes one quoted `--map=` argument. The NUL-printing `capdesk` function still receives the arguments one for one.
  - Add the G-1 round-trip cases through `/bin/sh` with `--book` and `--json` added to the end: an account `-A`, an account `--dry-run`, and the files `-f.csv` and `--`. Each command runs the same import again (the same codes and `reason` values), and the book is byte-identical.
  - Add one `./` case: the second round's `retry_command` equals the first round's, so the prefix is not added twice.

## G-2: a repeated master id. RULED in ADR-0014 step 2 (A unique id) and ADR-0007 (A repeated master id)
At 182f3d4 an unledgered master edit can add a second entry with an existing id, here EQ-WORLD-A in USD with its own isin and symbol. Each of these rows then exits 0 with only `OUT_OF_BAND_PENDING`:
- an `instrument` cell `EQ-WORLD-A` maps to the first entry (EUR);
- the second entry's isin maps to `EQ-WORLD-A` with USD;
- the second entry's symbol maps to `EQ-WORLD-A` with USD.
The cause is `resolveRows`: `const [one] = found.instrument`, and no check that the decided entry's id is unique. The stored row keeps only the id. So even a row decided by ISIN gets an id that names two entries, which is a silent pick for any later reader.

Ruling, like AMBIGUOUS_ISIN (a row-level refusal, dry run only):
- A row never maps to an instrument I whose `id` another master entry also holds.
- Such a row is `ROW_UNMAPPED`, with the new `reason` value `AMBIGUOUS_ID`. That is a new `reason` value, not a new code. The codes registry, codes.test.ts and the owner-signed O items do not change.
- It is decided in step 2, after an identifier decides I and before the agreement step 3. One reason per row.
- It covers an `instrument` cell with 2 or more candidates (nothing else is tried), and an isin, a symbol or a later CAP-018 mapping that decides an entry with a repeated id.
- A symbol whose 2 or more candidates share one repeated id stays `AMBIGUOUS_SYMBOL`, because the candidate count comes first. It is still a refusal.

I did not accept G-2 as a residual. FR-02 is on the plan's floor, the dry run is what the owner reads before approving, and the fix is one count.

I did not refuse the whole master in `readMaster`. That reader is shared by instruments set, the policy check, prices set and, through `readInstruments`, compute on the CAP-022 branch, so the change is not CAP-017's to make.

## What the engineer builds for G-2 (src/core/positions/import.ts, docs/commands.md, tests)
- `Reason` gains `"AMBIGUOUS_ID"`.
- In `resolveRows`:
  - an `instrument` cell with `found.instrument.length > 1` returns `{ok: false, reason: "AMBIGUOUS_ID"}` before anything else is tried;
  - after an isin or symbol decides an entry, if `master.id(decided.id).length > 1`, it returns `AMBIGUOUS_ID` before the agreement loop.
- `mapKind` returns `null` for `AMBIGUOUS_ID`. So `map_command` is `null` when the row carries an `instrument` cell, or when the reason is `IDENTIFIERS_DISAGREE` or `AMBIGUOUS_ID`.
- `hintFor` returns this fixed hint for `AMBIGUOUS_ID`, checked before the `instrument`-cell hint: `the instrument master holds more than one entry with the id this row maps to; restore the instrument master from git and run the retry command`.
- `add_command` and `instrument_draft` are built as for any row.
- docs/commands.md lists five `reason` values, adds `AMBIGUOUS_ID` to the `null` condition, and adds the hint row.
- Tests (ADR-0014 Consequences, cap-017-arch2):
  - core and CLI dry-run cases for the cell, the isin and the symbol, each giving `AMBIGUOUS_ID`, `map_command: null`, the new hint, `OUT_OF_BAND_PENDING` and an unchanged book;
  - a row on a unique id in the same book still maps;
  - the apply on that book is refused by the scan before the row check.

## NFR impact and owners
No new NFR, and the owners do not change.
- FR-02 and invariant 6 are kept: there is no silent pick on a repeated id.
- NFR-10 does not change: `AMBIGUOUS_ID` is a refusal that writes nothing.
- NFR-01: the form is one deterministic function of argv.
- Security/NFR L5 (ASVS V1.2.5): the quoting rule does not change.
- The CAP-017 engineer holds the NFR-01 and NFR-10 evidence at the gate. Security/NFR holds V1.2.5 at the delta check.

## Migration
None. No book file holds an exact command, a refused import writes nothing, and CAP-017 is unmerged.

## Open, not ruled here
Whether the other master readers (prices set, the policy check, and compute through `readInstruments`) also pick the first entry for a repeated id over an unledgered master is UNKNOWN - verify. It needs a later Architect pass.
