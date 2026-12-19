---
id: 20261219T002012Z-architect-design-decision-0277a432
kind: decision
by: architect-design
at: 2026-12-19T00:20:12.411Z
verified_by: 
confidence: high
refs:
  - CAP-033
  - CAP-027
  - CAP-028
  - CAP-050
  - CAP-051
  - ADR-0012
  - ADR-0021
  - ADR-0030
  - ADR-0036
  - NFR-03
  - 29524ed0
  - 4684d8d4
  - 7d9f059c
  - 6b6c2aa7
supersedes: 
seal: sha256:17199f41e2e20fbc20e5ce188c6b0ac3e8af4546d0b8291deef447838ea9b1f2
---

Architect/Design, task arch-artid (routing 29524ed0), 2026-12-19. Read at local `main` 83d6b336 and CAP-041 at 182aa503. No test was run. Nothing but this note was written.

## Result

1. **The `id` of an `artifact` proposal is the proposal file's own path and its hash:** `runs/<run>/proposals/artifact-<id16>.md@sha256:<hex>`. The ADRs fix the form and the matching, but not which path. This fills that gap.
2. **CAP-028 choice 1 is confirmed:** a digest with a later Compliance `FAIL` stays current.
3. **CAP-028 choice 2 is not confirmed as written.** The charter and preset come from the kit that the pack's `kit_version` names: the book's copy when there is one, else the packaged kit.

**No owner question.** No accepted decision and no criterion changes.

## 1. The `artifact` id (CAP-033, CAP-027)

**What the ADRs already say**

| Point | Source |
|---|---|
| The form is `<path>@sha256:<hex>` | ADR-0012 item table; ADR-0030 decision 11 |
| The proposal file's SHA-256 is the part after `@` | ADR-0021 decision 2 |
| Items match by content hash, not by id string, because the stored path is not known at the proposal | ADR-0021 decision 5 |
| A hash with no `@` covers nothing | ADR-0030 decision 11; test in `test/cli/cap025-qe.test.ts` |
| Which path a proposal's id holds | Nowhere |

**Rule**
- **In `proposals[]`, `data.proposal` and a verdict's `items`:** the id above, for all three kinds, `strategy` included. Its path part equals the entry's `path`.
- **In the approval record of the apply:** unchanged. The path is the stored one (`strategy.md` or `reports/<kind>/<as-of>-<NNNN>.md`), because ADR-0012's ledger check needs the item to name the file written.
- **Content hash of an item:** the part of the id after its last `@`, or the whole id when it has none (`policy`, `instruments`, `positions`). `VERDICT_REQUIRED` (CAP-051) compares `kind` and this hash.
- **`latestVerdict` needs no change.** It tests only the end of the id, so a gate-1 `PASS` counts at `run finish`.

**Why this path**

| Option | Trade-off |
|---|---|
| **The proposal file's path** (chosen) | True when written and always: the file at that path holds exactly those bytes. The same bytes in the same run always give the same id, so the repeat check and `VERDICT_SUBJECT_INVALID` compare whole ids. Cost: the proposal's id and the approval's id differ in the path, so a person compares the hash |
| The path the dry run would take (4684d8d4) | Can be wrong in the record. A failed draft and its revision would both name `…-0001.md`, though only the second is ever stored there. The same bytes can get another id later, so every comparison has to go by hash |
| Bare hash | Refused by ADR-0030 decision 11 and its test |

**For the plans**
- **CAP-050:** build the id in one place in the recorder, from the kind, the bytes and the run. No `artifact` case is needed there. `mapping` keeps `imports/mappings/<source>.yaml@sha256:<hex>` (ADR-0025).
- **CAP-033:** adds the `artifact` case. Each verdict item must equal a `proposals[]` entry in `kind` and whole `id`. Test, under its planned criteria: dry run, `PASS` by that id, gated apply, `run finish` gives `finished`, for each of the 3 kinds.
- **CAP-027:** `proposal:<id16>` is the first 16 hex of the content hash, as in the file name. The pack shows each proposal's full `kind` and `id`, so the Compliance Checker can copy them into `items`. The stored-path subject form is a separate question and stays open for CAP-027's design pass.
- **CAP-051:** uses the content hash above. No change to its ticket.
- **Kit:** no change. `compliance-checker.md` already says `id: "<proposal id>"`.

