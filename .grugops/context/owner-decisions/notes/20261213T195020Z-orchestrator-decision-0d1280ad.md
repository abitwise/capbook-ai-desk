---
id: 20261213T195020Z-orchestrator-decision-0d1280ad
kind: decision
by: orchestrator
at: 2026-12-13T19:50:20Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0001
  - ADR-0030
  - test/core/book/unknowns.test.ts
  - memory-bank/plans/uat/UAT-CAP-024.md
supersedes: 
seal: sha256:70d7e2c2d226451c49e3912fcab5d39c03ea5b6291008a753f0122acb772a5ec
---

Owner said in chat, 2026-12-13: "CAP-024 E-4 – Olger; continue in this session".

E-4 (CAP-024, existing-test edit under ADR-0001): in `test/core/book/unknowns.test.ts` at the `instruments set` write context (batch tree line 159), drop the `as null` cast from `run: r as null` and update the comment above it so it no longer says the writer's type allows null only. Reason: CAP-024 widened `WriteContext.run` to `string|null` (ADR-0030 decision 9), so `@typescript-eslint/no-unnecessary-type-assertion` fails lint (batch 46 run 1, note 88e609fe). Scope is that one assertion and its comment, nothing else.

Recorded in UAT-CAP-024 sign-off table and the CAP-024 Board notes.
