---
id: 20261129T113735Z-orchestrator-decision-3ee4e62d
kind: decision
by: orchestrator
at: 2026-11-29T11:37:35.904Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - NFR-08
  - NFR-14
supersedes: 
seal: sha256:1d7bf4bc274db5c1d80315a4d1f2cea51b4a3c4dba6cabb9c2e8737d539d6405
---

Routing after Compliance cap-015-comp (note 20261129T113703Z-compliance-officer-decision-0c8593ba), 2026-11-29: PASS_WITH_RISKS, no blocker (compliance_regime empty, lean: regime items advisory; product obligations design s11, NFR-03, NFR-08, NFR-14 met). Data class: confidential personal financial data of the owner; account ids may hold real account numbers in plaintext.
- C3 LOW, a REQUIREMENT on the G1 fix (cap-015-tl9 and the engineer task that follows): the store TypeError uses a fixed message with no zod issue text and no row values, with a test pinning that; Security/NFR delta verifies it. Deadline: before CAP-015 leaves In Security/NFR.
- Accepted under the owner delegation (low/advisory; risk owner Olger Oeselg): C1 (no purge path for immutable history; before M0 release), C2 (raw Node error paths in INTERNAL_ERROR; rides with CAP-007 S1), C4 (book files 0644 on shared machines; before M0 release), C5 (docs must disclose that book contents go to the model provider; import `source` free text rule for CAP-017; disclosure before M0 release). BA/PM gf-plan27 places C1, C4, C5 with the Security N2-N4 deadlines and the CAP-064 trigger wording.
Advisory, not answered: whether data-protection law applies if the product is run for other people; a named human must answer before that.
