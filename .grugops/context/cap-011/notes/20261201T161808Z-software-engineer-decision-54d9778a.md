---
id: 20261201T161808Z-software-engineer-decision-54d9778a
kind: decision
by: software-engineer
at: 2026-12-01T16:18:08.337Z
verified_by: 
confidence: high
refs:
  - CAP-011
  - ADR-0009
  - ADR-0026
  - NFR-15
supersedes: 
seal: sha256:f54c24196b2e335349b9795b992dd94ee2acebfa6749b8a8ffe47b2357d30e2e
---

Software Engineer (senior), subtask cap-011-dev, 2026-12-01. CAP-011 built on branch grugops/ticket-to-pr-CAP-011, base 2f28161 (local main, CAP-010 and CAP-103 merged), head 57131e9. Not pushed, not merged. Plan: Tech Lead note bf0353d5 (cap-tl-batch4), T0 to T8.

## What was built
- `src/core/instruments/set.ts` (new): `capdesk instruments set <file> [--dry-run]`. Partial upsert by id, master written whole and sorted by id, exposure maps sorted by code unit (a Map, so integer-like keys keep code-unit order). One ledger entry with the approval item `{kind: instruments, id: sha256 of the new instruments.yaml}`.
- `src/core/book/unknowns.ts` (new): the ADR-0009 gf-arch76 reader table (16777216-byte bound, never decoded above it), the ADR-0006 id, and the sync (open entries carried byte-identical, closed removed, new `first_seen` = next ledger seq, `raised_in: instruments set`, never the run id).
- `src/core/instruments/master.ts`: exports the entry schema and `readMaster` (full entries + sha256); `readInstruments` messages unchanged.
- `src/core/policy/check.ts`, `commands.ts`: `--instruments <draft>` on `policy validate` (with or without `<file>`) and `policy set --dry-run`. S1 reads both files and lists every fault, positional first. S4: master read (C5), then the draft's input check without SLEEVE_UNKNOWN, then D1 to D5 on the merged master. CAP-010's SLEEVE_IN_USE is reused, no second check. `policy set --instruments` without `--dry-run` is FLAG_NOT_APPLICABLE (`field: instruments`) before any lock.
- Registry: SLEEVE_UNKNOWN (error, 2), SLEEVES_UNCHECKED (warning). VERSION_TOO_LARGE is reused for checks 1 to 3 (ADR-0026 gf-arch76); its pins at codes.test.ts :234-252 did not move. docs/commands.md: rows, the `### instruments set` section, and `--instruments`. Edited by hand, no prettier.
- HEAVY_TEST_FILES gains `test/cli/instruments-heap.test.ts` as its first entry.

## Check order as built (group 5, dry run = apply)
1. Book reads: instruments.yaml, unknowns.yaml, policy head. A fault is the sole error, with no data.errors_total.
2. Input check under the 200 cap, with `data.errors_total`:
   - the file read, the parse, the shape (a list);
   - each entry in file order, keys in ADR-0006 order, then unknown keys by code unit (cut at 64 code points);
   - then over the entries that passed, rule by rule in file order: repeated id, isin clash in the merged master, exposure sum, SLEEVE_UNKNOWN (head only). Codes are VALUE_MISSING, VALUE_INVALID and YAML_MALFORMED, as in the policy check.
3. Check 1 (bytes), then check 2 (parseWork) on the built master. It is built 1024 entries at a time and given up once past the bound.
4. Unknowns built (bounded the same way), then check 3.
5. Self-parse of the built master.
6. NO_CHANGE last, on the master sha256. SLEEVES_UNCHECKED only on a written result without a head, so a NO_CHANGE dry run has exactly 1 warning (criterion 13).

## Deviations, recorded
- The ticket's gf-plan9 line says the file check runs first in group 5. I followed the Tech Lead's check order: book reads first. The criteria hold either way.
- Book-read faults carry no `data.errors_total`. They are outside the capped input check (ADR-0007 "Other refusals are not affected").
- Criterion 17 was dropped by its own condition (CAP-010 T5c, test/cli/policy-parse-work.test.ts:134).
- Criterion 21 is a core test. The writer types `run` as null, so the test casts a run id; the CLI half is CAP-051's.

## Owner items (final commit 57131e9, "owner sign-off pending"), base lines at 2f28161
- codes.test.ts :147 title gains "the 2 CAP-011 codes"; :157 64 -> 66; :158-171 union gains `...CAP011`; :294-300 warnings gain "SLEEVES_UNCHECKED".
- book.test.ts :155-170 gains `["instruments set", true, [true, false]]`; :212-217 gains "instruments set" before "test write".
- The commit cannot be dropped. Registering the two codes and the command makes exactly these 4 assertions fail without it (measured at eb69f78). No other existing assertion moved. The stderr-lines.test.ts row is additive.

## NFR-15 (criterion 18, evidence of record)
- Fixture: instruments.yaml 13604774 bytes (23140 four-gap + 64462 gap-free entries, count 144178225 of 144179200; the count binds) and unknowns.yaml 16776500 bytes (92560 entries, the largest under the bound).
- One-entry dry run under --max-old-space-size=1536: exit 0. maxRSS 1496 MiB, 27.2 s wall (standalone); 1495 MiB, 26.4 s (gate run).
- The joint peak is not additive: the criterion 16 runs that parse only the at-budget master peak at 1504 to 1507 MiB. The peak is set by the master parse at the P4 budget. RSS margin under 1536 is thin; it is recorded, never asserted.
- Other heavy results (standalone run, maxRSS MiB / wall s), all exits as expected:
  - criterion 15: dry run 806 / 1.6, apply 806 / 1.6, exact 16777216 bytes 1108 / 2.5;
  - criterion 16: dry run 1505 / 10.6, apply 1507 / 11.5, over both 1504 / 9.7, largest within budget (72634 gap-free entries, 13582558 bytes) 1505 / 20.0;
  - criterion 23: input 1048557 bytes (24385 entries), unknowns 17484045 bytes, dry run 377 / 3.2, apply 375 / 2.9, under the bound (23399 entries) 461 / 4.4.

## Gate at 57131e9
- npm ci, lint, typecheck, build and licences: all exit 0.
- CAP-099 vitest form: exit 0, 8304/8304, N = 0, skip-integrity: no findings.
- npm test alone: exit 0, 8304/8304. Coverage: 98.58% lines.
- The first gate at a4f9ee6 failed 3 light tests on vitest's 5 s default under load. They now declare 120 s (commit 104bf51, before the owner commit).

Not checked: macOS and Node 24 (CI legs). CI wall time with 11 more heavy children (about 2.3 min sequential here; risk R3). The CAP-103 1 MiB stray-`]` shape through this reader is QE's (gf-plan69).
