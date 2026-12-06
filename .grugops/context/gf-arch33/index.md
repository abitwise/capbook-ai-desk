<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: gf-arch33

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-29T11:53:56.073Z | decision | architect-design | high |  | gf-arch33, Architect/Design: the S1 stack-format text for ADR-0007, written to go with gf-arch31 option (b). 2026-11-29. This is a PROPOSAL. It changes an ADR-0007 rule ("A stack trace on stderr goes through this pass only", Output, gf-arch15), so it NEEDS THE OWNER'S APPROVAL. I did not edit ADR-0007, CAP-065, CAP-007, the board, the queue or any code, and I made no commit. |
| 2026-11-29T11:54:57.652Z | decision | orchestrator | high |  | Routing after gf-arch33 (Architect note 20261129T115356Z-architect-design-decision-e7943df6), 2026-11-29. Proposal, needs the owner, NOT delegated (ADR-0007 rule change): on INTERNAL_ERROR each stack line prints as `  stack: <value-escaped part>`, after all other stderr lines, so line 1 is the real `capdesk: INTERNAL_ERROR:`; the copied message stays (escaped in text, exact in --json); the --json serialisation fallback gets `  error: ...`; C2 (absolute paths) accepted as residual with a pointer to map fs errors to coded problems; one existing test regex (test/cli/escape.test.ts l.130) changes as a declared change. Owner question, one yes/no: approve gf-arch31 (b) and gf-arch33 together. On yes: Architect records the ADR-0007 lines, BA/PM amends CAP-065 (criteria 5-7, new 9) and runs the DoR. Free slots: Security gf-sec1 (S1 path-trigger width vs CAP-008 doctor and CAP-010 stored-version read) and Architect gf-arch34 (CAP-069 permissions). |
