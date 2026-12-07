# ADR-0016: Node runtime floor, supported platforms and CI host

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch3). Records owner decisions 2, 3 and 4 of 2026-11-27 (context `owner-decisions`, note 20261127T215026Z-orchestrator-decision-66aefe35). Supersedes the "Runtime floor" and "CI" rows of ADR-0001 and amends ADR-0002 rule 6 (the CI Node versions). Everything else in ADR-0001 stands.

Amended 2026-12-01 (Architect/Design, subtask gf-arch78). Consequences gains one line on the gates job's time limit, marked "(gf-arch78)" (context `ci-red-diag`, QE note 20261201T065659Z-qe-e2e-decision-13e36fb9). The matrix is unchanged.

Amended 2026-12-01 (Architect/Design, subtask gf-arch79). Alternatives gains one line, marked "(gf-arch79)": no git version floor is set (CAP-111 Security/NFR R-111-SEC-1; ADR-0004 gf-arch79). The floor, the platforms and the matrix are unchanged.

Amended 2026-12-01 (Architect/Design, subtask gf-arch83). ADR-0029 §2 rules that the CAP-004 `audit` step stays fail-fast, and lists every change to it (an exception, `--omit=dev`, the level, `continue-on-error`, a schedule) as an owner item under this ADR's "Changing a CI workflow is the owner's". (gf-arch84) ADR-0029 is accepted (owner, 2026-12-01, note e9d6d0bc): O1 and O2 are approved, and those owner items, O3a to O3e, are not adopted. The workflow, the floor, the platforms and the matrix are unchanged. (gf-arch88) That held on 2026-12-01. CAP-125 changed the matrix on 2026-12-04; see the gf-arch88 entry below.

Amended 2026-12-06 (Architect/Design, subtask gf-arch88). Records CAP-125 here; that ticket changed the "CI host and matrix" text in place without an amendment line. The owner directed it on 2026-12-04 to reduce Actions usage. Owner decision of 2026-12-06 (context `owner-decisions`, note 20261206T221146Z-orchestrator-decision-e7f26ea8, item 2), on the gf-arch87 findings (context `gf-arch87`, note 20261206T220725Z-architect-design-decision-c8fa0489). The edited text is marked "(gf-arch88)".
- **What changed.** Routine CI (push to `main`, pull request) runs Node 26.x on `ubuntu-latest` and `macos-latest`, and the totals job runs on Node 26.x. The Node 24.11.0/Ubuntu job and both Node 24.x jobs are gone. It reached `main` in `6966dc3` (merged as `8aa3317`, main `43bc461`); the first hosted run on it is 47569299649 (2026-12-05, green on both legs and totals).
- **Unchanged.** `engines` `>=24.11.0`, `@types/node` `^24`, the platforms, the triggers, the action pins and the timeout. Node 24 is still the compatibility target.
- **What now proves the floor.** (gf-arch89) Superseded: the floor is now `>=26.13.0` and Node 24 never runs again; see the gf-arch89 entry below. Only an on-demand Node 24.11.0 run proves the floor, and an on-demand Node 24.x run proves the latest 24 line. Routine CI no longer does either. `ci.yml` on `main` (`43bc461`) has no on-demand trigger, because CAP-125 left the triggers out of scope. An on-demand run today is either a local run on Node 24.11.0 or a run after an owner change to the workflow.
- **Last evidence (read-only `gh`, 2026-12-06).** The last Node 24.11.0 job is 145270391719 in run 47398530766 on `18da678` (2026-12-04T18:30Z, push to `main`, success; attempt 2 kept it). That run came from the old five-job matrix before CAP-125 reached `main`, so it was routine, not on demand. Since then the repository has one Actions run, 47569299649 on `43bc461`, with Node 26.x jobs only. It has had no `workflow_dispatch` run at all. No published note records a local Node 24.11.0 run since 2026-12-04. So no on-demand Node 24.11.0 run has happened, and the floor is unproven for every change after `18da678`. That includes CAP-035, merged in `43bc461`.
- **Not ruled here (owner items).** These are owner items under "Changing a CI workflow is the owner's": whether to add an on-demand trigger, for example `workflow_dispatch` with a Node-version input, and when an on-demand Node 24 run is due, for example before each release or on each push. Until the owner decides, the floor is `UNKNOWN - verify` for code after `18da678`. (gf-arch89) Closed by the owner on 2026-12-07: no on-demand trigger is added and no Node 24 run is ever due. See the gf-arch89 entry below.

