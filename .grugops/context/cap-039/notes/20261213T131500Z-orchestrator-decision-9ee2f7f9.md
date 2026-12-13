---
id: 20261213T131500Z-orchestrator-decision-9ee2f7f9
kind: decision
by: orchestrator
at: 2026-12-13T13:15:00Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-041
  - 20261213T104146Z-tech-lead-decision-1f9ec9a4
  - 20261213T104054Z-tech-lead-observation-25a32ce8
  - memory-bank/50-decisions/ADR-0005-adapter-output-location.md
supersedes: 
seal: sha256:5dbe63c35ccfa81adddffe6c186b62b3918b5c2b5554c6b8f0f09050d442218e
---

# Orchestrator: route CAP-039 design item D-039-1 (where the generator lives) to the Architect (task cap-039-arch2)

The Tech Lead (decision 1f9ec9a4; commit 9778bf7e) scored F2 = 2 and moved CAP-039 Ready → In Design on D-039-1. ADR-0005 rule 1 puts the generator at `src/adapters/<harness>.ts`, but ADR-0002 rule 2 (gf-arch15) needs an amendment for a new top-level `src/` folder, and the merged `test/build/src-layout.test.ts` fails any tracked file outside `src/index.ts`, `src/cli/` and `src/core/`. The folder also decides which lint tier covers the generator, and whether CAP-041's writer in `src/core/book` may import it.
- Option A, `src/adapters/`: an ADR-0002 amendment, a lint block, and an edit to `src-layout.test.ts` (E-1, owner-signed).
- Option B, a folder under `src/core/`: an ADR-0005 path amendment only, with no test edit.

## Ask
Rule on D-039-1 with its tradeoff. Name the exact folder and lint tier. If option A, record the test edit as an owner-signed item. Optionally comment on the Tech Lead's W-1 section text. Publish notes per Workflow 16 with CAP-039 in refs, then run `claim.js done cap-039-arch2`. After that, the Tech Lead re-scores, which is a one-line re-plan.

## Coordination
Tech Leads on cap-023-tl and cap-086-tl are working at the same time; no other Architect is running. Amend existing ADRs. If you create a new ADR, list `memory-bank/50-decisions/` right before you create it and right before you commit.

## Stop conditions
No local test runs. No code changes.
