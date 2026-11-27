# ADR-0025: Import mappings are proposed and approved; a Compliance subject must be a proposal of the same run

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch6). Amends ADR-0012 (a new approval item kind `mapping`), ADR-0014 (dry-run result, the mapping saved on apply) and ADR-0021 (proposals and the Compliance pack subject). Answers System Analyst SA-Q37 and SA-Q38 (context `gf-analysis3`, decision 20261127T222551Z-system-analyst-decision-b13b05bb edges E1 and E2, carried as SA-Q37 and SA-Q38 in note 20261127T222636Z-system-analyst-observation-c6ef7519).

Amended 2026-11-27 (Architect/Design, subtask gf-arch8). Confirms System Analyst SA-Q43 (context `gf-analysis4`), no rule change. When two accounts import from the same source in one run (one dry run, gate and apply per account, in sequence, owner decision 7A of the second set), the second account's dry run follows the first apply. Its `mapping` proposal is the full file as the first apply saved it, plus the second account's additions. Its Compliance diff is against that saved file. The first account's applied mapping proposal is not touched. A second dry run made before the first apply is caught by the apply: the mapping bytes it would write differ from the proposal's hash, so it gets `VERDICT_REQUIRED` (and the position head check gives `HEAD_MOVED`). Then the Bookkeeper re-runs the dry run.

Amended 2026-11-27 (Architect/Design, subtask gf-arch12). A `mapping` entry in the manifest's `proposals[]` gains `source: <name>`, the ADR-0014 source of the import that recorded it. The mapping file bytes (`{schema, entries}`) do not name their source. So without this field, nothing a later reader holds says which saved file the proposal replaces. ADR-0021 rule 7 (gf-arch12) needs it for the revision scope. The Compliance pack needs it for the diff against `imports/mappings/<source>.yaml`, which this ADR's rule 1 already requires. The revision-bound bullet now points to the per-source scope. The edited text is marked "(gf-arch12)".

## Context

**SA-Q37.** A positions import apply stores three things in one change set (ADR-0014):
- the position version;
- the raw file in `imports/`;
- new entries in `imports/mappings/<source>.yaml` for every identifier resolved through `--map`, a unique ISIN or a unique symbol.

The ADR-0021 proposal holds only the version bytes, and the ADR-0012 approval items name only the version. The version's `origin` pins the raw file by its hash. The mapping entries are pinned by nothing. They are book state (the System Analyst's book-state list, decision 20261127T222551Z-system-analyst-decision-b13b05bb), and they decide how every later import from that source resolves (FR-02).

Some of them come from an agent's choice: the Bookkeeper writes the `--map` flags. So an agent decision would become lasting book state with no proposal, no verdict and no approval item. That is the case the System Analyst rule forbids ("nothing an agent drafts becomes book state before the owner confirms that specific item").

ADR-0021 defines a proposal as "the exact bytes a gated write would store". The mapping file is part of what the gated write stores.

**SA-Q38.** ADR-0021 checks that a verdict's `items` are proposals of the same run (`VERDICT_SUBJECT_INVALID`). It does not say what `context compliance-checker --run R --subject proposal:<id16>` does with a proposal recorded in another run, for example an abandoned one. Showing it would let a reviewer judge a draft from a run whose verdicts can never cover it.

## Decision

**1. The mapping file is a proposal and an approval item.** When an import would add entries to `imports/mappings/<source>.yaml`:
- **Dry run result.** It also returns:
  - `data.mapping_additions[]`: `{kind, value, instrument}`, sorted by `kind` then `value`;
  - `data.mapping`: `{path, id}`, where `id` is `sha256:` of the full mapping file as the apply would write it.

  Both are empty or `null` when nothing would be added.
