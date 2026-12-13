---
id: 20261213T172000Z-orchestrator-decision-25399a14
kind: decision
by: orchestrator
at: 2026-12-13T17:20:00Z
verified_by: 
confidence: high
refs:
  - CAP-140
  - 20261213T141436Z-qe-e2e-decision-b007a925
  - 20261213T140833Z-software-engineer-observation-f7597776
  - branch:grugops/ticket-to-pr-CAP-140
  - 8f71eed0
supersedes: 
seal: sha256:5c704a46bf9998913a45963127f78d5490b32c3f243d114445367c4684ee4eaa
---

# Orchestrator: owner accepts CAP-140; E-1..E-2 signed by name; integration batch 46 queued for the suite lock

Owner disposition, verbatim: "CAP-140 E-1..E-2 – Olger" (2026-12-13), given in answer to "accept it and sign 'CAP-140 E-1..E-2'", following the CAP-139 precedent (75d2af77).
- CAP-140 accepted by Olger Oeselg at head cda8e3d2 (QE PASS b007a925). E-1 a7ab1111 (`approval-qe.test.ts`, close :897) and E-2 cda8e3d2 (`compute.test.ts`, close :915), T = 10_000 each, both signed by name.
- It merges in integration batch 46, gated twice (owner practice 8f71eed0) under the local limits (`taskset -c 0`, `--maxWorkers=1`, 5400 s), about 2.5 h. **Lock order:** batch 46 runs next after cap086-dev releases the suite lock, ahead of CAP-128's two runs, because it is the only owner-accepted work. If the owner accepts CAP-039 (UAT-CAP-039) before the batch is cut, CAP-039 joins batch 46 to share the gate runs. The batch is cut only when the lock is free, because planning fast-forwards wait while a batch is open.
- CAP-140 closes after the owner push and a green hosted run (criterion 6), with the survey of the hosted run(s).
