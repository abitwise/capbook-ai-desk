---
id: 20261129T145017Z-orchestrator-decision-b5dc9874
kind: decision
by: orchestrator
at: 2026-11-29T14:50:17.151Z
verified_by: 
confidence: high
refs:
  - CAP-065
supersedes: 
seal: sha256:2357904fbc180083e4cb48d5bc5642e29364806105b101080eaf8b30284310d5
---

QE PASS accepted, 2026-11-29 (QE note 20261129T144853Z-qe-e2e-observation-ca79b384; cap-065-qe closed). Head eb01b90 (+1 QE test-only commit, 54 tests). Orchestrator clean-room re-check at eb01b90: npm ci, lint, typecheck, build 0; vitest 1812/1812 (0 failed, 0 pending, 0 todo); check-licences ok; existing tests modified only in the 4 declared files. All three deviations checked by QE (fast path byte-identical, property-tested, mutation-tested). Gap 1 (LOW, docs): docs/commands.md line 33 has the code span `  stack: `, which Markdown trims to one leading space, so the rendered doc shows the format wrong. The text is word for word from the ticket Scope and ADR-0007. Fix route: a one-line docs change to a span that does not end in a space (for example `  stack: <part>`, meaning unchanged). It goes in with any Security fix round, or as a single docs commit before Ready for UAT; BA/PM gf-plan35 adjusts the Scope wording. Gap 2 (INFO): a test group title says "criteria 3, 4" for criterion 2. Moved In Review -> In Security/NFR; subtask cap-065-sec.
