# ADR-0021: Compliance before an owner gate — proposals and pre-gate verdicts

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch4). Records the structural side of owner decision 10 (context `owner-decisions`: Compliance runs before every owner gate, answering System Analyst SA-Q5). Amends ADR-0006 (layout `runs/<id>/proposals/`, manifest `proposals[]` and `verdicts[]`, `compliance-verdict` front matter), ADR-0007 (`policy set --dry-run`, `artifact submit --dry-run`, `--run` on dry runs, new codes), ADR-0012 (a gated write inside a run needs a passing verdict) and ADR-0013 (how a stored artifact finds its verdict; the revision bound for proposals). Answers the CAP-037 and CAP-038 Architect gap (context `gf-tickets`, note 20261127T220455Z-ba-pm-observation-80ec42f7).

Amended 2026-11-27 (subtask gf-arch6).
- ADR-0025: the item kinds gain `mapping`. An import dry run with `--run` that would add mapping entries records a second proposal, `mapping-<id16>.yaml`, which needs its own `PASS`.
- ADR-0025: `--subject proposal:<id16>` must be a proposal of the run named by `--run`, else `PROPOSAL_NOT_IN_RUN`.
- ADR-0024: rule 5 does not apply to `ledger adopt`. `context --run` is a write, like a dry run with `--run`.
- ADR-0023: one artifact chain per run and kind. Proposals are not counted.

Amended 2026-11-27 (Architect/Design, subtask gf-arch8).
- Rule 5: the `ledger adopt` exemption (ADR-0024 decision 4) is now written into the rule text itself, so the rule cannot be read without it. ADR-0024 decided it; this only makes the ADRs consistent. The edited sentence is marked "(gf-arch8)".
- Rule 3 follow-up answered: the Compliance budget is now 32 KiB (ADR-0008, gf-arch8).
- Rule 7: System Analyst SA-Q42 (FAILs on one account's proposals count toward the next account's limit at a multi-account setup) is open for BA/PM. The Architect's structural recommendation, a revision scope per item, is in context `gf-arch8`. Rule 7 is unchanged until BA/PM decides.

## Context

Design 6.3: the Compliance Checker runs before any artifact reaches the owner in an interactive workflow. Its pack holds only the artifact under review, the `check` and `verify` results, the policy limits and the workflow's evidence checklist. Its `PASS` or `FAIL` verdict is recorded in the run manifest. Owner decision 10 puts it before every owner gate.

In M0 the owner gates come before anything is stored:
- Setup gate 1 (policy, instruments, strategy, digest, profile). The items are drafts in `.capdesk/scratch/`, which is git-ignored and not ledgered.
- Setup gate 2 and the update gate (positions). The item is the result of an import dry run. It is not a file at all.
- The update route for unmapped rows (ADR-0009). The item is an `instruments set` dry run.

ADR-0006 gives a `compliance-verdict` a `subject` that is a stored artifact path. The System Analyst rule (context `gf-analysis`) says nothing an agent drafts becomes book state before the owner approves that specific item. ADR-0012 identifies each approved item by `{kind, id}`, where the id is the content hash of what is stored. ADR-0013 needs a verdict for each stored artifact by `run finish` and bounds revisions in the core, not in prose, because a weaker model in role-load mode could skip a prose step.

## Decision

**1. A proposal is the exact bytes a gated write would store.** Every gated write in a workflow has a non-writing form:
- existing: `instruments set <file> --dry-run`, `positions import … --dry-run`, `positions add <file> --dry-run`;
- new: `policy set <file> --dry-run [--instruments <draft>]`, which builds the policy version (defaults materialised, ADR-0017) and runs every `policy set` check. `--instruments` validates against the current master merged with the draft upsert, as `policy validate --instruments` does (ADR-0009), because at setup the master is written only after gate 1. `--instruments` without `--dry-run` is refused with exit 2 `FLAG_NOT_APPLICABLE`;
- new: `artifact submit <file> --kind strategy|strategy-digest|profile --run <id> --role <r> --dry-run`, which runs `verify` and stores nothing in `reports/` or `strategy.md`.

`ledger adopt` is the owner's acceptance of the owner's own edit. It takes no `--run` and is not a workflow gate, so it has no proposal.

**2. A dry run given `--run <id>` records its proposal.**
- Path: `runs/<id>/proposals/<kind>-<id16>.<ext>`. `<kind>` is the ADR-0012 item kind (`policy`, `instruments`, `positions`, `artifact`), and `<ext>` is `yaml`, or `md` for an artifact.
- The bytes are exactly what the apply would store, so the file's SHA-256 is the ADR-0012 item id (for an artifact, the hash after `@`).
- The manifest's new `proposals[]` gains `{kind, id, path}`, in the same change set. That is one ledger entry.
- The result returns `data.proposal {kind, id, path}` next to the dry run's usual data (`data.head` for positions, ADR-0014).
- A dry run without `--run` writes nothing, unchanged. A refused dry run writes nothing even with `--run` (NFR-10).
- Recording a byte-identical proposal again is a no-op: exit 0, the same `data.proposal`, no ledger entry.
- A dry run with `--run` is a write. It takes the lock and runs the ADR-0011 step 2a scan. `readonly` denies it (`PROFILE_DENIED`).

