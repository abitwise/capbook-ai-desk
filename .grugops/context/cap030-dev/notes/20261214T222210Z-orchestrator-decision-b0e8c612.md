---
id: 20261214T222210Z-orchestrator-decision-b0e8c612
kind: decision
by: orchestrator
at: 2026-12-14T22:22:10Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - ADR-0034
  - ADR-0002
  - D-030-1
  - D-030-2
  - effb19b4
supersedes: 
seal: sha256:7560aafa80bd3e56ea9f406563681494e87ef797e2779f8303db9e45ae9a228d
---

Dispatch CAP-030 (render computed blocks for the M0 kinds) to grugops-software-engineer-senior per Tech Lead plan effb19b4 (context cap-030). Blockers cleared: D-030-1 ruled option A by the owner (ADR-0002 rule 4 and ADR-0034 decision 1b, Architect commit c0cf52d9, note 9a123a1c in cap030-arch2); D-030-2 accepted; CAP-023 merged into main at 39210dba (batch 48). Cut the branch grugops/ticket-to-pr-CAP-030 from current local main. E-1 (book.test.ts registry +7 rows) and E-2 (out-of-band-read.test.ts timeouts, CAP-112 rule) are planned E-lines awaiting the owner's signature; no other existing test edits without listing them. Full-suite and heavy runs need the suite lock (held by the gate queue until ~00:10Z); report lock-blocked runs instead of waiting.
