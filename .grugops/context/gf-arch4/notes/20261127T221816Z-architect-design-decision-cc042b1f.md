---
id: 20261127T221816Z-architect-design-decision-cc042b1f
kind: decision
by: architect-design
at: 2026-11-27T22:18:16.417Z
verified_by: 
confidence: high
refs:
  - ADR-0021
  - memory-bank/50-decisions/ADR-0021-compliance-before-owner-gates.md
  - CAP-037
  - CAP-038
  - CAP-020
  - CAP-036
  - FEAT-002
  - FEAT-003
  - EPIC-001
  - NFR-03
  - NFR-10
  - ADR-0006
  - ADR-0007
  - ADR-0008
  - ADR-0009
  - ADR-0012
  - ADR-0013
  - ADR-0014
  - ADR-0018
supersedes: 
seal: sha256:2cb851cc026860a0d226cf1358006eb75c603c2a63bac9e46b76413e059f34ba
---

ADR-0021 Compliance before an owner gate: accepted. File: memory-bank/50-decisions/ADR-0021-compliance-before-owner-gates.md. It is the structural side of owner decision 10 and answers the CAP-037 and CAP-038 gap. Amends ADR-0006, ADR-0007, ADR-0012 and ADR-0013.

1. Proposal = the exact bytes a gated write would store.
   - Every gated write in a workflow has a dry-run form: existing for instruments set, positions import and positions add.
   - New: `policy set --dry-run [--instruments <draft>]`, the merged-master check as in `policy validate --instruments`, for the setup order. `--instruments` without `--dry-run` gives FLAG_NOT_APPLICABLE.
   - New: `artifact submit --dry-run` for the strategy, strategy-digest and profile kinds.
2. A dry run given `--run <id>` records the proposal.
   - Path: runs/<id>/proposals/<kind>-<id16>.<ext>. Its SHA-256 equals the ADR-0012 item id. The manifest gains proposals[], in one ledger entry, and the result returns data.proposal.
   - Without `--run`, a dry run writes nothing (unchanged). A refused dry run writes nothing. A byte-identical re-record is a no-op.
   - Proposals are run records, like packs: no head moves, they are immutable, and they are not adoptable.
3. Compliance pack: `context compliance-checker --subject proposal:<id16>`, repeatable.
   - It holds the proposal bytes, plus the diff against the head, or the verify result for an artifact.
   - Over budget, the kit splits the gate into several verdicts.
4. Verdict front matter: exactly one of `subject` (a stored artifact, as for the status pack) or `items[]` (proposals of the same run). Otherwise VERDICT_SUBJECT_INVALID.
   - New required field `gate`, a kit-named id such as setup-1, setup-2, update or status.
   - Manifest verdict entry: {gate, artifact, items, verdict, reasons, record}.
5. VERDICT_REQUIRED: a gated write with `--run` needs, for every approved item, a latest verdict that is PASS on an item of the same kind and content hash. A later FAIL revokes a PASS.
   - RUN_FLAG_REQUIRED: a gated write without `--run` while a run is open is refused, which closes the bypass.
   - The owner's own write with no run open needs no verdict.
6. `run finish`: the gate-1 PASS on the strategy, digest and profile proposals counts for the stored artifacts by content hash, so no second review is needed.
7. REVISION_LIMIT: after 3 FAIL verdicts on proposals of one kind in a run, the next proposal of that kind is refused. An owner rejection does not count.

Full setup and update sequences are in the ADR. An unmapped import produces no proposal. The ADR-0009 instruments route gets its own proposal and verdict, then a fresh import dry run.

For BA/PM:
- CAP-037 AC2 "nothing is written to the book" must be reworded as "no book state changes": no policy, instruments, positions, strategy, digest or profile write, and state.yaml unchanged. Run records (manifest, packs, proposals, verdicts) do change, as packs already did.
- CAP-038 AC2 can assert a PASS verdict whose positions item id equals the new version id.
- CAP-020 inherits the same steps. CAP-036's verdict adds `gate: status`.

Rejected: submitting drafts as artifacts (makes agent drafts book records); scratch-path subjects (git-ignored, unledgered); record-only with no check (skippable in role-load mode, ADR-0013 reasoning); the pack builder recomputing from command arguments; Compliance only at the end (overruled by decision 10).
