---
id: 20261127T221855Z-architect-design-decision-4a4ac1cc
kind: decision
by: architect-design
at: 2026-11-27T22:18:55.341Z
verified_by: 
confidence: high
refs:
  - ADR-0005
  - memory-bank/50-decisions/ADR-0005-adapter-output-location.md
  - ADR-0007
  - ADR-0011
  - ADR-0020
  - CAP-007
  - CAP-037
  - CAP-043
  - FEAT-002
  - FEAT-007
  - EPIC-001
  - NFR-02
  - NFR-11
supersedes: 
seal: sha256:7ed3d32ae603c9e4a20b8830c6d81026b5adfd0eff399d82d17da886c571d4ab
---

Install order CONFIRMED as `init` -> `adapter generate` -> setup. ADR-0005 amended in place (rule 4 corrected, rule 7 added, marked "(gf-arch4)"). File: memory-bank/50-decisions/ADR-0005-adapter-output-location.md. ADR-0007's Status names it.

- Why this order:
  - `adapter generate` refuses a directory without .capdesk/config.yaml (ADR-0005 rule 2), so init comes first.
  - The capdesk-setup skill exists only after the adapter is generated, so setup comes last.
  - Both commands run in a terminal before the harness session, and both are exempt from the ADR-0011 scan.
- Correction to the System Analyst flow (FEAT-002 step 2, "No book: init runs first, then run start" inside setup): init cannot be a step of the setup workflow. Setup's first core call is `run start --workflow setup`. Its precondition is a book with config and adapter, a clean doctor, and no policy head. Setup re-run on a configured book stays SA-Q2 (BA/PM, System Analyst).
- Rule 4 corrected (owner decision 9, plus CAP-007's init refusing a non-empty directory). The acceptance script:
  1. creates an empty directory outside the repo;
  2. runs `capdesk init`, with `--dispatch role-load` for the forced run (ADR-0020);
  3. runs `capdesk adapter generate --harness <h>`;
  4. copies the example inputs into .capdesk/scratch/inputs/.
  - That path is git-ignored and ignored by doctor, so the copy keeps CAP-037's "doctor exits 0" possible.
  - Prices enter only through `prices set`. A file copied into prices/ would be FILE_UNTRACKED in a core-managed path and would block every write (ADR-0011).
- Contradiction for BA/PM: CAP-043's scope says "copying the example book inputs to a new directory ... running capdesk init there", but CAP-007 makes init refuse a non-empty directory. CAP-043 should follow the order above.
- NFR-11: the one-session target covers setup to the first status pack. Whether the timed run counts the two terminal commands is for uat-planner.
