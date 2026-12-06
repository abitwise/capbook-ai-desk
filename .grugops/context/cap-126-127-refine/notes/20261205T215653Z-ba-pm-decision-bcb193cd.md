---
id: 20261205T215653Z-ba-pm-decision-bcb193cd
kind: decision
by: ba-pm
at: 2026-12-05T21:56:53.994Z
verified_by: 
confidence: high
refs:
  - CAP-126
  - EPIC-001
  - ADR-0029
  - GHSA-3924-r96c-gp9w
  - CAP-120
  - CAP-121
  - 20261205T202743Z-orchestrator-observation-63a9aa2c
supersedes: 
seal: sha256:9ceb63083420ae1504b715c945e7fd620db81b0840032204dd3d8be4a9a8b0c7
---

CAP-126 cut in Ready (DoR PASS): lockfile-only bump of minimatch 11.0.9 -> 11.0.10 for GHSA-3924-r96c-gp9w (CVE-2026-141514, low, published 2026-12-04T21:52:16Z, vulnerable >=11.0.6 <=11.0.9). Size XS, priority P2, EPIC-001, no feature. ADR-0029 class recorded per §4: severity low; scope dev (main:package-lock.json at 43bc461, node_modules/minimatch "dev": true, BlueOak-1.0.0, one copy; dependants eslint 10.16.0 ^11.0.5, @eslint/config-array 0.23.7 ^11.0.5, @typescript-eslint/typescript-estree 8.74.0 ^11.0.1, all dev); reach reachable by default; window "next release". Routing per §4: BA/PM cuts, Tech Lead plans, QE signs; no owner item, Security/NFR lane not triggered (dev-only, no use in src/scripts/test). Start condition: not before 2026-12-07T19:39:15Z (11.0.10 published 2026-11-30T19:39:15.988Z + .npmrc min-release-age=7, CAP-121); the §3 urgent exception is permitted but not taken. Board handling: Ready, not Blocked, because a self-clearing date has no owner who can clear it and would trip blocked_escalation_days; DoR "dependencies known" carries the date, and the Orchestrator does not route it before then. BA/PM scratch probe (Node 26.12.1, npm 11.20.0, copies of main files): npm audit exit 1, 1 low; under the window npm update minimatch --package-lock-only --ignore-scripts exits 0 with no change (silent no-op); measurement-only with --min-release-age=0 gives a 3-line diff (version, resolved, integrity sha512-L3/cjhQ5...WQs9Tw==) and npm audit "found 0 vulnerabilities". 10 criteria: 3-line lockfile diff, version 11.0.10 dev BlueOak, release-age evidence with no exception flag and empty .npmrc diff, npm audit 0 vulnerabilities at every level, npm ci and npm ls, licence gate, full CAP-099 gate with total equal to base (8,454 at 43bc461), lint/typecheck/build, no other change, hosted CI success on both Node 26 legs and totals after the owner's push. Source: batch 38 note 20261205T202743Z-orchestrator-observation-63a9aa2c. Precedent CAP-120.
