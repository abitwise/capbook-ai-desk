---
id: 20261214T215600Z-orchestrator-decision-2a960fd4
kind: decision
by: orchestrator
at: 2026-12-14T21:56:00Z
verified_by: 
confidence: high
refs:
  - CAP-151
  - CAP-150
  - CAP-103
  - grugops/ticket-to-pr-CAP-151
  - d32c3710
supersedes: 
seal: sha256:6436b355b45ab0bed6ab7e0f758ad3f1c40b67a338f72e8423bed73490086a3b
---

gate-cap151 PASS at d32c3710 (single run, 9396/9396, 365 files, N=0, coverage 98.18/94.5/99.12/98.75; 21:20-21:55Z). Calibration file times in the gate: p4b-2 273.7 s, p4b 165.4 s, p4b-qe 99.0 s, against gate-cap149 (base aadbce40 tree) 386.6/352.2/167.4/66.6 s. CAP-151 moves Ready for Dev -> In Review. Route QE (grugops-qe-e2e): confirm the calibration assertions still bind (each boundary counted once, plain child), compare the CAP-103 log lines (n and bytes) base vs candidate, and mutate the counting so a double count or a missed boundary turns a test red. Heavy single-file runs need the suite lock, which the gate queue holds until about 23:10Z; QE uses light runs and static reading first and reports any lock-blocked probes rather than waiting.
