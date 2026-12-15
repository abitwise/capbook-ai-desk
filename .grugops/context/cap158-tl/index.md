<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap158-tl

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T22:27:30Z | decision | orchestrator | high |  | Route the Tech Lead to score and plan CAP-158 (six CAP-112-rule timeouts, XS, P2; BA/PM note c763e2c3 in bapm-ci47-follow, commit 4946cefa). Also give a one-line sizing for FU-158-1 (survey-timeouts.mjs parse-count check fails on the multi-line it.each title in test/cli/cap086-qe.test.ts:223) so it can be cut as its own ticket. Note the overlaps BA/PM found: CAP-144 (run.test.ts line 41, different test), CAP-026 (out-of-band-write.test.ts, different line), and the CI47 fix branch 56964ba6/c06023dc. |
| 2026-12-14T22:31:02.337Z | decision | tech-lead | high |  | # Tech Lead (cap158-tl): CAP-158 scored and planned. Mid (grugops-software-engineer-mid), sum 6, XS. Base local main 9f8e8586, no line drift, expected T 10_000 for all 6. Local runs: 30 alone runs, 1 hang check and 1 candidate gate-form run, all under the suite lock. No base full run. |
