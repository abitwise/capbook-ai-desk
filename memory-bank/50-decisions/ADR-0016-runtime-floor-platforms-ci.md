# ADR-0016: Node runtime floor, supported platforms and CI host

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch3). Records owner decisions 2, 3 and 4 of 2026-11-27 (context `owner-decisions`, note 20261127T215026Z-orchestrator-decision-66aefe35). Supersedes the "Runtime floor" and "CI" rows of ADR-0001 and amends ADR-0002 rule 6 (the CI Node versions). Everything else in ADR-0001 stands.

Amended 2026-12-01 (Architect/Design, subtask gf-arch78). Consequences gains one line on the gates job's time limit, marked "(gf-arch78)" (context `ci-red-diag`, QE note 20261201T065659Z-qe-e2e-decision-13e36fb9). The matrix is unchanged.

Amended 2026-12-01 (Architect/Design, subtask gf-arch79). Alternatives gains one line, marked "(gf-arch79)": no git version floor is set (CAP-111 Security/NFR R-111-SEC-1; ADR-0004 gf-arch79). The floor, the platforms and the matrix are unchanged.

Amended 2026-12-01 (Architect/Design, subtask gf-arch83). ADR-0029 §2 rules that the CAP-004 `audit` step stays fail-fast, and lists every change to it (an exception, `--omit=dev`, the level, `continue-on-error`, a schedule) as an owner item under this ADR's "Changing a CI workflow is the owner's". (gf-arch84) ADR-0029 is accepted (owner, 2026-12-01, note e9d6d0bc): O1 and O2 are approved, and those owner items, O3a to O3e, are not adopted. The workflow, the floor, the platforms and the matrix are unchanged. (gf-arch88) That held on 2026-12-01. CAP-125 changed the matrix on 2026-12-04; see the gf-arch88 entry below.

Amended 2026-12-06 (Architect/Design, subtask gf-arch88). Records CAP-125 here; that ticket changed the "CI host and matrix" text in place without an amendment line. The owner directed it on 2026-12-04 to reduce Actions usage. Owner decision of 2026-12-06 (context `owner-decisions`, note 20261206T221146Z-orchestrator-decision-e7f26ea8, item 2), on the gf-arch87 findings (context `gf-arch87`, note 20261206T220725Z-architect-design-decision-c8fa0489). The edited text is marked "(gf-arch88)".
- **What changed.** Routine CI (push to `main`, pull request) runs Node 26.x on `ubuntu-latest` and `macos-latest`, and the totals job runs on Node 26.x. The Node 24.11.0/Ubuntu job and both Node 24.x jobs are gone. It reached `main` in `6966dc3` (merged as `8aa3317`, main `43bc461`); the first hosted run on it is 47569299649 (2026-12-05, green on both legs and totals).
- **Unchanged.** `engines` `>=24.11.0`, `@types/node` `^24`, the platforms, the triggers, the action pins and the timeout. Node 24 is still the compatibility target.
- **What now proves the floor.** Only an on-demand Node 24.11.0 run proves the floor, and an on-demand Node 24.x run proves the latest 24 line. Routine CI no longer does either. `ci.yml` on `main` (`43bc461`) has no on-demand trigger, because CAP-125 left the triggers out of scope. An on-demand run today is either a local run on Node 24.11.0 or a run after an owner change to the workflow.
- **Last evidence (read-only `gh`, 2026-12-06).** The last Node 24.11.0 job is 145270391719 in run 47398530766 on `18da678` (2026-12-04T18:30Z, push to `main`, success; attempt 2 kept it). That run came from the old five-job matrix before CAP-125 reached `main`, so it was routine, not on demand. Since then the repository has one Actions run, 47569299649 on `43bc461`, with Node 26.x jobs only. It has had no `workflow_dispatch` run at all. No published note records a local Node 24.11.0 run since 2026-12-04. So no on-demand Node 24.11.0 run has happened, and the floor is unproven for every change after `18da678`. That includes CAP-035, merged in `43bc461`.
- **Not ruled here (owner items).** These are owner items under "Changing a CI workflow is the owner's": whether to add an on-demand trigger, for example `workflow_dispatch` with a Node-version input, and when an on-demand Node 24 run is due, for example before each release or on each push. Until the owner decides, the floor is `UNKNOWN - verify` for code after `18da678`.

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

**Runtime floor.** `package.json` `"engines": { "node": ">=24.11.0" }`. 24.11.0 is the first Node 24 LTS release, so the floor matches "Node 24 LTS at minimum" exactly. The floor is the same for users and contributors. Every later LTS line is supported, and that includes Node 26 today. Odd-numbered "current" lines (25, 27) are neither tested nor promised.

**Types follow the floor.** `@types/node` is pinned to the floor's major version (`^24`). The type checker then rejects a Node API added after Node 24, so code cannot quietly depend on Node 26.

**CI host and matrix.** GitHub Actions, as in ADR-0001: `npm ci`, lint, typecheck, unit tests with coverage, build, and the licence gate. No vendor credentials in public CI (design 15).

