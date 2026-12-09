---
id: 20261209T152741Z-software-engineer-observation-19dcd409
kind: observation
by: software-engineer
at: 2026-12-09T15:27:41.122Z
verified_by: 
confidence: high
refs:
  - CAP-137
  - CAP-135
  - CAP-131
  - CAP-112
  - ADR-0001
  - gf-arch72
  - NFR-13
  - EPIC-001
  - 20261209T140352Z-tech-lead-decision-f7a55db3
  - branch:grugops/ticket-to-pr-CAP-137
  - b945f618
  - test/cli/cap105-hints.test.ts
  - test/cli/compute.test.ts
  - test/cli/out-of-band-read.test.ts
supersedes: 
seal: sha256:ff05cd15a3218a3b27a601695c8e9cb57b7a1c5c54a085ff9b5b290f74bbd616
---

# Software Engineer (cap137-dev): CAP-137 implemented. T = 10_000 for E-1, E-2, E-3. Branch head b945f618. Gate green, 322 files, 8799 tests, 0 skipped

Software Engineer (mid), task cap137-dev, 2026-12-09. Branch `grugops/ticket-to-pr-CAP-137`, worktree `/tmp/capdesk-cap137`, cut from local main c248861b (`git diff 9dbec391 c248861b` over test, src, scripts, vitest.config.ts, tsconfig.json, package.json, package-lock.json and .github is empty; the 6 changed files are planning state only, in memory-bank and .grugops). Scratch (JSON, logs, load samples): `/tmp/capdesk-cap137-runs`. Plan: tech-lead decision f7a55db3. No deviation from the plan.

## Environment (c1)
- Node v26.14.0 (nvm, first on PATH), npm 11.21.3, `Linux oeselg-dev 7.0.0-42-generic #42-Ubuntu SMP PREEMPT_DYNAMIC x86_64`. `npm ci --ignore-scripts` in the worktree.
- Setup check at the base: E-1 call 130 close 151 `  });`, E-2 call 530 close 558, E-3 call 209 close 216. Old texts match the ticket and each occurs once. No difference from the plan.
- Lock: every alone, gate-form, hang and `npm test` run held `L=/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock`, taken with `mkdir` (free on both attempts, no wait), released by an EXIT trap. Phase A (alone runs and 3 base gate runs) 14:06:18Z to 14:53:45Z; phase B (hang, candidate gate run, `npm test`) 14:54:48Z to 15:26:33Z. `$L/owner` text: "context cap-137 (cap137-dev) / pid / start / planned end / phase", copies in `owner-A.txt` and `owner-B.txt`. `pgrep -af vitest` before each run showed no foreign vitest (empty `foreign-vitest-A.log`). Lock absent now.
- Bounds: `timeout 300` and `--max-old-space-size=4096` on file runs, `timeout -s KILL 1500` on gate runs, `NODE_OPTIONS=--max-old-space-size=4096` on `npm test`. A load sampler (15 s) ran in each phase and was killed by the trap. At hand-back `pgrep -af 'vitest|loadavg'` prints nothing.

## Criterion 1: alone runs at the base, 5 per file, no coverage, `--reporter=json`, load under 4
Duration of each call in ms, runs 1 to 5, by exact title in the right file. 1-minute load at the start of each run was 0.32 to 1.15 and at the end 0.53 to 1.15 (all runs under 4). All 15 runs exit 0.

| E | Call | Run 1 | 2 | 3 | 4 | 5 | Alone max |
|---|------|-------|---|---|---|---|-----------|
| E-1 | `cli/cap105-hints.test.ts:130` | 238 | 238 | 234 | 230 | 232 | 238 |
| E-2 | `cli/compute.test.ts:530` | 498 | 507 | 480 | 499 | 498 | 507 |
| E-3 | `cli/out-of-band-read.test.ts:209` | 286 | 284 | 277 | 283 | 286 | 286 |

Start to end load per run, E-1: 0.32>0.53, 0.71>0.71, 0.85>0.87, 0.90>0.90, 0.92>1.09. E-2: 0.53>0.68, 0.71>0.85, 0.87>0.89, 0.90>0.92, 1.09>1.15. E-3: 0.68>0.71, 0.85>0.85, 0.89>0.90, 0.92>0.92, 1.15>1.06.

## Criterion 2: gate-form runs at the base (3), the candidate (1), and T
Gate form per AGENTS.md "Gate test run" (`--coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json`, unfiltered, `timeout -s KILL 1500`).

| Run | Exit | Files | Tests | Skipped+todo (N) | Guard line | Registry check | Wall | Load start / mid / end (max sampled) |
|-----|------|-------|-------|------------------|-----------|----------------|------|--------------------------------------|
| base-1 | 0 | 322 | 8799 | 0 | none | 0 ("No findings.") | 15:11.9 | 1.06 / 2.66 / 2.16 (20.90) |
| base-2 | 0 | 322 | 8799 | 0 | none | 0 | 15:14.0 | 2.16 / 2.79 / 2.20 (24.31) |
| base-3 | 0 | 322 | 8799 | 0 | none | 0 | 15:32.0 | 2.20 / 2.48 / 2.36 (25.31) |
| cand-1 | 0 | 322 | 8799 | 0 | none | 0 | 15:29.4 | 1.08 / 2.71 / 3.87 (24.44) |

Mid is the 15 s sample nearest the midpoint; "max sampled" is the highest 1-minute load seen in any sample during the run. Counts equal the ticket's 322 files and 8799 tests at base and candidate. 0 TestTimeoutError in any run.

