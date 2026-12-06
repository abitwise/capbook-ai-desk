---
id: 20261206T221443Z-architect-design-decision-1794fe77
kind: decision
by: architect-design
at: 2026-12-06T22:14:43.944Z
verified_by: 
confidence: high
refs:
  - memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
supersedes: 
seal: sha256:1abdc89fa489d211044154a8fc73d3ab468c2895125c6a2c3db4eed87ec31f8c
---

# gf-arch88: ADR-0016 and ADR-0002 amended for CAP-125; no on-demand Node 24.11.0 run since 2026-12-04

Owner decision 2026-12-06 (owner-decisions e7f26ea8, item 2) on the gf-arch87 findings (c8fa0489). Brief: gf-arch88 e6633ce3. Edited text is marked "(gf-arch88)". Only the two ADRs changed. memory-bank/30-architecture.md is unchanged because no pointer moved. No code was changed and nothing was committed.

## ADR-0016 (memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md)
- Status: the gf-arch83/84 line "the matrix [is] unchanged" now adds that this held on 2026-12-01 and that CAP-125 changed the matrix on 2026-12-04.
- Status: a new gf-arch88 amendment records CAP-125.
  - What changed: routine CI runs Node 26.x on Ubuntu and macOS, and totals on 26.x. The three Node 24 jobs are gone. The change is 6966dc3, merged as 8aa3317 in main 43bc461. The first hosted run is 47569299649.
  - Unchanged: engines >=24.11.0, @types/node ^24, the platforms, the triggers, the action pins and the timeout.
  - The floor is now proven only by an on-demand run.
  - The last evidence is listed (see below).
  - Owner items, not ruled here: whether to add an on-demand trigger, and when an on-demand Node 24 run is due.
- Decision ("CI host and matrix"): one sentence added. The floor is proven only on demand, ci.yml has no on-demand trigger today, and no such run has happened since CAP-125.
- Alternatives, "Floor >=24.0.0": the clause "CI would not test the lowest version allowed" is struck. The rejection now rests on the LTS reason alone, and 24.11.0 is tested only on demand.

## ADR-0002 (memory-bank/50-decisions/ADR-0002-determinism-enforcement.md)
- Status, the gf-arch3 line ("24.11.0 / 24.x / 26.x"): marked no longer current. Routine CI is 26.x only, and Node 24 runs only on demand.
- Status: a new gf-arch88 amendment entry, listing what is corrected and what is unchanged. The "rule 6 runtime matrix" in Consequences and Alternatives is the TZ/locale/clock matrix, not the Node matrix, so it stands.
- `node:util/types` (about line 790): "the ADR-0016 CI matrix proves it" is struck. Routine CI last ran the full suite on v24.11.0 on 2026-12-04 (run 47398530766, 18da678, green). Since then only an on-demand run proves it.
- num.ts vector table (about line 824): the same correction.
- The CAP-022 conversion row (about line 940), which is the same claim: it is proven routinely on 26.x only. CAP-022 is not on main, and no record shows it run on 24.11.0.
- Rule 6 golden-suite bullet (about line 963): the old matrix is struck. Routine CI runs Node 26.x only, and Node 24.x and 24.11.0 run on demand.
- Left as is: lines that already say "Node 24.11.0 floor ... UNKNOWN - verify" (about lines 140, 161, 215, 563, 1063), and line 679, "differs across the ADR-0016 matrix". That reason holds across the supported Node versions, so it is not a claim that CI proves anything.

## On-demand Node 24.11.0 run since 2026-12-04: NO (high confidence for GitHub Actions)
Evidence (read-only, 2026-12-06; nothing triggered or pushed):
- `git show main:.github/workflows/ci.yml` (main = origin/main = 43bc461): triggers are only `pull_request` and `push: branches [main]`, with no `workflow_dispatch`. The matrix is 26.x ubuntu-latest and 26.x macos-latest. CAP-125 put triggers out of scope, so Actions has no on-demand mechanism today.
- `gh workflow list --all`: one workflow, ci.
- `gh api .../actions/runs?created=>=2026-12-04`: 3 runs.
  - 47337015073 (12:44Z, 51a16c4) and 47398530766 (18:30Z, 18da678) are push runs on the old five-job matrix, before CAP-125 reached main. Each includes a node 24.11.0 / ubuntu job, all green. The last one is job 145270391719 (attempt 1), kept in attempt 2.
  - 47569299649 (2026-12-05, 43bc461) has only 26.x ubuntu, 26.x macOS and totals.
- `gh api .../actions/runs -f event=workflow_dispatch`: total_count 0.
- Notes: no published note since 2026-12-04 records a local Node 24.11.0 run. The local Node here is v26.12.1. Whether anyone ran 24.11.0 locally without publishing a note is UNKNOWN - verify, but no evidence of it exists.
- Consequence: the 24.11.0 floor (and 24.x) is unproven for every change after 18da678, which includes CAP-035 in 43bc461.

## Open (owner items, ADR-0016 "Changing a CI workflow is the owner's")
- Whether to add a `workflow_dispatch` trigger, for example with a Node-version input.
- When an on-demand Node 24 run is due, for example before each release.
