---
id: 20261214T221320Z-orchestrator-decision-e9f43af7
kind: decision
by: orchestrator
at: 2026-12-14T22:13:20Z
verified_by: 
confidence: high
refs:
  - CAP-090
  - a0e81a0a
  - fac2c8d9
  - NFR-14
  - ADR-0004
supersedes: 
seal: sha256:68e3eac9c265ccaa2b744691830f03f13d8f16d41628e4f94470e0d9f823eb12
---

CAP-090 QE PASS_WITH_GAPS (context cap090-qe notes af668538, 412ac1d4, cc370443; QE head fac2c8d9). LOW gaps G1, G2, G4 accepted by the Orchestrator under delegation; G3 INFO is the ADR-0004 gf-arch55 accepted residual. Moved In Review -> In Security/NFR because the change adds a no-listing read (readUnlistedFile) and an unlink path in .capdesk (NFR-14). Route grugops-security-nfr to review dev a0e81a0a plus QE fac2c8d9.
