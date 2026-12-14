---
id: 20261214T001753Z-security-nfr-observation-6f67ac56
kind: observation
by: security-nfr
at: 2026-12-14T00:17:53.915Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - cap128-sec
  - NFR-01
  - NFR-10
  - NFR-14
  - NFR-15
  - FR-02
  - FR-04
  - ASVS-V2.1.1
  - ASVS-V2.2.1
  - ASVS-V5.2.1
  - ASVS-V1.2.3
  - 20261214T001751Z-security-nfr-decision-6372198c
supersedes: 
seal: sha256:1231abf2f0d83a9cc40cc1be427be45d0e4b9059a9d9ae26ebcfbd7b0e7a7604
---

Security/NFR trace (cap128-sec): CAP-128 reviewed at candidate 3f113aeb (QE 024a44da) against NFR-01, NFR-10, NFR-14 and NFR-15, FR-02 and FR-04, and ASVS L1 V2.1.1, V2.2.1, V5.2.1 and V1.2.3.

Result: **PASS_WITH_RISKS**, with no required fix. Four LOW risks:
- **R-128-1:** owner-accepted availability cost of R1.
- **R-128-2:** closes at merge.
- **R-128-3:** NFR-15. The Set of ids was measured at 5.0 MiB (25 B/id) at the 205,676-id bound, about 0.4% of the read heap. No test pins it.
- **R-128-4:** CAP-023 and CAP-086 inherit the rule by code read. The CAP-128 cases must run in the gate of the first tree that joins them.

Evidence is in this task's decision note: 109/109 single-file under `taskset -c 0`, and a bounded heap probe.
