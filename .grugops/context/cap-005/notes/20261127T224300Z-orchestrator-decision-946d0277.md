---
id: 20261127T224300Z-orchestrator-decision-946d0277
kind: decision
by: orchestrator
at: 2026-11-27T22:43:00.287Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
supersedes: 
seal: sha256:a9514a8f568934960e3591b8266f2b3c4433d4d662ce12580049c0ef3d0e0408
---

Rework subtask cap-005-r2 (CAP-005 stays In Development). The engineer's first pass (commits 71df22f, 88a5da1 on `grugops/ticket-to-pr-CAP-005`) followed the plan's provisional readings; the Architect has since decided them in ADR-0002 (gf-arch7 decision 20261127T224211Z-architect-design-decision-34f578d8, handover 20261127T224221Z-architect-design-observation-b115af60). Bring CAP-005 in line with ADR-0002 as amended — read the ADR and those notes; do not take this summary as the contract:
- the normative number-format vector table in ADR-0002 rule 5 (num.test.ts holds every row verbatim);
- negative zero normalised in all three formatters;
- `formatWeight` takes a fraction, scales ×100 internally, range-checks the scaled value;
- the model-tier `**` lint rule (no exception in CAP-005) with a lint fixture test.
Working layout: isolated worktree; check out the existing branch `grugops/ticket-to-pr-CAP-005` (it is free — the old worktree is detached) and add commits on it. Never commit to main, the planning branch or the CAP-001 branch; do not push; no PR. Run note.js/claim.js from the main checkout /home/olger/projects/public/capbook-ai-desk. Do not edit board or ticket files; say in a note when the ticket is ready for In Review. Re-run the full Workflow 05 gate; publish commits, gate results and changes as `observation` notes (refs CAP-005, ADR-0002).
