---
id: 20261214T092846Z-security-nfr-decision-7a745377
kind: decision
by: security-nfr
at: 2026-12-14T09:28:46.510Z
verified_by: 
confidence: high
refs:
  - CAP-146
  - cap146-sec
  - 20261214T092843Z-security-nfr-observation-59fccb5a
  - 20261214T092427Z-orchestrator-decision-bfae8189
  - 20261214T092322Z-qe-e2e-decision-e2306bca
  - 20261214T085457Z-security-nfr-decision-c0b5e99a
  - NFR-10
  - NFR-14
  - NFR-15
  - ADR-0026
  - branch:grugops/ticket-to-pr-CAP-146@e0bd4cbd
  - branch:grugops/qe-CAP-146@1b91fcda
supersedes: 
seal: sha256:3d135785fbe478d99200164d3eaccd5abc66274042440f086572f9da70d08c67
---

Security/NFR result for CAP-146, task cap146-sec (brief: Orchestrator bfae8189): **PASS_WITH_RISKS**.

- Candidate: product e0bd4cbd (`grugops/ticket-to-pr-CAP-146`) with QE 1b91fcda (`grugops/qe-CAP-146`). Merge them together.
- There is no required fix and no finding.
- The evidence, the checklist and probes S1 to S5 are in the observation note that this decision refs.

NFRs reviewed: NFR-10, NFR-14 and NFR-15, plus ADR-0026 gf-arch21. ASVS L1 V1.2.5, V5.3.2 and V15.3.1 PASS; the rest is n/a.

## Closed
- **CAP-060 R1** (c0b5e99a), effective on merge.
- **G1b**, the MEDIUM fail-open commit on the owner's branch (QE 31d3c702). It is closed on the files and reftable backends, loose and packed refs, a gitfile, and a promisor partial clone. The promisor case is new evidence here: the base committed a book there, the candidate refuses with exit 2, and init spawns no fetch.

## Accepted risks (observation; risk owner Olger Oeselg under delegation)
- **S-1: LOW, pre-existing (same at base), not a regression.**
  - The shape: HEAD unborn, a ref that sorts first naming a missing object, and history on another branch. init makes a whole book as a new root commit, exit 0. No owner commit or file is changed.
  - Fix direction: `for-each-ref --format=%(refname)`. It also changes the out-of-scope unborn case that QE pins, so it needs a BA/PM ruling first.
  - Fix owner: BA/PM. Deadline: before the M0 release.
- **G-6: INFO.** Merge order. R1's init class is fully closed only with CAP-060 also on main. Owner: Orchestrator.
- **G-5 and G-4/M3: INFO.** No change asked.
- **UNKNOWN - verify:**
  - macOS git: Orchestrator, at the CI run on merge;
  - lazy fetch of a truly promised missing tip by the unchanged `for-each-ref`: pre-existing, INFO, Orchestrator.

## Gate condition
The ticket stays in In Security/NFR until gate-cap146 is green at 1b91fcda. Green means all of these:
- the gate-form run exits 0;
- N = 0 with no guard line;
- `skip-integrity.js` exits 0;
- `npm test -- --maxWorkers=1` exits 0.

Then this result allows In Security/NFR -> Ready for UAT. The Orchestrator moves the row; I did not move it. A red gate run returns the ticket to In Development, and this result does not cover it.

## Compliance
None: compliance_regime is [], and there is no new data flow.
