# ADR-0029: Remediation windows for vulnerable dependencies, the CI audit step, and a minimum release age

## Status

accepted (2026-12-01, Architect/Design, subtask gf-arch84). The owner approved O1 and O2 on 2026-12-01 (context `owner-decisions`, note 20261201T185952Z-orchestrator-decision-e9d6d0bc, item 4). O3a to O3e are not adopted. The text below is the gf-arch83 text with only these marks changed. Where §4 and Consequences say "only if O1 (or O2) is approved", "once O1 is approved" or "pending O1 and O2", both are now approved. §5 records CAP-120, which merged before the approval, and stands as written.

proposed (2026-12-01, Architect/Design, subtask gf-arch83). It answers the ADR-0001 amendment that Security/NFR required as item A4 (context `cap-001`, note 20261127T232719Z-security-nfr-decision-3a508e9c) and that CAP-004 left out of scope: remediation time frames for vulnerable dependencies (ASVS V15.1.1, L1) and a minimum release age. BA/PM flagged the gap in CAP-120 (context `gf-plan89`, note 20261201T160025Z-ba-pm-decision-0d02a064). It amends ADR-0001 (A4) and ADR-0016 (the audit step); both carry a one-line pointer.

Each rule below is marked one of two ways:
- **Within the rules.** It restates or applies a rule the owner already holds (`security.block_on: high`, the CAP-004 audit step, ADR-0016's "changing a CI workflow is the owner's"). It is in force now.
- **Owner item, not approved.** It is a new target or a new rule. It does nothing until the owner approves it by name. Each one says what it permits and what it refuses.

Amended 2026-12-07 (Architect/Design, subtask gf-arch90). ADR-0016 gf-arch89 (owner decision of 2026-12-07, context `owner-decisions`, note 20261207T222640Z-orchestrator-decision-01d223cc, item 2) rules the runtime floor `>=26.13.0` and Node 26 LTS as the only supported line, and no Node 24 CI leg exists. This settles the two Node 24.11.0 items below, each marked "(gf-arch90)". No window, age, level or rule of §1 to §5 changes.
- Facts (fetched 2026-12-07 from `https://nodejs.org/dist/index.json`): Node 26.13.0 and 26.13.1 ship npm 11.20.0, and Node 26.14.0 ships npm 11.21.3. CAP-121 (done) measured that both npm versions apply `min-release-age`, and that npm 11.6.1, which ships with Node 24.11.0, ignores the key with a warning. CI run 47569299649 on main `43bc461`, which holds `.npmrc` with `min-release-age=7`, was green on both `26.x` legs, which resolved Node 26.14.0.
- So every Node release at or above the floor published so far (26.13.0 to 26.14.0) bundles an npm that applies the window. The CAP-121 owner ruling O-121-1 (note `337166e3`) gap, where a lockfile change made on Node 24.11.0 to 24.14.0 gets no window, now lies outside the supported range.
- The rule that a lockfile change uses npm 11.11.0 or later, with `npm -v` recorded in the dependency ticket, stands, because a contributor can run an npm other than the bundled one.
- `package.json` on main still holds `>=24.11.0` until the BA/PM ticket from the gf-arch89 scope list (gf-plan-node26) merges. The Context line "each of the 5 `gates` legs" is the 2026-12-01 state. The gates job now has 2 legs, `26.x` on ubuntu and macOS (`ci.yml` on main).

## Context

- CI runs `npm audit --audit-level=high` as the last step of each of the 5 `gates` legs (`.github/workflows/ci.yml` on main 2f28161; CAP-004 criterion 6). The level follows `security.block_on: high` in `.grugops/factory.config.json`. `npm audit` reads the live advisory database, so a new advisory fails CI with no change in the repo. CAP-004's Test notes call this "the intended signal, not a flaky test", and the owner accepted CAP-004 on that basis.
- On 2026-12-01 that happened for the first time. GHSA-ghv9-86vm-4v8m (cross-spawn `>=7.0.0 <7.1.0`, critical, command injection on Windows when spawning batch files) was published at 02:58:48Z. The repo holds cross-spawn 7.0.6, `"dev": true`, through eslint only. CI run 46663652017 failed `audit` on every leg that reached it. CAP-120 is the lockfile-only fix to 7.1.2.
- The fixed versions came out before the advisory: 7.1.0 at 2026-11-28T18:48Z, 7.1.1 at 2026-11-28T23:09Z, 7.1.2 at 2026-11-29T03:57Z (`npm view cross-spawn time`, 2026-12-01). This is coordinated disclosure. The fix was about 2.5 days old when the advisory appeared, and it is 2 to 3 days old today.
- Runtime dependencies are exactly `yaml` and `zod` (ADR-0001, NFR-09); both have 0 dependencies of their own. Everything else in `package-lock.json` is `"dev": true` and never ships in the packed `capdesk`. It does run on the maintainer's machine and in CI.
- Supported platforms are Linux and macOS, and Windows through WSL 2 as Linux. Native Windows is not supported and has no CI job (ADR-0016, NFR-13).
- ASVS V15.1.1 (L1) asks for documented, risk-based remediation time frames for vulnerable components and for updating libraries in general. V15.2.1 (L1) asks that no component has breached them. Before this ADR, V15.2.1 had nothing to measure against.
- **npm 11.20.0 facts, measured 2026-12-01** (Node 26.12.1, Linux; a one-dependency scratch project, `devDependencies: { "cross-spawn": "^7.0.6" }`, locked at 7.0.6; no repo file touched):
  - npm 11.20.0 has `min-release-age` (days) and `min-release-age-exclude` (package names or globs). Its bundled docs say they filter version resolution, and that an excluded package's own dependencies still follow the window.
  - With `min-release-age=7` in a project `.npmrc`, `npm update cross-spawn --package-lock-only --ignore-scripts` **exited 0 and left 7.0.6 in the lockfile**, with no warning about the age filter. A silent no-op.
  - The same command with `--min-release-age-exclude=cross-spawn` moved the lockfile to 7.1.2 and `npm audit` found 0 vulnerabilities.
  - `npm audit fix --package-lock-only` under the window exited 1, left 7.0.6, and warned "1 package(s) left at a vulnerable version because a fix is newer than the release-age cutoff: cross-spawn".
  - `npm ci --ignore-scripts` with the window set and a lockfile holding the 2-day-old 7.1.2 exited 0 and installed 7.1.2. `npm audit` under the window exited 0. So the window acts only when a lockfile is resolved, not when it is installed or audited.
  - `npm audit --audit-level=high --omit=dev` on the 7.0.6 lockfile exited 0: a runtime-only audit does not see this advisory.
  - `npm audit signatures` verified all 6 packages. `npm diff --min-release-age=0 --diff=cross-spawn@7.0.6 --diff=cross-spawn@7.1.2` lists 6 files, 393 diff lines (`--min-release-age-exclude` did not lift the filter for `npm diff`; `--min-release-age=0` did).
  - `UNKNOWN - verify`: which npm ships with Node 24.11.0 (the CI floor leg), whether it knows `min-release-age`, and what it prints for an unknown `.npmrc` key. (gf-arch90) Answered by CAP-121: npm 11.6.1, which ignores the key and prints `npm warn Unknown project config "min-release-age"`. Now moot: the floor is `>=26.13.0`, which ships npm 11.20.0, and no Node 24.11.0 leg exists (ADR-0016 gf-arch89).

## Decision

### 1. Remediation windows (owner item O1, owner-approved 2026-12-01, note e9d6d0bc)

**Classes.** Each advisory that `npm audit` reports against `package-lock.json` gets three attributes:
- **Severity:** as the advisory database publishes it (critical, high, moderate, low). Nobody here re-rates it. If the published severity rises, the new window runs from the rise or from publication, whichever ends later.
- **Scope:** *runtime* if the vulnerable entry lacks `"dev": true` in the lockfile (today: `yaml`, `zod`), else *dev*.
- **Reach:** *unreachable* only when the advisory limits the flaw to a platform or runtime capdesk does not support and CI does not run (today: native Windows, as in GHSA-ghv9-86vm-4v8m). Every other advisory is *reachable*. An argument that our code never calls the vulnerable function does not make an advisory unreachable.

**Default class.** An advisory is *reachable* until Security/NFR confirms *unreachable* in a note. So the shorter window applies unless someone with the evidence says otherwise.

**Windows**, in calendar days from the advisory's publication time:

| Severity | Runtime, reachable | Runtime, unreachable | Dev, reachable | Dev, unreachable |
|---|---|---|---|---|
| critical | 3 | 14 | 7 | 30 |
| high | 7 | 30 | 14 | 30 |
| moderate | 30 | 90 | 90 | next release |
| low | 90 | next release | next release | next release |

- **Remediated** means the lockfile on local `main` no longer holds a vulnerable version. The owner's push follows, as for every merge (AGENTS.md, Safety rules).
- **Next release** means before the next milestone release is cut.
- **General updates.** At each milestone release, the Release Manager runs `npm outdated` and records it. A direct dependency more than one major version behind the latest, or on a line that no longer gets security fixes, needs a recorded reason in ADR-0001, as the TypeScript `~6.0.3` and vite `^7.3.8` pins have today.

**Permits:** Security/NFR to measure V15.2.1 against the table, and to rate a breached window as a high finding.
**Refuses:** cutting a milestone release while any component has breached its window, unless the owner accepts that component by name, with an expiry date.

### 2. The CI audit step on a clean main (within the rules; changes to it are owner items)

**Ruling: keep fail-fast.** The `audit` step stays as built: `npm audit --audit-level=high`, every leg, no exceptions. A new high or critical advisory turns main red on every leg at once. That is the detector, and the window in §1 is the deadline for the fix.

Why:
- It is the owner-accepted CAP-004 behaviour, so keeping it needs nothing.
- The one case so far was fixed lockfile-only, in range, on the day the advisory appeared (CAP-120, size XS).
- An exception mechanism needs new code, a workflow change and a rule for expiry, for a case not seen yet: a high or critical advisory with no reachable fix.
- A red CI leg on `audit` does not block a local integration merge, which runs the gate locally (AGENTS.md, Test integrity). It blocks only "CI green" evidence, such as CAP-120 criterion 9.

**What happens on a clean main** (no repo change, CI turns red on `audit`):
1. The Orchestrator records the advisory, the run id and the failing legs in a note, and routes it to BA/PM.
2. BA/PM cuts a P0 ticket with the class from §1 and its due time. CAP-120 is the model.
3. If the fix cannot land inside the window, the ladder in §4 applies, and it ends with the owner.

**Owner items, not proposed by this ADR. Not adopted (owner, 2026-12-01, note e9d6d0bc; gf-arch84).** Each one is a CI workflow change (ADR-0016, Consequences) or lowers the gate, so only the owner can make it. This ruling refuses all of them for now. Any role that wants one brings it to the owner by name:
- **O3a, time-boxed audit exception.** Permits: a dev-only, unreachable advisory listed by GHSA id with an expiry date to stop failing the `audit` step. Refuses: nothing. Needs a script that reads `npm audit --json` and the list, plus a workflow edit.
- **O3b, a runtime-only blocking audit** (`--omit=dev`). Permits: a green CI with any dev advisory. Measured: it would have hidden GHSA-ghv9-86vm-4v8m entirely.
- **O3c, a different `--audit-level`, or `security.block_on`** in `.grugops/factory.config.json`. Permits: high advisories (at `critical`) to pass CI.
- **O3d, `continue-on-error` on the `audit` step.** Permits: every advisory to pass CI.
- **O3e, a scheduled audit run** (a cron trigger). Permits nothing new and refuses nothing. It adds detection between pushes. It is still a workflow change.

**Detection between pushes (within the rules).** CI only runs on a push or a PR. At each integration batch, the Orchestrator runs `npm audit` with no level against the batch head and records every new advisory, including moderate and low, which CI does not block. BA/PM cuts a ticket inside the window.

### 3. Minimum release age (owner item O2, owner-approved 2026-12-01, note e9d6d0bc)

**Rule.** A version enters `package-lock.json` only when it was published at least **7 days** earlier. Enforced at resolution time by one line in a new repository `.npmrc`, `min-release-age=7`. The engineer's evidence on any ticket that changes the lockfile lists each changed entry with its publish time from `npm view <package> time --json`, and QE checks it.

**The urgent exception.** A version younger than 7 days may enter the lockfile when all of these hold:
- it fixes a published advisory, and the version that is 7 days old or older is still vulnerable;
- the ticket names the package and passes `--min-release-age-exclude=<package>` on the command line, for that package only. Its own dependencies still follow the window (npm docs);
- `npm audit signatures` passes on the result;
- the published diff from the old version (`npm diff --min-release-age=0 --diff=<pkg>@<old> --diff=<pkg>@<new>`) is read and summarised in the engineer's note: changed files, any change to `scripts`, `bin` or dependencies, and any new network, process or eval use;
- for a runtime dependency, Security/NFR passes the ticket at its gate. For a dev dependency, QE checks the evidence.

**Verify the version, never the exit code.** Measured above: under the window, `npm update` exits 0 and leaves the vulnerable version in place. A remediation ticket must check the lockfile version itself, as CAP-120 criterion 2 does.

**Permits:** a fix for a published advisory to bypass the window, with the evidence above.
**Refuses:** a routine bump, with no advisory behind it, of any version younger than 7 days, including transitive versions pulled in by it.

Why 7 days: npm's unpublish policy lets an author pull a release within 72 hours, and the public npm compromises of 2025 were reported to have been found within hours to days (how fast, across cases, is `UNKNOWN - verify`; not measured here). 7 days leaves margin over both. It costs a week of lag on routine bumps, which this repo can afford. The figure is a judgement, not a measurement.

### 4. Who decides

| Case | Decides |
|---|---|
| Severity | The advisory database. Nobody re-rates it. |
| Scope (runtime or dev) | The lockfile's `dev` flag. BA/PM records it on the ticket. |
| Reach: *unreachable* (the longer window) | Security/NFR confirms in a note. Until then, *reachable*. |
| A fix inside the window: lockfile-only, in the existing range, allowlisted licence | Orchestrator routes it: BA/PM cuts, Tech Lead plans, QE signs. No owner and no Security gate, unless a Security/NFR trigger fires. |
| A fix that needs a `package.json` edit, a parent bump, a major version or an npm `override` to a real patched version | Tech Lead plans; Architect rules wherever an ADR-0001 row applies (a third runtime dependency, a licence outside the allowlist, which is owner-held NFR-12). |
| The urgent release-age exception (only if O2 is approved) | Tech Lead names it in the plan. QE checks the evidence; Security/NFR gates it for a runtime dependency. |
| The fix will miss its window, or no fix exists | Security/NFR rates the risk. The owner accepts it by name with an expiry date, or orders a removal, a replacement or a CI change. |
| Any change to the `audit` step, `--audit-level` or `security.block_on` | Owner (O3a to O3e). |
| A release while a component is past its window (only if O1 is approved) | Release Manager refuses it. The owner may accept the component by name. |

**The ladder when the fix is not simple**, tried in order: (1) a patched version in the existing range, lockfile-only; (2) a bump of the parent dependency, or an `override` to a real patched version, both `package.json` edits planned by the Tech Lead; (3) removing or replacing the dependency (an ADR-0001 change); (4) owner acceptance by name, with an expiry. The ADR-0001 gf-arch5 alternative still stands: an override to a stub or fake package, to pass a gate, is refused.

### 5. CAP-120 under this ruling

CAP-120 proceeds as cut. This ruling changes none of its criteria.
- Class: critical, dev, *reachable* by default (*unreachable* if Security/NFR confirms Windows-only). Window: 7 days, due 2026-12-08T02:58Z; 30 days if confirmed. CAP-120 is on track for either, so no Security/NFR confirmation is needed.
- O2 is not approved, so no release-age rule binds 7.1.2. If the owner approved O2 before CAP-120 merged, CAP-120 would take the urgent exception and would need two more pieces of evidence: `npm audit signatures`, and the 7.0.6 to 7.1.2 diff summary. Its T2 command `npm update cross-spawn` would then also need `--min-release-age-exclude=cross-spawn`. Without it, the command keeps 7.0.6 and exits 0. Criterion 2 would catch that.
- Optional, not a gate: the Orchestrator may ask Security/NFR for the observation that CAP-120 already allows, recording those two checks for 7.1.2. A first look (this subtask, 2026-12-01): the diff touches `lib/parse.js`, `lib/util/escape.js`, `lib/util/readShebang.js`, `lib/util/resolveCommand.js`, `package.json` and `README.md`. Runtime dependencies are unchanged. `package.json` gains `"prepare": "husky"`. npm documents `prepare` as running on a local `npm install` with no package arguments and on pack/publish; the CI install uses `--ignore-scripts` either way. That `prepare` never runs for a registry dependency here is `UNKNOWN - verify` for Security/NFR.

## Alternatives

- **Amend ADR-0001 in place**, as A4 asked. Not chosen. ADR-0001 is mostly the YAML parse rules now. A separate ADR keeps the remediation rules findable, and ADR-0001 points to it.
- **One window per severity, with no scope or reach split.** Simpler, but it treats a Windows-only dev flaw like a runtime flaw that every user can reach. That would force the same 3-day clock on both. Rejected.
- **Call an advisory unreachable when our code never calls the vulnerable function.** Rejected. It is hard to prove for a transitive dependency, easy to get wrong, and it changes with every edit. The platform test is objective: the advisory names the platform.
- **Run the window from when CI first fails, not from publication.** Rejected. CI runs only on a push, so the clock would depend on when someone pushes.
- **A time-boxed CI exception now** (O3a). Not chosen: see §2. Revisit when a high or critical advisory has no fix in its window.
- **A CI check that every lockfile entry is at least 7 days old.** Rejected. It needs a registry call per package on every leg, it reads the clock, so the same tree passes or fails by date, and it is a workflow change. The `.npmrc` filter plus the evidence line catches the same thing at the moment a version enters.
- **`before=<date>` instead of `min-release-age`.** Rejected. A fixed date has to be edited by hand. A relative window does not.
- **A 3-day window**, matching npm's unpublish limit. Not chosen. It leaves no margin for a compromise found after the unpublish limit.
- **Dependabot or Renovate.** Not chosen. The CAP-004 Tech Lead plan dropped Dependabot. The integration-batch audit covers detection with no new service.

## Consequences

- V15.1.1 is met in documentation once O1 is approved. Until then, V15.2.1 still has no window to measure against, and Security/NFR records that as it did before.
- O2 needs one ticket after approval: a repository `.npmrc` holding `min-release-age=7`. It must check which npm the Node 24.11.0 CI leg runs, and that `npm ci` there exits 0 with the key present (`UNKNOWN - verify`). (gf-arch90) Done as CAP-121, which found npm 11.6.1 on that leg, warning and exiting 0. The owner ruled on it in O-121-1. The leg no longer exists, and the floor's npm 11.20.0 applies the key (ADR-0016 gf-arch89). The AGENTS.md scribe then adds the urgent-exception command form under Commands.
- O1 needs no code. The Release Manager adds the window check and `npm outdated` to the release record.
- The Orchestrator gains one duty: `npm audit` with no level at each integration batch, recorded in a note.
- Main can stay red on `audit` for up to one window. That is accepted, as in CAP-004.
- A high or critical advisory with no fix inside its window keeps CI red until the owner rules. That is the cost of keeping fail-fast, and §4 routes it to the owner.
- CAP-004's out-of-scope item "remediation time frames ... and a minimum release age (A4)" is answered here, pending O1 and O2.

## Rollback

Each part stands alone. O1 is a table: drop it and V15.1.1 is open again. O2 is one `.npmrc` line: delete it and resolution ignores age again; `npm ci` and `npm audit` are unaffected either way (measured). §2 changes nothing in CI, so there is nothing to roll back. Supersede this ADR with a new one when any window or the age changes.
