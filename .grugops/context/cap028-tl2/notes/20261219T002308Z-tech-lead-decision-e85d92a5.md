---
id: 20261219T002308Z-tech-lead-decision-e85d92a5
kind: decision
by: tech-lead
at: 2026-12-19T00:23:08.560Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - CAP-041
  - CAP-173
  - CAP-029
  - CAP-027
  - ADR-0030
  - ADR-0036
  - ADR-0005
  - NFR-03
  - a58438c2
  - 7d9f059c
  - 0277a432
  - 6ef67c37
supersedes: 
seal: sha256:448ccf108b87f42dc392a75990f29832cadd19f90540c190d461da7620c01abc
---

CAP-028 plan amendment (task cap028-tl2, 2026-12-19). It changes plan 7d9f059c (context `cap028-tl`). Read both. **Where they differ, this note counts; everything else in 7d9f059c stands.** Read at CAP-041 182aa503 and local `main` 83d6b336. No test was run.

## Result

- **The charter, the preset and the role's budget come from the kit that the pack's `kit_version` names:** the book's copy under `.capdesk/kit/`, or the packaged kit when `bookKitVersion(root)` is `null`.
- **Still senior, sum 8, size M, one PR, no split.** No owner question and no criterion change.
- **No Architect confirmation is open.** Choice 1 is confirmed and choice 2 is replaced (0277a432).
- **One premise in 0277a432 is wrong; the rule still holds.** The kit copy is not in the ledger. Only `.capdesk/install.json` is (`applyInstall` in `src/core/book/writer.ts`). This changes what `--run` reports, see the table.

## Replaces choice 2 and the `kit` and `budget` part of T5

**New file `src/core/book/kit-copy.ts`.** `bookKit(root)` returns `null` when `bookKitVersion(root)` is `null`. Otherwise it returns a reader for one kit path that gives the text or one error:
1. Find `.capdesk/kit/<path>` in `files` of `readInstallRecord(root)`.
2. Read it with `readBookFile` and `BOOK_FILE_MAX_BYTES`, then compare its SHA-256 with the record's. The record holds bare hex; the read gives `sha256:<hex>`.
3. Decode it as strict UTF-8.

`<path>` is always a constant in the code, never text from the record. **Do not put this in `install.ts`:** that file is in the import closure of the calibration file `parse-work-p4b-children.test.ts`, so an edit there adds that file to T1.

**`registry.ts`.** `kit(path)` and `budget(role)` use one source per command. They never mix the two and never fall back from the book to the package.
- `budget(role)` gives `roleBudget` (T2, unchanged) a map holding only that role's file.
- The packaged kit is read only when `bookKit(root)` is `null`, and at most once.
- Nothing is read when a builder is made. `show` reads neither the record nor the kit, because no record kind uses kit text.

**Errors.** One per command, the first in the order role file, charter, preset `strategy.md`, preset `policy.yaml`. `file` is the book path, for example `.capdesk/kit/charter.md`. No `field`.

| Case | Code, exit | Message | Hint |
|---|---|---|---|
| Other bytes, or over the size limit | `FILE_MODIFIED`, 2 | `the book's kit file differs from the install record` | A |
| Not a regular file | `FILE_MODIFIED`, 2 | `the book's kit file is not a regular file` | A |
| Cannot be read | `FILE_MODIFIED`, 2 | `the book's kit file cannot be read (<ERRNO>)` | A |
| Missing | `FILE_MISSING`, 2 | `the book's kit file is missing` | B |
| Not in the record | `FILE_MISSING`, 2 | `the install record does not list this kit file` | A |
| Matches the record, but not UTF-8 or a bad role file | `KIT_INVALID`, 1 | `the book's copy of the kit is not valid` | B |

- **Hint A:** `move the file out of the book if it is there, then run capdesk adapter generate --harness <h>`
- **Hint B:** `run capdesk adapter generate --harness <h>; it writes the kit files again`
- **Why not `modifiedHint` or `HINT_MISSING`:** they say to restore from git, and capdesk does not commit these files. `adapter generate` refuses a changed file but writes a missing one.
- **No `field` on `KIT_INVALID`:** it can be a key taken from the file. The packaged kit keeps CAP-041's `kitInvalid` as it is, so T2 still exports it.

**With and without `--run`** (read from the code, not run):

| Kit copy | Without `--run` | With `--run` |
|---|---|---|
| Changed | the `FILE_MODIFIED` above, and an `OUT_OF_BAND_PENDING` warning from the read check | one `FILE_UNTRACKED` from step 2a, with the `OUT_OF_BAND_PENDING` warning; nothing stored |
| Missing | the `FILE_MISSING` above | the same `FILE_MISSING`: step 2a lets it pass, because `INSTALL_DRIFT` does not block |

