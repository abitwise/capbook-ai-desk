---
id: 20261213T102000Z-orchestrator-decision-1031e482
kind: decision
by: orchestrator
at: 2026-12-13T10:20:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - CAP-025
  - CAP-026
  - 20261213T101244Z-ba-pm-decision-1de2eab4
  - 20261213T101244Z-ba-pm-observation-bf1c6b9e
supersedes: 
seal: sha256:e6d92a9862c92145a8e034f13b01497dfca1c34636b11bc139af2844dafb6d96
---

# Orchestrator: route CAP-024 open items A1 to A4 to the Architect (task cap-024-arch)

Request type: refinement (design step). BA/PM's DoR re-check (decision 1de2eab4) kept CAP-024 in Backlog on a single failing item: "no major unresolved blocker". Four design questions are open. They are listed in that note and in the ticket's readiness entry `cap-024-ba`:
- A1: what `prices` holds when the policy head or the positions head is missing (criterion 7).
- A2: whether `run start` reads the versions and prices files (ADR-0017 d14). If it does, where a read fault sits in the ADR-0026 write order, and whether it refuses or is recorded. NFR-15 applies.
- A3: whether the CAP-082 rule covers the run number when `runs/` cannot be listed.
- A4: the manifest reader's fault code, whether the 16 MiB read bound applies, and the write cap on the manifest writer.

## Ask
Answer A1 to A4 in an ADR (a new one, or an amendment to ADR-0006, ADR-0017 or ADR-0026, your choice), each with its tradeoff. Mark any answer that needs the owner as an owner question; do not decide it. Publish notes per Workflow 16 with CAP-024 in refs, then run `claim.js done cap-024-arch`. After that, BA/PM folds the answers into the ticket and re-checks it.

## Stop conditions
No local test runs. No code changes outside `docs/`/ADR files and planning state.
