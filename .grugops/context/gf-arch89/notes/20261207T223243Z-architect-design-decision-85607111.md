---
id: 20261207T223243Z-architect-design-decision-85607111
kind: decision
by: architect-design
at: 2026-12-07T22:32:43.586Z
verified_by: 
confidence: high
refs:
  - memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - memory-bank/30-architecture.md
supersedes: 
seal: sha256:7aba430f3baf6f87539a47d891b2469e00b8baaee23d691ea4c78a933f4fdaaf
---

# gf-arch89: floor ruled `>=26.13.0` (first Node 26 LTS); ADR-0016 and ADR-0002 amended; BA/PM scope listed

Owner decision 2026-12-07 (owner-decisions 01d223cc, item 2): "Node 24 run - never needed anymore, node 26 is LTS". Brief: gf-arch89 647867b9. Earlier note: gf-arch88 1794fe77. Edited text is marked "(gf-arch89)". Changed: ADR-0016, ADR-0002 and memory-bank/30-architecture.md "Tech context". No code, no AGENTS.md, no tickets, no commit.

## Ruling
- `engines` `>=26.13.0`, with no upper bound. `@types/node` `^26`.
- Node 26 LTS is the only supported and tested line. No Node 24 run exists, routine or on demand, and none is due. The gf-arch88 owner items (a `workflow_dispatch` trigger, and when a Node 24 run is due) are closed by the owner's decision.
- A later line (27 onward) is allowed by `engines` but neither tested nor promised until a new decision adds it to CI.

## Evidence (fetched 2026-12-07)
- nodejs.org/dist/index.json: v26.13.0 (2026-10-28) is the first v26 entry with lts "Lithium". v26.0.0 to v26.12.1 have lts false. v26.13.1 (2026-11-10) is a security release, and v26.14.0 (2026-11-30) is the latest. v26.13.0 ships npm 11.20.0. The latest 24.x is 24.23.0.
- nodejs.org/en/blog/release/v26.13.0: "marks the transition of Node.js 26.x into Long Term Support (LTS) with the codename 'Lithium' ... through to the end of April 2029". Apart from metadata, it has "no further changes from Node.js 26.12.1".
- github.com/nodejs/Release schedule.json:
  - v26: LTS 2026-10-28, maintenance 2027-10-20, end of life 2029-04-30.
  - v24: maintenance since 2026-10-20, end of life 2028-04-30.
  - v27: starts 2027-04-22, LTS 2027-10-20, end of life 2030-04-30. So the old line "odd-numbered lines (25, 27) are not promised" was corrected.
- CI, read with `gh`:
  - Gates (`26.x`, `check-latest: true`) resolved "26.14.0" on both legs of run 47569299649 (2026-12-05, green).
  - Totals (no `check-latest`) used the cached 26.13.1. CAP-127 adds `check-latest` there.
  - The version that run 47930669100 (7941ea4c) resolved is UNKNOWN - verify: it was still in progress when read.
- Toolchain, checked with npm's semver against main:package-lock.json:
  - All 125 packages with `engines.node` admit 26.13.0 and 26.14.0.
  - The peer ranges on `@types/node` are vite `^20.19.0 || >=22.12.0` and vitest `^22.0.0 || >=24.0.0`; both admit 26.x.
  - The latest `@types/node` 26.x is 26.6.11 (2026-11-26), which is past the 7-day min-release-age.
  - Whether TypeScript 6.0.x typechecks against `@types/node` 26 is UNKNOWN - verify. The ticket's typecheck gate answers it.

## Residual (LOW, accepted in the ADR, not an owner block)
No CI job runs 26.13.0 itself. CI proves the newest 26.x. The floor's code equals v26.12.1, which is the local runtime used for the recorded gate runs and the ADR-0002 measurements. An API added in a later 26.x minor would pass CI and fail on 26.13.x, and `@types/node ^26` does not catch it. A pinned 26.13.0 leg is an owner option; it is not recommended.

## ADR-0016 changes
- Status: the gf-arch88 "What now proves the floor" line is marked superseded, and its owner items are marked closed. New gf-arch89 entry: the ruling, the evidence, what CI proves, what proves the floor, the residual, and "not yet on main".
- Context: the 2026-12-07 facts paragraph.
- Decision: "Runtime floor" is now `>=26.13.0`, with a Node 26-only support statement. "Types follow the floor" is now `^26`, noting the minor-level gap. "CI host and matrix": the on-demand Node 24 sentences are struck; the matrix is the whole matrix, and moving within the line under `check-latest` is accepted.
- Alternatives:
  - "Floor at Node 26" is now chosen.
  - New rejected or not-chosen entries: keep `>=24.11.0`; `>=26.0.0`; `>=26.13.1`; a closed range `^26.13.0`; a pinned 26.13.0 leg (owner option).
  - The `lts/*` line now separates moving within a line from moving across lines.
  - The `>=24.0.0` line is marked history.
