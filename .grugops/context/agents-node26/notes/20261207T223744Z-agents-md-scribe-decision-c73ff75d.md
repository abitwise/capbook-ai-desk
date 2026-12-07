---
id: 20261207T223744Z-agents-md-scribe-decision-c73ff75d
kind: decision
by: agents-md-scribe
at: 2026-12-07T22:37:44.210Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
supersedes: 
seal: sha256:3417a839776bb80e3afeb707c9d56c3a5bc23893b8b2390ec5cba2322021bf78
---

# agents-node26: AGENTS.md:64 runtime paragraph brought to the Node 26-only state

Brief 6a25f306; owner decision 01d223cc (item 2); Architect ruling 85607111 (gf-arch89). Edited AGENTS.md line 64 only; no commit.

## Change
Replaced the 2026-11-28 snapshot paragraph ("On main, verified on Node 26 and Linux only." ... "Still unverified: local main 1943397, Node 24.11 and macOS. The CI matrix covers them once it runs.") with a short current-state paragraph:
- Local gate runs use Node 26 on Linux.
- Routine CI (ci.yml, CAP-004, CAP-125) runs the gates on Node 26.x on ubuntu-latest and macos-latest. Node 24 is never run, routine or on demand.
- Use Node 26.13.0 or later (first Node 26 LTS); upgrade a local Node below it. Pointer: ADR-0016 (gf-arch89), not restated.
- Until CAP-130 lands, package.json still holds engines >=24.11.0 and @types/node ^24.19.4.
Dropped: the stale commit hashes, the 862-test count and the "see Lint" aside (the Lint section still carries the heap workaround).

## Facts checked (2026-12-07)
- `git show main:.github/workflows/ci.yml`: gates matrix is exactly { 26.x, ubuntu-latest } and { 26.x, macos-latest } with check-latest: true; totals job on 26.x, ubuntu-latest. No Node 24 anywhere.
- `git show main:package.json`: engines.node ">=24.11.0" (line 9), @types/node "^24.19.4" (line 32). CAP-130 (commit 44ed42a1 on main) carries the change.
- `gh run list --branch main`: last completed run 47569299649 on 43bc461 (2026-12-05) success; run 47930669100 on 7941ea4c in progress at reading.
- Local `node --version`: v26.12.1 (below the new floor; ADR-0016 gf-arch89 records it as an owner action to upgrade).
- AGENTS.md size after edit: about 18.9 KB (was 19.1 KB).

## Follow-up
When CAP-130 merges, the scribe drops the "Until CAP-130 lands" sentence.
