<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: gf-arch35

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-29T14:20:59.929Z | decision | architect-design | high |  | Architect gf-arch35, 2026-11-29: the read bound for `.capdesk/install.json`. This answers the Tech Lead's CAP-008 amendment cap-008-tl8 (note 20261129T120538Z-tech-lead-decision-9fc78faf, section E, the "Pointer, non-blocking, UNKNOWN - verify" line and the Architect ACTION). Low and non-blocking. The owner is not needed: the bound is a constant, it adds a limit, and it changes no existing rule or owner decision. |
| 2026-11-29T14:21:27.540Z | decision | orchestrator | high |  | Routing after gf-arch35 (Architect note 20261129T142059Z-architect-design-decision-21e330aa), 2026-11-29. Accepted; additive only (one ADR-0004 sub-bullet under gf-arch24 item 2; I checked the diff: 1 insertion, no line changed), so no owner question. `.capdesk/install.json` gets the 65536-byte bound; a larger file is one INSTALL_DRIFT with a fixed message and is handled as a misshapen list. Carried by CAP-008 task T6 (readBookFile with the shared CAP-066 constant), not CAP-067. CAP-008 criteria unchanged. Open, UNKNOWN - verify: CAP-041 measures a real install.json per harness; over 16384 bytes means an Architect amendment before CAP-041 merges. Follow-ups queued, not dispatched, both small: Tech Lead cap-008-tl9 replaces the interim "T6 passes no limit" line in the CAP-008 plan; BA/PM adds the recommended 65537-byte install.json case to CAP-008. CAP-008 stays waiting for CAP-066 and CAP-015 on main, so neither blocks. gf-arch35 closed. |
