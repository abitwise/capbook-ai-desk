---
id: 20261127T222011Z-architect-design-decision-fe2371d4
kind: decision
by: architect-design
at: 2026-11-27T22:20:11.469Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - CAP-032
  - CAP-037
  - CAP-038
  - CAP-042
  - ADR-0003
  - ADR-0005
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - ADR-0012
  - ADR-0013
  - ADR-0017
  - ADR-0020
  - ADR-0021
  - ADR-0022
  - NFR-01
  - NFR-02
  - NFR-03
  - NFR-07
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:390bdcd54cac1ab005e1d53556c90c76925f557c8558fba5e6d849165698c04a
---

gf-arch4 design summary: the remaining M0 design gaps that held back EPIC-001 tickets are decided.
- New ADRs:
  - ADR-0020: config schema 1 and the forced role-load setting (CAP-042).
  - ADR-0021: Compliance before owner gates (CAP-037, CAP-038).
  - ADR-0022: record-reference tokens checked by verify (CAP-032).
- Confirmed: the order init -> adapter generate -> setup (ADR-0005 amended).
- Confirmed: missing prices are derived and never written to unknowns.yaml (ADR-0017, no change).
- Amended: ADR-0003, ADR-0005, ADR-0006, ADR-0007, ADR-0011, ADR-0012, ADR-0013 and NFR-02. Each has its own decision note in this context.
- Out of scope and untouched: the partial-sell cost basis (owner), tickets, board, FEAT files.

CONSTRAINTS HONOURED
- Owner decision 10 (Compliance before every owner gate) and decision 9 (example inputs).
- The System Analyst rule that agent drafts do not become book state before approval.
- ADR-0002 (no clock), ADR-0004 (one ledger entry per command), ADR-0011 (out-of-band scan), ADR-0012 (approval identities), ADR-0013 (core-enforced bound).

MODULE MAP IMPACT (the gf-arch module map is unchanged; additions only)
- src/core/book:
  - the config schema 1 loader and validator (zod), used by every command that opens a book; doctor reports instead of refusing;
  - init writes config and takes --dispatch.
- Run lifecycle (CAP-024, CAP-025):
  - a pure table function for dispatch resolution;
  - manifest dispatch_forced, proposals[] and the verdict entry {gate, artifact, items, verdict, reasons, record};
  - run finish matches verdicts by content hash;
  - REVISION_LIMIT counted for proposals.
- Gated-write path:
  - one shared function next to the ADR-0012 approval check performs VERDICT_REQUIRED and RUN_FLAG_REQUIRED for every gated command.
  - One shared recordProposal(run, kind, bytes): each gated command's dry run builds the same change set as its apply and stops before writing, so the proposal bytes equal the stored bytes by construction.
- New dry-run forms: policy set --dry-run [--instruments], and artifact submit --dry-run for the gated kinds.
- src/core/context/roles/compliance-checker.ts (CAP-027): proposal subjects, with a diff against the head or the verify result.
- src/core/artifacts:
  - verdict front-matter rules (subject XOR items, gate);
  - refs.ts, the record-reference scanner and kind-to-resolver registry.
- Seams where change is likely:
  - the refs registry (M1+ stores plug in);
  - the gate-check function (it can be relaxed in one place);
  - the dispatch table (a pure function);
  - the config schema (additive keys from M2).

NFR IMPACT (owners unchanged; no new NFR)
- NFR-02 (qe-e2e): the forced run is evidenced by dispatch_forced: true in both manifests. Verified-by line updated.
- NFR-03 (tech-lead): manifests record proposals and the items behind each verdict, and every proposal record is one ledger entry.
- NFR-10 (tech-lead): ten new exit-2 codes (listed in the ADR-0007 note), each needing the byte-compare "book unchanged" test. A refused dry run with --run writes nothing.
- NFR-01 (tech-lead): proposals are deterministic bytes, identical to what the apply stores.
- NFR-07 (tech-lead): a multi-subject Compliance pack at setup gate 1 may exceed 24 KiB. UNKNOWN - verify on the example inputs; the kit splits verdicts if needed.
- NFR-14 (security-nfr): an owner-edited config is parsed against schema 1 at adopt and on every load.
- NFR-11: no change. Whether the timed run counts the two terminal install commands is for uat-planner.

TEST STRATEGY IMPACT (detail in each ADR). Cross-cutting:
- a property test per gated command that dry-run proposal bytes equal the applied bytes;
- scripted setup and update sequences judged on book state (ledger replay: every gated write in a run has a PASS verdict on the same hash);
- every new code with the book-unchanged comparison;
- each row of the dispatch table;
- record-reference scanner fixtures, including URLs, marker lines and block bodies.

MIGRATION IMPACT: none. This is greenfield, and the book format is free until M7.

BOARD: no ticket moved; tickets and the board are BA/PM's (gf-plan2 is running).
- CAP-032, CAP-042 and CAP-038 now have their Architect rulings.
- CAP-037 has its rulings but stays blocked by CAP-013 (preset values, owner).
- No decision here is one-way and costly; nothing is BLOCKED.
