---
id: 20261129T183805Z-orchestrator-decision-0d4ac8ed
kind: decision
by: orchestrator
at: 2026-11-29T18:38:05.200Z
verified_by: 
confidence: high
refs:
  - CAP-010
  - ADR-0001
supersedes: 
seal: sha256:20ff682416294b372be22754dacb07025e5e5c27d07d5629a89581a76fca58f9
---

Routing after gf-arch42 (Architect note 20261129T183719Z-architect-design-decision-bdf9b805), 2026-11-29.
Accepted as additions:
- aliases are refused in the four input files (policy validate/set <file>, the positions add batch, the instruments set file) and in stored policy versions;
- the policy-half shapes at 6291456 bytes;
- the A2 defaults (instruments.yaml at a 16 MiB bound; `policy set` refuses when a broken file with the built id16 exists; the shared cut line).
No CLI command reads any of those files at 58227f0, and stringifyBook never writes an alias, so no input that parses today is refused. The ADR lines are marked (gf-arch42) in ADR-0001, ADR-0006, ADR-0007 and ADR-0026.
CAP-010 start item 6 (A1/A2) is met. With aliases refused, a policy version stays under the 16 MiB read bound whether or not P1 passes, so P1 only decides whether CAP-010 criterion 23 exists.
Owner questions queued, not decided:
- P1 (gf-arch39): the version write cap. The writers (CAP-017, CAP-020) still need it to meet NFR-15.
- P2 (gf-arch42): refuse aliases in every book YAML file. Architect: yes, low priority, due before CAP-017, CAP-020 or CAP-011.
Watch item: policy shape (b) passes with only 1016 bytes to spare (raw DEL becomes \u007f). If CAP-010 T9 measures more, the ticket stops and the Architect amends.
Next: BA/PM adds the two CAP-010 criteria (gf-plan45). The Tech Lead folds the alias check into T3, T9 and the stored-policy parse at the CAP-010 dispatch.
