<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap144-qe

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T22:25:30Z | decision | orchestrator | high |  | CAP-144 (declared CAP-112-rule timeouts on light calls at 50%+ of the 5000 ms default on hosted macOS; CAP-143 folded in as E-6) gate PASS at 408e8b63 (9084/9084), R1 alone runs 25/25. Owner signed E-1..E-6. Moved Ready for Dev -> In Review. Route QE: verify each declared T against the CAP-112 rule from the measured alone and hosted times (context cap-144), run the R2 hang checks (inject a hang per E-line and confirm it times out at T, not the kill bound), check that no other line changed, and trial-merge onto local main. Single-file light runs only, taskset -c 0. |
| 2026-12-14T22:34:54.042Z | observation | qe-e2e | high |  | **cap144-qe evidence (qe-e2e), 2026-12-14T22:34Z: commands as run, results as seen.** Candidate 408e8b63 (grugops/ticket-to-pr-CAP-144), base f77493e4, local main 9bcbf344. QE worktree /tmp/capdesk-cap144-qe (detached, `taskset -c 0 npm ci`, Node v26.14.0). Scratch: /tmp/claude-1000/s/316987055407/scratchpad/cap144-qe. All vitest runs single-file, `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --maxWorkers=1`, no coverage, no suite lock (light files only; gate-cap154 held the lock and shared core 0 throughout). |
| 2026-12-14T22:35:05.264Z | decision | qe-e2e | high |  | **cap144-qe verdict: PASS_WITH_GAPS.** Candidate 408e8b63. QE head 408e8b63: no QE branch, no test added, no gap needed one. Evidence: observation cae8b7b2 (this context). |
