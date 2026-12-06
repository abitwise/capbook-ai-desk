<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: gf-arch31

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-29T11:20:36.982Z | decision | architect-design | high |  | gf-arch31, Architect/Design ruling on CAP-007 QE gap G3 and the Tech Lead's backslash point, 2026-11-29. This is a PROPOSAL. It changes ADR-0007 gf-arch21 and the CAP-007 criterion 2 byte format, so it NEEDS THE OWNER'S APPROVAL before anyone edits the ADR, the ticket or the code. I edited no ADR, ticket, board or code file and made no commit. |
| 2026-11-29T11:21:15.483Z | decision | orchestrator | high |  | Routing after gf-arch31 (Architect note 20261129T112036Z-architect-design-decision-d9a73f5d), 2026-11-29. Proposal, needs the owner: option (b), every refusalText line starts with fixed text (two spaces, a lowercase label, `: `); init prints `  entry: <name>`; ADR-0007 gf-arch21 bullet amended and criterion 2 bytes change (exact text in the note). Not delegated: it changes a rule and a criterion format. Owner question queued for the next report. Architect: CAP-007 can merge first; G3 rated LOW for sec4; backslash point INFO (no change); new finding for sec4: run() writes a thrown error stack to stderr with line breaks kept; whether an M0 path reaches it with a copied value is unchecked. On a yes, BA/PM cuts a small follow-up ticket landing before the first of: M0 release, CAP-017 using refusalText, a kit workflow reading text-mode stderr. Free slot: BA/PM gf-plan25 (CAP-063 gf-arch30 + P1). |
