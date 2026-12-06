<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-087

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T01:18:10.449Z | decision | tech-lead | high |  | Tech Lead, subtask cap-087-tl, 2026-11-30. Plan for CAP-087 (XS, P3, Ready): NOT_A_BOOK names the errno when the book root or .capdesk cannot be searched. |
| 2026-11-30T02:07:18.893Z | decision | software-engineer | high |  | Software Engineer (mid), subtask cap-087-dev, 2026-11-30. CAP-087 done on branch grugops/ticket-to-pr-CAP-087 (from ba6a8ac). Plan: Tech Lead note 521e70c8 (T1-T3). Rule: ADR-0026 gf-arch53 line B. |
| 2026-11-30T02:10:00.974Z | observation | orchestrator | high |  | CAP-087 Orchestrator clean-room re-check, 2026-11-30. Head 4c9be6f on ba6a8ac (cad75fa T1 red tests, 48d0285 T2, 4c9be6f T3). Engineer note: 60d2dd10. One minor deviation: the builder takes an errno string, so a thrown undefined gives UNKNOWN. |
| 2026-11-30T02:20:51.122Z | observation | qe-e2e | high |  | QE/E2E, subtask cap-087-qe, 2026-11-30. CAP-087 on grugops/ticket-to-pr-CAP-087. Base: local main ba6a8ac. Reviewed head: 4c9be6f. QE head: b822b09. Rule: ADR-0026 gf-arch53 (line B). Inputs: Tech Lead note 521e70c8, engineer note 60d2dd10, Orchestrator re-check dbe52ca6. |
| 2026-11-30T02:25:44.734Z | decision | security-nfr | high |  | Security/NFR, subtask cap-087-sec, 2026-11-30. CAP-087 on grugops/ticket-to-pr-CAP-087 at b822b09 (engineer 4c9be6f, QE b822b09, base local main ba6a8ac). Rule: ADR-0026 gf-arch53 line B. Inputs: Tech Lead 521e70c8 (review list), engineer 60d2dd10, Orchestrator re-check dbe52ca6, QE 97343bf1. Config: mode lean, security.asvs_level L1, block_on high. |
| 2026-11-30T02:26:34.887Z | decision | orchestrator | high |  | CAP-087 accepted, 2026-11-30. Security PASS_WITH_RISKS (note 2313b288; no required fix). Accepted under UAT option A (owner delegation). CAP-008 QE gap A is closed once CAP-087 is Done. |
| 2026-11-30T07:53:05.871Z | observation | orchestrator | high |  | Integration batches 15-17 on local main (Orchestrator, 2026-11-30), each a --no-ff merge in a scratch worktree of main followed by the full gate (lint, typecheck, build, vitest --coverage, check-licences, skip-integrity --skip-count 0), run with no other heavy work on the machine: |
