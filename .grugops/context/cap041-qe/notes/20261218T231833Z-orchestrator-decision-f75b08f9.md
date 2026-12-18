---
id: 20261218T231833Z-orchestrator-decision-f75b08f9
kind: decision
by: orchestrator
at: 2026-12-18T23:18:33.115Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - c3ef3039
  - ed86f8b6
supersedes: 
seal: sha256:b673b5545a0f7ceab4f65e5018cb162cdd30a6175dd91a3d791613ad12ac1042
---

Routing: QE on CAP-041.

**Subject.** Branch `grugops/ticket-to-pr-CAP-041` at c3ef3039, base e644e595 (or the newer head that note `cap041-sec2` names). Ticket `memory-bank/plans/tickets/CAP-041.md`; plan 6e742316; rulings 20e4e3d3 and 816fef2f; review 9c40f68b; Security 57f0604c.

**Task.**
- Worktree /tmp/capdesk-cap041-qe on a new branch `grugops/qe-CAP-041`.
- Verify criteria 1 to 18 and the fixes R1 to R3, F1, F2, S-1 and S-2. Mutate each refusal and each write-order step.
- Cover the gaps the notes name: a real process kill during an upgrade, and the refusal with autocommit off.
- **Rule on E-041-1 to E-041-4** (final text in ed86f8b6, context `cap041-fix`): approve only an edit that loosens nothing. E-041-3 narrows a guard's list; if you read that as a loosening, it is an owner stop.
- `test/cli/adapter-generate-determinism.test.ts`: confirm it stays a light file by time.

**Limits.** Append tests only where a gap needs one; edit no existing line. No full suite and no heavy file. Other agents share core 0: do not raise a timeout for slow runs.

**Hand-back.** One note in this context (`cap041-qe`), written from the main checkout, with the verdict, the QE head, the E-line rulings and the gaps. Then run `claim.js done cap041-qe` there. Do not move the board, push or merge.