Proposals are run records, like packs (ADR-0008):
- no head moves, and `compute`, `render` and `context` never read them as book state;
- they are immutable and content-addressed;
- they are not adoptable, because `runs/**` is not (ADR-0011).

A draft the owner rejects stays in the run as a record of what was proposed, and nothing in the book's state changes.

**3. The Compliance pack.** `capdesk context compliance-checker --workflow <w> --run <id> --subject proposal:<id16>`. `--subject` is repeatable. The builder's required task section holds:
- each proposal's bytes;
- for `policy`, `instruments` and `positions`, the diff against the current head, or "no head yet";
- for an artifact, its `verify` result.

Over budget, the command fails with exit 2 `PACK_REQUIRED_OVER_BUDGET` (ADR-0008), and the kit splits the gate's items into more than one verdict. Whether 24 KiB holds a strategy and its policy together, which the Strategist bar needs (every policy field cites a strategy sentence), is `UNKNOWN - verify` on the example inputs. The ADR-0008 budgets are initial values. (gf-arch8) The budget is now 32 KiB (ADR-0008). The strategy and policy proposals stay in one verdict when the kit splits.

**4. Pre-gate verdicts.** A `compliance-verdict` artifact names exactly one of:
- `subject: <stored artifact path>`, a review after submit, as for the status pack (ADR-0013, unchanged);
- `items: [{kind, id}, …]`, sorted by `kind` then `id`, a review before a gate. Each item must be a proposal in this run's `proposals[]`.

Both, neither, or an item that is not a recorded proposal of the run is refused with exit 2 `VERDICT_SUBJECT_INVALID`.

Every verdict also carries `gate: <id>` (`[a-z0-9-]+`). The kit workflow names the gates, for example `setup-1`, `setup-2`, `update` and `status`. The core checks only the syntax.

Submitting a verdict appends `{gate, artifact, items, verdict, reasons, record}` to the manifest's `verdicts[]`:
- `artifact` is the subject path, or `null`;
- `items` is the list, or empty;
- `record` is the verdict's own stored path.

Submitting a verdict stays ungated (ADR-0012).

**5. A gated write inside a run needs a passing verdict (amends ADR-0012).**
- A gated write that carries `--run <id>` is refused with exit 2 `VERDICT_REQUIRED` unless every item its approval names has a passing verdict in that run. The check looks at the **latest** verdict in `verdicts[]` whose `items` hold an item of the same `kind` with the same content hash, and that verdict must be `PASS`.
- Items match by content hash, not by id string, because an artifact's stored path is not known at proposal time.
- A `FAIL` after a `PASS` on the same item revokes the `PASS`.
- The error names each item with its latest verdict, or `none`.
- The check runs in ADR-0004 step 3, after the approval checks, so a refusal leaves the book unchanged.
- A gated write without `--run` while a run is open is refused with exit 2 `RUN_FLAG_REQUIRED`, naming the open run. (gf-arch8) The one exception is `ledger adopt`: it takes no `--run`, is never refused `RUN_FLAG_REQUIRED` or `VERDICT_REQUIRED`, and records `run: null` (ADR-0024 decision 4). The hint is "pass `--run <id>`, or `capdesk run abandon <id>`". Without this rule, leaving out `--run` would skip the check.
- With no run open, a gated write needs no verdict. This is the owner's own terminal command, outside any workflow and so outside any gate (ADR-0012, unchanged).

**6. A stored artifact's verdict (amends ADR-0013).** For `run finish`, the latest verdict of a stored artifact is the latest entry in `verdicts[]` that either names its path in `artifact` or holds an `artifact` item with its content hash in `items`. So a gate-1 `PASS` on the strategy, digest and profile proposals covers the artifacts stored after the gate, with no second review.

**7. Revision bound for proposals (amends ADR-0013).** ADR-0013's bound applies to proposals too: three Compliance reviews per run and item kind. After three `FAIL` verdicts on proposals of one kind in a run, recording another proposal of that kind in that run is refused with exit 2 `REVISION_LIMIT`, and the Desk Lead hands back to the owner. The owner rejecting a draft at the gate is not a `FAIL` and does not count.

**Sequence, setup (kit `capdesk-setup`, run `R`).**

