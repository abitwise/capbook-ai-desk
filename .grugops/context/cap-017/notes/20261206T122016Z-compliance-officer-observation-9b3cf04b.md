---
id: 20261206T122016Z-compliance-officer-observation-9b3cf04b
kind: observation
by: compliance-officer
at: 2026-12-06T12:20:16.328Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - NFR-08
  - NFR-03
  - NFR-10
  - NFR-14
  - ADR-0006
  - ADR-0014
  - 182f3d4427390438c2d0d2224673db3ac164557f
  - 20261206T121556Z-security-nfr-decision-d3275519
  - 20261206T121602Z-security-nfr-observation-c1743028
  - 20261129T113703Z-compliance-officer-decision-0c8593ba
  - 20261204T123323Z-compliance-officer-observation-604faa4b
supersedes: 
seal: sha256:647236bffd68acd382ee81685df3ee9d63b1251be6da3fa64ad75d5eb0cd2966
---

Compliance Officer check of CAP-017 (`positions import`), subtask cap-017-compliance, 2026-12-06. Candidate 182f3d4427390438c2d0d2224673db3ac164557f (branch grugops/ticket-to-pr-CAP-017, diff 43bc461..182f3d4). I read the code in a new detached worktree of the SHA, with git grep and sed only, and removed it afterwards. I ran no suite and no probe of my own. The behavioural evidence is QE's (1d396c11, 1a6721c7) and Security/NFR's (d3275519, c1743028). I did not edit the board, the ticket, the branch or the queue, and I committed nothing. This is not legal advice.

Inputs: the ticket; Security/NFR d3275519 and c1743028; QE 1a6721c7 and 1c71e88b; Tech Lead plan f5ca42ca; Compliance precedents 0c8593ba (cap-015) and 604faa4b (cap-021); Orchestrator routing 3ee4e62d (cap-015); CAP-068, CAP-069, CAP-029 and CAP-050 tickets; ADR-0008. Config: mode lean, compliance_regime [], context.audit_retention git.

## Result: PASS_WITH_RISKS, ADVISORY. Nothing is BLOCKED.
- compliance_regime is empty and mode is lean. No regime requires any control, so every regime item (lawful basis, DPIA, retention policy, the SOC 2 / ISO 27001 / PCI control map) is ADVISORY.
- The binding obligations come from the product: design section 11 (Privacy), NFR-08, NFR-03, NFR-10, NFR-14, the CAP-015 Compliance conditions (C1-C5, owner-accepted in 3ee4e62d) and the AGENTS.md "synthetic data only" invariant. CAP-017 meets each one. The evidence is below.
- No required control is missing. Gaps are in the companion observation note. All are LOW or advisory and already have an owner, except one new forward condition.

## Classification
- CONFIDENTIAL personal financial data of the owner. This is the same class as the CAP-015 position versions (0c8593ba).
- New with CAP-017: `imports/<id16>.csv`, a second plaintext copy of one account's holdings (quantity, cost_basis, currency, cash amount). It is stored byte for byte and not escaped. It is immutable (writer.ts:106 IMMUTABLE `^imports\/[0-9a-f]{16}\.[^/]+$`) and committed to the book's git history under autocommit.
- The account cell is a direct financial identifier and may be a real account number. Account ids accept any non-empty string (FEAT-003, ADR-0006 gf-arch25). It is stored in plaintext in the raw file and in the version.
- The raw file holds more than the version holds in one respect: the `isin` and `symbol` cells as written. The version stores only the resolved master id. A non-deciding `isin` or `symbol` cell that matches nothing in the master still lets the row map (import.ts resolveRows: `elsewhere` needs one or more candidates). So such a cell can carry free text into `imports/`. Its reach is bounded by the 1 MiB read.
- What the raw file cannot hold, verified in code:
  - Columns outside the 9-name allow-list (rows.ts:28-38). Any other column is COLUMN_UNKNOWN, exit 2, nothing written. So a full broker export with names, addresses or IBAN columns is refused and cannot be stored.
  - Rows for any account other than `--account` (rows.ts:163-170, ROW_ACCOUNT_MISMATCH).
  - A cash row with identifier or position cells (rows.ts `unused`).
- No payment-card data, credential or special-category data by design. The code cannot stop an owner from typing any string as an account id. That is unchanged from CAP-015.
- Output-only data:
  - The file argument as given, in `data.retry_command` and `map_command`, on a row-check refusal only.
  - The `--account` value in the CASH_NEGATIVE message (Security R-017-1).
  - The passing dry run's rows and diff for the scoped account.

