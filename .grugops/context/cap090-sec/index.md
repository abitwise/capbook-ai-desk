<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap090-sec

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T22:13:20Z | decision | orchestrator | high |  | CAP-090 QE PASS_WITH_GAPS (context cap090-qe notes af668538, 412ac1d4, cc370443; QE head fac2c8d9). LOW gaps G1, G2, G4 accepted by the Orchestrator under delegation; G3 INFO is the ADR-0004 gf-arch55 accepted residual. Moved In Review -> In Security/NFR because the change adds a no-listing read (readUnlistedFile) and an unlink path in .capdesk (NFR-14). Route grugops-security-nfr to review dev a0e81a0a plus QE fac2c8d9. |
| 2026-12-14T22:18:08.766Z | observation | security-nfr | high |  | CAP-090 Security/NFR evidence and trace (task cap090-sec). NFRs reviewed: NFR-14, NFR-10. ADR: ADR-0004 step 6 (gf-arch55). Result: PASS_WITH_RISKS (decision note of this context). Code read: `git diff a0e81a0a~1 a0e81a0a -- src/` (read.ts readUnlistedFile, lock.ts releaseText); QE files at fac2c8d9 read. Linux, Node v26.14.0. Suite lock not touched; no full or heavy run. |
| 2026-12-14T22:18:27.994Z | decision | security-nfr | high |  | CAP-090 Security/NFR result: PASS_WITH_RISKS. Dev a0e81a0a plus QE fac2c8d9 (grugops/qe-CAP-090). Config: lean, ASVS L1, block_on high, compliance_regime empty; the lock holds only host and pid, so no Compliance hand-off. Evidence and probes: observation 0f84b7a4 (this context). Inputs: dev f1a2d1d3, 467d10ec; QE af668538, 412ac1d4, cc370443; routing e9f43af7; ADR-0004 step 6 gf-arch55; NFR-14; CAP-064 R-064-1; CAP-087 R1 (2313b288). |
