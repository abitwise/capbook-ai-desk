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

Amended 2026-11-28 (Architect/Design, subtask gf-arch20). Answers open point 2 of the CAP-012 Tech Lead plan (context `cap-012`, note 20261128T213416Z-tech-lead-decision-159ffbaa). "The instruction must be non-empty UTF-8" gets a code and a test. An approval that is empty, holds only whitespace, or comes from an `--approval-file` that is not valid UTF-8 is no approval, so it is refused with `APPROVAL_REQUIRED`. A new section, "What counts as an instruction", holds the rule. The edits are marked "(gf-arch20)". No new code. The same pass places `APPROVAL_NOT_APPLICABLE` in step 1 of the refusal order (ADR-0026, gf-arch20) and refuses two approvals on one command with `FLAG_NOT_APPLICABLE` (ADR-0007, gf-arch20).

Amended 2026-11-28 (Architect/Design, subtask gf-arch22). Answers the ADR-0012 half of System Analyst SA-C10-3 (context `cap-010`, note 20261128T224848Z-system-analyst-observation-2557a825). A `policy set` that moves the head back to a stored version writes no file under `policy/` (ADR-0006, gf-arch22). "Checking it" now keys on `policy.yaml` too, so that entry cannot escape the replay check. The edit is marked "(gf-arch22)". No new code.

Amended 2026-11-30 (Architect/Design, subtask gf-arch67). Rules CAP-097 Security/NFR R-S5 (context `cap-097`, note 20261130T115357Z-security-nfr-decision-a406d14a; QE G4, note 20261130T114432Z-qe-e2e-decision-d000e758): an adopt approval is not tied to the bytes the owner reviewed. **Accepted as is for M0, with no ticket.** No expected-sha flag is added, and doctor does not show a sha. Consequences and Alternatives gain lines marked "(gf-arch67)". This is within the rules: it is the residual this ADR already accepts (an approval is a declaration). An expected-sha flag stays a proposal the owner may ask for.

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

A gated command without an approval is refused with exit 2 `APPROVAL_REQUIRED`. An approval passed to a command that is not gated, or to a `--dry-run`, is refused with exit 2 `APPROVAL_NOT_APPLICABLE`, so it is never silently dropped (NFR-10). The instruction must be non-empty UTF-8 (gf-arch20: "What counts as an instruction" below). M0 sets no length cap. Commands not gated: `init`, `prices set` (including `--correct`, ADR-0015), `run *`, `artifact submit` for `status-pack` and `compliance-verdict`, and `context`.

**Approval mode.** In M0 the `approval_mode` field of `.capdesk/config.yaml` accepts only `chat`. Any other value fails config validation (`APPROVAL_MODE_UNSUPPORTED`), so it is refused rather than ignored. `terminal` arrives with the milestone that implements it.

**(gf-arch20) What counts as an instruction (CAP-012 Tech Lead open point 2).**
- **Unusable instructions.** The approval check refuses an instruction that is:
  - **empty**: an `--approval-file` of 0 bytes;
  - **blank**: every code point is one of U+0009, U+000A, U+000B, U+000C, U+000D, U+0020 or U+FEFF;
  - **not UTF-8**, for `--approval-file` only: its bytes fail a fatal UTF-8 decode. The decoder is the one CAP-016's CSV reader uses (`TextDecoder` with `fatal: true` and `ignoreBOM: true`). An encoded surrogate counts as invalid, and the decoded text holds no lone surrogate.
- **The code is `APPROVAL_REQUIRED`**, exit 2, nothing written. An unusable instruction is no approval, and the remedy is the one for a missing approval: pass the owner's instruction. Exactly one error.
- **Where.** In the approval check (ADR-0026 step 3 group 4), in this order: the input-file read (ADR-0026 "Reading an input file", which gives the `INPUT_FILE_*` codes), then the UTF-8 decode, then the blank test. The first fault stops the check. A file that is not UTF-8 is not also tested for blank.
- **Shape.**
  - From `--approval-file`: `file` is the argument as given. No `line` and no `field`, as for the `INPUT_FILE_*` codes.
  - From `--approval` (blank only, since `""` is refused earlier): `field: approval`, and no `file` or `line`.
  - The message is fixed text that says which fault it is: empty, only whitespace, or not valid UTF-8. It never holds the instruction or the file's bytes (ADR-0007, gf-arch15). The hint is fixed text. For the UTF-8 fault it says to save the instruction as UTF-8. For the others it says to pass the owner's instruction.
