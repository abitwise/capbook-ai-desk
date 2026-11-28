---
id: 20261128T173341Z-architect-design-decision-0b81c0a0
kind: decision
by: architect-design
at: 2026-11-28T17:33:41.936Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - CAP-020
  - ADR-0007
  - ADR-0026
  - ADR-0018
  - NFR-01
  - NFR-10
supersedes: 
seal: sha256:71927599756b2170a7d01fab8be40a405528ce880bd1ab5f58f505a305bbe968
---

Architect/Design, gf-arch17: acceptance criteria for BA/PM to add (ADR-0007 Output, "The error list is capped at 200"). The Architect edits no ticket.

CAP-017, new criterion:
Given an import file for account A whose lines 2 to 251 are 250 position rows, each with an ISIN that is not in the master,
when `capdesk positions import <file> --account A --dry-run --json` runs,
then:
- it exits 2;
- `errors[]` holds exactly 200 `ROW_UNMAPPED` errors, for lines 2 to 201 in line order, each with `file`;
- `data.errors_total` is 250;
- `data.unmapped[]` holds exactly 200 entries, for lines 2 to 201 in the same order;
- `data.retry_command` is present;
- every book file hash and the ledger are unchanged;
- a second run gives byte-identical stdout.
And when the same command runs without `--json`, then the text output lists the same 200 errors, followed by one line saying that 200 of 250 errors are shown.
And given a file with exactly 200 such rows, then `errors[]` holds 200 errors, `data.errors_total` is 200, and no such line is printed.
And given the criterion 7 file (3 failing rows), then `data.errors_total` is 3.

CAP-017, existing gf-arch15 worst-case cases (ADR-0026 Consequences): the 1 MiB wide-header and count-mismatch files must also give exactly 200 errors, with `data.errors_total` equal to the full count, in --json and in text mode.

CAP-020 (positions add), the same rule, new criterion:
Given a batch file with 201 entries, each a buy with `quantity: "1,5"`,
when `capdesk positions add <file> --dry-run --json` runs,
then:
- it exits 2;
- `errors[]` holds exactly 200 `DECIMAL_INVALID` errors, for `entries[0].quantity` to `entries[199].quantity` in index order;
- `data.errors_total` is 201;
- the book is unchanged.
And given a batch with 1 failing entry, then `data.errors_total` is 1.

No other ticket gets the rule now. CAP-010 and CAP-011 are named as an open question in the decision note.
