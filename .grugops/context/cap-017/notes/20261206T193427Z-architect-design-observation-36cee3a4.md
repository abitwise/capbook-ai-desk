---
id: 20261206T193427Z-architect-design-observation-36cee3a4
kind: observation
by: architect-design
at: 2026-12-06T19:34:27.686Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - FR-02
  - ADR-0007
  - ADR-0014
  - ASVS-V1.2.5
  - 20261206T193411Z-architect-design-decision-0be47742
  - 20261206T115325Z-qe-e2e-observation-1c71e88b
  - 20261206T121556Z-security-nfr-decision-d3275519
  - 20261206T192559Z-orchestrator-decision-e38bebcc
supersedes: 
seal: sha256:f7f35457d2c3100107c5bdd933bcd2d31e3f868d92628a38a1ea5277a326b115
---

Architect/Design, subtask cap-017-arch2, 2026-12-06. Hand-offs after decision 20261206T193411Z-architect-design-decision-0be47742, which rules G-1 and G-2 in ADR-0007 and ADR-0014 (cap-017-arch2). This task edited no board, ticket or branch, and committed nothing.

## Needs-human
None. The owner chose to fix G-1. Recording its form is the Architect's call (Orchestrator note e38bebcc). G-2 adds a `reason` value to the output and can be undone. The Orchestrator may tell the owner one thing: the form uses `./` before a dash-leading file, not QE's `--`, because the kit adds flags to the end of a returned command.

## For the senior engineer (fix round on grugops/ticket-to-pr-CAP-017 from 182f3d4)
The exact behaviour is in the decision note, under "What the engineer builds" for G-1 and G-2. It touches src/core/positions/import.ts, docs/commands.md and CAP-017's new test files only.
- No main-branch test file changes, so no new owner sign-off is needed. The O-10 stderr-lines row uses fixed data.
- If the engineer finds that a test file present on main must change, that edit goes to the owner by name, as before.

## For BA/PM (criteria fold, with G-3)
- G-1, criterion 23 (the POSIX quoting case):
  - `retry_command` holds the account as `'--account=A 1'`;
  - `map_command` holds `'--map=symbol:…=<instrument-id>'` as one argument;
  - add the round-trip case: an account `-A` and a file `-f.csv`, each run through /bin/sh with `--book` and `--json` added to the end, run the same import again, and the book is byte-identical.
- Scope bullet `data.retry_command` (ticket line 32): built in the ADR-0007 (cap-017-arch2) argument form.
- G-2, a new criterion or a row in criterion 32's table: a dry run over a master that an out-of-band edit gave a repeated id. Three rows, by `instrument` cell, by `isin` and by `symbol`, each give `ROW_UNMAPPED`, `reason: AMBIGUOUS_ID`, `map_command: null`, the fixed hint and `OUT_OF_BAND_PENDING`, and the book is byte-identical. A row on a unique id still maps. The apply is refused by the scan. The scope's reason list (line 31) becomes five values.
- Byte budget: the ticket is 65066 bytes against 65536. The fold will likely need older history archived first, as cap-017-ba2 did.

## For Security/NFR (delta check on the new candidate)
- Please confirm the G-1 form against your forward condition (d3275519 section 5). It keeps `--flag=value` but uses `./` before a dash-leading file in place of `--`. Reason: a flag added after `--` is read as a file argument. The Desk Lead's apply steps add `--approval-file`, `--expect-head` and `--run` to the end, and agents add `--json` and `--book`.
- My probe: 14 dash-leading account and file cases round-trip through dash at 182f3d4 in this form (ADR-0007 cap-017-arch2, Measured). zsh is still UNKNOWN - verify.
- If you hold that `--` is required, that is a disagreement between roles, so it goes to the owner.
- G-2: `AMBIGUOUS_ID`'s hint is fixed text with no cell or book text (L3).

## For the Tech Lead
- No re-score is needed in my view. The change is two argument builders, one count, one `reason` value, a hint and the tests that follow, all in files the plan already touches.
- The F-074-1 line does not change. The resolution still runs on the local master before `planScoped`.

## Open, for a later Architect pass (not CAP-017)
Other readers of an unledgered master with a repeated id: prices set, the policy check, and compute through `readInstruments` on the CAP-022 branch. Whether each picks the first entry is UNKNOWN - verify. Reads warn `OUT_OF_BAND_PENDING`, and writes are refused by the scan.