| Node | ubuntu-latest | macos-latest |
|---|---|---|
| 26.x | yes | yes |

On 2026-12-04 the owner moved routine CI to Node 26.x on both platforms to reduce Actions usage (CAP-125). The test-total comparison also runs on Node 26.x and requires a report from each platform. The previous five-job matrix included 24.11.0 on Ubuntu and 24.x on Ubuntu and macOS. Node 24 compatibility checks now run on demand. The package runtime floor and Node 24 type dependency still define the compatibility target. (gf-arch88) The Node 24.11.0 floor is now proven only by an on-demand run. `ci.yml` has no on-demand trigger today, and none has run since CAP-125 (Status, gf-arch88).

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

- **Floor `>=24.0.0`.** Rejected. 24.0 to 24.10 were "current" releases, not LTS, so the owner's "Node 24 LTS" does not cover them~~, and CI would not test the lowest version allowed~~. (gf-arch88) Correction: since CAP-125, routine CI tests neither floor, so the rejection rests on the LTS reason alone. The lowest allowed version, 24.11.0, is tested only on demand (Decision, "CI host and matrix"; Status, gf-arch88).
- **Floor at Node 26, the latest LTS.** The owner allows it, but it is rejected for now: it drops users still on Node 24, which has support until 2028-04-30, and it buys nothing the core needs. It can be raised later by a new decision.
- **Keep the Node 22 floor.** Against the owner's decision, and Node 22 reaches end of life before the planned public release.
- **`lts/*` instead of pinned lines in the matrix.** Rejected. It moves without a commit, so a red build could come from a Node release rather than from a change.
- **A native Windows CI job now.** Rejected for M0. It costs minutes and fixes in every slice for a platform the first release does not promise. It belongs to the native-Windows milestone.
- **A self-hosted or other CI host.** The owner chose GitHub Actions, and the remote is GitHub.
- (gf-arch79) **A git floor of 2.42.0, with doctor refusing older git** (CAP-111 Security/NFR R-111-SEC-1). Not chosen. On git 2.19.0 to 2.41.x, `core.useReplaceRefs=true` turns replacement refs back on after `GIT_NO_REPLACE_OBJECTS`, and ADR-0004 (gf-arch79) closes that in `src/cli` on every git measured (2.39.5 and 2.53.0). A floor would refuse the git that supported Linux platforms ship: Debian 12 has 2.39.5 (measured) and Ubuntu 22.04 has 2.34.1. Which git the current Xcode Command Line Tools ship on macOS is `UNKNOWN - verify`; some releases have shipped Apple Git 2.39.x. A git floor would be a new refusal and a platform decision, so it stays an owner proposal (as in ADR-0004 gf-arch48). capdesk names no git floor today.

## Consequences

- AGENTS.md, CAP-001, CAP-004 and every ticket NFR line that says "Node 22/24/26" or "Node 22.13 or later" are now out of date. BA/PM and the AGENTS.md scribe update them; this ADR does not edit them.
- NFR-13 is updated to this matrix and platform statement.
- Contributors need Node 24.11.0 or later.
- Every tool in the dev tree supports both LTS lines today. The typescript-eslint peer range still holds TypeScript at 6.0.x (unchanged from ADR-0001).
- ~~The transitive dependency tree is still unchecked, because no scaffold exists yet.~~ Updated 2026-11-27 (gf-arch5): a lockfile probe of the transitive tree found vite 8's `lightningcss` dependency (MPL-2.0). The ADR-0001 amendment pins vite 7.3.x, and the probed tree is then fully allowlisted. The licence gate (ADR-0001) re-checks the real lockfile at CAP-001.
- (gf-arch78) **The gates job's time limit.** `.github/workflows/ci.yml` sets `timeout-minutes: 20` (1200 s) on each gates job.
  - On the macOS legs, the unit step alone took between 264 and 1032 s in the last four runs (46503723539 to 46525254266). At its worst (run 46512420304, Node 24.x on macOS) the job reached the end of the unit step 1083 s after it started.
  - Upload, build, licences and audit took about 3 s together on the last green run (46271657333, afbe11c), with a smaller tree. How long they take now is `UNKNOWN - verify`. That leaves about 117 s, under 10 % of the limit, and the suite grows with every batch.
  - A job the limit kills is red. Its leg's test total is never uploaded, so the totals job fails as well.
  - **Ruling.** A ticket must raise the limit, before or together with the fixes that make the unit step green, so that the first green attempt is not killed. Recommended: 45 minutes, about 2.5 times the worst job measured. The limit is a safety net, not a speed claim, like the kill timers of ADR-0001 (gf-arch72).
  - Changing a CI workflow is the owner's, so this is an owner item. Why one macOS image varies about 4 times from run to run is `UNKNOWN - verify` and is not ruled here.

## Rollback

Change `engines`, the `@types/node` pin and the matrix in one commit, then supersede this ADR. The book format does not depend on the Node version. Moving the floor up only removes support. Moving it down would mean re-checking every tool's engines.
