---
id: 20261128T230138Z-architect-design-decision-73e13a53
kind: decision
by: architect-design
at: 2026-11-28T23:01:38.065Z
verified_by: 
confidence: high
refs:
  - CAP-010
  - CAP-015
  - FEAT-002
  - FEAT-003
  - ADR-0006
  - ADR-0007
  - ADR-0009
  - ADR-0012
  - ADR-0014
  - ADR-0021
  - ADR-0022
  - ADR-0026
  - memory-bank/50-decisions/ADR-0006-book-layout-m0.md
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - memory-bank/50-decisions/ADR-0009-instrument-master-writer.md
  - memory-bank/50-decisions/ADR-0012-owner-approval-records.md
  - memory-bank/50-decisions/ADR-0014-import-source-as-of-and-head-check.md
  - memory-bank/50-decisions/ADR-0021-compliance-before-owner-gates.md
  - memory-bank/50-decisions/ADR-0022-record-references-in-artifacts.md
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - 20261128T224848Z-system-analyst-observation-2557a825
  - 20261128T225127Z-system-analyst-observation-214a4f59
supersedes: 
seal: sha256:d5969804f41e83f5d3dad1625212b0f33cb9fb417c74bd4dce4e0d69875921a8
---

Architect/Design, subtask gf-arch22, 2026-11-28. These are rulings on the open questions of two System Analyst passes:
- CAP-010 (context cap-010, note 20261128T224848Z-system-analyst-observation-2557a825);
- CAP-015 (context cap-015, note 20261128T225127Z-system-analyst-observation-214a4f59).

ADRs were amended in place with dated gf-arch22 sections. No ticket, feature file, board row or code was edited. One new code: REF_AMBIGUOUS. No owner question: no ruling changes a design invariant or a design section 9 rule. Design 9.1 already makes a policy change an approved decision, and invariant 2 holds, because no stored version is rewritten or duplicated.

## Rulings

- SA-C10-1. POLICY_HEAD_NONE (exit 2, hint `policy set`, no file, line or field) for `policy show` and for `policy validate` with no `<file>`, with or without `--instruments`.
  - "No head" means `.capdesk/state.yaml` `policy: null`. Whether `policy.yaml` exists never decides it.
  - It is the read's first own check, after the scan and the config check.
  - The ADR-0026 row gains these commands. ADR-0026 gf-arch22 item 1.
- SA-C10-2. `NO_CHANGE` is one rule for `policy set`, `instruments set` and `positions import`, decided last in group 5:
  - Apply: warning, exit 0, nothing written (no file, no ledger entry, no git call). Group 6 does not run, so there is no VERDICT_REQUIRED inside a run. APPROVAL_REQUIRED, HEAD_MOVED and RUN_FLAG_REQUIRED still come first.
  - Dry run: the usual data plus the warning.
  - Dry run with `--run`: still a write in the order (lock, scan, `readonly` denied). No proposal and no ledger entry. `data.proposal` is null, and so is `data.mapping_proposal` for an import. REVISION_LIMIT is not reached.
  - policy compares the built version id with the head. instruments compares the merged bytes with the current file. The import compares rows as stored strings, plus `as_of`.
  - ADR-0026 gf-arch22 item 4. ADR-0021 rule 2 gains a bullet. ADR-0009 and ADR-0014 gain pointers.
- SA-C10-3. A policy equal to a stored non-head version is a head move.
  - The change set is `policy.yaml` (the stored bytes) and `state.yaml`: one ledger entry with the approval item {kind: policy, id}, and one commit. No second policy/ file, and the existing file is not rewritten.
  - There is one file per id. `<NNNN>` is the order of first storage. The head is read only from state.yaml.
  - Position versions cannot repeat, because each names its parent and the head only moves forward.
  - ADR-0006 gf-arch22 items 1 and 2.
  - ADR-0012 "Checking it": every entry that writes `policy.yaml` carries a `policy` item for its hash.
- SA-C10-4 = SA-Q67, one ruling for every version kind:
  - Readers take the head from state.yaml and read the version file through one function in src/core/book. They never read `policy.yaml` as a version; the scan alone checks it.
  - A candidate whose SHA-256 does not start with its name's id16 gives FILE_MODIFIED (reused, ADR-0004), exit 2, with `file` = its path.
  - A head or parent id with no intact matching file gives FILE_MISSING (reused). It carries no `file`, because the NNNN is unknown. `field` is `policy`, `positions` or `parent`, and the id goes in data.
  - state.yaml missing gives FILE_MISSING. state.yaml not a map of exactly `policy` and `positions`, each null or a full id, gives FILE_MODIFIED on `.capdesk/state.yaml`, with `field` = the bad key.
  - A broken head refuses the command, even a pack whose head section is not required.
  - `verify` keeps BLOCK_INPUT_MISSING for block refs.
  - Both codes are registered as error, exit 2. CAP-008 registers them, or CAP-010 or CAP-015 if either lands first.
  - ADR-0006 gf-arch22 item 4. ADR-0026 table and items 1 to 3.
