---
id: 20261129T184305Z-orchestrator-decision-750ba49c
kind: decision
by: orchestrator
at: 2026-11-29T18:43:05.067Z
verified_by: 
confidence: high
refs:
  - CAP-010
  - CAP-011
  - CAP-020
supersedes: 
seal: sha256:a27cbd7d6369514c45d546f0346fdf89e132206b35d1239c9e3f674fe7524bca
---

Routing after BA/PM gf-plan45 (note 20261129T184240Z-ba-pm-decision-eb97a195), 2026-11-29.
CAP-010 start items, as of now:
- met: 1 (CAP-007/066/015 on local main), 6 (A1/A2, gf-arch42), 7 (NFR-15 exists, gf-arch41);
- open: 2 (CAP-012 then CAP-072 on main; both accepted, waiting in Ready for UAT for the owner's push), 3 (CAP-067 on main; in delta QE), 4 and 5 (the owner rules P1; P1 now only decides whether criterion 23 exists).
CAP-010.md is at 65534 of its 65536-byte budget. Start item 7 is recorded here and not in the ticket. Before the next CAP-010 edit, BA/PM condenses its older Readiness history first.
Carried to the next plan touch of each ticket (no extra round now):
- CAP-010 and CAP-020: add an NFR-15 line under NFRs touched (gf-arch41);
- CAP-011: whether the `--instruments <draft>` file refuses aliases is UNKNOWN - verify with the Architect; the master writer stays under the 16 MiB instruments.yaml bound (gf-arch42 A2); update the old cut-line example;
- CAP-020: update the old cut-line example to ADR-0007 gf-arch42.
