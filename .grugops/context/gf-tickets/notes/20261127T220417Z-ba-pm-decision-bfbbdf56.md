---
id: 20261127T220417Z-ba-pm-decision-bfbbdf56
kind: decision
by: ba-pm
at: 2026-11-27T22:04:17.070Z
verified_by: 
confidence: medium
refs:
  - CAP-043
  - EPIC-001
  - FEAT-007
  - ADR-0005
  - NFR-02
  - NFR-11
  - req:FR-01
  - req:FR-06
  - req:FR-25
supersedes: 20261127T220029Z-ba-pm-decision-e885ab38
seal: sha256:35931e810bef8c468900d7b72c11f0dcc9020aa5e2bf46aaf1ddf3204d33bd9e
---

Revised ticket (supersedes the previous note for this ticket; revised for owner decisions 1 to 16, context owner-decisions) CAP-043 "M0 acceptance run on both harnesses and in forced role-load mode", memory-bank/plans/tickets/CAP-043.md (Workflow 03).

Column: Backlog. Size: M. Priority: P1. Epic: EPIC-001. Feature: FEAT-007.

Value: EPIC-001 is done only when its exit criterion holds (design section 17). Value: proof that the desk works end to end on two harnesses with every number verified.

Scope: 3 items; out of scope: The M6 conformance suite and its scenario format.

Acceptance: 2 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-02: M0 scenarios pass on Claude Code and Antigravity CLI, plus Claude Code in forced role-load mode, judged on book state; at most 3 attempts per scenario, count recorded; NFR-11: setup to first verified status pack within 1 harness session, timed and recorded.

Dependencies: Every EPIC-001 ticket on the exit path: all of CAP-001 to CAP-048 except CAP-004, CAP-009, CAP-018, CAP-019, CAP-020, CAP-032, CAP-038, CAP-044 and CAP-045. CAP-049 runs its evaluation cases on the status packs this run produces (owner decision 16); it does not gate the exit. A human operator with both harnesses (design section 15).

Readiness: Not Ready: its dependencies include blocked tickets.