- SA-Q61. Malformed and absent are split:
  - REF_MALFORMED (reused, ADR-0022) for a reference in no accepted form;
  - REF_NOT_FOUND (reused) for a well-formed reference with no stored version of the kind.

  `field` is `a` or `b` (`since` for `render changes --since`). No file and no line. The argument goes in data, never in the message. One error per failing reference, a first. ADR-0026 table and item 2.
- SA-Q62. New code REF_AMBIGUOUS, exit 2: an id16 matching intact files with two or more distinct full ids. The candidates' full ids go in data, sorted byCodeUnit, and the hint is "give the full id". The same bytes under two names are one version. Added to the ADR-0026 table. CAP-015 widens the CAP-006 registry and docs/commands.md with it, unless CAP-046 lands first.
- SA-Q63. Accepted forms, lower case only: `sha256:<64 hex>` and `<16 hex>`. Not accepted: NNNN, a bare 64-hex string, upper case, HEAD, the empty string, or `none`. `render changes --since` keeps its own `none`. ADR-0006 gf-arch22 item 3.
- SA-Q64. POSITIONS_HEAD_NONE for the no-argument `positions diff` when state.yaml `positions` is null. The ADR-0026 row gains the command. The two-argument form never gives it.
- SA-Q65 (BA/PM decides). Shape constraint only:
  - `from` is null exactly when there is no base, `to` is always present, and the success key set is unchanged.
  - Options (a) and (b) need no code. Option (c) needs a code that the Architect names first; POSITIONS_HEAD_NONE would be false.
  - ADR-0007 gf-arch22.
- SA-Q66. One argument is ARGUMENT_MISSING, decided in usage stage 2 from argv, before NOT_A_BOOK.
  - A command spec may declare a set of allowed positional counts; `positions diff` declares {0, 2}. The Tech Lead names the field.
  - Above the largest allowed count it stays ARGUMENT_UNEXPECTED.
  - The message is fixed text with numbers. docs/commands.md "Usage checks" item 2 widens. ADR-0007 gf-arch22.
- SA-Q68. The SA's data shape is ratified:
  - `from` is {id, parent, as_of} or null, and `to` is {id, parent, as_of};
  - `positions`, `cash` and `accounts` are each {added, removed, changed}, keyed by (account, instrument), (account, currency) and account;
  - `changed` is {key fields, from: row, to: row};
  - lists are sorted byCodeUnit;
  - no computed deltas.

  Equality is field by field on stored strings ("12.5" against "12.50" is a change), the same as the import's NO_CHANGE. Changes to `accounts[].as_of` are included.
  - Text form: one line per change, each starting with fixed literal text. Values go through the value escape, and the renderer writes the line breaks. An empty diff is one fixed line.
  - One pure diff function in src/core/positions serves `positions diff`, the CAP-017 dry run, the ADR-0021 rule 3 Compliance diff and the CAP-046 `changes` block.
  - ADR-0007 gf-arch22. The ADR-0007 gf-arch15 and gf-arch18 escaping rules are unchanged.

## Read order for `positions diff` (ADR-0026 gf-arch22 item 2)
- No-argument form: the head check, then the version read of the head, then the version read of the parent.
- Two-argument form: the reference check (REF_MALFORMED or REF_NOT_FOUND, a then b), then the read check:
  - FILE_MODIFIED for each candidate that is not intact, each file reported once;
  - then REF_NOT_FOUND (a full id that matches no intact candidate) or REF_AMBIGUOUS.

## For BA/PM and the System Analyst
The FEAT-002 rows marked "pending SA-C10-1/2/3/4" and the FEAT-003 rows marked "not ruled" or "code not named" can take these names, except SA-Q65. The SA-C10-2 dry-run row should read `data.proposal: null` rather than "no data.proposal". The CAP-010 scope phrase "reads the book's own ledgered policy.yaml" means the head version file. The ADR-0026 gf-arch22 Consequences list the per-ticket cases: CAP-008, 010, 011, 015, 017, 022, 026 to 030, and 046.

## Open, not decided here
- Whether a `positions add` batch can build a version equal to the head. CAP-020 states it (UNKNOWN - verify). If it can, the NO_CHANGE rule applies unchanged.
- If broker exports flip decimal formats, canonical decimal strings at write time would be a format change for BA/PM to raise before M7.
