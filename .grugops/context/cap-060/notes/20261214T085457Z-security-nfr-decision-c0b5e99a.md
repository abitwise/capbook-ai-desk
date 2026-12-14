---
id: 20261214T085457Z-security-nfr-decision-c0b5e99a
kind: decision
by: security-nfr
at: 2026-12-14T08:54:57.353Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - cap060-sec
  - NFR-01
  - NFR-03
  - NFR-10
  - NFR-14
  - NFR-15
  - a836d32a
  - ec146d33
supersedes: 
seal: sha256:4ed7589082725b2aa394027af6e3bcfed526be008bf5091bf366e8d3579c2700
---

Security/NFR result for CAP-060, task cap060-sec: **PASS_WITH_RISKS**. Product d6952244 (`grugops/ticket-to-pr-CAP-060`) and QE c9031a02 (`grugops/qe-CAP-060`); batch them together. There is no required fix and no finding. Evidence, checklist and probes are in observation a836d32a.

NFRs reviewed: NFR-01, NFR-03, NFR-10, NFR-14 and NFR-15. ASVS L1: V1.2.5, V2.2.1, V5.2.1, V5.3.2 and V15.3.1 PASS; the rest is n/a. No new data flow, egress or exposure: git runs with no shell and literal pathspecs, the new read is under gitRead's limits and fails closed, messages are fixed text, and a write under a once-deleted path cannot leave the book root (probe P2). The change strictly improves on base for every fault it targets. It also improves G2: at base the owner's `d/notes.txt` was staged in the index and every write jammed (probe P4).

Accepted risks. The risk owner is the owner, under delegation, as for K7, N2 and N3:
- R1 (QE G1) LOW, pre-existing. Init leaves a half-made book when HEAD names a branch whose ref points at a missing object. Fix owner: the BA/PM follow-up (cap060-ba). Deadline: before the M0 release.
- R2 (QE G2) LOW, latent. An owner directory at a deleted path leaves the delete uncommitted, and doctor reports it. Fix owner: the BA/PM ruling (cap060-ba). Deadline: before the first delete command.
- R3 (new, the M20 surface) LOW, pre-existing (same at base), latent. A symlink at a deleted path is committed into HEAD by the next write, and the writer returns the pair. Doctor reports it. Same class as CAP-097 R-S4. Direction for the Tech Lead: at a delete-state path, stage only the removal and never on-disk content; this would also close R2. Fix owner: BA/PM, to fold it into the G2 ruling or follow-up. Deadline: before the first delete command.
- R4 (QE G4) INFO. The N2 orphan blocks the next store until it is moved. It fails closed and is reported.
- R5 (QE G5) UNKNOWN - verify. macOS git behaviour; owner the Orchestrator, at the CI run on merge.

Compliance: compliance_regime is []. The change adds no field, flow, egress or retention of financial data, so it is not handed to the Compliance Officer. That follows the CAP-097 precedent (Security PASS_WITH_RISKS, then UAT).

Board: In Security/NFR -> **Ready for UAT** (this role owns the move). Not pushed; main not touched.
