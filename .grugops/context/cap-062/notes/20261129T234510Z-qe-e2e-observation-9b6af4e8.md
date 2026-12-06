---
id: 20261129T234510Z-qe-e2e-observation-9b6af4e8
kind: observation
by: qe-e2e
at: 2026-11-29T23:45:10.723Z
verified_by: 
confidence: high
refs:
  - CAP-062
supersedes: 
seal: sha256:f031677d209b2faa78af2d08ac93edb846c0766693621ac43275a16a5d4a5a84
---

QE/E2E cap-062-qe on branch grugops/ticket-to-pr-CAP-062. I reviewed head 5dd92e1 (engineer notes 56d126b0 and 84a410d2; Tech Lead plan 3f740d8c). New head 8660e95 adds 2 QE commits that touch test files only. Nothing pushed.

## Result: PASS
c1 to c12 pass, without their [scan] halves. CAP-009 carries those, and they are not asserted here. No product-reason failure, so no BLOCKED_NEEDS_FIX. The 4 gaps below are LOW and do not block.

## Red first
I unpacked base 9614e79 with git archive and added the 7 new or edited test files from the head. Result: 49 failed, 36 passed. Every criterion test failed: COMMAND_UNKNOWN, a missing module, or missing exports.
The 36 that passed are regression guards: codes/book cases, "a spec without counts keeps today's messages", "3 args are ARGUMENT_UNEXPECTED for any max", and the fixture check.
The QE file also fails on base, because diffPositions is missing.

## Criteria against tests (test/cli/positions-diff.test.ts unless named)
- c1: one FILE_MODIFIED naming V1, no REF_*, data = {refs}.
- c2: in-process byte identity. Built bin: text through the 12-run matrix, JSON at one clock.
- c3: ARGUMENT_MISSING fixed text, in a book and outside one. x y z gives ARGUMENT_UNEXPECTED.
- c4: POSITIONS_HEAD_NONE; 2 REF_NOT_FOUND, a then b.
- c5: the 6 malformed forms; REF_NOT_FOUND for a policy id and an unknown id; 2 errors with a first; full id and id16 give the same bytes.
- c6: the first case in diff-command.test.ts and resolve-ref.test.ts (injected hash); the copy case; registry and docs in codes.test.ts.
- c7: all non-[scan] bullets.
- c8: full data, plus the swap.
- c9: 9 empty lists; the text is `no changes`.
- c10: from is null, everything added; the text has one line per entry.
- c11: U+202E plus "\ncapdesk: forged".
- c12: as-of, approval in and out of a book, NOT_A_BOOK, readonly, the state.yaml hand edit.
- Goldens: positions-diff-golden.test.ts, text and JSON for c8, c9 and c10.
- In every case the NFR-10 snapshot (file hashes, HEAD, commit count) is equal before and after.

## The 8 deviations, ruled against the ticket's wording
1. V1 gets an extra ETF-EM position: meets c8. Accounts are A and B and parent is null.
2. T7 uses lower against upper case accounts, padded through origin.source by less than one row: meets the NFR-15 "Verified by" shape. The size check holds.
3. Hints from ADR-0026: POSITIONS_HEAD_NONE's hint names `positions import`, which is all c4 requires.
4. data.refs always holds both a and b: the ticket puts "the argument in data, never in message", so a superset is allowed.
5. Two-argument parse failure gives FILE_MODIFIED once per file, and the same file is parsed once: meets "no figure from a file that is not intact".
6. JSON NFR-01 runs at one fixed clock: the Test notes allow it. The envelope as_of is today's date because the command takes no --as-of. Text runs the full matrix.
7. Two listings per reference: still meets "No second reader is written", because checkRef opens no file. Each read still makes one listing and keeps its 200 cap. A file deleted between the two listings gives REF_NOT_FOUND, which is harmless.
8. Code count 56: the registry and docs agree (codes.test.ts).

