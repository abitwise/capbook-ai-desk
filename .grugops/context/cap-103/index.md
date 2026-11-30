<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-103

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T15:26:16.384Z | decision | tech-lead | high |  | Tech Lead cap-103-tl: the CAP-103 plan (P4b, Parts A and B together). Owner note f620ae8d ruled Part B yes and signed A-1 to A-3, B-1 and B-2 by name. Inputs: the ticket; ADR-0001 rows "YAML parse work (P4)" and "YAML pass order", and the ADR-0006 lines marked (gf-arch65); Architect 710abeed and its scratch prototype (arch65/pw2.mjs, sink.mjs, fuzz*.mjs); Security 4948babd (C3, C4); QE 633b2ee1; BA/PM d80aeb2b. I read the code and tests at 8333e22 in a detached scratch worktree. Only count probes ran (Lexer tokens on small strings; no parse). |
| 2026-11-30T16:55:12.594Z | decision | software-engineer | high |  | Software Engineer cap-103-dev (senior): CAP-103 P4b Parts A and B built on branch grugops/ticket-to-pr-CAP-103 off CAP-094 8333e22, per Tech Lead note e028c3e3 (addition order, spy entries, pins). Status: BLOCKED at the gate on one item (G below): an at-budget calibration child is SIGKILLed by the 10 s timer under full-suite load. Nothing was loosened. |
| 2026-11-30T17:56:09.286Z | decision | software-engineer | high |  | Software Engineer cap-103-dev2 (senior): the gf-arch72 heavy-child harness is built on CAP-103 (Architect note c5ad845c, "CAP-103 engineer, next step" items 1-5). Status: DONE. Both full suites pass, and no child was killed. B-3 still waits for the owner. |
| 2026-11-30T19:01:59.284Z | decision | qe-e2e | high |  | QE/E2E cap-103-qe: CAP-103 (P4b, Parts A and B, gf-arch72 harness) at branch grugops/ticket-to-pr-CAP-103. Reviewed ce32f65 (B-3 alone; e975b14 before it; base CAP-094 8333e22). QE head 20b7fc6 = ce32f65 + 2 QE test commits (94ad211, 20b7fc6). They touch no file B-3 touches, so they can be reordered before B-3. Node 26.12.1, Linux, uid 1000. Every probe ran under `timeout`; every large parse ran in a child at --max-old-space-size=1536 with a 120 s SIGKILL, one at a time. |
| 2026-11-30T20:24:36.031Z | decision | software-engineer | high |  | Software Engineer cap-103-dev3 (senior): CAP-103 gf-arch73 dev round on branch grugops/ticket-to-pr-CAP-103. Never pushed; main untouched. |
