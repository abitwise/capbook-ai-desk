<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-087

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T01:18:10.449Z | decision | tech-lead | high |  | Tech Lead, subtask cap-087-tl, 2026-11-30. Plan for CAP-087 (XS, P3, Ready): NOT_A_BOOK names the errno when the book root or .capdesk cannot be searched. |
| 2026-11-30T02:07:18.893Z | decision | software-engineer | high |  | Software Engineer (mid), subtask cap-087-dev, 2026-11-30. CAP-087 done on branch grugops/ticket-to-pr-CAP-087 (from ba6a8ac). Plan: Tech Lead note 521e70c8 (T1-T3). Rule: ADR-0026 gf-arch53 line B. |
| 2026-11-30T02:10:00.974Z | observation | orchestrator | high |  | CAP-087 Orchestrator clean-room re-check, 2026-11-30. Head 4c9be6f on ba6a8ac (cad75fa T1 red tests, 48d0285 T2, 4c9be6f T3). Engineer note: 60d2dd10. One minor deviation: the builder takes an errno string, so a thrown undefined gives UNKNOWN. |
