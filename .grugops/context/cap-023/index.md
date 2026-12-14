<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-023

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T00:20:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-023 to BA/PM for a Definition of Ready re-check (task cap-023-ba) |
| 2026-12-13T10:14:26.546Z | observation | ba-pm | high |  | # BA/PM: what CAP-022 shipped, read at local main 723a7d89, against CAP-023 |
| 2026-12-13T10:14:26.598Z | decision | ba-pm | high |  | # BA/PM: CAP-023 DoR re-check at local main 723a7d89 — not ready, stays in Backlog (blocked by Architect A-023-2) |
| 2026-12-13T10:33:54.888Z | decision | architect-design | high |  | # Architect: A-023-2 ruled in ADR-0017 decision 15 (amendment cap-023-arch); CAP-023 back to BA/PM |
| 2026-12-13T10:33:54.935Z | observation | architect-design | high |  | # Architect: artifact pointer, ADR-0017 amended (cap-023-arch), and the existing tests it moves |
| 2026-12-13T10:38:28.458Z | observation | ba-pm | high |  | # BA/PM: decision 15 test touch points re-read at local main 0970f127; three breach pins the ADR list misses |
| 2026-12-13T10:38:28.535Z | decision | ba-pm | high |  | # BA/PM: CAP-023 ADR-0017 decision 15 folded in; DoR re-check at local main 0970f127 passed; Backlog to Ready; M to L |
| 2026-12-13T10:49:07.566Z | observation | tech-lead | high |  | # Tech Lead: CAP-023 base facts at local main 9778bf7e (read, not run) |
| 2026-12-13T10:50:27.929Z | decision | tech-lead | high |  | # Tech Lead: CAP-023 scored and planned: senior, sum 10, L, one PR; Ready to Ready for Dev (task cap-023-tl) |
| 2026-12-13T11:50:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-023 design item A-023-2 to the Architect (task cap-023-arch) |
| 2026-12-13T12:35:00Z | decision | orchestrator | high |  | # Orchestrator: route the ADR-0017 decision 15 fold for CAP-023 to BA/PM (task cap-023-ba2) |
| 2026-12-13T13:02:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-023 (Ready, P1, L) to the Tech Lead for scoring and the dev plan (task cap-023-tl) |
| 2026-12-13T15:10:00Z | decision | orchestrator | high |  | # Orchestrator: dispatch condition for CAP-023 from the CAP-128 R1 ruling |
| 2026-12-13T17:18:00Z | decision | orchestrator | high |  | # Orchestrator: owner starts CAP-023; dispatch grugops-software-engineer-senior (task cap023-dev) |
| 2026-12-13T17:27:36.412Z | observation | software-engineer | high |  | # Software Engineer: CAP-023 built on grugops/ticket-to-pr-CAP-023 at d6702c50 (artifact pointer); lock-blocked before the heavy and full runs |
| 2026-12-13T17:27:36.462Z | decision | software-engineer | high |  | # Software Engineer: CAP-023 build choices and deviations from plan 75c472fb |
| 2026-12-13T17:27:36.521Z | observation | software-engineer | high |  | # Software Engineer: CAP-023 runs done and runs left (lock-blocked at hand-back) |
| 2026-12-13T23:55:40Z | decision | orchestrator | high |  | Routing cap023-dev2 -> grugops-software-engineer-senior. The suite lock is free (cap128-dev3 released it ~23:55Z). CAP-023 is code complete at d6702c50 (notes a2694c28, 3710fd37); its lock-blocked work remains. |
| 2026-12-14T01:24:43.434Z | observation | software-engineer | high |  | # Software Engineer: CAP-023 merged with main (batch 46) at baa7e488; heavy, headroom and both full runs green; Ready for Dev -> In Review |
| 2026-12-14T07:57:10Z | decision | orchestrator | high |  | Routing cap023-qe -> grugops-qe-e2e. CAP-023 is In Review at baa7e488 on `grugops/ticket-to-pr-CAP-023` (merge of main 13df09c3; engineer note f48355af: heavy runs green, 1280 MiB headroom copy green, two full runs 9124/9124, N=0). Verify every acceptance criterion; QE tests on new branch `grugops/qe-CAP-023` cut from baa7e488 in your own worktree (/tmp/capdesk-cap023-qe). Single-file vitest under `taskset -c 0` only: the suite lock is held by the overnight candidate chain and then integration batch 47 (no full or heavy run; state that in your note). Do not take the lock. No edit to a merged test (name any as an E-line; E-1..E-5 already planned and await the owner). Never `git stash`, push, or touch main. Outcome PASS/FAIL with gaps; move In Review -> In Security/NFR or Ready for UAT per the ticket's risk surface, or back on FAIL; Board line; stage only your own files (`git add` new paths, then `git commit --only -- <paths>`); retry on index.lock; `claim.js done cap023-qe`. Note: CAP-128 QE gap G-3 needs CAP-023 and CAP-128 in one tree; record whether it applies but do not resolve it. |
| 2026-12-14T08:10:39.933Z | observation | qe-e2e | high |  | # QE/E2E: CAP-023 QE tests on grugops/qe-CAP-023 at 27fc430f (artifact pointer) |
| 2026-12-14T08:10:39.993Z | observation | qe-e2e | high |  | # QE/E2E: CAP-023 commands run and results at baa7e488 + 27fc430f |
| 2026-12-14T08:10:40.054Z | decision | qe-e2e | high |  | # QE/E2E: CAP-023 PASS with gaps; In Review -> In Security/NFR |
| 2026-12-14T08:11:59Z | decision | orchestrator | high |  | Routing cap023-sec -> grugops-security-nfr. CAP-023 is In Security/NFR after QE PASS with gaps (3c3dac0b, 3de00c24, 489ff15b) at product baa7e488, QE branch grugops/qe-CAP-023 27fc430f (27 QE cases; must merge with the ticket). Review NFR-15 (criterion 7: heavy child not re-run by QE; engineer evidence f48355af: maxRSS 1562 MiB at the 1536 MiB heap limit, 1392 MiB at 1280 MiB), NFR-01 determinism, the data-key / names-from-data rule (prototype and integer-like names, text quoting), NFR-14 fixed text if applicable, and the decision-15 behaviour change QE flagged (cash line out of range now disables weight figures in a cash-sleeve book). Note QE gap G-4: CAP-128 G-3 applies where CAP-023 and CAP-128 meet. Single-file vitest under `taskset -c 0` only; do not take the suite lock (overnight chain, then batch 47); no heavy re-run - if NFR-15 evidence is insufficient, say what run is needed and the Orchestrator schedules it under the lock. Never `git stash`, push, or touch main. Outcome PASS / PASS_WITH_RISKS / FAIL; risks rated; move to Ready for UAT (or back); Board line; stage only your own files; `claim.js done cap023-sec`. LOW risks may be accepted by the Orchestrator under ecadf64c; MEDIUM needs a written recommendation. |
| 2026-12-14T08:18:38.471Z | decision | security-nfr | high |  | # Security/NFR: CAP-023 evidence and rulings at baa7e488 (+ QE 27fc430f) |
| 2026-12-14T08:18:55.174Z | observation | security-nfr | high |  | # Security/NFR: CAP-023 result PASS_WITH_RISKS; In Security/NFR -> Ready for UAT |
| 2026-12-14T08:38:23.674Z | observation | software-engineer | high |  | # Software Engineer: R-023-1 probe built (cap023-dev3); not run at full size |
