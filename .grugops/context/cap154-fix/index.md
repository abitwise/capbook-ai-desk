<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap154-fix

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T23:16:00Z | decision | orchestrator | high |  | CAP-154 QE FAIL (context cap154-qe, verdict note a89733b7). F1 HIGH: test/build/gate-tier.test.ts c3, c5, c6 fail under GITHUB_ACTIONS=true because t1Exclude(value, githubActions = process.env.GITHUB_ACTIONS) takes the default when the tests pass undefined. Fix option (a) chosen by the Orchestrator: pass "" for githubActions in c3-c6 (that file is new in CAP-154, so no E-line; vitest.config.ts E-1 stays exactly as the owner signed). Also check c4 so it passes for the right reason. Merge the QE branch grugops/qe-CAP-154 (7ea2a147, test/build/gate-tier-qe.test.ts) is NOT the engineer's job; the batch carries it. LOW gaps accepted; no other changes. |
| 2026-12-14T23:17:43.287Z | observation | software-engineer | high |  | (Published as an observation: an artifact-ref needs a gate_run, and no gate has run at this head yet; the Orchestrator re-gates.) CAP-154 F1 fix (cap154-fix). Branch grugops/ticket-to-pr-CAP-154, new head c0910502 (parent 97cda017). Worktree /tmp/capdesk-cap154, clean, not pushed. |
| 2026-12-14T23:17:43.319Z | observation | software-engineer | high |  | CAP-154 F1 fix runs at c0910502, worktree /tmp/capdesk-cap154. Every vitest run used one file, `taskset -c 0 timeout -s KILL 300 node node_modules/vitest/vitest.mjs run <file> --maxWorkers=1`, no --coverage. There was no full suite run, and the suite lock was not touched. |