## Data flow, as the code does it at 182f3d4
- Enters: one bounded read of the file argument (readInputFile, at most 1048576 bytes, non-regular files refused), plus argv `--account`, `--source`, `--as-of`. In the agent flow the file is one an agent or the owner names.
- Processed: in memory only, in this order: CSV, header, rows, master lookup, resolution, scoped build. The master is dropped before the head read (F-074-1, Security section 3).
- Stored, on an approved apply only:
  - `positions/<NNNN>-<id16>.yaml`;
  - `.capdesk/state.yaml`;
  - `imports/<id16>.csv`;
  - one hash-chained ledger entry with the owner's approval and the paths and sha256 values, but no holding values and no file name;
  - one git commit `capdesk: positions import` with the ledger-seq trailer.
  A dry run, a refusal and NO_CHANGE write nothing (NFR-10; QE and Security probes).
- Leaves: stdout/stderr to the caller. In the agent flow that output reaches the harness's model provider (C5, CAP-068). src/core/positions/import.ts imports only internal modules. There is no network call and no push.
- Deleted: never. There is no purge path (C1, owner-accepted, CAP-068 documents it).

## Controls in place, with evidence
- Data minimisation at the header: the 9-column allow-list and COLUMN_UNKNOWN (rows.ts:28-64; COLUMN_UNKNOWN exits 2 per the codes registry).
- One account per stored file: ROW_ACCOUNT_MISMATCH (rows.ts:163-170; criterion 10, QE PASS).
- All or nothing: exit 2 and 0 bytes changed on every refusal; the dry run writes nothing (criteria 2, 4, 11-22, 31-35; QE 1a6721c7; Security NFR-10 PASS, an aborted apply included).
- No free text in `origin` (CAP-015 C5): `source` comes only from `--source` and is checked against `[a-z0-9][a-z0-9-]{0,63}`; `format` is the literal `csv` (import.ts planImport). Criterion 26 test (test/cli/positions-import.test.ts:743-800) asserts that the name "Jane Doe ACC-1 statement" and the tmp path are absent from the stored version, `state.yaml` and the new ledger line. QE PASS.
- The stored path is content-addressed: `imports/` + 16 hex of sha256 + `.csv` (import.ts:482). No part of it comes from the file name, argv or a cell (Security section 4).
- Integrity and audit:
  - `origin.file` is the sha256 of the stored bytes;
  - the raw file is immutable (FILE_IMMUTABLE on different bytes);
  - one ledger entry carries the approval, with items `[{kind: positions, id}]` (criterion 3);
  - one commit;
  - NFR-03 chain unchanged.
- Access:
  - the apply is gated and needs the owner's approval plus `--expect-head` under the lock;
  - `--profile readonly` gives PROFILE_DENIED on the apply (QE);
  - the writer is the only path to disk (Security: no direct fs call added in src).
- Output hygiene (L3/L4): fixed messages, plus the two A2 kinds that Security confirmed; every control and escape-set byte escaped in both modes (Security P1, criteria 22 and 24).
- Synthetic data only: the new tests use accounts such as A, B, NO and `A\u{202e}B`. The golden uses examples/book (DEMO-A-0001, ZZ0DEMO… ISINs). A grep of the new test files for IBAN-shaped strings and 12- to 19-digit runs found nothing.
- Planned, not in code yet: CAP-029 scope says "The raw import file is not in the pack".

## Checklist (agent-factory/checklists/compliance-checklist.md)
- Data classified: CONFIDENTIAL, above.
- Lawful basis / consent: not applicable without a regime (ADVISORY). Whether data-protection law applies if the product is run for anyone but the owner is a legal question. It stays with the named human, Olger Oeselg (unchanged from 0c8593ba).
- Data flow mapped: above.
- Retention and deletion: permanent, no purge path. Accepted C1, documented by CAP-068. See the gaps note.
- Access controls: the gate, readonly profile and single writer are in place. File modes are the C4 gap (CAP-069).
- Audit logging: the ledger entry and commit on every apply. Dry runs and refusals are not logged by design, because they change nothing (NFR-10).
- DPIA-lite (advisory): single-user, local, the owner's own data. The sensitivity is high, because it includes account ids. Volume is one account per import, at most 1 MiB. The main risks are permanence and exposure on a push or to the model provider. Mitigations are the allow-list, the account scope, content addressing, no network, and the CAP-068 and CAP-069 items. No new high risk.
- Control-to-evidence map: no SOC 2 / ISO 27001 / PCI regime is set. The product-obligation map above stands in its place.