**One edge, not ruled:** mapping bytes do not name their source (ADR-0025). Two sources with equal mapping bytes in one run share one `<id16>` and one file name, and a `PASS` on one covers the other under the hash rule. CAP-018 and CAP-027 plans should look at it. I did not check how likely it is.

**Draft for the record, not applied.** Pointer in ADR-0021 Status: "In `proposals[]`, `data.proposal` and verdict `items`, an `artifact` id is `<the entry's path>@sha256:<hex>`, with the proposal file's own path. The approval item of the apply keeps the stored path (ADR-0012). Items match by the part after the last `@` (decision 5)."

## 2. CAP-028, choice 1: confirmed

- FEAT-002 has this exact case: a later `FAIL` on a stored strategy, digest or profile makes `run finish` give `failed`, and a revision is a new gated submit with the owner's approval. It does not withdraw the stored file.
- FEAT-002 step 1: stored setup items are not proposed or approved again. They already carry their approval.
- `strategy.md` stays in place after a `FAIL`, and so does a policy head. Skipping only the digest would show an older digest beside the newer strategy.

No text says it in one sentence, so my confidence is medium to high. The decision 8 draft in note 6b6c2aa7 would record it. It still waits for the Orchestrator's yes or no.

## 3. CAP-028, choice 2: the rule to build

**Rule.** One source per pack, for the charter, the preset and the role's `pack_budget_bytes`:
- `bookKitVersion(root)` gives a version: read `.capdesk/kit/<path>` in the book.
- It gives `null` (no readable install record): read the packaged kit. This is the fresh book of criteria 3 and 4.

**Why**
- ADR-0030 decision 8: the pack's `kit_version` "names the instructions the agents read". It rejected the package version because after an upgrade it "names a kit the agents did not read, which is a false trace value (NFR-03)". A packaged charter under the older `kit_version` is the same fault. The charter is part of those instructions.
- Design 12.4: a book is pinned to the kit version it last ran with. The roles already read their role file from the book's copy (ADR-0031), so a packaged charter would mix two kits in one session.

**The plan's two reasons, answered**
- "A fresh book has no copy": the `null` case covers it.
- "Text in the book can be edited": compare the file's SHA-256 with its entry in the install record. Other bytes or not a regular file: one `FILE_MODIFIED`. Missing, or not in the record: one `FILE_MISSING`. Never fall back to the package. With `--run`, the step 2a scan refuses a changed copy first, because the copy is ledgered.

**What changes in plan 7d9f059c**
- `kit(path)` and `budget(role)` in `registry.ts` take this source. `readInstallRecord` (CAP-041) already gives the hashes.
- A copy that matches its record but has a bad role file is still `KIT_INVALID`. Its `file` must name the book's copy, and its hint must not say "reinstall capdesk". The Tech Lead fixes the hints: `adapter generate` restores a missing file, but refuses a changed one (ADR-0036 decision 5).
- Three more tests: a generated book whose copy and record are older than the package gives the copy's charter and its `kit_version`; one changed byte gives one `FILE_MODIFIED`; no record gives the packaged text and `null`.
- The golden packs on books with no adapter do not change. Level and size: the Tech Lead confirms; I expect no change.
- CAP-173, CAP-027 and CAP-029 get the rule through the same `PackReads`.

**Cost:** after an upgrade, packs keep the older charter until `adapter generate` runs again. That is the pinning the design asks for.

## Next
- **Orchestrator:** send section 3 to the Tech Lead before CAP-028 is dispatched, and section 1 to the CAP-050 and CAP-033 plans. Say yes or no to the two record drafts (ADR-0021 pointer above, ADR-0032 decision 8 in 6b6c2aa7).
- **BA/PM:** in CAP-033, the open `id` question is answered by section 1. OI-033-1 stays open with the owner.
