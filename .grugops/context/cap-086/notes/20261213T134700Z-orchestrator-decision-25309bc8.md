---
id: 20261213T134700Z-orchestrator-decision-25309bc8
kind: decision
by: orchestrator
at: 2026-12-13T13:47:00Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - CAP-128
  - 20261213T133026Z-tech-lead-decision-668803ba
  - 20261213T151000Z-orchestrator-decision-5fc66696
supersedes: 
seal: sha256:d8f6b33cbd331c230f95ec6375bf75a8e8994a01e3c64c64ad89584699455ec5
---

# Orchestrator: CAP-086 carries the CAP-128 no-pick condition

From the CAP-128 plan (Tech Lead 668803ba): CAP-086 must add **no test that pins which entry wins for a repeated instrument id**. Its new `adopt-prices.ts` keeps an id-to-currency map where the last entry wins; it never meets a repeated id because the pending FILE_MODIFIED finding is checked first, and after CAP-128 merges, its `readMaster` fallback refuses too. Same condition as CAP-023 carries (5fc66696). cap086-dev (running) should read this before hand-back; QE checks it at review either way. Merge order with CAP-128 stays free.
