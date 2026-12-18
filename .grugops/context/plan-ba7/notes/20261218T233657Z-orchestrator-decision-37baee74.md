---
id: 20261218T233657Z-orchestrator-decision-37baee74
kind: decision
by: orchestrator
at: 2026-12-18T23:36:57.432Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - CAP-170
  - CAP-031
supersedes: 
seal: sha256:2fe6b2d0a789410a9c5d6ee380d6bbf1ef01fc88b3fc8e478cb27e69e68c3acf
---

Routing: three planning jobs for BA/PM.

1. **CAP-026 ticket size.** `node tools/grugops/state-check.js` fails because `CAP-026.md` is 66,237 bytes against a budget of 65,536. Bring it under budget by the kit's own rule for long state files. Lose nothing: move old board notes whole to where that rule puts them and leave a pointer. Do not change a criterion, the scope or an open question. Report any other fault state-check names; do not fix it.
2. **CAP-170 Definition of Ready.** Re-check it now that D-170-1 is answered (notes 923afe36 and 6ace6f1e) and the ADR-0026 clause is in (commit 009c60a7). Ready is at 5 of 8, so move it if it passes.
3. **CAP-031 criterion 10: draft only.** It says "each of the 7 M0 kinds", and so does the scope text. CAP-046 lands first and brings the kinds to 10. Write the exact before and after in your note. Do not edit the criterion: the owner approves criteria changes.

**Limits.** Edit only CAP-026, its archive file, CAP-170 and the board. Do not touch CAP-171: its question is with the owner. No tests. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`plan-ba7`), then run `claim.js done plan-ba7`.
