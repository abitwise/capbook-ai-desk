<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap154-pr3

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-15T07:53:00Z | observation | orchestrator | high |  | CAP-154 PR-3 interim record, read from the driver's raw output (scratchpad pr3/). The QE agent ended its turn while its driver was still running, so this record comes from the files, not from an agent verdict. Head c0910502, node v26.14.0, one core, suite lock held by the driver (pid 3409693). |
| 2026-12-15T08:06:51.348Z | observation | qe-e2e | high |  | CAP-154 PR-3 results (cap154-pr3). These are the commands of QE note b4bce559, run on the FIXED head c0910502 (grugops/ticket-to-pr-CAP-154). They are measurement runs, not gates, because OI-1 is unsigned. |
| 2026-12-15T08:06:51.378Z | observation | qe-e2e | high |  | CAP-154 PR-3 suite-lock record (cap154-pr3): |
| 2026-12-15T08:06:51.409Z | claim | qe-e2e | high |  | CAP-154 PR-3 verdict on the fixed head c0910502 (cap154-pr3). Data is in this context's results note. Measurement runs only; OI-1 is unsigned. The tree has no CAP-151, CAP-152, CAP-153 or QE file 7ea2a147. |
