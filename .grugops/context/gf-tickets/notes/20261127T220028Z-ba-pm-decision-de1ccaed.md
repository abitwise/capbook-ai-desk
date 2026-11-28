---
id: 20261127T220028Z-ba-pm-decision-de1ccaed
kind: decision
by: ba-pm
at: 2026-11-27T22:00:28.437Z
verified_by: 
confidence: medium
refs:
  - CAP-028
  - EPIC-001
  - FEAT-005
  - ADR-0008
  - NFR-01
  - NFR-07
  - req:FR-05
supersedes: 20261127T215526Z-ba-pm-decision-38f5e716
seal: sha256:c4ab33baa6956177955f1f38b9333773eedf617376d79d1289486014ff227c3a
---

Revised ticket (supersedes the first-cut note; revised after gf-arch2 published ADR-0009 to ADR-0015) CAP-028 "Pack builders for Desk Lead and Strategist", memory-bank/plans/tickets/CAP-028.md (Workflow 03).

Column: Backlog. Size: S. Priority: P1. Epic: EPIC-001. Feature: FEAT-005.

Value: The Desk Lead routes every workflow and the Strategist runs setup. Value: each gets the context its role card names (design section 6.3).

Scope: 2 items; out of scope: Bookkeeper (CAP-029).

Acceptance: 3 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-01: 0 differing bytes between two runs on the same book, policy version and as-of, under different TZ, locale and clock, on Node 22/24/26, Linux and macOS; NFR-07: 0 packs over their role's `pack_budget_bytes`; 0 required sections dropped; every skipped section listed under `## Omitted`.

Dependencies: CAP-026. CAP-034.

Readiness: Meets every Definition of Ready check. Held in Backlog only because Ready is at its WIP limit of 8 (riskiest and earliest tickets first). Move to Ready when a slot frees.
