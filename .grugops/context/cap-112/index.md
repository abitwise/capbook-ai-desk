<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-112

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T11:11:44.007Z | decision | ba-pm | high |  | # BA/PM (cap-112-ba): CAP-112 re-checked and re-scoped. The local load survey is retired, and the survey becomes a committed tool with a describe-path join. DoR PASS, Backlog → Ready, S, P2 |
| 2026-12-13T15:25:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-112 to BA/PM for a Definition of Ready re-check (task cap-112-ba) |
| 2026-12-13T22:40:53.911Z | decision | tech-lead | high |  | # Tech Lead plan: CAP-112 hosted-log timeout survey as a committed tool with a describe-path join (task ready-tl-triage) |
| 2026-12-13T22:43:50Z | decision | orchestrator | high |  | Routing cap112-dev -> grugops-software-engineer-mid (Tech Lead plan 523d340b). Start under owner delegation 4e367a7d; R-112-6 does not decide scope (threshold stays 2500 ms; the 2000 ms band is informational). |
| 2026-12-13T22:55:08.580Z | decision | software-engineer | high |  | # CAP-112 implementation choices and where the plan was refined |
| 2026-12-13T22:55:08.623Z | observation | software-engineer | high |  | # CAP-112 observation: tests, back-check (criterion 13), lock status, Not checked |
| 2026-12-13T22:55:18.634Z | observation | software-engineer | high |  | # CAP-112 candidate: committed hosted-log timeout survey (task cap112-dev; recorded as an observation because an artifact-ref needs a gate_run and no gate has run on this candidate) |
| 2026-12-13T22:56:20Z | decision | orchestrator | high |  | Routing cap112-ba-timeout -> grugops-ba-pm. |
| 2026-12-13T23:00:03.098Z | decision | ba-pm | high |  | # CAP-143 cut into Ready: one declared timeout for cap015-qe2.test.ts:233 (CAP-112 back-check finding) |
