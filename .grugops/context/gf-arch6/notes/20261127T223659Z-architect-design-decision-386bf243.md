---
id: 20261127T223659Z-architect-design-decision-386bf243
kind: decision
by: architect-design
at: 2026-11-27T22:36:59.978Z
verified_by: 
confidence: high
refs:
  - ADR-0025
  - memory-bank/50-decisions/ADR-0025-mapping-proposals-and-same-run-subjects.md
  - ADR-0012
  - ADR-0014
  - ADR-0021
  - CAP-018
  - CAP-017
  - CAP-012
  - CAP-027
  - CAP-026
  - CAP-037
  - CAP-038
  - FEAT-002
  - FEAT-003
  - FEAT-005
  - EPIC-001
  - NFR-10
  - NFR-11
supersedes: 
seal: sha256:7c9ebf9e1007267c92dba98e2bf298e8ad501d9bdd5d0217bf6228c793610c39
---

ADR-0025 (new, accepted): import mappings are proposed and approved; a Compliance subject must be a proposal of the same run. Answers SA-Q37 and SA-Q38.

SA-Q37 decision: the mapping file is a proposal and an approval item.
- Why: the apply stores imports/mappings/<source>.yaml entries (book state that decides every later import, FR-02). Some come from agent-chosen --map flags. ADR-0021 defines a proposal as the exact bytes the gated write stores, and the mapping file is part of that.
- The import dry run also returns data.mapping_additions[] {kind, value, instrument}, sorted, and data.mapping {path, id = sha256 of the full new file}.
- With --run it records a second proposal, runs/<id>/proposals/mapping-<id16>.yaml, with manifest proposals[] {kind: mapping}, in one ledger entry. It is returned as data.mapping_proposal. data.proposal is unchanged.
- ADR-0012 gains the item kind `mapping`, with id imports/mappings/<source>.yaml@sha256:<hex>. The apply's approval items name the version plus the mapping file when entries are added.
- VERDICT_REQUIRED covers the mapping item too. An `instruments set` between the dry run and the apply changes the file hash, so the apply is refused and the Bookkeeper re-runs the dry run.
- The Compliance pack shows the added entries and the diff against the saved file.
- REVISION_LIMIT counts `mapping` as its own kind.
- NO_CHANGE writes no mapping.
- The ledger replay expects a `mapping` item on every import entry that writes a mapping file.
- Kit: the Bookkeeper quotes the additions with the diff.

SA-Q38 decision: refuse. `--subject proposal:<id16>` resolves only against the proposals[] of the run named by --run. Otherwise exit 2 PROPOSAL_NOT_IN_RUN, which covers an unknown id, another run's proposal (the error names that run, and the hint says to re-run the dry run with --run), and no --run at all. This matches VERDICT_SUBJECT_INVALID.

Rejected:
- Display only. Nothing would bind what is stored to what was shown.
- Folding the mapping into the version. It would change the schema and the id.
- Not saving mappings. That breaks FR-02.
- Accepting a cross-run subject with a warning.

Amends ADR-0012, ADR-0014 and ADR-0021.

Tickets: CAP-018, CAP-017, CAP-012, CAP-027, CAP-026, CAP-037, CAP-038.

NFR-10: no change. Owner-time cost (NFR-11): one more item, only at gates that add mappings. A repeat import from the same source usually adds none.

This adds to the run-record answer in gf-analysis3 decision 20261127T222551Z-system-analyst-decision-b13b05bb. Mapping proposals are run records, and the mapping file stays book state.
