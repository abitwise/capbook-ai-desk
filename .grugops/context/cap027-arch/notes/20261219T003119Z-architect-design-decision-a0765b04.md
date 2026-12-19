---
id: 20261219T003119Z-architect-design-decision-a0765b04
kind: decision
by: architect-design
at: 2026-12-19T00:31:19.519Z
verified_by: 
confidence: medium
refs:
  - CAP-027
  - CAP-018
  - CAP-029
  - CAP-031
  - CAP-048
  - CAP-050
  - CAP-051
  - ADR-0006
  - ADR-0012
  - ADR-0014
  - ADR-0021
  - ADR-0025
  - ADR-0026
  - ADR-0032
  - FR-05
  - NFR-07
  - NFR-14
  - NFR-15
  - 4724559f
  - 0277a432
  - 7d9f059c
  - 13ebc0e3
  - 33e40f32
supersedes: 
seal: sha256:3d36618f4de9e8931dee90b2b2c8ba16f043dfd95cdbfa390e08580b94c16f35
---

Architect/Design, task cap027-arch (routing 4724559f), 2026-12-19. Read at local `main` 83d6b336, CAP-041 at 182aa503, CAP-046 at 6b2f7e4c, and the plans of CAP-028, 031, 050 and 173. No test was run. Only this note is written.

## Result

1. **Path form:** `reports/<kind>/<as-of>-<NNNN>.md`, for `status-pack`, `strategy-digest` and `profile`. `strategy.md` is not a subject. **A subject in neither form is `REF_MALFORMED`**, exit 2, `field: subject`. Neither changes an ADR decision or a criterion.
2. **Two sources with equal mapping bytes: a small fault, off the M0 path.** The core would save one broker's mapping on the strength of another's `PASS`. The fix changes ADR-0021 and ADR-0025 text, so it is **an owner question (OQ-027-1, at the end)**. No ticket on the M0 path waits for it.
3. **About half of the builder can be built now.** Only the `verify` result needs CAP-031. CAP-050 is needed for an end-to-end test, not for the code. The shared builder code comes from CAP-028.
4. **Recommended:** move criteria 9 and 10 (the mapping proposal) to CAP-018. Nothing in M0 makes such a proposal before CAP-018.

## 1. The subject

### Forms
| Form | Rule |
|---|---|
| Proposal | `proposal:` and 16 lower-case hex digits |
| Stored artifact | `reports/<kind>/<date>-<NNNN>.md`: one of the three kinds, a real date, 4 to 32 digits. The whole string must match: no `./`, no absolute path |

**Sources.** ADR-0006 "Artifacts" gives the stored path; plan 7d9f059c T1 already uses this file-name form. ADR-0032 decision 5 left the path form to this pass.

**Left out on purpose**
- **`strategy.md`.** One run can store it twice, and the owner can edit it, so the path does not say which bytes were reviewed (ADR-0030 decision 11). A strategy stored in a run was first a proposal there, and that is the subject to use. This works with either answer to OI-033-1.
- **`reports/compliance-verdict/…`.** A verdict is not reviewed, and `run finish` skips that kind.

### Why `REF_MALFORMED`
- ADR-0026 already gives it for a reference in argv that has no accepted form, also when the reference is a flag's value (`render changes --since`). ADR-0032 decision 1 reuses it for `show`.
- `FLAG_VALUE_INVALID` is a check from argv before the book is opened. The engine reads no subject value (ADR-0032 decision 5), so this check is the builder's.
- `FLAG_NOT_APPLICABLE` stays the code for roles that take no subject. That also answers CAP-029 criterion 8.

### Checks, in this order
Subjects are taken in sorted order. The first fault is the only error.

