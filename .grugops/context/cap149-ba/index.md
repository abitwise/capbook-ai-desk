<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap149-ba

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T17:21:30Z | observation | orchestrator | high |  | Owner request, chat 2026-12-14, verbatim: "so let's optimize: 1) do we have test suite that can run subset of tests? If yes then implement ; 2) No point to run twice, we could add coverage report into ordinary full run or skip it ; 3) Analyze runtime - 38 minutes, how many tests we have, how much time each takes, how to improve the speed? The tests should take few milliseconds each imho." |
| 2026-12-14T17:27:45.208Z | observation | ba-pm | high |  | BA/PM cap149-ba, 2026-12-14: two P1 dev-tooling tickets cut into Ready from the owner's request in Orchestrator note 8a325ce0. Ready is now 7 of 8. Neither ticket changes product behaviour. |
| 2026-12-14T17:27:50.348Z | decision | ba-pm | high |  | BA/PM cap149-ba decision on CAP-150: it goes to Ready at size L (provisional) and P1. The guarded requirements are NFR-15 and ADR-0001: the gf-arch72 heavy-child harness and the gf-arch50 P4 parse-work calibration. These stay unchanged unless the owner rules otherwise (OQ-150-2). The speed target is the owner's (OQ-150-1). BA/PM proposes a full one-core run of at most 900 s, against 2358.70 s at eb430dec. The solution is left to the Tech Lead (cap150-tl). Ticket: memory-bank/plans/tickets/CAP-150.md. |
