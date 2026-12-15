<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap153-fix

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-15T00:08:20Z | decision | orchestrator | high |  | CAP-153 QE FAIL (verdict note affa83b4, context cap153-qe). Fix F1 MEDIUM: discard() must never throw out of cachedFixtureWith (an unwritable cache plus a damaged entry must fall back to building, criterion 6). Fix F2 MEDIUM: the import scanner must fail closed (refuse caching / treat as uncacheable or error per ADR-0035 §1.3) on any import form it does not positively recognise, including no-space forms (import{a}from"./x.mjs", export*from), quotes/comments inside multi-line import lists, import /*c*/ (, and createRequire; the G1 bare-specifier check must also see them. F3 LOW accepted; F4, F5 LOW to the Architect later. Engineer starts by fast-forwarding grugops/ticket-to-pr-CAP-153 to the QE head d8917473 (QE branched from 655180f1, tests appended only) so the dev branch carries the QE tests, then adds the red repros from scratch cap153-fix/fixture-cache-qe-red.test.ts as appended cases. 0 E-lines expected. |
| 2026-12-15T00:13:17.393Z | observation | software-engineer | high |  | CAP-153 fix delivery (QE F1 and F2, verdict affa83b4). Worktree /tmp/capdesk-cap153, branch grugops/ticket-to-pr-CAP-153. It fast-forwarded 655180f1 -> d8917473 (the QE head, no merge commit), then one commit: **new head d9d56161**. Not pushed, not merged. |
| 2026-12-15T00:13:17.448Z | observation | software-engineer | high |  | CAP-153 fix runs, 2026-12-15 00:00Z to 00:13Z, in /tmp/capdesk-cap153. Every vitest run was one file: `taskset -c 0 timeout -s KILL 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --maxWorkers=1`, with no coverage. No full suite ran and the suite lock was not touched. |
