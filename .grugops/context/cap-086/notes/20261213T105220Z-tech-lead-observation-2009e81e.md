---
id: 20261213T105220Z-tech-lead-observation-2009e81e
kind: observation
by: tech-lead
at: 2026-12-13T10:52:20.438Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - CAP-023
  - CAP-024
  - ADR-0011
  - memory-bank/plans/tickets/CAP-086.md
supersedes: 
seal: sha256:84a4dcb58789e58793dd773837d18e13d33ad76890b9b5292221d9efb32e48ed
---

# Tech Lead: CAP-086 base facts read at local main c40002d3 (nothing run)

Read with git grep and sed at local main c40002d3, 2026-12-13. `git diff --stat 9cfb405f c40002d3 -- src test docs vitest.config.ts package.json` is empty, so every BA/PM line number (note fb639246) holds.

## Adopt today
- `src/core/book/adopt.ts` (232 lines): `checkAdoptPaths(root, paths, findings, configBytes)` at :138. Rule 4, the interim for both shapes, is at :178-182. `ADOPT_ROWS` holds 12 rows (:28-78). `adoptClass` is at :97. The header (:1-9) says an argv path is never opened. That stops being true at stage 2.
- Callers of `checkAdoptPaths`: `src/core/book/writer.ts:469`, inside `adoptPaths` (:463). Tests call it at `test/core/book/adopt.test.ts` :22, :194 and :208, and at `test/core/book/cap097-adopt-untracked.test.ts` :63, :171 and :184. BA/PM's C-5 list missed adopt.test.ts :194 and :208. None of these calls changes under the plan. `adoptPaths` has one caller, `src/cli/commands.ts:260`.
- `writer.ts` `onLocked` (:336-) keeps only the `findings` of `outOfBandScan`. `outOfBandScan` (doctor.ts:186-222) also returns `chain` and `head`. In adopt mode the chain is intact after the CHAIN_BROKEN refusal. `replay()` (chain.ts:196) maps each path to `{op, sha256}`, with sha256 as bare hex (doctor.ts:245-252 compares it with `bareSha256`).
- In adopt mode `onLocked` refuses on CHAIN_BROKEN only (writer.ts:357-361). So a hand-edited `instruments.yaml` that still parses reaches the path check. Every other command is refused at step 2a before it reads the master.

## Readers and git
- `readMaster` (instruments/master.ts:85) reads with `VERSION_FILE_MAX_BYTES`. It returns the entries and the sha256, or exactly one FILE_MISSING or FILE_MODIFIED (hint `HINT_MODIFIED` from versions.ts:55). It never compares the bytes with the ledger.
- `src/core/prices/file.ts` exports `INSTRUMENT_ID`, `CURRENCY`, `isPositiveDecimal` and `pricesFile`. Its zod schema gives no field paths (it is the reader, gf-arch81).
- `readBookFile`: a missing file returns no errno (read.ts:213).
- `isIsoDate` (model/date.ts:9) is the `prices set --date` parser (cli/commands.ts:516). `parseBook` gives `{reason, line?}`, and `PARSE_WORK_REASON` has no line.
- `git.ts`:
  - `gitRead` (:311) allows only rev-parse, cat-file and ls-tree, with a 10 s SIGKILL limit and a `maxBuffer` parameter.
  - `headRecord` (:386) is private.
  - `headBlob` (:424) has no bound: it reads with a 64 MiB buffer. Its one caller is doctor.ts:245.
  - `headLedger` (:455) is the bounded precedent: `cat-file -s`, then `cat-file blob` with `size + 1`.
- Shape-walk precedents:
  - `policy/schema.ts` `Walk` gives the S3 order: known keys in schema order, then unknown keys in input order. It exports `cutKey` (:181).
  - `instruments/set.ts` `checkEntry` (:138) gives per-entry field faults. It sorts unknown keys by code unit, which S3 does not.
- `scan.ts`: `untrackedHint` (:105) and `modifiedHint` (:118) choose a hint by `adoptClass`. The constants are `UNTRACKED_ADOPT_HINT` (:58) and `MODIFIED_ADOPT_HINT` (:49).

## Codes and docs
- All six class codes are registered.
- `docs/commands.md` codes rows: CURRENCY_MISMATCH :351, INSTRUMENT_UNKNOWN :372, PRICE_CONFLICT :385, VALUE_INVALID :402, VALUE_MISSING :403, YAML_MALFORMED :408. Adding ", `ledger adopt`" keeps each commands cell inside the padded width (134).
- Docs guards:
  - `cap097-docs` needs the prefix "Accepted: `strategy.md` with `OWNER_EDIT` or `FILE_UNTRACKED` (modified or new), after the same rule 6 checks", and needs the T2 line to contain `strategy.md`.
  - `cap105-hints` criterion 8 needs exactly one `- \`FILE_MODIFIED\`` line, with G2 before `.capdesk/config.yaml` and T7 before `strategy.md`.
  - `cap009-qe` :321-340 checks the message and hint of each `ADOPT_ROWS` row in the docs adopt table.

## Existing tests (re-read by git grep)
- E-1 to E-10 are confirmed at the lines BA/PM gives. The golden has exactly 21 T4 occurrences at `prices/2026-10-26.yaml`, plus 6 FILE_MISSING hints there.
- Other dated `prices/` sites assert no scan hint:
  - cap008-doctor-qe2 :271 (errno only);
  - writer.test.ts :477 and git.test.ts :221 (no hint);
  - compute.test.ts :333, :387 and :836 (the reader's versions.ts hint, and the out-of-band file list);
  - out-of-band-read :172 (names outside the class shape);
  - prices/set.test.ts :140 and :230 (versions.ts `HINT_MODIFIED`, a different string).
- Pins tied to `ADOPT_ROWS`: adopt.test.ts :112, cap009-qe.test.ts :332, cap105-hints.test.ts :180 and cap097-adopt-untracked.test.ts :277-291.

## Overlap with CAP-023 and CAP-024
- CAP-024 edits:
  - `src/core/book/writer.ts`: `WriteContext.run` at :55 (ADR-0030 decision 9);
  - `src/core/codes.ts`;
  - `docs/commands.md`: a run section, and a RUN_NOT_FOUND row after REF_NOT_FOUND (:392).
- CAP-023 edits the compute files and the compute section of the docs.
- Neither ticket has an E-file in common with CAP-086.
