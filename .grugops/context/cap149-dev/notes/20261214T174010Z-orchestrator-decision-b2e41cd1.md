---
id: 20261214T174010Z-orchestrator-decision-b2e41cd1
kind: decision
by: orchestrator
at: 2026-12-14T17:40:10Z
verified_by: 
confidence: high
refs:
  - CAP-149
  - CAP-150
  - 8dbf9339
  - 92542267
  - grugops/integration-batch-48
supersedes: 
seal: sha256:96e048805dbe63c90b314144faa469a94d0319f55389888ffe6628eb9965ea90
---

**Batch 48 cut** at /tmp/capdesk-b48, branch grugops/integration-batch-48, from main aadbce40 (which holds batch 47). Clean `--no-ff` merges, in order:
- CAP-145 QE b32e5a69 → 40629bdf;
- CAP-023 QE 27fc430f → d598d2ce;
- CAP-146 QE 1b91fcda → 39210dba.

npm ci, typecheck and lint all give 0. queue4.sh waits for queue3 (gates cap091 and cap090, until about 20:00Z), then gates batch 48 twice with gate2.sh. npm test is kept because the owner has not yet confirmed the single run; skipping it is opt-in through SINGLE_RUN=1.

**CAP-149 → development** (cap149-dev, mid), per the Tech Lead plan 8dbf9339. The base moves from f77493e4 to the current main aadbce40, because batch 47 has landed. Phase B, the lock runs, starts after the batch 48 gate. That is lock-blocked until about 22:30Z, so a single failed mkdir there is the expected outcome, and the engineer reports it.

**CAP-150 split accepted** (Tech Lead 92542267): Part A (calibration, about 415 s) and Part B (NFR-15 command files, about 93 s). BA/PM cuts two child tickets (cap150-split).

**Orchestrator decision:** the S1 and S2 slice may enter development before OQ-150-1 (the target) is answered, because it helps under every target. The owner still signs every E-line (A-E1..A-E4, B-E1..B-E4) before merge.
