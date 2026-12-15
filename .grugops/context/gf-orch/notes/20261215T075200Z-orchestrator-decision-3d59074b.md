---
id: 20261215T075200Z-orchestrator-decision-3d59074b
kind: decision
by: orchestrator
at: 2026-12-15T07:52:00Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - CAP-026
  - 833b21f7
  - ADR-0030
  - ADR-0032
  - ADR-0006
  - ADR-0007
  - ADR-0008
supersedes: 
seal: sha256:fba985313b47ed83be18d81e10389d0d61efcd10c1ec1c03ce3d6f82dd7c78a1
---

Owner rulings recorded, verbatim: "D-25-7 - sing option A - Olger ; CAP-026 - option K for D-26-4b - Olger ; gate script: yes" (2026-12-15). "sing" is read as "sign".

1. D-25-7 for CAP-025: option A is signed. The amendment text in Architect note 833b21f7 (ADR-0030 decision 14 and CAP-025 criterion 18) is approved for verbatim application. Routed to the Architect (cap025-amend) to apply it, then the Tech Lead plan fa2b8330 stands at sum 9.
2. D-26-4b for CAP-026: option K is signed. Every pack is kept at `runs/<id>/packs/<role>-<id16>.md`, and `context --run` returns `data.path`. A second, different pack adds a second file and a second `roles[]` entry and leaves the first file unchanged. This changes accepted path text in ADR-0006, ADR-0007, ADR-0008 and ADR-0032 decision 4b; the owner's signature covers that change. Routed to the Architect (cap026-k) to amend the ADRs, then BA/PM cuts criterion 4, then the Tech Lead re-scores (F2 drops to 1).
3. Gate script: yes. gate5.sh is gate4.sh plus a CI-mode light check: every tracked test file that reads GITHUB_ACTIONS (today test/build/gate-tier.test.ts and test/build/test-totals.test.ts) runs again with GITHUB_ACTIONS=true. It runs on one core, with no coverage, a 900 s kill bound and only the default reporter, after the T2 run. A non-zero exit FAILs the gate. Its first use is the batch-49 T2 gate. If it is red on code that CI accepts, the Orchestrator investigates before re-gating. AGENTS.md gate text is unchanged; the check is extra to the AGENTS.md gate form, not a change to it.
