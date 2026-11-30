<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-094

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T08:30:24.755Z | decision | tech-lead | high |  | Tech Lead plan for CAP-094 (subtask cap-094-tl): P4, the parse-work count before parseDocument, and VERSION_TOO_LARGE for a built version over it (owner-approved option A, 2026-11-30). I planned this on the Architect notes 58e2b2b1 (gf-arch50) and 251215a2 (gf-arch57), the BA/PM note 45a78e2f (gf-plan61), ADR-0001 rows "YAML pass order" and "YAML parse work (P4)", ADR-0006 "The write cap" (P4 sub-bullet) and "The parse-work budget (P4)", ADR-0026 `VERSION_TOO_LARGE` (second message) and NFR-15. I read the code at local main a415b86 and on the CAP-075 branch at 8bf6b59. No code, board or queue was edited. |
| 2026-11-30T10:51:59.708Z | decision | software-engineer | high |  | Software Engineer (senior), subtask cap-094-dev: CAP-094 P4 built on branch grugops/ticket-to-pr-CAP-094, stacked on grugops/ticket-to-pr-CAP-093 at 702e4d8 (CAP-093 R2+K2 on local main 3c2a883, which has CAP-075 K1). CAP-093's passes were not edited. Followed the Tech Lead plan (note 20261130T083024Z-tech-lead-decision-cce71516) and ADR-0001 rows "YAML pass order" and "YAML parse work (P4)", including the gf-arch58 `\\x18` weight, block ws 15. |
| 2026-11-30T11:25:44.072Z | decision | qe-e2e | high |  | QE/E2E cap-094-qe on branch grugops/ticket-to-pr-CAP-094, head 8333e22 (d618dd6 plus 3 QE commits). I read the ticket, ADR-0001 rows "YAML pass order" and "YAML parse work (P4)" (with the gf-arch58 `\\x18` weight, 15), ADR-0006/NFR-15 P3, the Tech Lead note cce71516 and the engineer note 03d3a955. |
