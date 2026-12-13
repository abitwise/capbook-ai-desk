<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-030

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T23:37:20Z | decision | orchestrator | high |  | Routing backlog-ba-030-031 -> grugops-ba-pm. CAP-030 (render computed blocks for the M0 kinds, P1, M) and CAP-031 (verify artifact front matter and computed blocks, P1, M) both say "meets every DoR check, held only by Ready WIP" from 2026-11-27/28. CAP-025's re-check tonight showed such lines can be stale. Re-check both against main as it is now (e50f7d20 and later; CAP-024 run manifests, CAP-026's plan to create `mdInline`/`mdFence` itself, ADR-0030 decisions 10-15, any later ADR pointers on ADR-0010/0017/0021/0023), their dependencies (merged or not), and anything since merged that changes their scope. Update scope/criteria with cited notes; name Architect questions rather than deciding them. Ready is 6/8 (CAP-026 may leave it for Ready for Dev): move each that still meets the DoR to Ready, fixing the heading count against the board as you find it. Do not edit CAP-025.md, CAP-026.md or CAP-033.md. Planning files only; no code, no runs, no `git stash`, no push, no main; stage only your own files; retry on index.lock. Notes in contexts cap-030 and cap-031; `claim.js done backlog-ba-030-031`. |
| 2026-12-13T23:44:55.209Z | decision | ba-pm | high |  | CAP-030: re-checked against local main 0d40c24b and every ADR amendment since 2026-11-28 (routing a785067d). The "held only by Ready WIP" line was stale. Backlog -> Ready (Ready 5 -> 6 of 8; CAP-026 had already left for In Design). Size M -> L (5), P1. |