| # | Case | Code | Message | `data` |
|---|---|---|---|---|
| 1 | No `--subject` | `FLAG_MISSING` | `this role's pack needs at least one --subject` | none |
| 2 | Any subject in neither form | `REF_MALFORMED` | `the subject is not in a form this role takes` | `{refs: {subject}}` |
| 3 | `proposal:` without `--run` | `PROPOSAL_NOT_IN_RUN` | `a proposal subject needs --run` | `{refs}` |
| 4 | Id in no run | `PROPOSAL_NOT_IN_RUN` | `the run holds no proposal with this id` | `{run, refs}` |
| 5 | Id in another run | `PROPOSAL_NOT_IN_RUN` | `run <id> holds this proposal, not the run --run names` | `{run, recorded_in, refs}` |
| 6 | Path never stored, or with `--run` not in that run's `artifacts[]` | `REF_NOT_FOUND` | `no stored artifact is at this path` / `the run holds no artifact at this path` | `{refs}`, with `run` when given |
| 7 | Stored file changed or gone | `FILE_MODIFIED` / `FILE_MISSING` | as in plan 7d9f059c, `file` the path | none |
| 8 | Ledger broken (only without `--run`) | `CHAIN_BROKEN` | the scan's own | none |

- Cases 1 to 6 have `field: subject`. No message holds the value. It appears only in `data`, as ADR-0026 does for `--since`.
- Hint of 2 and 6: `pass proposal:<16 hex digits>, or the path that capdesk artifact submit printed`.
- Hint of 4 and 5 names the dry run with `--run <this run>`. In case 5 the kind comes from the proposal's file name: `policy set`, `instruments set`, `positions import` (or `positions add`), or `artifact submit`.
- **Case 1 has no criterion.** I filled it in: a Compliance pack with no subject reviews nothing.
- **With `--run`, a path must belong to that run.** The reason is ADR-0025's: a verdict in this run cannot cover another run's artifact. Criteria 2 and 12 have no `--run`, so they are unaffected.
- **Proposals and paths may be mixed, and repeated.** Each subject is its own section. The kit already lets one pack back two verdicts.

### Lookup
- **Path:** CAP-028's `report(kind, name)`, with `status-pack` added to its kinds. It compares the bytes with the ledger and never falls back to another file.
- **Other runs (case 5):** list `runs/<id>/proposals/`, newest run first, and match the file name. Open no manifest: each can be 16 MiB. A hand-placed file cannot mislead it, because `--run` has already refused every untracked file.

### Draft for the record, not applied (ADR-0032, new decision)
"A Compliance Checker subject is `proposal:<id16>` or `reports/<kind>/<as-of>-<NNNN>.md`, where `<kind>` is `status-pack`, `strategy-digest` or `profile`. Any other value is one `REF_MALFORMED`, `field: subject`, the value only in `data`, and no path is built from it. With `--run`, a path must be in that run's `artifacts[]`, otherwise `REF_NOT_FOUND`."

## 2. Two sources with the same mapping bytes

### When it happens
Both files must hold exactly the same entries, under two different `--source` names. That is plausible for someone who holds the same one or two funds at two brokers. It cannot happen on the example book: both accounts use the default source. I did not measure how common it is.

### What goes wrong
- The file does not name its source, but its meaning depends on it: one symbol can be different instruments at two brokers (ADR-0014). The diff also differs per source.
- `VERDICT_REQUIRED` compares kind and content hash. A `PASS` for `broker-x` therefore lets the `broker-y` mapping be saved with no review of its own.
- **How bad: low.** It needs the kit to skip a step it is told to do. The `positions` proposal still needs its own `PASS`, and the owner still approves an item that names `broker-y`. But this check exists for exactly the case where a step is skipped.
- The reverse also holds: a `FAIL` for one source blocks the other. That errs on the safe side.

### What each ticket does
| Ticket | Whatever the owner answers | Only on a yes |
|---|---|---|
| CAP-027 (or CAP-018, see section 4) | `proposal:<id16>` gives one section for **every** entry of the run with that id16. Each shows kind, full id, source and the diff against its own saved file. No new subject form | nothing |
| CAP-018 | its tests include this case | the criterion below |
| CAP-051 | nothing | for `mapping`, compare the whole id; every other kind stays as in 0277a432 |
| CAP-048 | find a `FAIL` item's source by the whole id, not the hash, or one source's `FAIL` counts for both | nothing |
| CAP-050 | nothing: plan 13ebc0e3 already keeps 1 file and 2 entries | nothing |

