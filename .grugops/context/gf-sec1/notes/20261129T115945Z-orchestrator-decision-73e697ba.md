---
id: 20261129T115945Z-orchestrator-decision-73e697ba
kind: decision
by: orchestrator
at: 2026-11-29T11:59:45.406Z
verified_by: 
confidence: high
refs:
  - CAP-065
  - CAP-008
  - CAP-010
supersedes: 
seal: sha256:da8fdcb35cd0cd3b60edc890a7d027a69f9b00dc1fb705983b08516e7a9a300c
---

Routing after gf-sec1 (Security note 20261129T115845Z-security-nfr-decision-29a5fd8f), 2026-11-29. S1 stays LOW. CAP-010: no match (FULL_ID and VERSION_NAME patterns, reads via read.ts; condition if CAP-010 builds the read itself). CAP-008: matches as planned (headBlob puts a ledger path into git argv; an uncontained git failure carries argv and stderr to run(); reproduced a forged `capdesk:` line). Way out without waiting for CAP-065: the CAP-008 plan adds Security section 4 (every git call with a ledger path catches every error into GIT_FAILED with fixed text and never rethrows; gitRead refused-subcommand error with fixed text; a failing-git seam test; a forged-ledger CLI test). Otherwise CAP-065 must be Done before CAP-008 is pulled, and S1 is MEDIUM at CAP-008. New trigger 4 wording (Security section 6) replaces CAP-065 T4 and the S1 deadline item 3. Ledger and install.json paths count as book text. Queued: Tech Lead cap-008-tl8 (plan amendment, section 4) and BA/PM gf-plan31 (CAP-065 trigger 4 wording, CAP-010 open line closed as no match, CAP-008 match and way out recorded).