- **Proposal.** A dry run given `--run` records a second proposal, `runs/<id>/proposals/mapping-<id16>.yaml`, holding those exact file bytes. The manifest's `proposals[]` gains ~~`{kind: mapping, id, path}`~~ `{kind: mapping, id, path, source}` (gf-arch12) in the same change set (one ledger entry). `source` is the import's source name (ADR-0014). Only `mapping` entries carry it. The Compliance pack reads it to find the saved file it diffs against. The result returns it as `data.mapping_proposal`, next to the unchanged `data.proposal` for the version.
- **Approval item (amends ADR-0012).** New item kind `mapping`, with id `imports/mappings/<source>.yaml@sha256:<hex>`. The path is part of the id, as for `artifact` and `adopt`, because the file is mutable and there is one file per source. The apply's approval `items` name the version and, when entries are added, the mapping file.
- **Verdict check (ADR-0021 rule 5).** Inside a run, the apply needs a passing latest verdict for the mapping item too, matched by content hash. If `instruments.yaml` or the saved mapping changed after the dry run, the file the apply would write has a different hash. No `PASS` then matches, so the apply gets `VERDICT_REQUIRED`, and the Bookkeeper re-runs the dry run.
- **Compliance pack (ADR-0021 rule 3).** For a `mapping` proposal, the required task section holds the added entries and the diff against the saved file, or "no saved mapping yet".
- **Revision bound.** ~~`REVISION_LIMIT` counts `mapping` as its own item kind, as it does for every kind (ADR-0021 rule 7).~~ (gf-arch12) `REVISION_LIMIT` counts `mapping` proposals per source, read from that `source` field: the scope is (`mapping`, `<source>`) (ADR-0021 rule 7).
- **`NO_CHANGE`.** An import that ends in `NO_CHANGE` (ADR-0014) writes nothing, mapping included. The next import resolves those rows the same way again.
- **Ledger replay (ADR-0012 "Checking it").** Every entry where `positions import` writes `imports/mappings/<source>.yaml` also carries a `mapping` item naming that file. A mapping file the owner hand-edits keeps going through `ledger adopt` with `adopt` items (ADR-0011), unchanged.

Kit rule: the Bookkeeper quotes `data.mapping_additions[]` to the owner with the diff, so the owner's words at the gate cover them.

**2. A Compliance subject must be a proposal of the run named by `--run`.**
- `context compliance-checker … --subject proposal:<id16>` resolves `<id16>` only against the `proposals[]` of the run named by `--run`.
- No match is refused with exit 2 `PROPOSAL_NOT_IN_RUN`. That covers an unknown id, a proposal recorded in another run, and a `proposal:` subject given without `--run`. Nothing is stored.
- When another run of the book holds that id, the error names that run, and the hint is to record the proposal again in this run by re-running the dry run with `--run <this run>`.
- This matches the `VERDICT_SUBJECT_INVALID` rule for verdict items, so a pack can never show a reviewer a draft that the run's verdict could not cover.

## Alternatives

- **Show the mapping entries in the dry run and the pack only, with no proposal or item.** Rejected. Nothing would bind what is stored to what was shown. The apply could save different entries than the owner saw, for example after an `instruments set` between the dry run and the apply.
- **Fold the mapping into the position version bytes.** Rejected. It changes the version schema and its id, and the mapping belongs to a source, not to a version.
- **Do not save mappings on apply.** Rejected. It breaks FR-02: a second import from the same source would ask the same questions again.
- **Accept a proposal from another run as a subject, with a warning.** Rejected. A verdict could still never list it (`VERDICT_SUBJECT_INVALID`), so the review would be wasted owner and agent time, and the pack would show a draft from an abandoned run.

## Consequences

- One more item for the owner to see at each import gate that adds mappings, and none at gates that add none. A second import from the same source usually adds none, which is FR-02's point.
- New code, exit 2 with the book unchanged: `PROPOSAL_NOT_IN_RUN`. New approval item kind: `mapping`.
- Tickets:
  - CAP-018 (the `mapping_additions` and `mapping` data);
  - CAP-017 (the second proposal on the dry run, and the `mapping` item on the apply);
  - CAP-012 (item kind `mapping`; the replay assertion);
  - CAP-027 (Compliance pack section for `mapping`; `PROPOSAL_NOT_IN_RUN`);
  - CAP-026 (subject resolution);
  - CAP-038 and CAP-037 (the kit quotes the additions).
- Tests needed:
  - a dry run with `--map` returns the additions, and with `--run` records both proposals, with the mapping proposal's bytes equal to the file the apply writes;
  - a dry run with no additions records one proposal;
  - an apply with a `PASS` on the version but none on the mapping gives `VERDICT_REQUIRED`;
  - an `instruments set` between the dry run and the apply gives `VERDICT_REQUIRED` inside a run;
  - the ledger replay finds a `mapping` item on every import entry that writes a mapping file;
  - `PROPOSAL_NOT_IN_RUN` for an unknown id, for a proposal of another run (naming that run), and with no `--run`.

## Rollback

Before M7: drop the `mapping` item and proposal, and keep the display fields, by superseding this ADR. Ledger entries that already carry `mapping` items stay readable, because approval items are additive.
