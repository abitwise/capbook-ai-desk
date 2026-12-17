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

Amended 2026-11-27 (Architect/Design, subtask gf-arch12). Rule 7 now counts `FAIL` verdicts per **revision scope**, not per item kind. This records the BA/PM decision on SA-Q42 (context `gf-plan4`, note 20261127T231311Z-ba-pm-decision-b679caac), which adopted the gf-arch8 recommendation. CAP-048 owns it (criteria 6 to 8). The edited text is marked "(gf-arch12)".
- One correction to the gf-arch8 recommendation: a `mapping` proposal's bytes do not name its source (ADR-0014: the file is `{schema, entries}`). So the scope cannot come from the bytes alone for that one kind. The manifest's `proposals[]` entry for a `mapping` proposal gains `source` (ADR-0025 and ADR-0006, gf-arch12). Every other scope still comes from the proposal bytes.
- The sequence comment and the test list are updated to match.

Pointer (Architect/Design, subtask gf-arch22, 2026-11-28). A dry run that ends in `NO_CHANGE` records no proposal, even with `--run`. Rule 2 gains one bullet, marked "(gf-arch22)". The full rule is in ADR-0026 (gf-arch22), item 4.

Pointer (Architect/Design, subtask cap025-026-arch, 2026-12-13). Decision 6's "content hash" of a stored artifact is the `hash` on its manifest `artifacts[]` entry, recorded when it is stored (ADR-0030 decision 11). An item matches when its id, after its last `@`, equals that hash. `run finish` and `run status` use one function for both halves. The text below is not edited.

Pointer (Architect/Design, subtask cap025-arch2, 2026-12-17). Decision 5's `RUN_FLAG_REQUIRED` finds the open run with the one finder of ADR-0030 decision 12, so a run folder with no manifest is passed over there too (Security/NFR S25-1, note bbf0cb6d). ADR-0030 decision 11, last bullet, says what decision 6's path match leaves open for `strategy.md` (S25-2) and why decision 5 must be in force before a run can store a second strategy. The text below is not edited.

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
- (gf-arch22) A dry run whose apply would end in `NO_CHANGE` records no proposal, even with `--run`. Nothing is written, and `data.proposal` is `null` (ADR-0026, gf-arch22). The apply would store nothing, so there are no bytes to propose.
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

**7. Revision bound for proposals (amends ADR-0013).** ~~ADR-0013's bound applies to proposals too: three Compliance reviews per run and item kind. After three `FAIL` verdicts on proposals of one kind in a run, recording another proposal of that kind in that run is refused with exit 2 `REVISION_LIMIT`, and the Desk Lead hands back to the owner.~~ (gf-arch12) ADR-0013's bound applies to proposals too: three Compliance reviews per run and **revision scope**. The owner rejecting a draft at the gate is not a `FAIL` and does not count.

(gf-arch12) The rule, owned by CAP-048 (criteria 6 to 8):
- **The scope of a proposal.** Each proposal has exactly one scope:

  | Item kind | Scope | Read from |
  |---|---|---|
  | `positions`, from `positions import` | `positions` + the account | the version's `origin.account` (`origin.kind: import`) |
  | `positions`, from `positions add` | `positions` alone | `origin.kind: manual`. A batch may touch several accounts (ADR-0018), so it has no single account. This scope is separate from every account scope. |
  | `mapping` | `mapping` + the source | the `source` field of its `proposals[]` entry (ADR-0025, gf-arch12) |
  | `artifact` | `artifact` + the artifact kind | the front matter `kind`: `strategy`, `strategy-digest` or `profile` |
  | `policy` | `policy` alone | the item kind |
  | `instruments` | `instruments` alone | the item kind |

- **Counting.** The count for a scope is the number of entries in this run's `verdicts[]` with verdict `FAIL` whose `items` hold at least one proposal of that scope. A `FAIL` therefore counts **once in each distinct scope its items touch**. Two items in one scope count once. A review after submit (`artifact` set, `items` empty) never counts here; ADR-0013's chain bound covers it.
- **Refusal.** Recording a new proposal whose scope already has three `FAIL`s in the run is refused with exit 2 `REVISION_LIMIT`. The error names the item kind and the scope (for example `positions`, `ACC-1`). The Desk Lead hands back to the owner. Proposals in other scopes are still recorded.
- **One change set.** An import dry run that would record a `positions` and a `mapping` proposal together is refused whole when either scope is at the limit, and records nothing (NFR-10).
- **Re-record.** Re-recording byte-identical bytes is still the rule 2 no-op (exit 0, nothing written). The bound applies only when a new proposal would be written (CAP-048 criterion 4 uses new bytes).

(gf-arch12) Worked examples (normative for CAP-048's tests):

1. **Two accounts.** Setup run R imports ACC-1 and ACC-2 in sequence (owner decision 7A). No rows need new mapping entries. Three verdicts at gate `setup-2` each FAIL a `positions` proposal for ACC-1. Count: (`positions`, ACC-1) = 3. A dry run for ACC-2 with `--run R` records its proposal, because (`positions`, ACC-2) = 0. A fourth ACC-1 dry run is refused with `REVISION_LIMIT` naming `positions` and ACC-1, and the book is unchanged. Under the old per-kind rule, the ACC-2 dry run would have been refused too.
2. **Strategy, digest and profile no longer share one counter.** At gate `setup-1`:
   - FAIL 1 lists all five proposals (instruments, policy, strategy, digest, profile).
   - FAILs 2 and 3 list only the revised strategy and policy, which the kit keeps in one verdict (rule 3).
   - Counts: (`artifact`, `strategy`) = 3, (`policy`) = 3, (`artifact`, `strategy-digest`) = 1, (`artifact`, `profile`) = 1, (`instruments`) = 1.
   - A new strategy proposal and a new policy proposal are each refused with `REVISION_LIMIT`. A revised digest or profile is recorded.
   - Under the old per-kind rule, item kind `artifact` stood at 3 after FAIL 3, so the profile and digest revisions were refused although Compliance had failed them only once.
3. **A mapping shared by two accounts.** Update run U imports ACC-1 from source `broker-x`, and the dry run adds two mapping entries. It records (`positions`, ACC-1) and (`mapping`, `broker-x`) in one change set. The kit reviews both in one verdict, and that verdict FAILs three times. Count: 3 in each scope.
   - An ACC-2 dry run from `broker-x` that would also add mapping entries is refused whole with `REVISION_LIMIT` naming `mapping` and `broker-x`, although (`positions`, ACC-2) = 0.
   - An ACC-2 dry run from `broker-x` that adds no entries records only its `positions` proposal, so it is accepted.
   - An ACC-2 dry run from `broker-y` is accepted.
   - The source scope is shared by every account that imports from that source. This follows from the BA/PM rule as decided. The kit can keep a `mapping` FAIL off the positions scope, and the reverse, by reviewing the two proposals in separate verdicts. Whether it should is a kit (BA/PM) choice and is not decided here.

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
  FAIL: the Strategist revises in scratch and records new proposals (at most 3 FAIL per revision scope, rule 7, gf-arch12)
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
  - (gf-arch12) the rule 7 scopes: the three worked examples, one `FAIL` counted once in each scope its items touch, two items of one scope counted once, a review after submit not counted, an import dry run refused whole when its `mapping` scope is at the limit, and the byte-identical re-record still a no-op at the limit;
  - the scripted setup and update sequences above, judged on book state.

## Rollback

All fields are additive. If the `VERDICT_REQUIRED` check proves too strict before M7, remove the check and keep the records, then supersede this ADR. Manifests holding `proposals[]` and verdict `items` stay readable.
