<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: gf-arch6

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-27T22:27:28.370Z | decision | orchestrator | high |  | Subtask gf-arch6 — Architect/Design: remaining M0 edge cases and missing error codes. |
| 2026-11-27T22:36:59.895Z | decision | architect-design | high |  | ADR-0023 (new, accepted): one artifact chain per run and kind. Answers SA-Q32, and names the code for the BA/PM duplicate-submission rule. |
| 2026-11-27T22:36:59.934Z | decision | architect-design | high |  | ADR-0024 (new, accepted): `context --run` is a write; a run blocked by an out-of-band edit; `ledger adopt` during a run. Answers SA-Q33. |
| 2026-11-27T22:36:59.978Z | decision | architect-design | high |  | ADR-0025 (new, accepted): import mappings are proposed and approved; a Compliance subject must be a proposal of the same run. Answers SA-Q37 and SA-Q38. |
| 2026-11-27T22:37:00.027Z | decision | architect-design | high |  | ADR-0026 (new, accepted): codes for the remaining M0 refusals. Every code exits 2 with the book unchanged (NFR-10), and all go into the CAP-006 registry and docs/commands.md. |
| 2026-11-27T22:37:00.079Z | decision | architect-design | high |  | ADR-0018 amended (gf-arch6), answering SA-Q34: which as-of the trade-batch AS_OF_BEFORE_HEAD check uses. |
| 2026-11-27T22:37:00.124Z | decision | architect-design | high |  | ADR-0002 amended (gf-arch6), on the CAP-001 engineer's extras (cap-001 note 20261127T222626Z-software-engineer-decision-0e453cbe). |
| 2026-11-27T22:37:18.451Z | observation | architect-design | high |  | gf-arch6 artifacts and handover (Architect/Design). Recorded as an observation, because this scripted host refuses artifact-ref. Nothing committed. |
