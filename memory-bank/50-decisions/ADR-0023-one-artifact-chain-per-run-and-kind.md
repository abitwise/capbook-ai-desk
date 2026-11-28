# ADR-0023: One artifact chain per run and kind; duplicate submissions

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch6). Amends ADR-0013 (chains and `run finish`) and ADR-0007 (new codes). Answers System Analyst SA-Q32 (context `gf-analysis2`, carried in `gf-analysis3` note 20261127T222636Z-system-analyst-observation-c6ef7519). Names the code for the BA/PM rule "the same bytes submitted twice in one run and kind are refused" (context `gf-tickets`; CAP-033).

Amended 2026-11-28 (Architect/Design, subtask gf-arch14), answering System Analyst SA-Q50 (context `gf-analysis7`). Rule 2 gains where its two checks sit in the refusal order, marked "(gf-arch14)".

## Context

ADR-0013 makes a revision a new submission whose front matter carries `supersedes`. It bounds a chain at three submissions per run, and `run finish` needs a `PASS` on every chain head. It does not say what happens when a second artifact of the same kind arrives in the same run with different bytes and no `supersedes`, for example a fresh status pack instead of a revision (SA-Q32). Two readings exist:
- a second chain, which "every chain head" in ADR-0013 seems to allow;
- a refusal.

BA/PM already decided that identical bytes submitted twice in one run and kind are refused, naming the stored path (CAP-033). No code was named.

In M0, every kind except `compliance-verdict` is stored once per run: setup stores one strategy, one digest and one profile, and a status run stores one status pack. Verdicts are many per run, one per review.

The bound exists so a weaker model in role-load mode cannot loop (ADR-0013). If fresh chains were allowed, each new chain would get three more submissions, and the bound would mean nothing.

## Decision

**1. One chain per run and kind.** For every M0 artifact kind except `compliance-verdict`, a run holds at most one chain. A chain is the first submission plus the revisions that supersede it (ADR-0013).

**2. Two checks in `artifact submit`.** Both run before the store, against the run's manifest `artifacts[]` as it stands at that moment. They run in ADR-0004 step 3, under the lock, next to `SUPERSEDES_INVALID` and `REVISION_LIMIT`. Both exit 2 with the book unchanged (NFR-10).
- **`ARTIFACT_DUPLICATE`.** The file's bytes equal the bytes of an artifact of the same kind already stored in this run. This applies to every kind, verdicts included, because a duplicated `FAIL` verdict would count twice towards `REVISION_LIMIT`. The error names the stored path. This check runs first.
- **`SUPERSEDES_REQUIRED`.** The kind is not `compliance-verdict`, the run already holds an artifact of that kind, and the submission has no `supersedes`. The error names the chain head. The hint depends on the head's latest verdict:
  - `FAIL`: "a revision must carry `supersedes: <head path>`".
  - `PASS`, or none yet: "this run already has a `<kind>`. A revision needs a `FAIL` verdict first (ADR-0013). For a new artifact, finish this run and start a new one."

A `supersedes` that names anything other than the head is already `SUPERSEDES_INVALID` under ADR-0013's rule "nothing else already supersedes it".

(gf-arch14) **Where the two checks sit** (ADR-0026, "`artifact submit`'s change set"). `ARTIFACT_DUPLICATE` is its own check, the first of group 5. When it fails, nothing else in group 5 runs. `SUPERSEDES_REQUIRED` is reported as part of `verify` step 4 at submit, so it is listed together with every other `verify` reason, `SUPERSEDES_INVALID` and the chain bound `REVISION_LIMIT` included.

**3. `run finish`.** Because of rule 1, "every chain head" in ADR-0013 means at most one head per kind, verdicts excepted. Nothing else in ADR-0013 changes.

**4. Dry runs are unchanged.** `artifact submit --dry-run --run` records proposals under ADR-0021. Re-recording identical bytes is a no-op there, and different bytes are allowed, bounded by `REVISION_LIMIT` on `FAIL` verdicts. A proposal is a run record, not a stored artifact, so rules 1 and 2 do not count proposals.

**5. Later kinds.** A kind added after M0 that needs several artifacts per run (for example one dossier per instrument) must say so in its own ADR, and must state its own bound. No M0 kind does.

## Alternatives

- **Allow a second chain.** Rejected. Each fresh chain would get three more submissions, so `REVISION_LIMIT` could be bypassed by leaving out `supersedes`. A stray second status pack would also turn `run finish` into `failed` until it got its own verdict. Nothing in M0 needs two artifacts of one kind in one run.
- **Treat an identical re-submission as a no-op, as ADR-0021 does for proposals.** Rejected. BA/PM chose a refusal. A duplicate submit means the agent lost track of the run, and the error's stored path tells it where it is. A proposal re-record is different: re-running a dry run is the normal way to see the proposal again.
- **Put both checks in standalone `verify <artifact>`.** Rejected. They depend on what the run held at the moment of submission. A later `verify` of a stored artifact would find the artifact itself in the manifest and report a false duplicate.

## Consequences

- An owner who wants an updated status pack after a `PASS` (for example after adding prices) gets it from a new status run. The Desk Lead says so (kit rule).
- New codes, exit 2 with the book unchanged: `ARTIFACT_DUPLICATE` and `SUPERSEDES_REQUIRED`. They go into the CAP-006 code registry and `docs/commands.md`.
- Tickets: CAP-033 (both checks, at submit), CAP-048 (revision hint), CAP-025 (finish counts one head per kind), CAP-031 (verify keeps its ADR-0013 checks only).
- Tests needed:
  - identical bytes twice, for a status pack and for a verdict;
  - a second status pack with no `supersedes`, after a `FAIL`, after a `PASS`, and with no verdict yet, checking each hint;
  - a revision with `supersedes` naming the head is accepted, and one naming a superseded artifact gives `SUPERSEDES_INVALID`;
  - two verdicts with different bytes in one run are both accepted;
  - the NFR-10 byte compare on each refusal.

## Rollback

Before M7: allow several chains for a kind by superseding this ADR, and give that kind its own bound. Manifests are unchanged by this rule, so no stored data moves.
