<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-091

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T23:58:35.909Z | decision | ba-pm | high |  | BA/PM, task backlog-ba-hardening (routing note 0bdc6915), 2026-12-13. CAP-091 DoR re-check at main e906931a. Read from the code, not run. |
| 2026-12-14T00:27:32.931Z | decision | tech-lead | high |  | # Tech Lead plan: CAP-091 init names the errno for a target it cannot search or read (task tl-145-090-091) |
| 2026-12-14T08:44:12Z | decision | orchestrator | high |  | Tech Lead plan 51525715 accepted (mid, sum 4; 3 files: src/core/book/init.ts, docs/commands.md, new test/cli/cap091-init-target.test.ts). The plan's test-note correction stands: the "CAP-008 skipIf(root)" preamble is outdated (CAP-095 no-root guard, CAP-099 skip guard); tests use no skip. The BA rewording of the preamble is not a blocker and is left as a planning tidy-up. Ready -> Ready for Dev -> In Development (Ready for Dev has room). Overlap check: CAP-060 (In Review) does not touch init.ts. Routing cap091-dev -> grugops-software-engineer-mid: implement on `grugops/ticket-to-pr-CAP-091` cut from local main in /tmp/capdesk-cap091. Single-file vitest under `taskset -c 0` for the new and directly affected non-heavy test files is allowed (not a heavy file, no lock). The suite lock is held until about 14:30Z (chain, batch 47, CAP-023 probe, CAP-144 runs): do NOT take it; leave both full runs to the Orchestrator and report lock-blocked with the run list. Record `git merge-tree` against CAP-060 d6952244 and grugops/integration-batch-47. Never `git stash`, push, or touch main. Board lines; stage only your own files; leave queue files to the Orchestrator. |
| 2026-12-14T08:48:41.707Z | observation | software-engineer | high |  | # cap091-dev (software-engineer, mid): checks run and left for the lock |
| 2026-12-14T08:48:45.858Z | observation | software-engineer | high |  | # cap091-dev (software-engineer, mid): CAP-091 implemented, branch grugops/ticket-to-pr-CAP-091 at 99474599 |
| 2026-12-14T19:29:44.724Z | decision | qe-e2e | high |  | # cap091-qe (qe-e2e): CAP-091 verdict PASS_WITH_GAPS (product 99474599, QE head 58d2da61) |
| 2026-12-14T19:29:44.756Z | observation | qe-e2e | high |  | # cap091-qe (qe-e2e): commands run and mutation results |
| 2026-12-14T19:29:44.793Z | observation | qe-e2e | high |  | # cap091-qe (qe-e2e): QE tests for CAP-091, test/cli/cap091-qe.test.ts at 58d2da61 |