If the yes comes after CAP-051 is built, CAP-018 makes that one change.

**Kit, with CAP-018:** when a pack shows two mapping proposals for one subject, the verdict's `items` name only the one under review.

### Drafts, not applied
- **ADR-0021 decision 5,** after "Items match by content hash, not by id string, …": "The exception is `mapping`: its item matches only the same whole id, `imports/mappings/<source>.yaml@sha256:<hex>`, because the file does not name its source and the path is known when it is proposed."
- **ADR-0025, "Verdict check":** "matched by content hash" becomes "matched by its whole id". The ADR-0012 Status line that says "matched by kind and content hash" gains "(`mapping`: by whole id)".
- **Criterion for CAP-018:** "**Given** an open run with mapping proposals for `broker-x` and `broker-y` that hold the same bytes, and a `PASS` only on the `broker-x` item, **when** the `broker-y` import is applied with `--run`, `--expect-head`, the approval and a `PASS` on its `positions` item, **then** it exits 2 with `VERDICT_REQUIRED` naming `imports/mappings/broker-y.yaml@sha256:<hex>` with latest verdict `none`, and the book is unchanged. **Given** a `PASS` on that item too, **then** it exits 0."

## 3. What the builder needs that does not exist

| Piece | Ticket | Can start |
|---|---|---|
| A. Subject forms and checks 1 to 4 | CAP-027 | now |
| B. `PackInput.run` and `storePack` passing it | the first of CAP-027 and CAP-029 | now |
| C. The search in other runs | CAP-027 | now |
| D. Diff text for `policy` and `instruments` | CAP-027 | now |
| E. Mapping reader and mapping diff | CAP-018 if criteria 9 and 10 move, else CAP-027 | now |
| F. Evidence checklist, fixed text per workflow and subject kind | wording BA/PM, code CAP-027 | wording now |
| G. Positions diff text: `changesBody` | exists in CAP-046 | after CAP-046 |
| H. `PackReads`, `charterSection`, `bookSection`, `report()`, kit copy | CAP-028 | after CAP-028, or stacked on its branch |
| I. `verify` result: `checkArtifact` | CAP-031 | after CAP-031 |
| J. Real recorded proposals | CAP-050, and CAP-033 for `artifact` | end-to-end tests only |

**Criteria before CAP-031 and CAP-050 merge**
- **Can be built and tested, once CAP-028 and CAP-046 are in:** 4, 5, 6, 8, 9, 10, 15, 17, and the proposal parts of 13, 14 and 16. The manifest already has `proposals[]`, so tests record one with `addToRun` and a ledgered file, in the exact form of plan 13ebc0e3.
- **Must wait for CAP-031:** 2, 12, and the artifact parts of 13, 14 and 16.
- CAP-173 and CAP-172 still merge first, as the ticket says. **The Definition of Ready stays not met**; this only shows what can start early on the branch.

