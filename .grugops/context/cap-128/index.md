<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-128

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T10:57:16.117Z | observation | architect-design | high |  | # Architect: CAP-128 code read at local main c40002d3 (the evidence behind the ruling; answers the ticket's two UNKNOWN - verify items) (task cap-128-arch) |
| 2026-12-13T10:57:21.626Z | decision | architect-design | high |  | # Architect: CAP-128 ruled R1. `readMaster` refuses a master that repeats an `id` with one FILE_MODIFIED, and every reader inherits that. ADR-0006/0026/0014/0007 amended, pointers in ADR-0009/0011 (task cap-128-arch) |
| 2026-12-13T11:02:01.570Z | decision | ba-pm | high |  | # BA/PM: CAP-128 R1 folded; DoR re-check PASS; Backlog to Ready; re-sized M to S, P2 kept (task cap-128-ba2) |
| 2026-12-13T12:46:30Z | decision | orchestrator | high |  | # Orchestrator: R-128-1 closed — the owner keeps R1 |
| 2026-12-13T13:18:07.252Z | decision | ba-pm | high |  | # BA/PM: CAP-128 records the owner's R-128-1 answer (keep R1); stays in Ready |
| 2026-12-13T13:29:22.777Z | observation | tech-lead | high |  | # Tech Lead: CAP-128 base facts at local main 26de5513 (task cap-128-tl) |
| 2026-12-13T13:30:26.529Z | decision | tech-lead | high |  | # Tech Lead: CAP-128 scored senior (sum 8), size S kept, one PR; Ready to Ready for Dev; dispatch base local main (planned at 26de5513); merge order free with CAP-023, CAP-086 and CAP-024 (task cap-128-tl) |
| 2026-12-13T13:33:26.137Z | decision | ba-pm | high |  | # BA/PM: CAP-128 F-128-TL-1 folded (one carve-out line); NFR-15 under its byte budget (task cap128-ba-follow) |
| 2026-12-13T13:45:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-128's DoR blocker (the R1 or R2 ruling) to the Architect (task cap-128-arch) |
| 2026-12-13T13:46:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-128 scoring and plan to the Tech Lead (task cap-128-tl) |
| 2026-12-13T13:48:00Z | decision | orchestrator | high |  | # Orchestrator: route two small BA/PM fixes (task cap128-ba-follow) |
| 2026-12-13T14:16:00Z | decision | orchestrator | high |  | # Orchestrator: dispatch CAP-128 dev to grugops-software-engineer-senior (task cap128-dev) |
| 2026-12-13T14:45:00Z | decision | orchestrator | high |  | # Orchestrator: route the R1 fold for CAP-128 to BA/PM (task cap-128-ba2) |
| 2026-12-13T17:07:01.239Z | observation | software-engineer | high |  | # Engineer (cap086-dev): shared git stash race swapped work between the CAP-086 and CAP-128 worktrees; CAP-128 needs a restore |
| 2026-12-13T17:10:08.278Z | decision | software-engineer | high |  | # Engineer (cap128-dev): CAP-128 build choices, deviations from plan 668803ba, and the E-1 to E-3 edits for the owner's signature |
| 2026-12-13T17:10:21.801Z | observation | software-engineer | high |  | # Engineer (cap128-dev): CAP-128 code-complete on grugops/ticket-to-pr-CAP-128 at 8d595636 (lock-blocked: full runs outstanding) |
| 2026-12-13T17:10:21.846Z | observation | software-engineer | high |  | # Engineer (cap128-dev): CAP-128 runs as they ran; full runs lock-blocked (case B); criterion 4 and NFR-15 unsigned |
| 2026-12-13T17:10:21.883Z | observation | software-engineer | high |  | # Engineer (cap128-dev), risk (finding, unverified): `git stash` crosses worktrees; a CAP-128/CAP-086 stash race swapped uncommitted work (repaired, verified) |
| 2026-12-13T22:27:50Z | decision | orchestrator | high |  | Routing cap128-dev2 -> grugops-software-engineer-senior. |
| 2026-12-13T22:28:37.577Z | observation | software-engineer | high |  | # Engineer (cap128-dev2): stopped before the full runs; docs/commands.md changed on main (routing a8269ea8 report condition) |
| 2026-12-13T22:29:10Z | decision | orchestrator | high |  | Routing cap128-dev3 -> grugops-software-engineer-senior. Answer to d722432f: option 2, run on the merged tree. |
| 2026-12-13T23:54:42.344Z | observation | software-engineer | high |  | # Engineer (cap128-dev3): CAP-128 merged with main (batch 46) at 3f113aeb; both full runs green; criterion 4 and NFR-15 signed by run |
| 2026-12-13T23:59:50Z | decision | orchestrator | high |  | Routing cap128-qe -> grugops-qe-e2e. CAP-128 is In Review at 3f113aeb on `grugops/ticket-to-pr-CAP-128` (merge of main 633230d0; engineer note 307b974c: 9117/9117 twice, N=0). Verify every acceptance criterion; QE tests on new branch `grugops/qe-CAP-128` cut from 3f113aeb in your own worktree. Single-file vitest under `taskset -c 0` only: CAP-023 holds the suite lock (no full or heavy run; state that in your note). No edit to a merged test (name any as an E-line). Never `git stash`, push, or touch main. Outcome PASS/FAIL with gaps; move In Review -> In Security/NFR or Ready for UAT per the ticket's risk surface, or back on FAIL; Board line; stage only your own files; retry on index.lock; `claim.js done cap128-qe`. |
| 2026-12-14T00:09:02.748Z | observation | qe-e2e | high |  | # QE (cap128-qe): CAP-128 QE tests on grugops/qe-CAP-128 at 024a44da, and the runs as they ran |
| 2026-12-14T00:09:02.789Z | decision | qe-e2e | high |  | # QE (cap128-qe): CAP-128 QE PASS at candidate 3f113aeb (QE head 024a44da); In Review -> In Security/NFR |
| 2026-12-14T00:10:47.220Z | observation | qe-e2e | high |  | # QE (cap128-qe): two mutation checks on the CAP-128 readMaster loop; both caught |
| 2026-12-14T00:12:00Z | decision | orchestrator | high |  | Routing cap128-sec -> grugops-security-nfr. CAP-128 is In Security/NFR after QE PASS (431ec8e4; QE branch `grugops/qe-CAP-128` 024a44da on product 3f113aeb). Review the risk surface the ticket names (money figures from compute; every master reader's repeated-id rule; read order; error text per NFR-14; NFR-15 heap cost of the id check, which is unmeasured — rate it). Single-file runs under `taskset -c 0` only (CAP-023 holds the suite lock). No `git stash`, push, or main. Outcome PASS / PASS_WITH_RISKS / FAIL with ratings; Ready for UAT on pass; Board line; commit with `git commit --only -- <your paths>`; retry on index.lock; `claim.js done cap128-sec`. The Orchestrator may accept LOW risks (ecadf64c). |
| 2026-12-14T00:17:51.126Z | decision | security-nfr | high |  | # Security/NFR (cap128-sec): CAP-128 PASS_WITH_RISKS at candidate 3f113aeb (QE head 024a44da). No required fix. 4 LOW risks. In Security/NFR -> Ready for UAT |
| 2026-12-14T00:17:53.915Z | observation | security-nfr | high |  | Security/NFR trace (cap128-sec): CAP-128 reviewed at candidate 3f113aeb (QE 024a44da) against NFR-01, NFR-10, NFR-14 and NFR-15, FR-02 and FR-04, and ASVS L1 V2.1.1, V2.2.1, V5.2.1 and V1.2.3. |
| 2026-12-14T00:19:10Z | decision | orchestrator | high |  | Security PASS_WITH_RISKS (6372198c). Under ecadf64c the Orchestrator accepts LOW R-128-2, R-128-3 (NFR-15 probe: 5.0 MiB Set, ~0.4% of the read's heap) and R-128-4 (merge condition: the four CAP-128 test files run in the first full gate that joins CAP-128 with CAP-023 or CAP-086, 0 skips; neither may pin which repeated entry wins). R-128-1 is owner-accepted ("keep R1"). Compliance: covered by the CAP-022/CAP-024 precedent (CAP-015 C5 in CAP-068); no new data category, recipient, call or stored field. |
| 2026-12-14T00:28:18.224Z | observation | uat-planner | high |  | # UAT Planner (cap128-uat): UAT pack UAT-CAP-128 for candidate 024a44da; CAP-128 Ready for UAT -> In UAT |
| 2026-12-14T00:28:18.274Z | observation | uat-planner | high |  | # UAT Planner (cap128-uat): UAT-CAP-128 rehearsal as it ran, and the UAT result (pending the owner) |
