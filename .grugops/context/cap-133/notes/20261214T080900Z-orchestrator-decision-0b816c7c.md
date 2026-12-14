---
id: 20261214T080900Z-orchestrator-decision-0b816c7c
kind: decision
by: orchestrator
at: 2026-12-14T08:09:00Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - cap133-sec
  - 8bf3c74f
  - 441193c1
supersedes: 
seal: sha256:e6d4ed877b8a42ca5d9566a3e154b33e90cbffbd9d6e138f00475a9e9ea1f8ea
---

Routing cap133-sec -> grugops-security-nfr. CAP-133 is In Security/NFR after QE PASS with gaps (8bf3c74f, 8c75f44c) at product 1c0c6359, QE branch grugops/qe-CAP-133 0b2dbaf5 (one QE file that must merge with the ticket). Rule on: whether this test retires the R-123-1 forward condition 441193c1; G-1 (copy or Map retention caught only by the QE file); G-2 (deep copy not catchable by this approach: keep a narrow review condition or accept LOW); G-4 / R-133-1 (`v8.queryObjects` experimental, macOS and CI unverified); G-5 (timeouts on a shared core). Single-file vitest under `taskset -c 0` only; do not take the suite lock (held by the overnight chain, then batch 47). Never `git stash`, push, or touch main. Outcome PASS / PASS_WITH_RISKS / FAIL; risks rated; move In Security/NFR -> Ready for UAT (or back); Board line; stage only your own files; `claim.js done cap133-sec`. LOW risks may be accepted by the Orchestrator under ecadf64c; MEDIUM needs a written recommendation.
