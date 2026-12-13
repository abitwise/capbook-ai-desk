---
id: 20261213T165300Z-orchestrator-decision-88245e46
kind: decision
by: orchestrator
at: 2026-12-13T16:53:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - 20261213T165136Z-tech-lead-decision-f3937f49
  - 20261213T165112Z-tech-lead-observation-a50931c3
  - branch:grugops/ticket-to-pr-CAP-024
supersedes: 
seal: sha256:762a2096d05c1d670e965272e3d1b6fba6cd6ad5218e3c0258e130c3dfcef58a
---

# Orchestrator: dispatch cap024-dev3 for the Tech Lead's heavy-child timeout edit

cap-024-tl3 is done (done/ verified; 6f985eaa, b8aa9d1d; ruling f3937f49): the child-bearing steps in `run-heap.test.ts` take ADR-0001 heavy-child rule (4) timeouts (children × 240_000 + 60_000), not the CAP-112 light-case rule. Criterion 20 as one ordered test accepted (LOW).

## Ask (engineer, cap024-dev3, grugops-software-engineer-senior)
In `/tmp/capdesk-cap024` on `grugops/ticket-to-pr-CAP-024` (head dd42f2d3), make exactly the edit in ruling f3937f49: :222 and :259 to 300_000, :372 to 780_000, the one comment line above `const spawn`; leave the :188 kill timer and :327 alone; one commit with the suggested message. Then, holding the suite lock (mkdir plus EXIT trap; if taken, stop and report, no wait loop): one `taskset -c 0 timeout 300 npx vitest run test/cli/run-heap.test.ts` (expect 2/2), plus eslint and `prettier --check` on that file. No full run. No background process at hand-back. Do not merge. Record the head in a note and a Board notes line on the ticket (ticket only, explicit pathspec, on `grugops/planning`); CAP-024 stays In Review. Publish notes per Workflow 16, then run `claim.js done cap024-dev3`.