Amended 2026-12-07 (Architect/Design, subtask gf-arch89). Owner decision of 2026-12-07 (context `owner-decisions`, note 20261207T222640Z-orchestrator-decision-01d223cc, item 2), verbatim: "Node 24 run - never needed anymore, node 26 is LTS". Brief: context `gf-arch89`, note 647867b9. The edited text is marked "(gf-arch89)".
- **Ruling.** The floor moves to the Node 26 LTS line: `engines` `>=26.13.0`, and `@types/node` `^26`. Node 26 is the only supported and tested line. No Node 24 run, routine or on demand, exists or is due. The gf-arch88 owner items (an on-demand trigger, and when a Node 24 run is due) are closed: the owner ruled that neither is needed.
- **Why 26.13.0.** It is the first Node 26 LTS release, so the floor matches "Node 26 LTS" exactly, as 24.11.0 matched "Node 24 LTS" before. Verified 2026-12-07 from primary sources:
  - `nodejs.org/dist/index.json`: v26.13.0 (2026-10-28) is the first v26 entry with `lts` "Lithium". v26.0.0 (2026-05-05) to v26.12.1 (2026-10-21) all have `lts: false`. After it come v26.13.1 (2026-11-10, `security: true`) and v26.14.0 (2026-11-30), the latest 26.x. v26.13.0 ships npm 11.20.0.
  - `nodejs.org/en/blog/release/v26.13.0`: "This release marks the transition of Node.js 26.x into Long Term Support (LTS) with the codename 'Lithium'. It will continue to receive updates through to the end of April 2029." Also: "Other than updating metadata, such as the `process.release` object, to reflect that the release is LTS, no further changes from Node.js 26.12.1 are included."
  - `github.com/nodejs/Release` `schedule.json` (the Release working group's file; nodejs.org links it): v26 LTS from 2026-10-28, maintenance from 2027-10-20, end of life 2029-04-30. v24 has been in maintenance since 2026-10-20 and ends 2028-04-30. v27 starts 2027-04-22 and is scheduled for LTS on 2027-10-20.
- **What CI proves.** Routine CI runs `26.x` on `ubuntu-latest` and `macos-latest`. The gates jobs set `check-latest: true`, so each run resolves the newest 26.x. Run 47569299649 (2026-12-05, `43bc461`, green) resolved "26.14.0" on both legs (setup-node log). The totals job has no `check-latest`, and it used the runner's cached 26.13.1; CAP-127 sets `check-latest` there. The totals job compares test counts; it does not run the suite. Which version run 47930669100 resolved is `UNKNOWN - verify`: it ran on `7941ea4c` and was still in progress when read on 2026-12-07. It should be 26.14.0, the newest 26.x in `index.json` today.
- **What proves the floor itself.** No CI job runs 26.13.0. Its code equals v26.12.1 apart from release metadata (release post above). v26.12.1 is the local runtime in this workspace (`node --version`, 2026-12-07). The ADR-0002 measurements and the recorded local gate runs (AGENTS.md "Commands", QE notes) were made on it. That makes them evidence for 26.13.0, but it is not a recorded run of each change on 26.13.0.
- **Residual (LOW).** Code could use an API added in a later 26.x minor. It would pass CI on the newest 26.x and fail on 26.13.x. `@types/node` `^26` does not catch it, because the type pins follow the major line, not the minor. Not closed here: a pinned 26.13.0 leg is an owner item under "Changing a CI workflow is the owner's" (Alternatives, gf-arch89). It is not recommended.
- **Not yet on `main`.** On `main` (`72967f64`; `origin/main` `7941ea4c`), `package.json` still holds `engines` `>=24.11.0` and `@types/node` `^24.19.4`, and the lockfile holds `@types/node` 24.19.4. Until a BA/PM ticket changes them, `main` declares a floor that nothing tests. The ticket scope is in the gf-arch89 note.

## Context

ADR-0001 set the floor at Node `>=22.13.0` from design call 2 ("Node 22+") and left two questions to the owner: raise the floor before the public release, because Node 22 reaches end of life on 2027-04-30; and which CI host to use. NFR-13 left Windows `UNKNOWN - verify`.

The owner decided on 2026-11-27:
- Node 24 LTS at minimum; the latest LTS line is acceptable too.
- The first release supports macOS and Linux, and Windows through WSL. Native Windows support comes later, at the same level as the coding-agent CLIs' own Windows support.
- CI runs on GitHub Actions.

Facts verified on 2026-11-27 (`nodejs.org/dist/index.json`, `github.com/nodejs/Release` `schedule.json`):
- Node 24 "Krypton" became LTS with 24.11.0 on 2025-10-28. It entered maintenance on 2026-10-20 and reaches end of life on 2028-04-30. Latest: 24.22.3.
- Node 26 "Lithium" became LTS with 26.13.0 on 2026-10-28, so **Node 26 is the active LTS line today**. It reaches end of life on 2029-04-30. Latest: 26.13.1.
- Node 22 is in maintenance and reaches end of life on 2027-04-30. Node 27 is in alpha and is due as "current" on 2027-04-22.

(gf-arch89) Facts verified on 2026-12-07 (same sources, plus the nodejs.org v26.13.0 release post; Status, gf-arch89): latest 26.x is 26.14.0 (2026-11-30), and 26.13.1 (2026-11-10) is a security release. Latest 24.x is 24.23.0 (2026-11-30). `schedule.json` now gives Node 27 an LTS date, 2027-10-20, and an end of life, 2030-04-30, so 27 is not a "current"-only line. The owner decided on 2026-12-07 that Node 26 LTS is the supported runtime and that no Node 24 run is needed.

Toolchain engines and peers, read from `registry.npmjs.org` on 2026-11-27. Every pinned tool supports Node 24 and Node 26:

| Package | Version | `engines.node` / note | Licence |
|---|---|---|---|
| typescript | 6.0.3 (pinned `~6.0.3`; latest is 7.0.2) | `>=14.17` | Apache-2.0 |
| typescript-eslint | 8.74.0 | `^18.18.0 \|\| ^20.9.0 \|\| >=21.1.0`; peer `typescript >=4.8.4 <6.1.0`, so the 6.0 pin stays | MIT |
| eslint | 10.16.0 | `^20.19.0 \|\| ^22.13.0 \|\| >=24` | MIT |
| @eslint/js | 10.0.1 | `^20.19.0 \|\| ^22.13.0 \|\| >=24` | MIT |
| vitest, @vitest/coverage-v8 | 5.1.2 | `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0`; peer `@types/node ^22.0.0 \|\| >=24.0.0` | MIT |
| vite (vitest peer) | 7.3.8, pinned as a direct dev dependency `^7.3.8` (ADR-0001 amendment, gf-arch5). Latest is 8.4.0, but vite 8 hard-depends on `lightningcss` (MPL-2.0), which is not allowlisted. | `^20.19.0 \|\| >=22.12.0` (7.3.8 and 8.4.0 alike) | MIT (vite itself) |
| prettier | 3.10.1 | `>=14` | MIT |
| fast-check | 4.11.0 | `>=12.17.0` | MIT |
| yaml (runtime) | 2.9.1 | `>= 14.6` | ISC |
| zod (runtime) | 4.6.7 | none declared | MIT |
| @types/node | 24.19.4 is the latest 24.x (latest overall is 26.6.11) | n/a | MIT |

## Decision

**Runtime floor.** `package.json` `"engines": { "node": ~~">=24.11.0"~~ ">=26.13.0" }` (gf-arch89). ~~24.11.0 is the first Node 24 LTS release, so the floor matches "Node 24 LTS at minimum" exactly.~~ (gf-arch89) 26.13.0 is the first Node 26 LTS release, so the floor matches "Node 26 LTS" exactly (Status, gf-arch89). The floor is the same for users and contributors. ~~Every later LTS line is supported, and that includes Node 26 today. Odd-numbered "current" lines (25, 27) are neither tested nor promised.~~ (gf-arch89) Node 26 is the only supported line, and CI tests only that line. `engines` has no upper bound, so npm does not warn on a later line. A later line (27 onward, including 27 once it is LTS) is neither tested nor promised until a new decision adds it to CI.

**Types follow the floor.** `@types/node` is pinned to the floor's major version (~~`^24`~~ `^26`, gf-arch89). The type checker then rejects a Node API added after ~~Node 24~~ Node 26, so code cannot quietly depend on ~~Node 26~~ a later line. (gf-arch89) It does not catch an API added in a later 26.x minor (Status, gf-arch89, "Residual").

**CI host and matrix.** GitHub Actions, as in ADR-0001: `npm ci`, lint, typecheck, unit tests with coverage, build, and the licence gate. No vendor credentials in public CI (design 15).

| Node | ubuntu-latest | macos-latest |
|---|---|---|
| 26.x | yes | yes |

On 2026-12-04 the owner moved routine CI to Node 26.x on both platforms to reduce Actions usage (CAP-125). The test-total comparison also runs on Node 26.x and requires a report from each platform. The previous five-job matrix included 24.11.0 on Ubuntu and 24.x on Ubuntu and macOS. ~~Node 24 compatibility checks now run on demand. The package runtime floor and Node 24 type dependency still define the compatibility target. (gf-arch88) The Node 24.11.0 floor is now proven only by an on-demand run. `ci.yml` has no on-demand trigger today, and none has run since CAP-125 (Status, gf-arch88).~~ (gf-arch89) No Node 24 run exists, routine or on demand, and none is due (owner, 2026-12-07). The matrix above is the whole matrix. The gates jobs set `check-latest: true`, so `26.x` resolves to the newest 26.x at each run. That moves inside the supported line without a commit, which this ADR accepts. Moving across lines stays rejected (Alternatives, "`lts/*`"). Routine CI proves the Node 26 LTS line at its newest release. The floor release itself, 26.13.0, is not run (Status, gf-arch89).

**Platforms.**
- **Supported in the first release:** Linux and macOS.
- **Windows through WSL 2:** supported as Linux, and covered by the Linux CI jobs. WSL has no job of its own. The user docs advise keeping the book inside the WSL filesystem, not under `/mnt/c`. Whether a book on a Windows-mounted drive behaves the same (case-insensitivity, file modes, speed) is `UNKNOWN - verify`, and it is not promised.
- **Native Windows:** not supported in the first release and not in CI. It comes in a later milestone, which BA/PM places (EPIC-007 portability is the likely home), and it targets parity with the coding-agent CLIs' own Windows support.

**Windows-ready where it costs nothing.** These rules add no code paths, dependencies or CI jobs. They stop the core from closing off native Windows:
1. Every book-relative path stored in a record (ledger `files[].path`, manifests, `install.json`, version `origin`, error `file` fields) is POSIX: `/` separators, no drive letter, no `..` segment. Stored paths are built with `node:path/posix`. They are converted to OS paths only in `src/core/book`, with `node:path`, at the filesystem call. This extends the existing ADR-0004 rule ("book-relative, POSIX, no `..`") to every stored path.
2. No file or directory name the core creates contains `< > : " / \ | ? *` or a control character. No two names differ only by case. The ADR-0006 names already meet this, and a unit test over the layout name patterns keeps it true for new ones. macOS's default case-insensitive filesystem needs the same rule anyway.
3. Git runs through `execFile` with an argument array, never a shell string (already ADR-0001 and ADR-0004).
4. The core does not rely on symlinks, file-mode bits, or POSIX-only rename semantics. The lock is `O_EXCL` create (ADR-0004), which also works on Windows.
5. Line endings: this repository gets a `.gitattributes` with `* text=auto eol=lf`, so golden files keep LF on any checkout. `capdesk init` also writes a book `.gitattributes` holding `* -text`, which turns off end-of-line conversion so git never changes the bytes the ledger hashed. This amends the ADR-0006 layout by one file.

## Alternatives

- **Floor `>=24.0.0`.** Rejected. 24.0 to 24.10 were "current" releases, not LTS, so the owner's "Node 24 LTS" does not cover them~~, and CI would not test the lowest version allowed~~. (gf-arch88) Correction: since CAP-125, routine CI tests neither floor, so the rejection rests on the LTS reason alone. The lowest allowed version, 24.11.0, is tested only on demand (Decision, "CI host and matrix"; Status, gf-arch88). (gf-arch89) This is history now: the floor is `>=26.13.0`, and no Node 24 version is tested.
- **Floor at Node 26, the latest LTS.** ~~The owner allows it, but it is rejected for now: it drops users still on Node 24, which has support until 2028-04-30, and it buys nothing the core needs. It can be raised later by a new decision.~~ (gf-arch89) Chosen on 2026-12-07 by the owner's decision (Status, gf-arch89). It drops users still on Node 24, which is in maintenance until 2028-04-30. The owner accepted that.
- (gf-arch89) **Keep `>=24.11.0` after the owner's decision.** Rejected. No Node 24 run will ever happen, so the declared floor would be untested by design.
- (gf-arch89) **`>=26.0.0`.** Rejected for the same reason as `>=24.0.0`: 26.0.0 to 26.12.1 were "current" releases, not LTS.
- (gf-arch89) **`>=26.13.1`, the first Node 26 security release.** Rejected. The floor states API compatibility, not a patch level, as 24.11.0 did. Users should run the newest 26.x, and a floor that tracked security releases would need a commit for each one.
- (gf-arch89) **A closed range, `^26.13.0`.** Rejected. npm would warn on Node 27 once it is LTS. "Not tested or promised" is a support statement and belongs in docs, not in an install warning.
- (gf-arch89) **A pinned `26.13.0` CI leg, to run the floor itself.** Not chosen. It closes the LOW residual (Status, gf-arch89), but it adds a job, which the owner cut on 2026-12-04 to reduce Actions usage. Changing a CI workflow is the owner's, so it stays an owner option. It is not recommended.
- **Keep the Node 22 floor.** Against the owner's decision, and Node 22 reaches end of life before the planned public release.
- **`lts/*` instead of pinned lines in the matrix.** Rejected. It moves without a commit, so a red build could come from a Node release rather than from a change. (gf-arch89) `check-latest: true` on `26.x` moves within the line in the same way, and that is accepted. `lts/*` would also move to Node 27 on 2027-10-20 with no decision, and that stays rejected.
- **A native Windows CI job now.** Rejected for M0. It costs minutes and fixes in every slice for a platform the first release does not promise. It belongs to the native-Windows milestone.
- **A self-hosted or other CI host.** The owner chose GitHub Actions, and the remote is GitHub.
- (gf-arch79) **A git floor of 2.42.0, with doctor refusing older git** (CAP-111 Security/NFR R-111-SEC-1). Not chosen. On git 2.19.0 to 2.41.x, `core.useReplaceRefs=true` turns replacement refs back on after `GIT_NO_REPLACE_OBJECTS`, and ADR-0004 (gf-arch79) closes that in `src/cli` on every git measured (2.39.5 and 2.53.0). A floor would refuse the git that supported Linux platforms ship: Debian 12 has 2.39.5 (measured) and Ubuntu 22.04 has 2.34.1. Which git the current Xcode Command Line Tools ship on macOS is `UNKNOWN - verify`; some releases have shipped Apple Git 2.39.x. A git floor would be a new refusal and a platform decision, so it stays an owner proposal (as in ADR-0004 gf-arch48). capdesk names no git floor today.

## Consequences

- AGENTS.md, CAP-001, CAP-004 and every ticket NFR line that says "Node 22/24/26" or "Node 22.13 or later" are now out of date. BA/PM and the AGENTS.md scribe update them; this ADR does not edit them.
- NFR-13 is updated to this matrix and platform statement.
- Contributors need ~~Node 24.11.0~~ Node 26.13.0 (gf-arch89) or later.
- Every tool in the dev tree supports both LTS lines today. The typescript-eslint peer range still holds TypeScript at 6.0.x (unchanged from ADR-0001).
- (gf-arch89) **Toolchain on the new floor.** Checked 2026-12-07 against `main:package-lock.json` with npm's own `semver`: all 125 lockfile packages that declare `engines.node` admit 26.13.0 and 26.14.0. The two peer ranges on `@types/node` admit 26.x: vite 7.3.8 asks for `^20.19.0 || >=22.12.0`, and vitest 5.1.2 asks for `^22.0.0 || >=24.0.0`. The newest `@types/node` 26.x on the registry is 26.6.11, published 2026-11-26, so it is past the 7-day `min-release-age` (ADR-0029). Its version number does not track Node's minors. Whether TypeScript 6.0.x typechecks the repository against `@types/node` 26.x is `UNKNOWN - verify`; the ticket's typecheck gate answers it.
- (gf-arch89) **npm on the floor.** Node 26.13.0 ships npm 11.20.0 (`index.json`). That is at least the 11.11.0 that AGENTS.md requires, and it is the npm on which CAP-121 measured `min-release-age`. ADR-0029's `UNKNOWN - verify` about the npm on the Node 24.11.0 leg no longer applies. ADR-0029 is not edited here.
- (gf-arch89) **Linux users.** The v26.13.0 release post says that since Node.js 25 the official Linux binaries are linked against `libatomic`, "which may need to be installed separately depending on your Linux distribution". Users moving up from Node 24 can hit this. It belongs in the install docs when they are written.
- (gf-arch89) **A local runtime below the floor.** This workspace runs Node v26.12.1, which is below 26.13.0. Its code equals 26.13.0 apart from metadata, but it lacks the 26.13.1 security fixes. Once `engines` changes, `npm ci` there prints an `EBADENGINE` warning and continues, because `.npmrc` does not set `engine-strict`. Nothing in `src` checks the Node version at run time. Contributors should move to the newest 26.x.
- (gf-arch89) **Out-of-date text.** The places on `main` that still name the 24.11.0 floor or Node 24 are listed in the gf-arch89 note as BA/PM ticket scope: `package.json`, the lockfile, AGENTS.md, NFR-01, NFR-13, the NFR catalogue, open tickets, UAT packs, a spike runbook, and ADR-0001, ADR-0007 and ADR-0029. No test, `src` file, `docs/` page or workflow pins the floor. This ADR edits none of them. memory-bank/30-architecture.md is updated with this amendment.
- ~~The transitive dependency tree is still unchecked, because no scaffold exists yet.~~ Updated 2026-11-27 (gf-arch5): a lockfile probe of the transitive tree found vite 8's `lightningcss` dependency (MPL-2.0). The ADR-0001 amendment pins vite 7.3.x, and the probed tree is then fully allowlisted. The licence gate (ADR-0001) re-checks the real lockfile at CAP-001.
- (gf-arch78) **The gates job's time limit.** `.github/workflows/ci.yml` sets `timeout-minutes: 20` (1200 s) on each gates job.
  - On the macOS legs, the unit step alone took between 264 and 1032 s in the last four runs (46503723539 to 46525254266). At its worst (run 46512420304, Node 24.x on macOS) the job reached the end of the unit step 1083 s after it started.
  - Upload, build, licences and audit took about 3 s together on the last green run (46271657333, afbe11c), with a smaller tree. How long they take now is `UNKNOWN - verify`. That leaves about 117 s, under 10 % of the limit, and the suite grows with every batch.
  - A job the limit kills is red. Its leg's test total is never uploaded, so the totals job fails as well.
  - **Ruling.** A ticket must raise the limit, before or together with the fixes that make the unit step green, so that the first green attempt is not killed. Recommended: 45 minutes, about 2.5 times the worst job measured. The limit is a safety net, not a speed claim, like the kill timers of ADR-0001 (gf-arch72).
  - Changing a CI workflow is the owner's, so this is an owner item. Why one macOS image varies about 4 times from run to run is `UNKNOWN - verify` and is not ruled here.

## Rollback

Change `engines`, the `@types/node` pin and the matrix in one commit, then supersede this ADR. The book format does not depend on the Node version. Moving the floor up only removes support. Moving it down would mean re-checking every tool's engines. (gf-arch89) Moving back to Node 24 would also need a Node 24 CI leg, which is an owner change to the workflow. Without one, the floor would again be untested.