- **`--approval ""` is unchanged.** It stays `FLAG_VALUE_INVALID` in step 1, under the CAP-006 rule for an empty value of any string flag. It is decided from argv before any book check.
- **The test does not change what is stored.** An accepted instruction is stored exactly as decoded. A leading U+FEFF, leading and trailing whitespace, and CR LF line endings are all kept. Nothing is trimmed or normalised.
- **Not checkable: `--approval` text that was not UTF-8 in argv.** Measured 2026-11-28 (gf-arch20) on Linux with Node v26.12.1: the argv byte 0xFF reaches the program as U+FFFD. So the core cannot tell such text from text the owner wrote, and stores what Node decoded. On macOS this is `UNKNOWN - verify`. This is accepted, owner architect-design. The kit already prefers `--approval-file` (Consequences), and that path is checked.
- **Why blank is unusable.** The record holds the owner's message verbatim. A blank one records no words. Its likely cause is a kit fault, such as an approval file created before the message was written into it.
- **Why a fixed set of blank code points.** `String.prototype.trim` and `\s` follow the Unicode version of the running Node. A fixed set gives the same answer on every supported Node (ADR-0002, NFR-01). U+FEFF is in the set because an editor may write a BOM into an otherwise empty file. No other Unicode space is in it, for example U+00A0 or U+3000, so an instruction made only of those is accepted.

**Checking it.** "Every confirmed item has exactly one record" can be checked mechanically. Replay the ledger. Every entry that writes a file under `policy/` or `positions/`, writes `instruments.yaml`, or stores a `strategy`, `strategy-digest` or `profile` artifact carries an `approval` whose `items` name that file. The exception is `init`'s layout entry, which holds no owner content. (gf-arch22) Every entry that writes `policy.yaml` also carries an approval with a `policy` item whose id is the SHA-256 of the new `policy.yaml`, even when it writes no file under `policy/`. That covers the head move back to a stored version (ADR-0006, gf-arch22). `policy.yaml` is written exactly when the policy head moves, so this rule catches every policy head move. Position heads move only with a new file under `positions/` (ADR-0006, gf-arch22), so the existing rule covers them. `doctor` does not enforce this in M0. It is a test assertion and a Compliance input.

**Pointers, not copies.** Run manifests do not duplicate approvals. A manifest's run id finds them in the ledger. When the M1 decision journal arrives, a `POLICY_CHANGE` record cites the ledger `seq` of its `policy set`. Whether the first policy at setup is a creation rather than a `POLICY_CHANGE` is a BA/PM reading (System Analyst point 6), and this ADR works under either answer.

## Alternatives

- **A gate entry in the run manifest.** Rejected: manifests are rewritten as packs and artifacts are added, so the record would sit in a mutable file, separate from the write it approves. It also needs a run, and an owner's direct `policy set` from a terminal has none.
- **A separate `approval record` command before the write,** with the write checking that a record exists. Rejected: two commands can be split by a crash or a skipped step. One atomic change set cannot.
- **An `approvals.yaml` file.** Rejected: it is another mutable core file holding what the hash-chained ledger already holds per write.
- **Front matter on the stored item.** Rejected: it does not fit content-addressed YAML versions.
- (gf-arch20) **`FLAG_VALUE_INVALID` with `field: approval-file` for an empty, blank or non-UTF-8 file.** Rejected. It is a step 1 usage code decided from argv. This fault is known only after a file is read in step 3, and the path itself is well-formed.
- (gf-arch20) **A new code (`APPROVAL_INVALID`, `APPROVAL_EMPTY`).** Rejected. The remedy is the same as for `APPROVAL_REQUIRED`, and an existing code is preferred. The message says which fault it is.
- (gf-arch20) **`CSV_ENCODING_UNSUPPORTED` or `YAML_MALFORMED` for a file that is not UTF-8.** Rejected. Those are format codes of the CSV and YAML inputs (ADR-0026, ADR-0018). The approval file is plain text.
- (gf-arch20) **Decode leniently, with U+FFFD for bad bytes.** Rejected. The ledger would hold text the owner did not write.
- (gf-arch20) **Accept a blank instruction, since it is not empty.** Rejected (reasons above).
- (gf-arch20) **Trim the stored instruction.** Rejected. The record is verbatim.
- (gf-arch67) **An optional `--expect-sha256 <hex>` on `ledger adopt`** (R-S5). Adopt would refuse when the bytes rule 6 read hash to anything else. Not ruled into M0:
  - It needs a new flag and a new refusal code (ADR-0007, ADR-0026), which is new owner-facing surface for a LOW, pre-existing residual.
  - It binds only when the owner hashes the reviewed file by hand. When an agent runs adopt, the agent supplies the value, so the flag proves nothing that the approval text does not.
  - It is kept as an owner proposal. If the owner wants it, BA/PM tickets it, ideally next to CAP-039's ask-rule gate on `ledger adopt` (CAP-097 R-S1a), where the owner sees the command before it runs.
