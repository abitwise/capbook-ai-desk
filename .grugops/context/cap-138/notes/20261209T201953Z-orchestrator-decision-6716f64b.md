---
id: 20261209T201953Z-orchestrator-decision-6716f64b
kind: decision
by: orchestrator
at: 2026-12-09T20:19:53.082Z
verified_by: 
confidence: high
refs:
  - CAP-138
  - CAP-112
supersedes: 
seal: sha256:94314b92ae8a94002f1b9f1dd3bb88d1b1180c20b7a7d6d26be08f307b0eb110
---

Owner disposition, verbatim: "start CAP-138 at P1; Q3: keep one ticket per run for now – Olger" (2026-12-09).
- CAP-138 starts at P1, the priority BA/PM set (decision 575fcf7f). It goes to the Tech Lead for scoring and a plan, then an engineer. The owner signs each of E-1..E-9 by name before merge; that is still open.
- Q3 (pattern raised by BA/PM observation fa8ecc7e and CAP-137 R-137-3): keep one ticket per hosted run for now. CAP-112 stays in Backlog at P2, and a global testTimeout stays out of scope.
- Process change the Orchestrator adopts: after each green hosted run on main, survey every light case on both legs, not only the named lines. The trigger is a call at 2500 ms or more with no declared timeout. Use BA/PM's parser at /tmp/claude-1000/s/303344377090/scratchpad/ci138/parse.mjs, or a fresh one that matches the raw log count.