```
run start --workflow setup --dispatch <mode>                          ADR-0020
context strategist --workflow setup --run R
  Strategist drafts strategy, digest, profile, policy, instruments in .capdesk/scratch/
instruments set <instr> --dry-run --run R                             proposal instruments (warns SLEEVES_UNCHECKED)
policy set <policy> --dry-run --instruments <instr> --run R           proposal policy
artifact submit <draft> --kind strategy|strategy-digest|profile --role strategist --run R --dry-run   3 proposals
context compliance-checker --workflow setup --run R --subject proposal:<id16> …
artifact submit <verdict> --kind compliance-verdict --role compliance-checker --run R     items, gate setup-1
  FAIL: the Strategist revises in scratch and records new proposals (at most 3 FAIL per kind)
OWNER GATE 1, item by item
instruments set <instr> --run R --approval-file …                     VERDICT_REQUIRED check
policy set <policy> --run R --approval-file …
artifact submit <draft> --kind … --run R --approval-file …            ×3
positions import <csv> --account <a> --dry-run --run R                proposal positions, data.head = none
context compliance-checker …; verdict with gate setup-2
OWNER GATE 2
positions import <csv> --account <a> --expect-head none --run R --approval-file …
run finish R                                                          finished: every stored artifact has a PASS
```

**Sequence, update (kit `capdesk-update`).** Import dry run with `--run` → proposal → Compliance (gate `update`) → owner confirms → apply with `--expect-head` and the approval. When the dry run is refused for unmapped rows, there is no proposal: the Bookkeeper hands back with the ADR-0007 refusal data. The owner's instrument entry then follows ADR-0009 with its own proposal and verdict (gate, for example, `update-instruments`), and a fresh import dry run follows. `positions add` (ADR-0018) follows the same steps.

## Alternatives

- **Submit drafts as artifacts before the gate** (into `reports/` or `drafts/`). Rejected: agent drafts would become book records before the owner approves them (invariant 5, the System Analyst rule). Policy, instruments and positions are not artifacts.
- **A verdict whose subject is a scratch path.** Rejected: scratch is git-ignored and not ledgered, so the verdict would point at a file that can change or vanish. Nobody could later see what Compliance reviewed.
- **Record the verdict only, and check nothing at the write.** Rejected for the ADR-0013 reason: a prose-only step can be skipped, above all in role-load mode. With the check, CAP-037 and CAP-038 can be judged on book state.
- **Have the pack builder recompute proposals from draft paths and command arguments.** Rejected: `context` would repeat every gated command's arguments, and an import's account, source, mappings, as-of and head would have to match exactly.
- **Compliance once at the end, after the owner gates** (the order in the design section 8 table). Overruled by owner decision 10.
- **Keep the verdict only in the manifest, with no artifact.** Rejected: ADR-0006 makes a verdict an artifact with its own `context_pack`. One path serves both kinds of review.

## Consequences

- Kit: every gated step runs dry run with `--run`, then Compliance, then the owner gate, then the apply, in the same order in `setup` and `update`. Every gated apply passes `--run`.
- CAP-037 acceptance criterion 2 ("nothing is written to the book until a revised draft is confirmed") needs rewording by BA/PM. Run records do change: the manifest, packs, proposals and verdicts. Book state does not: no policy version, `instruments.yaml`, position version, `strategy.md`, digest or profile is written, and `.capdesk/state.yaml` is unchanged. Packs already worked this way before this ADR.
- CAP-038 acceptance criterion 2 becomes checkable: the manifest holds a `PASS` verdict whose `positions` item id equals the new version id.
- CAP-020 (`positions add`) inherits the proposal and the `VERDICT_REQUIRED` check. CAP-036's status verdict adds `gate: status` and is otherwise unchanged.
- The ADR-0012 ledger-replay assertion is unaffected, because proposals live under `runs/`.
- Privacy: a proposal holds what a pack already holds. The book's privacy rules apply (NFR-08).
- New codes, all exit 2 with the book unchanged (NFR-10): `VERDICT_REQUIRED`, `RUN_FLAG_REQUIRED`, `VERDICT_SUBJECT_INVALID`, `FLAG_NOT_APPLICABLE`. `REVISION_LIMIT` is reused.
- Tests needed:
  - a proposal recorded for each dry-run form, with bytes equal to what the apply stores;
  - the no-op re-record, and a refused dry run writing nothing with `--run`;
  - `VERDICT_REQUIRED` with no verdict, with a `FAIL`, and with a `PASS` revoked by a later `FAIL`;
  - `RUN_FLAG_REQUIRED`, and an owner write with no open run that needs no verdict;
  - each `VERDICT_SUBJECT_INVALID` case;
  - `run finish` counting a gate-1 verdict for stored artifacts;
  - `REVISION_LIMIT` on the fourth proposal after three `FAIL`s;
  - the scripted setup and update sequences above, judged on book state.

## Rollback

All fields are additive. If the `VERDICT_REQUIRED` check proves too strict before M7, remove the check and keep the records, then supersede this ADR. Manifests holding `proposals[]` and verdict `items` stay readable.