- (gf-arch67) **doctor shows the sha of an adoptable finding.** Rejected.
  - For an untracked `strategy.md`, doctor never reads the file, by design (ADR-0011 gf-arch64; a FIFO must not hang it).
  - A sha field on a finding changes the ADR-0007 result shape (`{code, message, file, line?, field?, hint}`).
  - A sha shown at doctor time still says nothing about the bytes at adopt time unless adopt checks it, which is the flag above.

## Consequences

- The record is the Desk Lead's declaration that the text is the owner's. The core cannot see the conversation. This is the same limit as `dispatch_mode` (SA-Q21), and design 11 accepts it because a wrong approval changes a book entry, not a brokerage account. The hash chain and git make a forged or altered record visible afterwards. They cannot prevent it.
- The ledger now holds owner text. It stays in the private book (NFR-08), and the book's privacy rules apply to it.
- Kit impact: every gated step in `setup` and `update` passes the owner's message with `--approval-file`. Adapters set ask-rules on gated commands where the harness supports them (design 11, tier 2).
- Tests needed: `APPROVAL_REQUIRED` and `APPROVAL_NOT_APPLICABLE` for each gated and ungated command, record content and `items` ids, the ledger-replay assertion after a scripted setup, and the non-`chat` config refusal.
- (gf-arch20) Tests for CAP-012: an `--approval-file` that is 0 bytes, blank, BOM-only, or not UTF-8 gives `APPROVAL_REQUIRED` with `file`. A blank `--approval` gives `APPROVAL_REQUIRED` with `field: approval`. An accepted instruction with leading spaces and CR LF is stored unchanged. BA/PM adds the criteria; this ADR edits no ticket.
- (gf-arch22) The ledger-replay assertion gains a head-move case: after policy A, then B, then A, every entry that writes `policy.yaml` names that file's hash in a `policy` item. CAP-010 owns it.
- (gf-arch67) **R-S5, accepted (LOW, pre-existing, owner architect-design).**
  - An `adopt` item names the bytes that adopt's rule 6 read under the lock (ADR-0011), not the bytes the owner looked at earlier.
  - A change between the review and the adopt is recorded as approved. `OWNER_EDIT` has the same gap.
  - What binds the approval in M0 is the record after the fact. The entry's item sha, the file and, with ADR-0004 gf-arch67, the `capdesk: ledger adopt` commit all hold the same bytes, or the write exits 1 with `GIT_FAILED`. So `git show` of that commit shows exactly what was approved, and a later edit is a new `OWNER_EDIT`.
  - The hash chain and git make a wrong adopt visible. They do not prevent it, as the first bullet of this section says.
  - The owner may ask for the expected-sha proposal (Alternatives).

## Rollback

The field is additive and optional on ledger entries. To move records elsewhere, write new records in the new place and stop writing the field. Old entries stay valid, because the chain hashes whatever fields an entry has. Supersede this ADR. The M1 journal may take over policy approvals by its own ADR.

(gf-arch20) Changing the blank set, or giving these faults a code of their own, needs an amendment here, the registry and `docs/commands.md`, and new CAP-012 tests. No ledger entry changes. A refusal writes nothing, and entries already written stay valid.
