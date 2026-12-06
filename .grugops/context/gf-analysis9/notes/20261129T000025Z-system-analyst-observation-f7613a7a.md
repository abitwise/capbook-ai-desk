---
id: 20261129T000025Z-system-analyst-observation-f7613a7a
kind: observation
by: system-analyst
at: 2026-11-29T00:00:25.341Z
verified_by: 
confidence: high
refs:
  - FEAT-002
  - CAP-010
supersedes: 
seal: sha256:874236e9e58a84b59ebe278037ee50592ca024a2d676c248c91fe6f08d65e46b
---

System Analyst, subtask gf-analysis9, 2026-11-29. FEAT-002 Behavior aligned with the Architect's gf-arch25 ruling (context gf-arch25, note 20261128T235756Z-architect-design-decision-f190890a; ADR-0026 section "(gf-arch25) The policy check: codes and stages" and its case table; ADR-0009 gf-arch25 pointer). Only memory-bank/plans/features/FEAT-002.md was edited. No ticket, ADR, board or code was touched.

## Edits in FEAT-002
1. Header: one dated line for gf-analysis9.
2. Setup step 7, `policy set` bullet: "both directions" changed from (`SLEEVE_UNKNOWN`, `SLEEVE_IN_USE`) to `INSTRUMENT_UNKNOWN` (a vehicle instrument missing from the master) and `SLEEVE_IN_USE` (an instrument sleeve the policy lacks). The bullet now says `SLEEVE_UNKNOWN` belongs to `instruments set` only. Source tag: gf-arch25, ADR-0026 gf-arch25 item 5, ADR-0009 pointer. This is the follow-up the Architect routed to the System Analyst.
3. "Policy validation" paragraph:
   - The clause "no sleeve dropped that an instrument still uses" was too narrow under C4. It now reads that every instrument sleeve in instruments.yaml must be a sleeve of this policy, including a sleeve at setup that no policy ever had.
   - Added a gf-arch25 sentence block that points to ADR-0026:
     - vehicle weights within 1e-9;
     - `file` = the argument as given;
     - stages S1 to S4, where a failing stage ends the check;
     - C1: a non-mapping document is VALUE_INVALID with no field; null or "" on a required key is VALUE_MISSING; a null optional key falls to its default, listed in defaults_applied;
     - C2: one error per path;
     - C5: an instruments.yaml fault (FILE_MISSING or FILE_MODIFIED, file instruments.yaml, no field) is the only error, errors_total 1, and no rule runs;
     - D1 to D5 with their codes and fields;
     - a schema fault plus a sum fault gives the schema fault only;
     - errors_total under the 200 cap.
4. Case table, the `SLEEVE_UNKNOWN` row: it now names `instruments set` as its command, and says the same mismatch on `policy validate` and `policy set` is `SLEEVE_IN_USE`. Before, it could be read as a policy-side outcome, which contradicts C4.
5. Case table, the `SLEEVE_IN_USE` row: "naming the instruments" is replaced by the C4 shape:
   - a dropped sleeve, or a setup sleeve stored under SLEEVES_UNCHECKED;
   - rule D5;
   - one error per instrument, in instruments.yaml order;
   - file instruments.yaml and field `[i].sleeve`, not `instruments[i].sleeve`;
   - data.sleeves_in_use[] follows the kept errors under the cap;
   - an instrument with no sleeve gives none.

## Rows checked and left unchanged (no contradiction)
- "targets do not sum to 1.0": field names the sleeve targets, which matches `sleeves[].target`.
- The typo-key row and the stale-threshold row.
- `excess_must_be_labelled: true`.
- `policy validate <file>` with no head. init writes `instruments.yaml` as `[]` (ADR-0006), so C5 does not fire on a fresh book.
- `policy show` / `policy validate` with no file when the head file changed. This matches item 8 and R1.
- The Acceptance outline (BA/PM's section) was not edited. Its "the message names the `sleeves` targets" fits fixed-text messages.

## Checks
- Every table row in FEAT-002 still has 2 columns (42 rows, 3 pipes each, counted outside code spans).
- The invisible-character grep -P scan of FEAT-002, with the brief's class, found 0 lines.

## Open
- CAP-010's plan text (lines 173-174 of the ticket) still records the plan's `instruments[i].sleeve`. C4 corrects it to `[i].sleeve`. The Architect routed this to the Tech Lead's tests. It is not edited here (no ticket edits).
