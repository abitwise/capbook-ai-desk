<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: gf-plan26

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-29T11:37:10.108Z | decision | ba-pm | high |  | BA/PM gf-plan26, 2026-11-29: where the deadlines of the owner-accepted CAP-007 risks S2, S1 and G3 are tracked. Sources: Security/NFR note 20261129T112757Z-security-nfr-decision-0d856c4a and the owner-delegated acceptance 20261129T112835Z-orchestrator-decision-065d6b6f; Architect proposal gf-arch31 20261129T112036Z-architect-design-decision-d9a73f5d. Precedent: gf-plan23 (CAP-064). The next free ids were CAP-065 and CAP-066. CAP-064 was the highest, and no ticket, note or branch mentions CAP-065 or CAP-066. |
| 2026-11-29T11:37:57.412Z | decision | orchestrator | high |  | Placement and routing after gf-plan26 (BA/PM note 20261129T113710Z-ba-pm-decision-c71852b6), 2026-11-29. CAP-065 (S1 + G3, S, P2) and CAP-066 (S2 config output cap, S, P1) placed in Backlog; both fail DoR on design inputs. BA/PM kept S2 out of CAP-064 (wider, already-near trigger: the first opensBook:true command, which CAP-008 and CAP-010 add; CAP-064 needs macOS CI; no shared code); accepted. Dependency lines added: CAP-008 and CAP-010 need CAP-066 merged; CAP-017 needs CAP-065. Routing: |