- Consequences: contributors need 26.13.0 or later. New bullets: the toolchain check; npm 11.20.0 on the floor (the ADR-0029 Node 24 npm UNKNOWN no longer applies); the libatomic note for Linux installs; a local Node v26.12.1 is below the floor (EBADENGINE warning only, no engine-strict, no runtime check in src); the pointer to this scope list.
- Rollback: a move back to Node 24 also needs a Node 24 CI leg, which is an owner change.

## ADR-0002 changes
- The gf-arch3 Status line and the gf-arch88 bullet now point to the new gf-arch89 entry. That entry covers the Node versions, the floor claims, the floor UNKNOWNs that no longer apply, and what is unchanged.
- `Temporal` (about line 145) and `process.getBuiltinModule`/`binding`/`dlopen` (about line 220): the floor UNKNOWN is struck, because v26.12.1, where they were measured, has the floor's code.
- `Math.sqrt` ECMA edition (about line 166): the text now names the 26.13.0 floor. It is still UNKNOWN - verify.
- `node:util/types` (about line 789), the num.ts vectors (about line 823), the CAP-022 row (about line 939) and the golden suite (about line 962): what proves each one on Node 26 is stated, and no Node 24 proof is due.
- The gf-arch40 alternative (about line 1032): its "@types/node is on 24" reason lapses once `@types/node` is `^26`, and the drift reason stands. The toLocale*Case rating (about line 1068): the floor UNKNOWN no longer applies.

## BA/PM ticket scope: places on main (72967f64) that name the old floor or Node 24
Code and CI:
- package.json:9 `"node": ">=24.11.0"` should be `">=26.13.0"`.
- package.json:32 `"@types/node": "^24.19.4"` should be `^26.x`; the engineer picks the exact version under the AGENTS.md dependency rules. The package-lock.json entry `node_modules/@types/node` 24.19.4 (line 1255) changes with it. The root `packages[""].engines` in the lockfile also holds `>=24.11.0`.
- Sequencing: CAP-126 (In Development) also edits package-lock.json. Start this ticket after CAP-126 merges.
- .github/workflows: nothing names Node 24. ci.yml already runs 26.x only. CAP-127 (In UAT) adds check-latest to totals; test/build/test-totals-ci.test.ts:164-166 pins the totals `with` to exactly `{node-version: "26.x"}`, which CAP-127 owns.
- test/ and src/: nothing pins the floor or Node 24. No runtime version check exists.
- docs/: nothing names Node 24. docs/harnesses/{claude-code,antigravity-cli}.md:6 record the measurement runtime v26.12.1 (history, leave as is). No install doc exists yet. When one is written, it gets the libatomic note.
Factory and plan text:
- AGENTS.md:64 "Still unverified: ... Node 24.11 and macOS. The CI matrix covers them once it runs." This goes to the AGENTS.md scribe.
- memory-bank/plans/nfr/NFR-13.md:5,6,7,10 (target, verified-by and evidence all name 24.11.0 and Node 24). memory-bank/plans/nfr-catalog.md:42 (the NFR-13 line). memory-bank/plans/nfr/NFR-01.md:7 (the old five-job matrix).
- Open tickets: CAP-053.md:34 (backlog; the `npm pack` install on Node 24.11.0 should be the floor, 26.13.0). CAP-117.md:44,191 (backlog; "Node 24.11" legs). CAP-112.md:173-174 (backlog; history log, leave as is).
- UAT packs: UAT-CAP-022.md:31 ("Node 24 or later") and :559 (Node 24.11 "still an open owner item (02e3d008)", now closed). UAT-CAP-022 is In UAT with the owner now. UAT-CAP-017.md:51 and :348.
- memory-bank/plans/spikes/CAP-002-runbook.md:53 (`node --version  # 24.11 or later`).
- Done tickets (history; no change needed unless BA/PM wants it): CAP-001, 004, 011, 014, 021, 052, 055, 063, 064, 073, 077, 094, 096, 098, 099, 100, 101, 103, 106, 109, 113, 114, 115, 118, 119, 120, 121, 122, 124, 125. The grep hits for CAP-022:140 and CAP-069:83 are false positives.
- Other ADRs (Architect follow-up; outside this task's edit scope): ADR-0001:7,52,117 (the floor value `>=24.11.0`), ADR-0001:135,177 (history); ADR-0007:9 ("the CLI runs on Node >= 24.11.0"); ADR-0029:29,138 (the npm on the Node 24.11.0 leg, now moot because 26.13.0 ships npm 11.20.0).
- 2026-11-27-capbook-ai-desk-design.md:875 "Node 22+" (the original design call; history).

## Owner items
- None blocks this ruling.
- Optional: a pinned 26.13.0 CI leg to close the LOW residual. Not recommended.
- An action, not a decision: the local runtime here is v26.12.1. It is below the new floor and lacks the 26.13.1 security fixes. Upgrade to the newest 26.x.
- The owner is reviewing UAT-CAP-022, which still says "Node 24 or later" and lists Node 24.11 as an open owner item. The owner has now closed that item.
- Future: Node 27 is scheduled for LTS on 2027-10-20, and adding it to CI needs a new decision.
