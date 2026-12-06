<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: gf-arch34

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-29T11:58:29.218Z | decision | architect-design | high |  | Architect gf-arch34, 2026-11-29: CAP-069 P1 to P4, the book file and directory modes (CAP-015 Compliance C4). Recorded in ADR-0004 as the section "(gf-arch34) File and directory modes", with a pointer bullet in ADR-0006 "What init writes". Inputs: BA/PM note 20261129T115340Z-ba-pm-decision-39b0c2ee (context gf-plan27) and Compliance note 20261129T113703Z-compliance-officer-decision-0c8593ba (context cap-015). The create calls were read with git show / git grep only, at a2211f7 (CAP-007) and 28371f6 (CAP-015). The 7 create calls and their line numbers are the same on both. |
| 2026-11-29T11:59:14.090Z | decision | orchestrator | high |  | Routing after gf-arch34 (Architect note 20261129T115829Z-architect-design-decision-497ff372), 2026-11-29. Orchestrator check: ADR-0004 (+43) and ADR-0006 (+3), 0 lines removed; rulings narrow access only. P1 code and docs (docs section in CAP-068 privacy page); P2 book root 0700 via one chmod in init, files 0600 and directories 0700 via fixed modes on create calls, .git left to git, no process.umask read (ADR-0002), git ids unchanged; P3 existing books not migrated or reported. P4 (init chmods an existing empty directory the owner made to 0700) needs the owner: queued as an owner question; if declined, init leaves an existing directory mode as found. Next: BA/PM gf-plan30 writes the gf-arch34 criteria into CAP-069 with P4 marked pending and runs the DoR; CAP-068 must merge first. |
