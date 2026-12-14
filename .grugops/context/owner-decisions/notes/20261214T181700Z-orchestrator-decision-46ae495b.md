---
id: 20261214T181700Z-orchestrator-decision-46ae495b
kind: decision
by: orchestrator
at: 2026-12-14T18:17:00Z
verified_by: 
confidence: high
refs:
  - OQ-149-2
  - OQ-150-1
  - CAP-149
  - CAP-150
  - CAP-151
  - CAP-152
  - 8f71eed0
  - 28e33095
  - 03b48cc1
supersedes: 
seal: sha256:f762124cf359b4e4a8ef3472c0640357b501566531a8623509d65ef2a98c026a
---

Owner answer from chat, 2026-12-14, verbatim: "Batch once; CAP-150 target 1200 s – Olger".

**1. OQ-149-2 is answered: an integration batch is gated ONCE.** This supersedes the two-run batch rule from owner decision 8f71eed0, repeated in 28e33095, which was never in AGENTS.md. Applied now:
- I stopped my own queued scripts (queue3/4/5 script pids only). The in-flight gate-cap091, which uses the old gate.sh with npm test, runs to its end.
- queue6.sh then runs, all through gate2.sh (one full run, no npm test):
  1. b48r1, batch 48 once at 39210dba;
  2. m151, the CAP-151 base-vs-candidate measurement;
  3. gate-cap090;
  4. gate-cap149;
  5. gate-cap151.

**2. OQ-150-1 is answered: the CAP-150 target is 1200 s** for a full local one-core suite run.

Feasibility flag from the Tech Lead analysis (03b48cc1): with every heap child kept, a one-core full run cannot go below about 1345 s. The S1+S2 slice (CAP-151 and CAP-152) reaches about 1850 s.

1200 s therefore needs one of these:
- 2 local cores (OQ-150-3): about 940 s after S1+S2;
- the S3 fixture cache plus S4, warm: about 1500 s, still short;
- the T1/T2 tier split, which changes the AGENTS.md "No filter in the gate run" rule;
- fewer calibration shapes, which the Tech Lead does not recommend.

These go to the owner as a choice. Next: the Tech Lead updates the CAP-150 plan against 1200 s.
