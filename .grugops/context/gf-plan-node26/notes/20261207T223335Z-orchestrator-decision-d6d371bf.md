---
id: 20261207T223335Z-orchestrator-decision-d6d371bf
kind: decision
by: orchestrator
at: 2026-12-07T22:33:35.353Z
verified_by: 
confidence: high
refs:
  - package.json
  - memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md
supersedes: 
seal: sha256:684700af6ac0c13efc6d0e8fa6b8aa75ffdac7040e5655586a41073e8e28a80a
---

# gf-plan-node26 brief: ticket for the Node 26.13.0 floor, and plan text that names Node 24

Source: Architect gf-arch89 note 85607111 (its "Places on main" list is the scope), owner decision 01d223cc.
1. Cut CAP-130 (EPIC-001, Backlog -> Ready if DoR holds; XS/S, P1 or P2 by your rubric): package.json engines ">=26.13.0", @types/node ^26 (exact version under AGENTS.md "Dependency updates" and the 7-day release age), package-lock.json root engines and @types/node; typecheck against @types/node 26 is the open check. Dependency: starts after CAP-126 merges (both edit package-lock.json). Add it to board.md.
2. Update plan text that states Node 24 / 24.11.0 as current: memory-bank/plans/nfr/NFR-13.md (lines 5, 6, 7, 10), memory-bank/plans/nfr-catalog.md:42, memory-bank/plans/nfr/NFR-01.md:7 (old five-job matrix), open tickets CAP-053.md:34 and CAP-117.md (lines 44, 191). Leave history (Done tickets, CAP-112 log, design doc, UAT packs, spike runbook) unchanged; point to ADR-0016 gf-arch89.
Do not touch ADRs, AGENTS.md, UAT packs or CAP-022/CAP-126. Run trace-render and state-check before handing back.
