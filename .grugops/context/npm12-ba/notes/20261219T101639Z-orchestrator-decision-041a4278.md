---
id: 20261219T101639Z-orchestrator-decision-041a4278
kind: decision
by: orchestrator
at: 2026-12-19T10:16:39.987Z
verified_by: 
confidence: high
refs:
  - 63a6aeec
supersedes: 
seal: sha256:862ea2f71244e2304ede34b1de0347337233d6d9fc5eb23b56f2485b90da3dad
---

Routing: BA/PM writes one new ticket.

**Finding** (note 63a6aeec, context `cap050-dev`): `test/build/package-files.test.ts` fails 5 of 5 with npm 12.2.3 (Node 26.15.1) and passes with npm 11.21.3 (Node 26.14.0, the gate). The engineer says `npm pack --json` prints another shape. It was not run on `main`.

**Task.**
1. Confirm it on unchanged `main` with both npm versions, on core 2 and with light files only, and record both output shapes. A gate runs on core 0: leave it and the suite lock alone.
2. Find which npm the hosted CI uses and whether anything pins it (`.github/workflows`, `package.json`). Mark what you cannot check as UNKNOWN - verify.
3. Write the ticket with the next free CAP number: the test accepts both shapes and loses no assertion. If it edits existing tests, name the expected E-lines. Give it a size and priority and put it in Backlog, with its board row (160 characters at most).

**Limits.** No code or test change. Put any question for the owner in the note. Do not commit.

**Hand-back.** One note in this context (`npm12-ba`), written from the main checkout. Then run `claim.js done npm12-ba` there.