### Design of the pieces
- **B.** `PackInput` gains `run: { id, proposals, artifacts } | null`; `null` means no `--run`. It is plain data with its own type in `builders.ts`, because `src/core/context` may not import `run/`. `storePack` calls `build(run)` with the manifest it has just read under the lock, so there is no second read. `show` passes no run; a section that needs one carries the run id in its argument.
- **D.** "Head" for `instruments`: `.capdesk/state.yaml` has none, and `init` writes `instruments.yaml` as `[]`. So **an empty master reads "no head yet"**, which criterion 4 needs. I suggest one small function that compares two parsed values leaf by leaf, with sleeves and instruments keyed by `id`.
- **E.** One module: parse the bytes to the ADR-0014 schema, and read `imports/mappings/<source>.yaml`. Missing is "no saved mapping yet"; any other fault is one `FILE_MODIFIED`. Check the source against the ADR-0014 grammar before building a path. Bound: `VERSION_FILE_MAX_BYTES`, the imported constant. CAP-018 must then refuse to write a larger file, and CAP-089 uses the same reader.
- **Proposal bytes.** Read at the entry's path and compare the SHA-256 with the hash in its id. Other bytes: `FILE_MODIFIED`. Gone: `FILE_MISSING`.
- **I.** Pass mode `submit` for an `artifact` proposal, and no mode for a stored path. **One request to CAP-031 before it is built:** `checkArtifact` must let the caller tell "reasons about the artifact" from "a fault in the book's own files". The first is shown in the pack. The second refuses the pack.
- **Policy limits.** Not required (ADR-0026). With a head, or with neither head nor policy proposal, the argument is `current`, and the engine writes criterion 8's line itself. From a proposal, the argument holds the run id and the id16, so `show` can find it.
- **Order:** checklist before limits. It is small, and the Checker cannot work without it. Front matter `prices` is `null`.

### Two gaps I found
1. **"Every row of the export is accounted for" cannot be checked from the pack.** The kit asks for it, but the export is not in the pack, and the kit says a missing input is a `FAIL` reason. Read literally, every import would fail. Proposed: for an import, the positions section has the fixed line `Rows: the core records an import only when every row of the file was accepted.` That is true: a refused dry run records nothing (ADR-0021 decision 2).
2. **The checklist has no full text.** CAP-037 and CAP-038 describe it for imports, and the kit role file has three general points. Gate 1 and `status` have nothing more. BA/PM should write the lines before the plan. The pack knows the workflow but not the gate, so the lines depend on the subject's kind.

### Memory (NFR-15, criterion 16)
Main risk: `context --run` with a stored path. It holds the manifest while `verify` renders from the whole book. Run `verify` first and keep only its strings. If it still aborts, release the manifest and read it again under the same lock, as 13ebc0e3 plans for imports.

## 4. Recommended: move criteria 9 and 10 to CAP-018
- Only CAP-018 makes a `mapping` proposal from a real import. It is P2 and off the M0 path; CAP-027 is on it.
- CAP-027 would lose piece E, two golden packs and the hostile cases for mapping keys.
- It also keeps ADR-0011's condition simple: no M0 command reads `imports/mappings/`.
- They would move word for word, as criteria 1, 3, 7 and 11 moved to CAP-173. The scope line on `mapping` goes with them, and CAP-018 then depends on CAP-027.
- **If not:** CAP-027 builds E as above. Nothing else changes.

## Not checked
No code was run. The memory risk and the pack sizes are not measured. `checkArtifact`, `report()` and the recorder exist only in plans, so a review change there can change this note.

## Next
- **Orchestrator:** put OQ-027-1 to the owner. Say yes or no to the move in section 4, and to the ADR-0032 draft.
- **BA/PM:** the checklist wording (gap 2); the move, if agreed; close the path and code question in criterion 17's notes.
- **Tech Lead:** send the `checkArtifact` request to the CAP-031 plan. Plan CAP-027 with sections 1 and 3.
- **Architect:** apply the drafts after a yes.

## Question for the owner (OQ-027-1)

When you import from a broker, capdesk saves which instrument each of that broker's codes stands for. The Compliance Checker reviews that list before it is saved. If two brokers' lists happen to be identical, a pass for the first broker's list currently counts for the second one too, so the second could be saved without its own review. The same code can mean different instruments at different brokers.

**Should each broker's list need its own pass?**
- **Yes (recommended).** You approve the wording change in ADR-0021, ADR-0025 and ADR-0012, and the new CAP-018 criterion above. The cost is one small rule in the code.
- **No.** Nothing changes. The normal workflow still reviews each list, and you still approve each import, but capdesk does not stop a skipped review in this one case.

There is no hurry: it matters only once saved mappings (CAP-018) are built.
