---
id: 20261213T200514Z-security-nfr-observation-09a5f70e
kind: observation
by: security-nfr
at: 2026-12-13T20:05:14.430Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - NFR-14
  - NFR-10
  - NFR-04
  - NFR-15
  - ASVS-V1.2.3
  - ASVS-V1.2.5
  - ASVS-V1.3.2
  - ASVS-V2.2.1
  - ASVS-V5.2.1
  - ASVS-V5.2.2
  - ASVS-V5.3.2
  - 20261213T200511Z-security-nfr-decision-875d1677
supersedes: 
seal: sha256:15655017143f8664e1dda67eb50ef26b477894c9497301a0b4cd7e7db8325729
---

Security/NFR trace (cap086-sec): CAP-086 reviewed at cefeeb2b (QE 10a71871) against NFR-14, NFR-10, NFR-04 and NFR-15, and ASVS L1 V1.2.3, V1.2.5, V1.3.2, V2.2.1, V5.2.1, V5.2.2 and V5.3.2.

Result: PASS_WITH_RISKS. Risks: R-086-1 LOW (G-2: a cut unknown key in `field` is escaped for controls and the ADR-0002 set, but printable non-ASCII shows), R-086-2 LOW `UNKNOWN - verify` (NFR-15 peak of adopt not measured; `ledger adopt` is not on NFR-15 "Applies to"). No required fix. The decision note of this task gives the evidence: 3 single-file runs (95/95) and CLI probes.
