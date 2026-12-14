---
id: 20261214T202450Z-software-engineer-observation-9e9ddd85
kind: observation
by: software-engineer
at: 2026-12-14T20:24:50.866Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - ADR-0035
  - 41d78475
supersedes: 
seal: sha256:7daa62b5bb4feba343cee6086ca1e8c2823cb4e8803a86fe08569864b99a3e16
---

CAP-154 PR-1, the probe of ADR-0035 Context 5, run before any repo edit. Result: **PASS. The stop rule does not fire, and implementation proceeds.**

**Setup.** Directory `/tmp/claude-1000/s/316987055407/scratchpad/cap154-dev/probe-exclude/` (with `vitest.config.mjs` and `run.sh`). It holds 4 files, `t/{l1,l2,h1,h2}.test.ts`. Each has one passing `it`, and its top level writes `sentinel-<name>`. The config is a plain object in the repo's shape:
- root: `include t/**/*.test.ts`;
- light: `extends: true`, `exclude [h1,h2]`;
- heavy: `extends: false`, `include [h1,h2]`, `exclude ["**/node_modules/**","**/.git/**", ...PROBE_EXCLUDE.split(",")]`;
- the reporters are default plus the repo's `test/helpers/skip-guard.ts` by absolute path;
- coverage is off.

Each case ran from cwd `/tmp/capdesk-cap154` (main 72aaea62, vitest 5.1.2, Node v26.14.0) as `taskset -c 0 timeout -s KILL 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --config <probe>/vitest.config.mjs --reporter=default --reporter=<abs skip-guard.ts> --reporter=json --outputFile=<probe>/out-<case>.json`.

| Case | Setting | Exit | testResults files | pending + todo | Guard line | Sentinels |
|---|---|---|---|---|---|---|
| (a) | unset | 0 | h1, h2, l1, l2 | 0 | no | all 4 |
| (b) | PROBE_EXCLUDE=t/h1.test.ts | 0 | h2, l1, l2 (h1 absent) | 0 | no | h2, l1, l2 |
| (c) | unset, plus CLI `--exclude t/h1.test.ts` | 0 | h1, h2, l1, l2 (**h1 still runs**) | 0 | no | all 4 |
| (d) | as (b), plus l2 holding a static `it.skip` | **1** | h2, l1, l2 | 1 + 0 | **yes**, with `skipped: t/l2.test.ts > l2 static skip` | h2, l1, l2 |
| (e) | as (b), via `vitest list --filesOnly --json` | 0 | l1, l2 (light) and h2 (heavy); h1 absent | n/a | n/a | **none** |

Readings:
- **(b)** A project-level `exclude` driven by an env var drops a heavy file in vitest 5.1.2. ADR §2.3 holds.
- **(d)** Config exclusion does not make the run "filtered": the skip guard still counts a static skip and fails the run.
- **(c)** The CLI `--exclude` does NOT reach the projects. This settles the ADR Context 5 `UNKNOWN - verify` (for the record only, since T1 does not use it).
- **(e)** `list --filesOnly` imports no test file, so PR-2 may use it.
