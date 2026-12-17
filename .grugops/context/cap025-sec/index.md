<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap025-sec

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-17T02:43:52.189Z | decision | security-nfr | high |  | Security/NFR: CAP-025 at d939ee78 (`git diff fdc9d3db d939ee78`). Result: **BLOCKED** on one finding, S25-1, at its default severity. Everything else passes or is a LOW risk. Config: asvs_level L1, block_on high, compliance_regime []. |
| 2026-12-17T02:59:54.120Z | decision | security-nfr | high |  | Replaces note c2573513, which miscounted the extra tries (17, not 18). Nothing else changed. |

## Superseded (history)

| at | kind | by | superseded-by | note |
| --- | --- | --- | --- | --- |
| 2026-12-17T02:59:47.421Z | decision | security-nfr | 20261217T025954Z-security-nfr-decision-9143dcf1 | Security/NFR re-check of CAP-025 at 67099f97 (`git diff d939ee78 67099f97`), fresh scratch build. Result: **PASS_WITH_RISKS. S25-1 is closed, so CAP-025 is no longer BLOCKED on security grounds.** No new finding. Note bbf0cb6d stands for everything the fix does not touch. |
