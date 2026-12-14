---
id: 20261214T083343Z-orchestrator-decision-a4a4080a
kind: decision
by: orchestrator
at: 2026-12-14T08:33:43Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - cap023-dev3
  - R-023-1
  - bc401e1a
  - 3801b52d
supersedes: 
seal: sha256:a4647b27c9d3a05cdbc23ecc2d01bcbf539c0c085294c958999345323dcafcf6
---

Routing cap023-dev3 -> grugops-software-engineer-senior (CAP-023's planned level). Build, do not run heavy, the R-023-1 probe Security specified in bc401e1a / c20789d1 (condition in my 3801b52d): a throwaway copy of test/cli/compute-concentration-heap.test.ts, kept OUT of the repo (scratch dir /tmp/claude-1000/s/316987055407/scratchpad/cap023-probe/, a detached worktree at baa7e488 or a copy of it), that builds Security's book (the CAP-022 criterion-18 book plus one instrument row A in the positions version at its bound; instruments.yaml as one entry A whose sector map holds the most names the P4 parse-work limit and 16 MiB allow, one name at share 1, the rest 0; the largest rates-only prices file plus an earlier dated prices file with A's close) and runs `compute concentration` as two children at --max-old-space-size 1536 and 1280, recording exit code, maxRSS (via /usr/bin/time -v or process.resourceUsage) and wall time, asserting nothing. Smoke-test the book builder and the child command at a SMALL scale only (single-file, taskset -c 0; a small-scale child is not a heavy run). Deliver one command line that runs the full-size probe, and its expected runtime. Do not take the suite lock and do not run the full-size probe: the Orchestrator runs it under the lock after batch 47. No product or committed-test change. Note: observation with the probe path, command and smoke-test result; Board line on CAP-023 (stays where it is). Stage only your own files; leave queue files from `claim.js done cap023-dev3` to the Orchestrator.
