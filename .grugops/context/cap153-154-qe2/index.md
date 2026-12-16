<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap153-154-qe2

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-16T17:15:18.950Z | decision | qe-e2e | high |  | **FAIL** (CAP-153 QE re-check of F1 and F2 at d9d56161). F1 is fixed. F2 is only partly fixed, and the fix opened new silent forms of the same class. Severity MEDIUM, the same as the original F2. This differs from the code review pass (3ea0ea2a), which says the scanner refused the odd forms tried. |
| 2026-12-16T17:15:39.786Z | decision | qe-e2e | high |  | **PASS_WITH_GAPS** (CAP-154 QE re-check of F1 at c0910502). F1 HIGH is fixed. The MEDIUM gap, the 10 QE guard tests missing from the batch, was closed during this re-check: batch 50 now carries them at 29bfc6df. What stays open is the accepted LOW gaps and the hosted CI run. |

## Superseded (history)

| at | kind | by | superseded-by | note |
| --- | --- | --- | --- | --- |
| 2026-12-16T17:15:18.978Z | decision | qe-e2e | 20261216T171539Z-qe-e2e-decision-e3d2490c | **PASS_WITH_GAPS** (CAP-154 QE re-check of F1 at c0910502). F1 HIGH is fixed. One MEDIUM gap remains: the 10 QE guard tests are not on the dev branch, nor in batch 50. It does not block this ticket's behaviour. |
