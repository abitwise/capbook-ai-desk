---
id: 20261206T115933Z-qe-e2e-observation-ec801afb
kind: observation
by: qe-e2e
at: 2026-12-06T11:59:33.469Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - NFR-15
  - 20261206T101937Z-tech-lead-decision-4b30db7f
supersedes: 
seal: sha256:331e037f76a4d2697588051b06152de9bdd9bcc0a0ba75901dafaef6766e09a5
---

QE/E2E, subtask cap-022-qe. Criterion 18 and NFR-15, maxRSS above the heap limit (point 3 of the QE task).
Verdict: consistent. --max-old-space-size=1536 caps the V8 old generation, not process RSS. RSS also holds the young generation, code space, the node binary and ICU data, and off-heap buffers (the up to 16 MiB file reads). The criterion's pass condition is "exits 0, not a heap OOM abort"; maxRSS and wall time are recorded, never asserted. NFR-15 says "completes under a 1536 MiB heap", not under 1536 MiB RSS. Other heavy children in this suite show the same pattern (for example CAP-011 criterion 16: maxRSS 1320 MiB; CAP-103 part h: 1380 MiB, same cap).
Measured (my run of the engineer's builder, same book, a child that runs compute --json and does not JSON.parse the 37981036-byte stdout):
- heap 1536: exit 0, maxRSS 1456 MiB, wall 24093 ms;
- heap 1280: exit 0, maxRSS 1387 MiB, wall 27330 ms;
- heap 1152, 1024, 896, 768, 640, 512: SIGABRT, "JavaScript heap out of memory" (ineffective mark-compacts).
So compute's peak heap at every writer bound is between 1152 and 1280 MiB: headroom of 256 to 384 MiB (about 17 to 25%) under the 1536 MiB cap. The engineer's 1574 MiB and the gate run's 1525 MiB include the test child's own JSON.parse of the 38 MB output, which is test overhead, not compute.
Risk (not blocking): the headroom is modest. A later ticket that keeps more per row (CAP-023 extends data) can cross the cap; the heavy test catches that as an abort.
Shape deviations from criterion 18's text, accepted as heavier than asked: cash rows cycle every three-capital currency (258835 rows, most FX_NEVER, so the unvalued list is in the output); instruments.yaml is the JSON-flow master text at the P4 bound (105240 rows) placed by hand and recorded in the ledger, not written by instruments set; 12 of the 201366 rates are needed, so the weights path with 185032 sleeves runs (asserted). The criterion says "built at test time through the core writers"; the positions, policy and prices bytes come from the core serializers, the master does not. For the Tech Lead as NFR-15 owner.
