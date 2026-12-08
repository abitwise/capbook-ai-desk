---
id: 20261208T103012Z-tech-lead-decision-7adc1655
kind: decision
by: tech-lead
at: 2026-12-08T10:30:12.636Z
verified_by: 
confidence: medium
refs:
  - CAP-123
  - d56b6a9f
  - NFR-15
  - 20261206T121556Z-security-nfr-decision-d3275519
supersedes: 
seal: sha256:a93f3bdb7b316e8ddc7767498e6e814ce8b34af994b31dbdf28b86b484b0bf24
---

Tech Lead refresh of the CAP-123 plan (part B of note 20261201T195001Z-tech-lead-decision-d56b6a9f), task cap-123-tl, 2026-12-08. Read on local main with `git show main:<path>` only (code tip 63f6f409, planning 74731f71). Nothing was built or run. Inputs:
- the ticket (Ready);
- d56b6a9f;
- the cap-017 context: Security/NFR decision 20261206T121556Z-security-nfr-decision-d3275519, section 3 (F-074-1 PASS by reading and by probe), and the QE observation on 17,576-currency imports;
- NFR-15 (memory-bank/plans/nfr/NFR-15.md) and the ADR-0001 "Heavy-child test harness" row (gf-arch72, gf-arch73, gf-arch75).
Code read: src/core/positions/{import,store,diff}.ts, src/core/instruments/master.ts (readMaster), src/cli/commands.ts (positionsImportCommand), vitest.config.ts, test/build/heavy-files.test.ts, test/build/heavy-files-qe.test.ts, test/cli/{instruments-heap,positions-diff-heap,prices-heap,compute-heap}.test.ts, test/core/positions/write-cap.test.ts, test/helpers/{book,policy}.ts.

## Verdict
Ready to build: yes. MID, adapter `grugops-software-engineer-mid`. Sum 5, down from 6. No split, size M unchanged.
The only change: the criterion 1 tests move into the heavy file. That gives 2 files, not 3 (see "Changed from d56b6a9f"). Prerequisites met: CAP-017 (238d98b0), CAP-074 and CAP-094 are on local main.

## 1. O-11, confirmed at main (vitest.config.ts, HEAVY_TEST_FILES, lines 8-25)
- :12 `  "test/cli/policy-heap.test.ts",`
- :13 `  "test/cli/positions-diff-heap.test.ts",`
- :14 `  "test/cli/prices-heap.test.ts",` (CAP-021 has merged, so it is present)
- O-11: insert after :13 the line `  "test/cli/positions-import-heap.test.ts",`. It becomes the new :14, and prices-heap moves to :15. Code-unit order holds: `positions-d` < `positions-i` < `pr`.
- No other line moves. The text is the same as d56b6a9f's, now with its line number. It is the only owner item.

## 2. The F-074-1 line for review (criterion 2, last bullet), at main
- src/core/positions/import.ts:
  - :335 `const master = readMaster(root);` and :345 `resolveRows(held, master.entries)` run inside `checkRows` (:317). `master`, `resolved` and `entryOf` are checkRows locals.
  - :439 `return { ok: true, bytes: read.bytes, positions, cash, warnings };` is where the master is dropped. Only plain rows and `entry.id` strings leave.
  - In `planImport` (:465), `checkRows` returns at :466 before `planScoped(` at :472.
- planScoped reads the head in src/core/positions/store.ts: :77 `readHeads(root)`, :81 `readVersion(...)`, :87 `parseVersion(...)`.
- On the apply, the writer runs `expectHead` before this. It reads only `readHeads`, not the version.
- No other master read on this path: `git grep readMaster` finds no call in writer.ts, scan.ts, open.ts or main.ts.
- Security/NFR d3275519 section 3 already confirms this by reading, by a string-retention probe and by a negative control: a kept master aborts at 1280 and 1344. CAP-123 is the durable evidence.

## 3. Scores (rubric order)
- F1 = 0. Two files:
  - test/cli/positions-import-heap.test.ts (new);
  - vitest.config.ts (O-11).
- F2 = 1. The files, the cases and the sizing method are named. The import's exact row mix and the builder's run time are left to the engineer (see 4 and Risks).
- F3 = 2. Tags:
  - test integrity: the HEAVY_TEST_FILES owner item;
  - NFR-15 memory evidence, the R-074-1 acceptance condition.