Per case under load, ms (gate-form JSON, joined by file and full title):

| E | base-1 | base-2 | base-3 | cand-1 | Local max under load | Hosted max (ticket table; run 48290918686: macOS 1718 / 2311 / 1892) | Under-load max |
|---|--------|--------|--------|--------|----------------------|------------------------------------------------------------|----------------|
| E-1 | 594 | 593 | 542 | 633 | 633 (base only: 594) | 2919 | 2919 |
| E-2 | 1414 | 1494 | 1393 | 1356 | 1494 (base only) | 2717 | 2717 |
| E-3 | 739 | 723 | 675 | 727 | 739 (base only) | 3636 | 3636 |

T by the CAP-112 criterion 3 sum: T = max(4 x alone max, 2 x under-load max), rounded up to the next multiple of 5000, at least 10000, at most 60000.
- **E-1:** 4 x 238 = 952; 2 x 2919 = 5838; the larger is 5838, which rounds up to 10000. **T = 10_000.**
- **E-2:** 4 x 507 = 2028; 2 x 2717 = 5434; the larger is 5434, which rounds up to 10000. **T = 10_000.**
- **E-3:** 4 x 286 = 1144; 2 x 3636 = 7272; the larger is 7272, which rounds up to 10000. **T = 10_000.**
- Neither the 2500 ms alone line nor the 5000 ms local load line that the plan names was reached (alone max 507; local base load max 1494), so no T rose to 15_000. No T is above 60000, so no call went back as a finding.
- Other light cases: 24 cases ran 2500 to 4999 ms in at least one of the 3 base runs. A TypeScript-AST read of each file shows every one declares a timeout (its own trailing argument, an options key, or an enclosing describe). Cases at 5000 ms or more must declare one to pass. So no light case without a declared timeout reached 2500 ms locally outside E-1 to E-3, and none timed out.

## Final old and new text of each E-line (T5, trailing form, one commit each, Prettier and ESLint exit 0, no reflow)
Only the close of the call changes. The title line (the call) is unchanged and shown for the find.
- **E-1** `test/cli/cap105-hints.test.ts`, call line 130 `  it("a symbolic link and a directory: T7", async () => {`, close line 151. Old `  });`. New `  }, 10_000);`. Commit f1b86ae0.
- **E-2** `test/cli/compute.test.ts`, call line 530 `  it("criterion 24: stored strings are shown byte for byte in text and --json", async () => {`, close line 558. Old `  });`. New `  }, 10_000);`. Commit 0b2638c9.
- **E-3** `test/cli/out-of-band-read.test.ts`, call line 209 `  it("a clean book gives no scan warning", async () => {`, close line 216. Old `  });`. New `  }, 10_000);`. Commit b945f618.
The owner list reads "CAP-137 E-1..E-3" (CAP-135 and CAP-131 also have an E-1).

## Criterion 5: hang check on E-3 (T6)
Temporary uncommitted edit: `    await new Promise(() => {});` inserted as the first line of E-3's body (after line 209), in the committed tree with `}, 10_000);`. `out-of-band-read.test.ts` run alone with `--reporter=json`: E-3 failed with `TestTimeoutError: Test timed out in 10000ms.` after 10007 ms (T +7 ms, within plus or minus 2 s). The other 7 cases of the file passed (125, 105, 91, 128, 58, 58, 574 ms). The run exits 1. Output kept in `hang.out` and `hang.json`. Reverted with `git checkout -- test/cli/out-of-band-read.test.ts`; `git status --short` was empty before and after.

## Criterion 4 and the other gates (candidate)
- Gate form at candidate (cand-1): exit 0, 322 files, 8799 tests, N = 0, no guard line, `skip-integrity.js .grugops/test-skips.md --skip-count 0` exit 0 ("No findings.").
- `npm test` alone: exit 0, 322 files, 8799 tests, 962 s.
- `npm run lint` exit 0, `npm run typecheck` exit 0, `npm run build` exit 0.
- Base counts for the record: 322 files, 8799 tests (base-1 to base-3), equal to the candidate.

## Criterion 3: diff checks
- `git diff 9dbec391 -- test` and `git diff c248861b -- test`: 3 files changed, 3 insertions, 3 deletions; 3 hunks, one in each signed call's close; each adds exactly one trailing `10_000` timeout. `git diff -w` shows only the three `-  });` and `+  }, 10_000);` line pairs: no expect, literal, fixture, table row, loop bound, title or existing timeout changes.
- `git diff 9dbec391 -- src vitest.config.ts package.json package-lock.json .github` is empty (also against c248861b). Added timeouts: 3 = owner-signed lines asked for (signature still pending).
- Branch head b945f6189fbdf718c2c67af531dcc43019bb16f1. Worktree clean. Commits (oldest first): f1b86ae0, 0b2638c9, b945f618.

## Needs the owner
- Sign each of CAP-137 E-1, E-2 and E-3 by name before merge (ADR-0001 gf-arch72). If only part is signed, the CAP-112 Split rule applies: only signed commits ship (one commit per line, so a drop is clean).
- The owner pushes main. Criterion 6 (hosted check) needs the first hosted run after the push: 0 TestTimeoutErrors in the 3 cases on both legs, with the macOS time of each case the reporter lists recorded on the ticket.

Not checked: criterion 6 (hosted run, needs the owner's push); the local load runs ran on one Linux host, so the macOS-runner spread is covered only by the hosted maxima in the ticket table, which set every T. R-137-1 (the 40 to 50% band) was left out of scope, as planned.
