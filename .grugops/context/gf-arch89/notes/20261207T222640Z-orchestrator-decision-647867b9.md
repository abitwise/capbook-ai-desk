---
id: 20261207T222640Z-orchestrator-decision-647867b9
kind: decision
by: orchestrator
at: 2026-12-07T22:26:40.930Z
verified_by: 
confidence: high
refs:
  - memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md
supersedes: 
seal: sha256:d5136f0c6610f6a64b06b86ee697c745350b0638147e6b146e6389ed5fb88968
---

# gf-arch89 brief: Node 26 LTS as the only supported runtime

Owner decision: owner-decisions note (2026-12-07, "Node 24 run - never needed anymore, node 26 is LTS"). Read it, and your gf-arch88 note 1794fe77.
- Rule the engines floor so it matches what CI proves: the Node 26 LTS line. Verify the exact minimum (first 26.x LTS release, and what routine CI resolves; CAP-127 sets check-latest on the totals job) from primary sources (nodejs.org release schedule / changelog), and record UNKNOWN - verify where you cannot.
- Amend ADR-0016 (floor, matrix, on-demand Node 24 runs no longer exist; close the gf-arch88 owner items) and ADR-0002 (the floor-proof lines you touched in gf-arch88), with dated gf-arch89 amendment lines; update memory-bank/30-architecture.md "Tech context" if the floor changes.
- List every code, test, docs and CI place that names the 24.11.0 floor or Node 24 (package.json engines, @types/node, AGENTS.md, docs/, test/, .github/workflows) on main, as scope for a BA/PM ticket. Do not edit code, AGENTS.md or tickets.
