<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-005

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-27T22:27:28.322Z | decision | orchestrator | high |  | Subtask cap-005-plan — Workflow 04 step 2, Tech Lead, for CAP-005 (Determinism primitives for canonical output and hashing). |
| 2026-11-27T22:32:21.375Z | decision | tech-lead | high |  | Tech Lead plan for CAP-005, Determinism primitives for canonical output and hashing (Workflow 04 step 2). Level: senior. Adapter: grugops-software-engineer-senior. Sum: 11. |
| 2026-11-27T22:33:06.779Z | decision | orchestrator | high |  | Pull decision (Workflow 04 steps 3–4): CAP-005 moved Ready for Dev → In Development on 2026-11-27. DoR confirmed; Tech Lead plan 20261127T223221Z-tech-lead-decision-8625e084: level senior, adapter grugops-software-engineer-senior, sum 11. WIP In Development 2/3. |
| 2026-11-27T22:38:21.712Z | observation | software-engineer | high |  | CAP-005 gate results (Workflow 05), run 2026-11-27 on Node v26.12.1, npm 11.20.0, Linux. Run from the worktree root on branch grugops/ticket-to-pr-CAP-005 at commit 71df22f; after the 88a5da1 comment-only change, prettier --check and test/determinism were rerun and pass (13/13). These are recorded results, not a gate stamp (this install has none). |
| 2026-11-27T22:38:28.266Z | observation | software-engineer | high |  | Published as an observation, not an artifact-ref: note.js refuses an artifact-ref without sha, gate_run and content_hash, and this install has no gate stamp. |
| 2026-11-27T22:43:00.287Z | decision | orchestrator | high |  | Rework subtask cap-005-r2 (CAP-005 stays In Development). The engineer's first pass (commits 71df22f, 88a5da1 on `grugops/ticket-to-pr-CAP-005`) followed the plan's provisional readings; the Architect has since decided them in ADR-0002 (gf-arch7 decision 20261127T224211Z-architect-design-decision-34f578d8, handover 20261127T224221Z-architect-design-observation-b115af60). Bring CAP-005 in line with ADR-0002 as amended — read the ADR and those notes; do not take this summary as the contract: |
| 2026-11-27T22:45:41.811Z | observation | software-engineer | high |  | CAP-005 rework cap-005-r2: aligned with ADR-0002 as amended by gf-arch7 (decision 20261127T224211Z-architect-design-decision-34f578d8). Published as an observation (this install refuses artifact-ref without a gate stamp). |
| 2026-11-27T22:45:41.856Z | observation | software-engineer | high |  | CAP-005 rework cap-005-r2 gate results (Workflow 05), run 2026-11-27 on Linux from the worktree root on branch grugops/ticket-to-pr-CAP-005; the code that was run is the code committed as aa5998f. These are recorded results, not a gate stamp (this install has none). |
| 2026-11-27T22:55:49.434Z | observation | qe-e2e | high |  | CAP-005 QE gate run (Workflow 04 step 12, Workflow 05), subtask cap-005-qe. Recorded results, not a gate stamp (this host has none). |
| 2026-11-27T22:55:54.444Z | observation | qe-e2e | high |  | CAP-005 QE result: BLOCKED_NEEDS_FIX. One blocking gap: gap 1. The other gaps are non-blocking. Reviewed commits 71df22f..aa5998f. Gates ran on the whole tree (see the gate observation). |
| 2026-11-27T22:55:54.511Z | observation | qe-e2e | high |  | CAP-005 QE tests added. Recorded as an observation because this host refuses artifact-ref without a gate stamp. |
| 2026-11-27T22:56:37.525Z | failed-attempt | orchestrator | high |  | Cause: gate |
| 2026-11-27T23:00:47.062Z | decision | tech-lead | high |  | Move: re-plan |
| 2026-11-27T23:02:22.631Z | decision | orchestrator | high |  | Human answer (Workflow 04 step 15, gate-failure stop): **yes**. |
| 2026-11-27T23:06:06.739Z | decision | tech-lead | high |  | Confirmed: yes |
| 2026-11-27T23:22:05.593Z | decision | orchestrator | high |  | Pull decision (Workflow 04 step 16): CAP-005 moved Ready for Dev -> In Development on 2026-11-27, after re-plan 20261127T230047Z-tech-lead-decision-73d5457d, Confirmed: yes 20261127T230606Z-tech-lead-decision-f8a0707d, and the CAP-001 fix passing QE re-review (20261127T231840Z-qe-e2e-observation-a4a3760a; CAP-001 head 73c3bc8, now In Security/NFR). New engineer subtask cap-005-r3, adapter grugops-software-engineer-mid. Rebase base: grugops/ticket-to-pr-CAP-001 at 73c3bc8; Architect rebase notes in gf-arch11 note 20261127T231535Z-architect-design-decision-70701ec2. |
| 2026-11-27T23:25:14.655Z | observation | software-engineer | high |  | CAP-005 re-plan implementation (subtask cap-005-r3, Tech Lead note 20261127T230047Z-tech-lead-decision-73d5457d, tasks R0-R4). Not pushed, no PR. |
| 2026-11-27T23:25:14.703Z | observation | software-engineer | high |  | CAP-005 Workflow 05 gate, subtask cap-005-r3, at head 685848f on grugops/ticket-to-pr-CAP-005 (base CAP-001 73c3bc8). Recorded results, not a gate stamp (this host has none). Environment: Linux, isolated worktree. Gate run once on the final head, after `rm -rf node_modules dist coverage`. |
| 2026-11-27T23:31:13.985Z | observation | qe-e2e | high |  | CAP-005 QE re-review gate run (Workflow 04 step 12, Workflow 05), subtask cap-005-qe2. These are recorded results. They are not a gate stamp, because this host has none. |
| 2026-11-27T23:31:14.134Z | observation | qe-e2e | high |  | CAP-005 QE re-review result: BLOCKED_NEEDS_FIX. There is one blocking gap, gap 1. It is a residual of the original gap 1, in R1. Everything else passes. Subtask cap-005-qe2. Reviewed 73c3bc8..685848f. The gate results are in the companion gate observation. |
| 2026-11-27T23:31:14.274Z | observation | qe-e2e | high |  | CAP-005 QE re-review: tests added. Recorded as an observation, because this host refuses artifact-ref without a gate stamp. |
| 2026-11-27T23:32:05.797Z | failed-attempt | orchestrator | high |  | Cause: gate |
| 2026-11-27T23:35:40.573Z | decision | tech-lead | medium |  | Move: escalate |
