---
id: 20261214T081655Z-orchestrator-decision-667dc20f
kind: decision
by: orchestrator
at: 2026-12-14T08:16:55Z
verified_by: 
confidence: high
refs:
  - CAP-136
  - cap136-uat
  - cdc5a69d
  - ecadf64c
supersedes: 
seal: sha256:1fe25dd59426afe401cd9ef3590f4bd849d342373e4511c345077a2a94389c8f
---

cap136-qe PASS (cdc5a69d, 6f06ddbf, 66cb308a); Security/NFR not triggered (test only, no risk surface). QE gaps: G1 LOW (candidate reads five inline names from a hand-kept list; closes only if QE bfb02e4c merges with the candidate), G2 cosmetic (control char in a bad name prints raw), G3 hosted/case-insensitive disk unverified, G4 = R-136-2 open until CAP-036..038. Under ecadf64c I accept G1 and G2 as LOW, risk owner Olger Oeselg. The Windows reserved device names / trailing dot-or-space point is outside ADR-0016 rule 2 as written; recorded for the Architect, not routed tonight. Merge condition: grugops/qe-CAP-136 bfb02e4c merges with grugops/ticket-to-pr-CAP-136 5b168f35 in one batch (expected 342 files, 9091 tests at this base). UAT: test-only, so by the CAP-140 precedent no UAT pack; cap136-uat is closed by this note and the owner is asked directly: "Do you accept CAP-136 (NFR-13 unit test that every core-created layout name is Windows-safe and case-unique) at product 5b168f35 with QE bfb02e4c, G1/G2 accepted LOW, R-136-2 open until CAP-036..038?" No E-lines. Ready for UAT -> In UAT (owner).
