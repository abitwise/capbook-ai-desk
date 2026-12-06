---
id: 20261129T231726Z-orchestrator-decision-1395c53b
kind: decision
by: orchestrator
at: 2026-11-29T23:17:26.201Z
verified_by: 
confidence: high
refs:
  - CAP-078
  - NFR-14
supersedes: 
seal: sha256:3febf33ad7f71f4dec0d931d0661b0a35d258cda0fbdfd04c5af1633c6810c00
---

CAP-078 accepted, 2026-11-29. Security PASS_WITH_RISKS (note bf9d6bd2; no required fix; nothing MEDIUM or higher). Accepted under UAT option A (owner delegation). R-076-2 is closed as fixed once CAP-078 is Done.
Risks accepted under the owner's delegation:
- R-078-1 INFO: a RangeError becomes `not an entry`; it fails closed.
- R-078-2 LOW, already present: parseLedger accepts non-canonical lines (CRLF, spaces, invalid UTF-8), and the write path appends and commits after them. Doctor's raw-byte chain check catches it. Fix route: CAP-009 step 2a (the chain check before each write), carried to CAP-009's ticket. It becomes MEDIUM if step 2a is dropped.
Carried unchanged: R-076-1 (CAP-079), R-064-2b, R-076-3, gf-arch33.
Merge: integration batch 13 into local main 9614e79. Full gate run on its own (Security's merged-tree probes found no interaction with CAP-008). Moved In Security/NFR -> Ready for UAT -> In UAT.
