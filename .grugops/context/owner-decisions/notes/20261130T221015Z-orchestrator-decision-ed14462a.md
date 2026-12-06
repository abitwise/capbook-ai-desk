---
id: 20261130T221015Z-orchestrator-decision-ed14462a
kind: decision
by: orchestrator
at: 2026-11-30T22:10:15.759Z
verified_by: 
confidence: high
refs:
  - CAP-111
  - CAP-107
supersedes: 
seal: sha256:be435d6c1d815e133890751ae2406fe2936cbe7b0591e132395b2c4a697480ad
---

Owner decision, 2026-11-30 (verbatim: "sign"):

CAP-111 owner item O-1 SIGNED: test/cli/cap107-chain-hint.test.ts:253 (at CAP-107 head 40c66c7; the Tech Lead re-reads the line number on main) changes from
  expect(text).toContain(`git show HEAD:${LEDGER}`);
to
  expect(text).toContain(`git --no-replace-objects show HEAD:${LEDGER}`);
Only that value changes. CAP-111 builds Split-rule path A (the `git --no-replace-objects` Recovery bullet text from ADR-0004 gf-arch77).
