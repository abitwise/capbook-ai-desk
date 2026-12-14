<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap025-arch

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T22:50:40Z | decision | orchestrator | high |  | CAP-025 Tech Lead plan fa2b8330 (context cap025-tl): senior, sum 11 now / 9 after D-25-7; NOT dispatchable until D-25-7 is ruled. D-25-7: ADR-0030 decision 14 condition 2 and CAP-025 criterion 18 require `--reason ""` to give one FLAG_VALUE_INVALID "the reason is empty" with the reason hint, but the CLI stage-2 parse (src/cli/main.ts:299-311, ADR-0007 gf-arch10) already refuses an empty value for every string flag ("--reason needs a non-empty value", no hint). Options: (A) keep the stage-2 error alone, drop decision 14 condition 2, BA/PM re-cuts criterion 18 (TL recommends; matches `--approval ""`); (B) a per-command exemption from the stage-2 empty rule. Route the Architect for a written recommendation and the exact ADR-0030 amendment text. Changing accepted decision text needs the owner's signature, so the Architect drafts, does not apply; the Orchestrator takes it to the owner. |
| 2026-12-14T22:53:00.002Z | decision | architect-design | high |  | # Architect: D-25-7 ruled as option A (the stage 2 empty-value error alone). Amendment drafted for owner signature; nothing applied. |