- F4 = 0. Precedents:
  - instruments-heap.test.ts: VERSION_TOO_LARGE on the dry run and the apply in 1536 MiB children;
  - positions-diff-heap.test.ts and compute-heap.test.ts: a builder child of 4096 MiB from dist;
  - cap074-qe.test.ts and write-cap.test.ts: storeScopedVersion at the bound, with the `sized()` byte arithmetic;
  - prices-heap.test.ts `masterText`: the master as the writer writes it.
- F5 = 2. A heavy child and test-time 16 MiB fixtures.
- F6 = 0. Tests and config only; no caller changes.
- Sum 5. Rule 5 gives mid, and rule 7 (F3 = 2) gives at least mid. Level: MID.

## 4. The two open points of d56b6a9f, resolved
- **Does the dry run need its own 1536 MiB child? No. Resolved.**
  - The dry run and the apply build through the same `planImport` and `planScoped` (import.ts :534 and :567).
  - The dry run adds `diffVersions` and the stdout, after planScoped's self-parse result is already garbage.
  - Security/NFR's probe (d3275519, section 3), at about 0.04% under the cap: the dry run and the apply complete and abort at the same limits (complete at 1216; abort at 1152), with the master at its bound too.
  - Criterion 2 names the apply only. A dry-run child is dropped as an option nobody asked for.
  - Criterion 1's dry runs do run in 1536 MiB children (task B1). They refuse before the self-parse.
- **Master shape: resolved for this ticket.**
  - Criterion 2 fixes the shape: CAP-011's writer form, with the most entries within PARSE_WORK_MAX.
  - Use the canonical minimal block entries `{id, name, type, currency: "EUR"}`. Ids are fixed width. Write them with stringifyBook, 1024 entries at a time (prices-heap.test.ts `masterText`; CAP-011 criterion 16, "B5"). Size them with `mostEntriesWithin` (test/helpers/policy.ts:89).
  - The master is dropped before the store's peak (section 2), so its shape sets only its own parse peak. CAP-011 criterion 18 and CAP-021 already measure that peak.
  - Which accepted master shape has the most heap at the budget stays `UNKNOWN - verify` for NFR-15 in general. It is not a CAP-123 point, and it is not a blocker.
- The gf-plan51 currency point stays resolved: the QE observation in cap-017 dry-ran 17,576 distinct `^[A-Z]{3}$` cash rows to exit 0.

## 5. Changed from d56b6a9f
- Criterion 1 moves into the heavy file, and positions-import-cap.test.ts is dropped. Why:
  - criterion 1's heads are about 16 MiB versions built through storeScopedVersion. The build self-parses each one, and the P4 case is the dense shape at about 1.1-1.3 GB of heap;
  - no light file on main parses a stored version of that size in the vitest worker. Every bound-sized storeScopedVersion test is a heavy file;
  - the heavy-files guards (test/build/heavy-files.test.ts:44-50, heavy-files-qe.test.ts:87-92) require the list to equal exactly the files that pass a heap cap of 1536 or more. So a separate cap file is either light, and runs among parallel light workers, or heavy, and needs a second HEAVY_TEST_FILES line, which would be a new owner item.
  - One heavy file keeps O-11 as presented.
- The ticket's Size line ("two CLI test files") and its Tech Lead plan section (B1, B2, B3; sum 6) are stale against this. BA/PM or the Orchestrator may restate them, with no criterion change.

## Dev tasks (branch from local main 63f6f409 or later; red first; O-11 in the same commit as the new file)
- **B1** test/cli/positions-import-heap.test.ts, describe "criterion 1".
  - Byte case.
    - Given: a head built at test time in a builder child (`--max-old-space-size=4096`, as positions-diff-heap.test.ts does), through storeScopedVersion from dist. Use about 3 maximum one-account changes in a long-row shape, with bytes binding before the count (write-cap.test.ts `sized()`), then a 4th account. The test asserts that the head itself is at most 16777216 bytes and at most PARSE_WORK_MAX. The import CSV is at most 1048576 bytes; its rows map to a small ledgered master. The test builds the import's version with buildScoped and serializeVersion and asserts that it is over 16777216 bytes.
    - When: `positions import <f> --account <a> --dry-run --json`, then `--expect-head <head id> --approval x --json`. Each runs in a 1536 MiB child from dist with a 120 s SIGKILL timer, as instruments-heap.test.ts `child()` does.
    - Then each child:
      - exits 2 with exactly 1 error, `{code: "VERSION_TOO_LARGE", message: "the new version would be larger than 16777216 bytes", hint: "a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)"}`, with exactly the keys code, message and hint;
      - returns `data` that equals `{}`;
      - leaves the book byte-identical (snapshot plus git status and ledger), with no `.capdesk/lock`.
  - P4 case.
    - Given: the head and import are sized so that the built version is at most 16777216 bytes and its count is over PARSE_WORK_MAX. Both are asserted with `parseWork` from src/core/model/yaml.ts on the serializeVersion text, never a hard-coded size.
    - When and Then: the same two runs. Each gives exactly 1 error with the message `the new version would need more parse work than the read limit allows`, the same hint, no file, line, field or data key, and `data` `{}`. The book is byte-identical.
    - The engineer may reuse criterion 2's book and its (b) import for this case. If so, the (b) apply child is asserted once, against both criteria.
  - The criterion's sentence "a built version over both limits keeps the byte message" refers to the byte case. If the byte case's version is also over the count, it still expects the byte message. The test records the count, and CAP-094 pins the order at core level.
