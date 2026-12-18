---
id: 20261218T220919Z-orchestrator-decision-071caac4
kind: decision
by: orchestrator
at: 2026-12-18T22:09:19.918Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - 20e4e3d3
  - 98705310
supersedes: 
seal: sha256:40e31d6db8cb442e6c11b6f6a318022015bf14cb4eb021af0f59ea2058105cac
---

Routing: CAP-041, build the Architect's fixes R1 to R3.

**Inputs.** Architect note 20e4e3d3 (context `cap041-arch`) is the contract: exact behaviour, messages, tests and `docs/commands.md` edits for R1 (crash during an upgrade), R2 (a ledgered record the reader refuses; one hint for every record conflict) and R3 (a marker file past 65536 bytes). Engineer note 98705310 (context `cap041-dev`) describes the code as it stands.

**Place.** Worktree /tmp/capdesk-cap041, branch `grugops/ticket-to-pr-CAP-041`, on 8aceb41e.

**Also: E-041-4.** Make the two-line edit in `test/core/codes.test.ts` (lines 413 and 424 as 98705310 gives them). The Architect confirmed the names and exits. This is not an approval: QE/E2E rules on E-041-1 to E-041-4 before any merge, and if QE refuses the edit, it comes back.

**Limits.** No other existing test line changes; a new one is a stop. Do not edit ADR files: the Architect's pointer text lands with the batch. No full suite and no heavy file. Run each file you add or change alone, plus the light files that import the changed code, with lint, typecheck and build.

**Hand-back.** One note in this context (`cap041-fix`), written from the main checkout, with the head commit, the evidence for R1 to R3 (each new test red without its fix), the final text of all four E-lines, and any gap. Then run `claim.js done cap041-fix` there. Do not push, merge or move the board.
