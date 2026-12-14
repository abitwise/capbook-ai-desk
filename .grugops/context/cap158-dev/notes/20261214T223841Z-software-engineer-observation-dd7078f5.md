---
id: 20261214T223841Z-software-engineer-observation-dd7078f5
kind: observation
by: software-engineer
at: 2026-12-14T22:38:41.313Z
verified_by: 
confidence: high
refs:
  - CAP-158
  - 337497c3
  - CAP-149
supersedes: 
seal: sha256:1bf66fc5ea68032b7afeebc7e699390ab24fdd5e7ca2ee304a073d7de0cd3b41
---

Checks run at head 5335f2b4 in /tmp/capdesk-cap158 (taskset -c 0, node v26.14.0, host load avg about 5 at the time, unrelated): npm ci ok; prettier --check on the 6 files: pass; npm run lint rc 0; npm run typecheck rc 0; npm run build rc 0; the 6 files run together once (vitest --maxWorkers=1, no coverage): 6 files, 143 tests passed, 50.5 s. Criterion 3 diff shape vs 2b6378da: git diff --stat -- test = 6 files, 6 insertions, 6 deletions; the only changed lines are 6x '-  });' and 6x '+  }, 10_000);'; git diff -- src scripts vitest.config.ts package.json package-lock.json .github is empty; tree clean. Lock-bound and NOT run: criterion 1 (30 alone runs at base), criterion 5 (E-3 hang check), criterion 4 (T2 gate; scripts/gate-tier.mjs absent so T2) and so criterion 2's final T. Script: /tmp/claude-1000/s/316987055407/scratchpad/cap158-dev/lockrun.sh [alone|hang|gate|all], default all. The caller holds the suite lock (the script only checks the dir exists); everything is taskset -c 0, --maxWorkers=1. alone: throwaway worktree /tmp/capdesk-cap158-base at 2b6378da (npm ci, removed at the end), 6 files x 5 runs, results and per-file SUMMARY.txt in cap158-dev/alone/. hang: E-3 edit after line 123 (await new Promise(() => {})), file alone, PASS when the case fails with 'Test timed out in 10000ms' and duration 8000..12000 ms, then git checkout -- file and a clean-tree check, in cap158-dev/hang/SUMMARY.txt. gate: T2 command per AGENTS.md (new empty fixture-cache, coverage, skip-guard reporter, json), then N, skip registry check, counts vs b48r1 378/9530, Lines, fixture-cache lines, in cap158-dev/gate/SUMMARY.txt. Stages may run in two holds (alone+hang, then gate): about 15 min and 45 min. Dry checks only: bash -n ok; the JSON extractor tried on a real vitest json and the flag regex on sample strings; the script itself was not run. Not checked: criteria 1, 2 final T, 4 (gate counts, skipped 0, registry), 5 (hang) and 6 (hosted) are open; the macOS legs; run 2's Ubuntu rows; whether the gate script's fixture-cache grep finds the counts line (UNKNOWN - verify, log format not inspected); host load was about 5 during the quick run and criterion 1 asks under 4 (the script records load per run and aborts only for another running vitest). Branch not pushed; owner signatures pending.