- **B2** The same file, describe "criterion 2".
  - Head: dense cash-only, one-character accounts, every three-capital currency, `amount: "1"`. Built in the builder child through storeScopedVersion, one call per account (about 15). Size it with the positions-diff-heap.test.ts count model: the most rows such that the (a) import still fits.
  - Master: the canonical minimal block master at its bound (section 4). Write it with writeFileSync and record it in the ledger: `recordHandEdit`, or the builder's appendEntry as positions-diff-heap does. The apply's out-of-band scan refuses an unledgered master (d3275519).
  - Import (a): a new one-character account. At least 1 position row whose `instrument` is a master id, with currency EUR, plus as many cash rows as still fit. The test asserts that (a)'s built version is at most PARSE_WORK_MAX and at most 16777216 bytes, that (a) plus one row is over PARSE_WORK_MAX, and that the CSV is at most 1048576 bytes.
  - Import (b): (a) plus one more row.
  - Each apply runs in a 1536 MiB child, with `--expect-head` and `--approval`. The test records `process.resourceUsage().maxRSS`, taken right after run() returns, and the wall time. Neither is asserted.
  - (a) Then:
    - exit 0;
    - `readHeads` gives the returned id, and the stored version reads back through readVersion and parseVersion, in the child after maxRSS is taken or in its own child;
    - the ledger has exactly 1 more line;
    - there is no `.capdesk/lock`.
  - (b) Then: exit 2, with exactly 1 VERSION_TOO_LARGE carrying the P4 message. The book is byte-identical, and there is no lock.
  - Both: the child's `signal` is null and its status is not 134. A heap abort is an NFR-15 finding. It goes back with CAP-123 and is never fixed by editing the test.
- **O-11** vitest.config.ts, as in section 1, in the same commit.
- **B3** The gate per AGENTS.md (kill bound 1500 s). Record the heavy file's wall time and the gate's vitest wall time in the dev note.

## Existing-test edits
None. No existing test file changes, and no committed totals or baseline file counts tests. The guards read HEAVY_TEST_FILES and need no edit. The only owner item is O-11, in vitest.config.ts.

## Dropped
- A separate dry-run child for criterion 2.
- test/cli/positions-import-cap.test.ts as a second file.
- Committed fixtures.
- Asserting maxRSS or wall time.
- Any src change.

## Floor
- NFR-10: 0 bytes changed on every refusal.
- NFR-15: a 1536 MiB child, with heap aborts never masked.
- No skip.
- Synthetic data only (NFR-08).
- Every size computed with the core's counter, serializer and storeScopedVersion.
- F-074-1: reviewed at import.ts:439, :466 and :472.

## Risks (UNKNOWN - verify, not blockers)
- Builder time: about 15 storeScopedVersion calls on a growing head, up to 15 MB, each with a head read and a self-parse. The engineer sets the builder's timer above its measured time (precedent: 240 s) and records it.
- Gate wall time: the last recorded gate ran 793-822 s (integration-plan-main), against the 1500 s kill bound. This file adds several minutes in the heavy project (2 files at once). If the gate passes about 1300 s, the Orchestrator raises it with the owner. The test is never loosened.
- Node 24.11 and macOS margins are as in NFR-15.

## Parallel
- CAP-129 (scan.ts) has no file overlap and may be built in parallel.
- Merge order: CAP-123 to local main, then CAP-017 can leave In UAT (Hold condition).
- Board: no move by the Tech Lead. The Orchestrator moves Ready to Ready for Dev and dispatches `grugops-software-engineer-mid`.