**What the owner will notice**
- After an upgrade, packs keep the old charter, preset and budget until `adapter generate` runs again.
- A clone has the record but not the kit files, unless the owner committed them. Every pack is then refused until `adapter generate` runs.
- If a later capdesk tightens the role-file rules, an old copy gives `KIT_INVALID` until `adapter generate` runs.

## Replaces the kit line in Tests

**New `test/core/book/kit-copy.test.ts`:** each row of the error table; a record with no usable `kit_version` gives `null`.

**The Architect's three tests**, in the two CLI pack test files. Make the older install with `adapterGenerate`, which takes a `kit` and a `coreVersion`, so the real writer makes the record:
1. **Given** a book generated from a kit with another charter, preset and budget, and `coreVersion` `0.0.1`, **when** each role's pack is built, **then** it holds the copy's text and budget, and `kit_version` is `0.0.1`.
2. **Given** one changed byte in the charter copy, **then** the result is the "Changed" row above, with and without `--run`, and the book is unchanged. The same for a deleted copy and the "Missing" row. **And when** the hint is followed, **then** the same command exits 0.
3. **Given** no install record, **then** the pack holds the packaged text and `kit_version: null`.

**Also:**
- `show` of a profile record still works when the charter copy is changed.
- The `roles.test.ts` case "a kit with no charter or a bad role file is `KIT_INVALID`" stays for the packaged kit.
- Criterion 7's injected kit still works, because its book has no record. A hostile `kit_version` gives `null` and the packaged charter.
- The golden packs do not change: their books have no install record.

## Docs (adds to T6)

In `docs/commands.md`, section `context`: which kit the text comes from, the error table and both hints. In the codes table, `KIT_INVALID`, `FILE_MODIFIED` and `FILE_MISSING` name `context` for a kit file too.

## Level and size

| Factor | Was | Now | Fact |
|---|---|---|---|
| F1 files | 2 | 2 | 12 in `src/` and `docs/`, 13 in `test/` (one more of each) |
| F2 spec | 0 | 0 | Source, errors and tests are named here |
| F3 risk | 2 | 2 | Same tags |
| F4 novelty | 1 | 1 | A checked read of a listed file, as `checkInstall` in `doctor.ts` does |
| F5 tests | 2 | 2 | Same layers |
| F6 blast | 1 | 1 | Same exports change; `kit-copy.ts` is new |

Sum 8: `grugops-software-engineer-senior`. The T1 estimate stays 2100 to 2600 s, `UNKNOWN - verify`: the added tests are light. I checked the import closures at 182aa503: no existing file this plan edits is in a calibration file's closure. Replay the selector on the final diff.

## What it now relies on in CAP-041 (182aa503)

- **New:** `readInstallRecord` and its `files` list; the generator's copy of every kit file to `.capdesk/kit/<path>`; `adapter generate` writing a missing listed file again and refusing a changed one; the `kit` and `coreVersion` inputs of `adapterGenerate` (tests only).
- **As before:** `bookKitVersion`, `readKit`, `KIT_DIR`, `KIT_INVALID`, `kitInvalid`, `splitFrontMatter`.

CAP-041 passed its second review at this commit (dc3fe9b6). A change to any of these before it lands changes this plan. **CAP-040:** its generator must copy the kit to the same path (ADR-0005 rule 5).

## Replaces the advice to later builders

- **`refuseSubjects`:** for CAP-173 (criterion 9) and CAP-029 (criterion 8), as long as they take no subject. **Not for CAP-027:** its role takes `--subject`, so the code for a malformed value (criterion 17) is for its own design pass. This corrects T3 and the collisions table.
- **Kit text:** CAP-173, CAP-027 and CAP-029 get it only through `PackReads.kit` and `PackReads.budget`, so this rule and these errors apply to them with no code of their own.
- **Kinds:** one name per role, as before.

## No longer open in 7d9f059c

- **Choice 1:** confirmed, so its "if wrong" part is void. The test that a digest with a later `FAIL` stays current remains.
- **Choice 3** (the 10-unknown limit) stays, for review.
- **The BA/PM item on `capdesk show`** is done in CAP-173 (6ef67c37).

## Next

- **Orchestrator:** in the CAP-028 ticket, add this note's id beside 7d9f059c. Replace the sentence about two choices to confirm with: "The charter, preset and budget come from the kit that `kit_version` names." The start does not change: dispatch once CAP-041 and CAP-046 are on local `main`.
- **Architect, for the record only:** 0277a432 section 3 says the copy is ledgered. ADR-0036 Context has it right: adapter files are not.