## readVersion and the shared helper
- The readVersion tests are unedited since 9614e79. Only the declared edits exist: the book.test.ts registry list, and the codes.test.ts group and count.
- Differential probe: readVersion from base dist and from head dist, on 13 fixtures in both fields (26 cases), gave 0 differences. Fixtures: intact, absent, flipped, copy, intact plus broken, directory, symlink, 16 MiB + 1, EACCES, 201 broken, injected collision, other full id, positions/ as a link.
- The 200 cap holds per read.
- Watch greps: readListedFile( 2, appendEntry( 2, no writer call in the new code.

## QE tests added (test/cli/cap062-qe.test.ts, 22 tests, all pass)
- References: 24 path-like, option-like (after `--`), near-miss, fullwidth and RLO forms, each giving 1 REF_MALFORMED on a, with the argument only in data.refs.
- `-x` without `--` gives FLAG_UNKNOWN.
- A malformed b gives REF_MALFORMED on b.
- 1 MiB arguments: kept in JSON data and never printed in text-mode stderr.
- Non-ASCII arguments round-trip in data and never reach stderr.
- Unknown full ids give REF_NOT_FOUND on a and on b. A full id that shares V1's id16 gives REF_NOT_FOUND.
- REF_AMBIGUOUS (injected hash): on b with 3 candidates and 2 distinct ids; on both; a full id among colliding candidates resolves; a broken candidate beside the collision gives FILE_MODIFIED only.
- Refusals in both forms: EACCES (skipIf root, the existing precedent), 16 MiB + 1, a symlink, a tampered name, an intact head that is not UTF-8 (no byte of it reaches the output), positions/ as a link, a directory in place of V2.
- Diff output: per account, A removed, C added and B changed, with a full text golden. "1" against "1.0" counts as changed.
- An empty no-argument diff gives `no changes`.
- Code-unit order with ä, É, a, z, B, Z, and byte identity of the built bin under TZ, locale and clock (text), with JSON at one clock.

## Gaps (none blocks)
- G1 LOW, needs a BA/PM wording ruling. ARGUMENT_UNEXPECTED's message echoes the third argument: `unexpected argument: SECRETZ`.
  - The ticket's Scope says "three or more are ARGUMENT_UNEXPECTED. The message is fixed text with numbers only." c3 asserts only the code.
  - This is CAP-006 behaviour shared by all commands, and the Tech Lead plan kept it on purpose (Dropped options).
- G2 LOW, for Security/NFR item 3. In the two-argument form with 201 broken candidates for each of two id16s, the result has 401 errors, not 402. b's gf-arch41 count problem (`file: positions`) is dropped by the once-per-file dedupe, because a's count problem has the same `file`. So the owner is not told that b's read stopped at 200. The cap itself holds.
- G3 LOW, informational, for Security/NFR. In text mode an account id holding ", instrument: FAKE, quantity: 999" makes the line read as other fields: `cash added: account: A, instrument: FAKE, quantity: 999, currency: EUR, amount: 1`.
  - c11 is met: the line starts with fixed text and the value escape is applied.
  - The ADR-0007 escape does not cover field separators. JSON stays exact.
- G4 info. JSON byte identity across clocks cannot be tested by design (the envelope as_of is today's date). Deviation 6 is accepted.

Repro for G1 to G3: scratchpad qe62-gaps-repro.mjs (built dist).

## NFR-15 (T7, as restated by P3)
- Shape: the fixture matches NFR-15 "Verified by" exactly.
  - Cash rows only, one-character account ids, AAA..ZZZ currencies, amount "1", every row distinct, built with the core serializer.
  - V1 has 284342 rows and V2 284341, 17 accounts each, no row in common. Each is between bound - row and the bound, at least 16000000.
  - state.yaml and config.yaml are 65536 bytes each.
- Density cross-check (scratch, 3 MiB versions, bisected minimum heap for parseVersion): cash only needs about 82.0 MiB per MiB and accounts only about 76.7 MiB per MiB, so cash is the denser of the two. The positions-only shape was not measured (the probe hit its 300 s cap); gf-arch44 already measured short position rows as less dense than cash.
- Run 1, alone: exit 0, vitest process maxRSS 1660968 KB, wall 69.4 s. Per-case lines are not printed for a passing test outside a TTY.
- Run 2, inside the full suite: H1 (no argument, --json) exit 0, maxRSS 1636 MiB, wall 27385 ms. H2 (<V1 full> <V2 id16>, text) exit 0, maxRSS 1572 MiB, wall 27099 ms. Whether another agent's run overlapped this run at its start is UNKNOWN - verify.
- The test ran only these 2 times, never alongside another heavy run of mine.
- The headroom is thin, as the engineer noted.

## Gate (Node 26.12.1, Linux, worktree)
- npm ci: 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true` with a JSON reporter: 158 files, 3086 tests, 3085 passed, 1 failed, 0 pending, 0 todo.
  - The failure: test/core/book/config-bounds.test.ts "lists 200 faults then one count problem for 5000 unknown keys" took 5852 ms against its 5 s timeout under load. It is the known load-sensitive test (Orchestrator note 8e7c7dff) and passed alone 3 of 3 times. Not a product failure.
  - cap076-qe's fd check passed in this run.
- Coverage printed: All files 98.16 statements, 94.6 branches, 100 functions, 98.74 lines (threshold 80). src/core/positions/commands.ts is fully covered. versions.ts lines 99.18 (line 402, the resolveRef TypeError guard).
- Lint (NODE_OPTIONS=--max-old-space-size=4096): 0.
- Typecheck: 0, after the QE fix commit 8660e95. The first QE commit had a type error in its own fixture.
- Build: 0. check-licences: 0. skip-integrity --skip-count 0: no findings. prettier: clean on the QE file.

## Commits (test-only, new file)
- 0ab74f3: test/cli/cap062-qe.test.ts.
- 8660e95: typecheck fix in the same file.

## Board
The ticket goes In Review -> In Security/NFR, because F3 = 2 triggered the review. The Orchestrator moves it; QE did not edit the board.
