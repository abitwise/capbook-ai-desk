---
id: 20261214T210547Z-agents-md-scribe-observation-f55b7140
kind: observation
by: agents-md-scribe
at: 2026-12-14T21:05:47.020Z
verified_by: 
confidence: high
refs:
  - OI-1
  - ADR-0035
  - AGENTS.md
supersedes: 
seal: sha256:6a85bf84c5bf52c3d8f7616cbf688e0f7b95e4cff9f36e924c12cf1ac1b85ac7
---

agents-oi1: applied the owner-signed ADR-0035 §3 AGENTS.md text (OI-1, owner decision note 20261214T210800Z-orchestrator-decision-d03e6d22). Commit ab3d3e929c370fc23eb165a7b0cd50c1fc4b03ed on grugops/planning (AGENTS.md plus 5 trace files rendered for that decision note's refs). The text is verbatim from ADR-0035 lines 275, 279, 280, 284 and 288. The one fill is the T2 placeholder `owner ruling <date>, note <id>`, which became `owner ruling 2026-12-14, note d03e6d22`. The line 82 "now" text in the ADR matched AGENTS.md exactly. Old line 96 carried the CAP-149 single-run text, and the ADR replacement includes it. No other wording changed. AGENTS.md is 23700 bytes.

## Line 82 (Test, all with coverage), last two sentences
Before: The local gate does not run it: the gate test run below is the gate's one full-suite run, with the same threshold and skip guard (CAP-149).

After: The local gate does not run it: the T2 gate run below is each integration batch's one full-suite run, and the T1 gate run is each ticket's gate, both with the same threshold and skip guard (CAP-149, ADR-0035).

## New line after line 85 (Test, single file), now line 86
Before: (none)

After: - Heavy-test fixture cache (ADR-0035): heavy files reuse built fixtures from `node_modules/.cache/capdesk-test-fixtures`, or from `CAPDESK_FIXTURE_CACHE_DIR` when set. `CAPDESK_FIXTURE_CACHE=off` builds every fixture. A cache error never fails a test; it builds instead.

## Old line 93 (Gate test run), now lines 94 (T2) and 95 (T1)
Before: - Gate test run (CAP-099 form, owner-approved R-1; kill bound 5400 s and one worker, owner ruling 2026-12-09, note ae6bfbfd, replacing the 1500 s of note 2c547605; `<scratch>` is an absolute directory outside the repo): `timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --maxWorkers=1 --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/vitest.json` (`gtimeout` on macOS). No filter in the gate run: no `-t`, file, `file:line`, `--project` or `--config`. A CLI `--reporter` replaces the config reporters, so `--reporter=default` alone drops the guard; name it as above.

After (94): - Gate test run, T2: the batch gate (CAP-099 form, owner-approved R-1; kill bound 5400 s and one worker, owner ruling 2026-12-09, note ae6bfbfd, replacing the 1500 s of note 2c547605; `<scratch>` is an absolute directory outside the repo; owner ruling 2026-12-14, note d03e6d22, ADR-0035): first `mkdir <scratch>/fixture-cache` (new and empty), then `CAPDESK_FIXTURE_CACHE_DIR=<scratch>/fixture-cache timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --maxWorkers=1 --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/vitest.json` (`gtimeout` on macOS). No filter in the T2 run: no `-t`, file, `file:line`, `--project`, `--config`, `--exclude` or `CAPDESK_T1_EXCLUDE`. A CLI `--reporter` replaces the config reporters, so `--reporter=default` alone drops the guard; name it as above. Each integration batch runs T2 once, at the batch tip, before it merges to `main`. When `node -v` differs from the Node named in the last T2 record, the next gate is a T2.

After (95): - Gate test run, T1: the per-ticket gate (ADR-0035): on the ticket branch with a clean tree, `X=$(node scripts/gate-tier.mjs --base main --exclude-list)`, keep the selector's JSON (`node scripts/gate-tier.mjs --base main > <scratch>/tier.json`), then `CAPDESK_T1_EXCLUDE="$X" CAPDESK_FIXTURE_CACHE_DIR="$HOME/.cache/capdesk-test-fixtures" timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run …`, with the same flags as T2. The only filter allowed is `CAPDESK_T1_EXCLUDE` as the selector printed it: it can name only the calibration files on `T1_GATED_FILES`, and only when the ticket's diff does not touch their inputs. No `-t`, file, `file:line`, `--project`, `--config` or `--exclude`. Every light file and every other heavy file runs.

## Old line 96 (gate passes / record), now line 98
Before: - The gate passes only when the vitest run exits 0, N is 0 with no guard line and the registry check exits 0. The gate runs the full suite once and does not also run `npm test` (CAP-149, owner sign-off note e1f2f5a1); CI's unit step runs `npm test` on both legs after the owner pushes. The gate record names the vitest wall time, the file and test counts and the per-file times from `<scratch>/vitest.json`, N, the registry check's exit, and the Lines figure of the coverage `All files` row in the run's log. On a tree cut before CAP-099 (no `test/helpers/skip-guard.ts`), drop that one `--reporter` flag. Security ran this form as probe R4 on `171d76b` (CAP-099 note fe3a2acf); the Orchestrator ran it at local `main` `898d3c3` (integration batch 27): 6402/6402, N = 0, registry clean, and `npm test` alone 6402/6402 under the two-run gate before CAP-149.

After: - A gate passes only when the vitest run exits 0, N is 0 with no guard line and the registry check exits 0. Each gate runs vitest once and does not also run `npm test` (CAP-149, owner sign-off note e1f2f5a1); CI's unit step runs the full `npm test` on both legs after the owner pushes. The gate record names the tier, `node -v`, the vitest wall time, the file and test counts and the per-file times from `<scratch>/vitest.json`, N, the registry check's exit, the Lines figure of the coverage `All files` row in the run's log, and the `fixture-cache` hit, miss, corrupt and store-failed counts from the log. A T1 record also names the base, merge base and head, `<scratch>/tier.json`, the `CAPDESK_T1_EXCLUDE` value, and that every heavy file not excluded ran. A T2 record also names that the cache directory was empty before the run. On a tree cut before CAP-099 (no `test/helpers/skip-guard.ts`), drop that one `--reporter` flag. On a tree without `scripts/gate-tier.mjs`, every gate is a T2. Security ran the CAP-099 form as probe R4 on `171d76b` (CAP-099 note fe3a2acf); the Orchestrator ran it at local `main` `898d3c3` (integration batch 27): 6402/6402, N = 0, registry clean, and `npm test` alone 6402/6402 under the two-run gate before CAP-149.

Checks: state-check was run before the render. Its only findings were 5 trace-stale entries, which came from decision note d03e6d22 and not from this edit. trace-render wrote those 5 files, and they are in the commit. Lines 83 and 84 (one core, suite lock) are unchanged. Per that decision note, T1 stays unusable until CAP-154 (scripts/gate-tier.mjs) is on main; until then every gate is a T2.
