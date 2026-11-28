<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: gf-arch4

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-27T22:07:01.445Z | decision | orchestrator | high |  | Subtask gf-arch4 — Architect/Design: remaining M0 design gaps that block tickets. |
| 2026-11-27T22:18:16.372Z | decision | architect-design | high |  | ADR-0020 Book config schema 1 and the forced role-load setting: accepted. File: memory-bank/50-decisions/ADR-0020-book-config-and-forced-role-load.md. Answers the CAP-042 gap and the FEAT-008 row on where the force setting lives. Amends ADR-0006 (manifest), ADR-0007 (init, run start) and ADR-0011 (the adopt schema check). |
| 2026-11-27T22:18:16.417Z | decision | architect-design | high |  | ADR-0021 Compliance before an owner gate: accepted. File: memory-bank/50-decisions/ADR-0021-compliance-before-owner-gates.md. It is the structural side of owner decision 10 and answers the CAP-037 and CAP-038 gap. Amends ADR-0006, ADR-0007, ADR-0012 and ADR-0013. |
| 2026-11-27T22:18:16.467Z | decision | architect-design | high |  | ADR-0022 Record references in artifacts: accepted. File: memory-bank/50-decisions/ADR-0022-record-references-in-artifacts.md. It answers the CAP-032 gap and the FEAT-006 row "detection rule for mentions". Amends ADR-0003 (one more verify check, outside computed blocks). |
| 2026-11-27T22:18:55.341Z | decision | architect-design | high |  | Install order CONFIRMED as `init` -> `adapter generate` -> setup. ADR-0005 amended in place (rule 4 corrected, rule 7 added, marked "(gf-arch4)"). File: memory-bank/50-decisions/ADR-0005-adapter-output-location.md. ADR-0007's Status names it. |
| 2026-11-27T22:18:55.385Z | decision | architect-design | high |  | CONFIRMED: ADR-0017 closes BA/PM's question 4 in gf-tickets note 20261127T220455Z-ba-pm-observation-80ec42f7 ("which command writes an unknown for a missing price or FX into unknowns.yaml"). |
| 2026-11-27T22:18:55.470Z | decision | architect-design | high |  | ADR-0007 amended in place (CLI contract). File: memory-bank/50-decisions/ADR-0007-cli-contract-m0.md. The Status names ADR-0020, ADR-0021 and ADR-0022 and the install order (ADR-0005 rule 7). The command-list sentence is extended and marked "(gf-arch4)": |
| 2026-11-27T22:18:55.516Z | decision | architect-design | high |  | ADR-0012 amended (Status paragraph only). File: memory-bank/50-decisions/ADR-0012-owner-approval-records.md. Records owner decision 10 through ADR-0021. |
| 2026-11-27T22:18:55.614Z | decision | architect-design | high |  | ADR-0003 and ADR-0011 amended (Status paragraphs only). |
| 2026-11-27T22:18:55.665Z | decision | architect-design | high |  | NFR-02 Portability across harnesses: "Verified by" amended. File: memory-bank/plans/nfr/NFR-02.md. |
| 2026-11-27T22:19:24.534Z | decision | architect-design | high |  | Supersedes 20261127T221855Z-architect-design-decision-d1b283e4, which mislabelled the affected tickets (CAP-034 is the kit charter and role files, not verdict storage). |
| 2026-11-27T22:19:24.582Z | decision | architect-design | high |  | Supersedes 20261127T221855Z-architect-design-decision-d94f48e5, which mislabelled CAP-034 as the run-lifecycle ticket. It is CAP-025. |
| 2026-11-27T22:20:11.469Z | decision | architect-design | high |  | gf-arch4 design summary: the remaining M0 design gaps that held back EPIC-001 tickets are decided. |
| 2026-11-27T22:20:11.519Z | claim | architect-design | UNKNOWN - verify |  | Handover and open items from gf-arch4. These are unverified judgements, not load-bearing until confirmed. |
| 2026-11-27T22:20:11.576Z | observation | architect-design | high |  | gf-arch4 artifacts written. Recorded as an observation because a scripted host refuses artifact-ref. |

## Superseded (history)

| at | kind | by | superseded-by | note |
| --- | --- | --- | --- | --- |
| 2026-11-27T22:18:55.422Z | decision | architect-design | 20261127T221924Z-architect-design-decision-e58ad136 | ADR-0006 amended in place (book layout and M0 formats). File: memory-bank/50-decisions/ADR-0006-book-layout-m0.md. A Status paragraph names gf-arch4, and edited sentences are marked "(gf-arch4)". |
| 2026-11-27T22:18:55.564Z | decision | architect-design | 20261127T221924Z-architect-design-decision-e707864d | ADR-0013 amended (Status paragraph only). File: memory-bank/50-decisions/ADR-0013-run-lifecycle-and-revisions.md. Owner decision 10 (which answers SA-Q5), through ADR-0021. |
