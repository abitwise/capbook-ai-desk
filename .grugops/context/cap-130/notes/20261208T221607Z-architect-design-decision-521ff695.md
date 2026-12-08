---
id: 20261208T221607Z-architect-design-decision-521ff695
kind: decision
by: architect-design
at: 2026-12-08T22:16:07.554Z
verified_by: 
confidence: high
refs:
  - CAP-130
  - CAP-134
  - ADR-0016
  - run:48105952872
  - a4576085
supersedes: 
seal: sha256:d31b7293b35fd1c8dbf6f5f7dc6f33bf3e881d22ace0fdbb0a4ada021e4f9b51
---

# gf-arch93 (cap130-followups): ADR-0016 records the Node 26 floor and the 75-minute limit on pushed main; no decision changes

ADR-0016 amended 2026-12-08, subtask gf-arch93. Edited text is marked "(gf-arch93)". No decision in the ADR changes: floor `>=26.13.0`, type pin `^26`, matrix (Node 26.x on ubuntu-latest and macos-latest), platforms, 75-minute gates limit and the gf-arch92 sizing rule all stand.

Verified on 2026-12-08, read-only:
- `git show main:package.json` and `f95fa7d2:package.json`: `engines.node` `>=26.13.0`, `@types/node` `^26.6.11`. `f95fa7d2:package-lock.json`: `@types/node` 26.6.11.
- CAP-130 is commit 0eea5955, merged as e0d68220; e0d68220 is an ancestor of f95fa7d2, which is `origin/main`.
- `f95fa7d2:.github/workflows/ci.yml`: gates job `timeout-minutes: 75`, steps include `npm run typecheck`. `f95fa7d2:test/ci/workflow.test.ts:133` bound is 75 (CAP-134 O-1, O-2).
- Hosted run 48105952872 on f95fa7d2, from Orchestrator observation a4576085 (context batch-41), not re-read with gh: ubuntu 24m25s (attempt 1), macOS 44m02s (attempt 2) and 50m19s (attempt 1, failed on two TestTimeoutErrors at the 5000 ms default, routed to CAP-135 per 0ff6a3a2), totals green, 8799/8799, 0 EBADENGINE lines.

ADR edits:
1. gf-arch89 bullet "Not yet on `main`" struck through; replaced by "On `main`" citing CAP-130, f95fa7d2 and run 48105952872.
2. New Status entry gf-arch93: floor on main, hosted run figures, gf-arch92 review trigger (over 60 minutes) did not fire (macOS 50m19s and 44m02s).
3. gf-arch92 Status entry: one "(gf-arch93) In effect" line, ci.yml sets 75 on main.
4. Consequences, toolchain: the `UNKNOWN - verify` on TypeScript 6.0.x vs `@types/node` 26.x struck; answered by the green typecheck step.
5. Consequences, out-of-date text: package.json and lockfile now changed by CAP-130.
6. Consequences gf-arch92 "Today": criterion 6 measured the whole job; the separate CAP-123 and CAP-129 hosted costs were not measured. CAP-123's heap test file took 547.9 s on macOS in the heavy lane; its share of job wall time is `UNKNOWN - verify`.
7. Consequences gf-arch92 "Review trigger": did not fire on run 48105952872.

Not touched, on purpose: the "What CI proves" line naming run 47930669100's resolved 26.x as `UNKNOWN - verify` (the observation does not say which 26.x run 48105952872 resolved), and the local-runtime bullet (this workspace still runs v26.12.1, below the floor). Open outside this ADR: memory-bank/plans/nfr/NFR-13.md on f95fa7d2 still says main declares `>=24.11.0` "until CAP-130 merges"; that is BA/PM or scribe scope. AGENTS.md:64 was fixed by scribe note 2bead730.
