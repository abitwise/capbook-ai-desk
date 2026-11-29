<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: gf-arch32

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-29T11:45:11.137Z | decision | architect-design | high |  | Architect gf-arch32, 2026-11-29: the ruling on CAP-066 Q1 to Q3 (BA/PM note 20261129T113710Z-ba-pm-decision-c71852b6). Inputs: CAP-007 Security/NFR S2 (note 20261129T112757Z-security-nfr-decision-0d856c4a) and CAP-015 Security/NFR N4 (note 20261129T113332Z-security-nfr-decision-de1895b0). Code read with git show at a2211f7 (CAP-007) and 9ad00c7 (CAP-015). The owner is not needed: no owner decision changes, every value is a constant, and no book data depends on it. |
| 2026-11-29T11:45:54.733Z | decision | orchestrator | high |  | Routing after gf-arch32 (Architect note 20261129T114511Z-architect-design-decision-baee9f49), 2026-11-29. Orchestrator check: 4 ADRs (ADR-0004, ADR-0006, ADR-0007, ADR-0020), 55 lines added, 0 removed; every change adds a bound; no owner decision changes; not Fundamental. Ruling: config.yaml and state.yaml keys cut at 64 code points; at most 200 problems plus one count problem; reads stop at 65536 bytes (CONFIG_INVALID for config.yaml, FILE_MODIFIED for state.yaml); stored versions bounded at 16777216 bytes (FILE_MODIFIED). N4 is covered by the rule but its build sits in read.ts/versions.ts (CAP-015 branch only); CAP-066 stays in config.ts so it does not hold CAP-008 or CAP-010. Next: BA/PM gf-plan28 writes the gf-arch32 values into CAP-066 criteria and runs the DoR; N4 placement stays with gf-plan27 (running), which may put it in the CAP-015 pre-merge work or a follow-up. |
