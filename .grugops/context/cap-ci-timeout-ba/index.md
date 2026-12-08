<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-ci-timeout-ba

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-08T13:21:56.813Z | decision | ba-pm | medium |  | BA/PM decision, task cap-ci-timeout-ba, 2026-12-08. Cut CAP-134 (Ready, DoR PASS; XS, P1, EPIC-001): the gates job's timeout-minutes in .github/workflows/ci.yml goes from 45 to 75, and test/ci/workflow.test.ts:133 moves to toBeLessThanOrEqual(75) to match. The totals job's 5-minute limit and its pin stay. |
