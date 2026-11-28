# ADR-0012: Owner approval records live in the ledger entry of the gated write

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch2). Amends ADR-0004 (ledger entry fields) and ADR-0007 (flags, error codes). Decides the storage that System Analyst decision `20261127T214014Z-system-analyst-decision-7caa058b` (context `gf-analysis`) left to the Architect.

Amended 2026-11-27 (subtask gf-arch4) by ADR-0021, for owner decision 10.
- A gated write that carries `--run <id>` also needs a `PASS` Compliance verdict in that run on each approved item, matched by kind and content hash (`VERDICT_REQUIRED`).
- A gated write without `--run` while a run is open is refused (`RUN_FLAG_REQUIRED`). (gf-arch8) Except `ledger adopt`, which takes no `--run` (ADR-0024 decision 4, and the next amendment below).
- With no run open, the owner's own command needs no verdict, as before.
- `--approval` on a `--dry-run` stays `APPROVAL_NOT_APPLICABLE`. That holds when the dry run records a proposal with `--run`, too.

ADR-0020 defines `approval_mode` inside `.capdesk/config.yaml` schema 1.

Amended 2026-11-27 (subtask gf-arch6) by ADR-0025.
- New item kind `mapping`, with id `imports/mappings/<source>.yaml@sha256:<hex>`. A `positions import` apply that adds mapping entries names the mapping file in its `items` next to the version.
- The ledger-replay check also expects a `mapping` item on every import entry that writes a mapping file.
- ADR-0024: `ledger adopt` is exempt from the ADR-0021 run rules and records `run: null`.

## Context

The System Analyst set the behaviour rules for M0 approvals.
- Nothing an agent drafts becomes book state before the owner's own message approves that specific item.
- The record holds the approved item's id, the owner's instruction verbatim, the run id and the approval mode.
- The core writes the record, and it is ledgered.
- After setup, each confirmed item has exactly one record.

The design adds two constraints. Approval mode `chat` records the instruction (design 11). The decision journal, where policy-change approvals eventually live, is M1.

Two candidates were named: a gate entry in the run manifest, or the stored item's front matter. Front matter cannot work for policy or position versions. Their id is the hash of their bytes, and their schema has no place for it.

## Decision

**Where.** In the ledger entry of the write the owner approved. ADR-0004 entries gain an optional field:

```json
"approval": {"instruction": "<owner message, verbatim>", "items": [{"id": "sha256:<64hex>", "kind": "policy"}], "mode": "chat"}
```

- `items[]` names what was approved, sorted by `kind` then `id`. The kinds are:

  | `kind` | `id` |
  |---|---|
  | `policy` | the version id |
  | `instruments` | the SHA-256 of the new `instruments.yaml` |
  | `positions` | the version id |
  | `artifact` | `<path>@sha256:<hex>` |
  | `adopt` | `<path>@sha256:<hex>`, one item per path |

- `mode` comes from `.capdesk/config.yaml` `approval_mode`.
- `run` is the entry's existing `run` field. `at` is the entry's existing audit time.
- The record and the write are one change set and one hash-chained entry. They cannot exist apart, and an out-of-band change to the record breaks the chain (`CHAIN_BROKEN`).

**Gated commands in M0.** These require `--approval <text>`, or `--approval-file <path>` for multi-line text, which agents should prefer to shell quoting:
- `policy set`
- `instruments set` (ADR-0009)
- `positions import` and `positions add` when applying, not on `--dry-run`
- `artifact submit --kind strategy|strategy-digest|profile`
- `ledger adopt` (ADR-0011)

A gated command without an approval is refused with exit 2 `APPROVAL_REQUIRED`. An approval passed to a command that is not gated, or to a `--dry-run`, is refused with exit 2 `APPROVAL_NOT_APPLICABLE`, so it is never silently dropped (NFR-10). The instruction must be non-empty UTF-8. M0 sets no length cap. Commands not gated: `init`, `prices set` (including `--correct`, ADR-0015), `run *`, `artifact submit` for `status-pack` and `compliance-verdict`, and `context`.

**Approval mode.** In M0 the `approval_mode` field of `.capdesk/config.yaml` accepts only `chat`. Any other value fails config validation (`APPROVAL_MODE_UNSUPPORTED`), so it is refused rather than ignored. `terminal` arrives with the milestone that implements it.

**Checking it.** "Every confirmed item has exactly one record" can be checked mechanically. Replay the ledger. Every entry that writes a file under `policy/` or `positions/`, writes `instruments.yaml`, or stores a `strategy`, `strategy-digest` or `profile` artifact carries an `approval` whose `items` name that file. The exception is `init`'s layout entry, which holds no owner content. `doctor` does not enforce this in M0. It is a test assertion and a Compliance input.

**Pointers, not copies.** Run manifests do not duplicate approvals. A manifest's run id finds them in the ledger. When the M1 decision journal arrives, a `POLICY_CHANGE` record cites the ledger `seq` of its `policy set`. Whether the first policy at setup is a creation rather than a `POLICY_CHANGE` is a BA/PM reading (System Analyst point 6), and this ADR works under either answer.

## Alternatives

- **A gate entry in the run manifest.** Rejected: manifests are rewritten as packs and artifacts are added, so the record would sit in a mutable file, separate from the write it approves. It also needs a run, and an owner's direct `policy set` from a terminal has none.
- **A separate `approval record` command before the write,** with the write checking that a record exists. Rejected: two commands can be split by a crash or a skipped step. One atomic change set cannot.
- **An `approvals.yaml` file.** Rejected: it is another mutable core file holding what the hash-chained ledger already holds per write.
- **Front matter on the stored item.** Rejected: it does not fit content-addressed YAML versions.

## Consequences

- The record is the Desk Lead's declaration that the text is the owner's. The core cannot see the conversation. This is the same limit as `dispatch_mode` (SA-Q21), and design 11 accepts it because a wrong approval changes a book entry, not a brokerage account. The hash chain and git make a forged or altered record visible afterwards. They cannot prevent it.
- The ledger now holds owner text. It stays in the private book (NFR-08), and the book's privacy rules apply to it.
- Kit impact: every gated step in `setup` and `update` passes the owner's message with `--approval-file`. Adapters set ask-rules on gated commands where the harness supports them (design 11, tier 2).
- Tests needed: `APPROVAL_REQUIRED` and `APPROVAL_NOT_APPLICABLE` for each gated and ungated command, record content and `items` ids, the ledger-replay assertion after a scripted setup, and the non-`chat` config refusal.

## Rollback

The field is additive and optional on ledger entries. To move records elsewhere, write new records in the new place and stop writing the field. Old entries stay valid, because the chain hashes whatever fields an entry has. Supersede this ADR. The M1 journal may take over policy approvals by its own ADR.
