---
id: 20261209T200402Z-orchestrator-observation-fa3a66ba
kind: observation
by: orchestrator
at: 2026-12-09T20:04:02.459Z
verified_by: 
confidence: high
refs:
  - CAP-137
  - CAP-053
supersedes: 
seal: sha256:a0dd1bc22de8a3fed35bf706320d0a16e312b86e5b3e1850f5edf16db255a84b
---

Hosted CI run 48383898881 on main 755d5338 (batch 43: CAP-137, CAP-053) is green on both legs and the totals job. macOS job 148589011435 took 45m45s, Ubuntu job 148589011864 took 24m37s. Both: 323 files, 8804/8804, 0 TestTimeoutError, 0 ETIMEDOUT.
CAP-137 criterion 6, per signed line (macOS / Ubuntu, T 10_000 each):
- E-1 cap105-hints.test.ts:130 "a symbolic link and a directory: T7": 1609 ms / under 300 ms (not listed).
- E-2 compute.test.ts:530 "criterion 24: stored strings ...": 3404 ms / 589 ms.
- E-3 out-of-band-read.test.ts:209 "a clean book gives no scan warning": 1818 ms / 378 ms.
CAP-053 S-053-2 check (option b): the five package-files.test.ts cases on macOS took 818, 323, 517, 401 and 383 ms (file 2443 ms); Ubuntu 508 ms at most. The npm pack case is under 3500 ms with no ETIMEDOUT, so no follow-up is sized.
Observation for BA/PM (not a CAP-137 or CAP-053 criterion): on this macOS leg, light cases with no declared timeout reached 50% or more of the 5000 ms default. Read from source (it-call options, enclosing describe options, file setConfig): positions-import-input.test.ts:262 4678 ms (94%), positions/store.test.ts:263 2916 ms, compute.test.ts:749 2776 ms, cap008-doctor-qe2.test.ts:180 2641 ms, compute.test.ts:377 2519 ms. Several .each or template-titled cases between 2500 and 5000 ms were not mapped and need the same check. Log copy: /tmp/claude-1000/s/303344377090/scratchpad/r43/148589011435.clean.
