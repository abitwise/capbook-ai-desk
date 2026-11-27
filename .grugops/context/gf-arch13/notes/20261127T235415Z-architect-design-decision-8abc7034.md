---
id: 20261127T235415Z-architect-design-decision-8abc7034
kind: decision
by: architect-design
at: 2026-11-27T23:54:15.038Z
verified_by: 
confidence: medium
refs:
  - ADR-0005
  - ADR-0026
  - ADR-0007
  - CAP-041
  - CAP-024
  - CAP-048
  - CAP-017
  - CAP-012
  - CAP-022
  - CAP-030
  - CAP-046
  - FEAT-001
  - FEAT-003
  - FEAT-005
  - FEAT-008
  - EPIC-001
  - memory-bank/50-decisions/ADR-0005-adapter-output-location.md
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
supersedes: 
seal: sha256:a468cdcd641fbb74a3bfb763acd5238eda55f506f65fa1736d1b12e9214afb22
---

Architect/Design, gf-arch13: the refusal order. This answers System Analyst SA-Q47 and SA-Q48 (gf-analysis6, note 20261127T234343Z-system-analyst-observation-4be27ac0) and makes the ADR-0026 tidy. The ADRs were amended in place, marked "(gf-arch13)", with the old text struck through and kept. No new code here; the CSV codes are in the next note.

1. SA-Q47: adapter generate target refusal (ADR-0005 rule 2, ADR-0026 order, ADR-0007 status line)
- The ADR-0026 order is kept, with no exemption. `adapter generate` gets usage checks, then NOT_A_BOOK, then the profile check and the lock. It skips step 2a. Then the config check, then its target check as the first command check of step 3, before anything is written.
- A non-book target is NOT_A_BOOK. A book with a missing or invalid config is CONFIG_INVALID (or the field code).
- ADAPTER_TARGET_REFUSED is narrowed to: the target or any ancestor up to the filesystem root holds BOTH `.grugops/` and `.git` (a directory, or a file as in a worktree). `file` names that directory.
- Why the marker was narrowed. The grugops kit installs to ~/.grugops/. Measured on the development host on 2026-11-27: ~/.grugops/ exists and ~ has no .git. So the old ".grugops/ in any ancestor" rule would refuse every book under the home directory, the owner's own book included. Excluding HOME by name would need the core to read env (ADR-0002 rule 1). This repository has both markers at its root, and .grugops/ is tracked, so each worktree has both too.
- The AGENTS.md/CLAUDE.md ancestor warnings come from the same walk. They are reported whenever the walk runs (on success and with ADAPTER_TARGET_REFUSED), and never after an earlier refusal.
- Exact outcomes, each exit 2 with nothing written:
  - this repository as target (its root, or any non-book directory in it): NOT_A_BOOK;
  - a non-book directory elsewhere, or a missing one: NOT_A_BOOK;
  - a book whose config is missing: CONFIG_INVALID, file .capdesk/config.yaml, no field;
  - a book with a valid config under a directory holding .grugops/ and .git: ADAPTER_TARGET_REFUSED, plus any ancestor warnings;
  - the same book with an invalid config: CONFIG_INVALID, and the target check does not run.
  - Not refused by rule 2: a book under ~ that holds only the kit's ~/.grugops/.
- The full table is in ADR-0005 Consequences.

2. SA-Q48: stop at the first failing check (ADR-0026 new section "One failing check stops the command")
- The rule: through the whole order (steps 1 to 3, writes and reads), a command stops at the first check that fails. That check lists every fault it finds.
- Step 3 for a write runs in this order:
  1. config;
  2. run state: RUN_OPEN, RUN_NOT_OPEN, RUN_FLAG_REQUIRED;
  3. HEAD_MOVED;
  4. DISPATCH_REQUIRED, then APPROVAL_REQUIRED;
  5. the change set (schema codes, the import's row check, the batch codes, ARTIFACT_DUPLICATE, SUPERSEDES_REQUIRED);
  6. VERDICT_REQUIRED, then REVISION_LIMIT. REVISION_LIMIT is checked once, at recording, for every scope at once.
- The gf-arch10 parenthetical list of step 3 codes is marked as not an order.
- The import's row check is one check. The CSV stage stops at its first fault (field-count records are all listed). The header stage lists all COLUMN_* faults. The rows stage carries each row until its first failing step: cells (CAP-016), then resolution, then CURRENCY_MISMATCH and ROW_DUPLICATE. So a cell fault and an unmapped row on other lines are listed together, as ADR-0007 requires.
- Cases:
  (a) run start with no --dispatch under auto while a run is open: RUN_OPEN only. DISPATCH_REQUIRED comes after the run is finished or abandoned.
  (b) an import dry run with --run, (positions, account) at the limit, plus an unmapped row: ROW_UNMAPPED, every other failing row and data.unmapped[], with no REVISION_LIMIT. Once the rows resolve: REVISION_LIMIT for each full scope.
  (c) a gated apply with no approval and no verdict: APPROVAL_REQUIRED only, then VERDICT_REQUIRED.
  Also settled: the FEAT-005 row "second account's dry run applied after the first account's apply" is HEAD_MOVED only, not also VERDICT_REQUIRED.
- Why: later checks need earlier results (the verdict reads the approval's items; the mapping scope is known only after resolution). A flag cannot fix RUN_OPEN. A moved head is the root cause of a stale verdict. Step 1 already works this way (CAP-006).

3. ADR-0026 "What these do not change": the compute refusal is no longer "an Architect default BA/PM may change". The text now records that BA/PM kept it (gf-plan4 note 20261127T231311Z-ba-pm-decision-68e443b0 decision 1; CAP-022 criterion 7, CAP-030 criterion 6, CAP-046 criterion 7).

Follow-ups (not edited here):
- BA/PM: CAP-041 scope line and criterion 1.
  - Criterion 1 splits in two: a non-book target inside this repository gives NOT_A_BOOK; a book under a temp directory with a planted .grugops/ and .git gives ADAPTER_TARGET_REFUSED. Never build the test book inside this working tree.
  - Add: a book under a directory holding only .grugops/ (no .git) is not refused, and a book with a missing config gives CONFIG_INVALID.
- BA/PM: CAP-024, RUN_OPEN-only case (a). CAP-048, case (b). CAP-012 or the first gated-command ticket, case (c).
- System Analyst:
  - FEAT-008: the ADAPTER_TARGET_REFUSED row, closing SA-Q47.
  - FEAT-001: the SA-Q48 open sentence, closing it.
  - FEAT-005: the row that lists "VERDICT_REQUIRED and HEAD_MOVED" becomes HEAD_MOVED only.
  - FEAT-003: a cell fault plus an unmapped row are listed together.
