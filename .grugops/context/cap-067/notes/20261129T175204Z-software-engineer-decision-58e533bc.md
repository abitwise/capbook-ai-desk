---
id: 20261129T175204Z-software-engineer-decision-58e533bc
kind: decision
by: software-engineer
at: 2026-11-29T17:52:04.974Z
verified_by: 
confidence: high
refs:
  - CAP-067
  - CAP-015
supersedes: 
seal: sha256:5a32334afe5b550d8858d573a0e751f0f9fc88dbcee11858096d729d62a18d7b
---

Software Engineer (senior), CAP-067, subtask cap-067-dev. Build done on branch grugops/ticket-to-pr-CAP-067 from local main 58227f0. Not pushed. Plan: Tech Lead note 20261129T173903Z-tech-lead-decision-cb5ce5f3, T1 to T7, followed as written. Ticket read from grugops/bootstrap-greenfield-capdesk (criterion 1 as restated by gf-plan40: 5000 keys, 45029 bytes).

## Commits (head dce0388)
- 51f86fd test(book): the four new test files. This is the red-first commit.
- 51eb93b fix(book): read.ts and versions.ts (T1, T2).
- dce0388 test(positions): one fixture in version-size.test.ts is now written as the escape `​`. It held a raw U+200B, which test/build/invisible-chars.test.ts (CAP-058) caught in the first full run.

## Files
- src/core/book/read.ts (T1): `export const VERSION_FILE_MAX_BYTES = 16777216`. The signature is now `readBookFile(root, rel, maxBytes = VERSION_FILE_MAX_BYTES)`, and the result gains `{ ok: false; reason: "too-large" }`. The read loop reads `min(CHUNK, limit - total)` with `limit = maxBytes + 1`, and stops at EOF or when it reaches the limit. If total > maxBytes it returns too-large before any hash. Only after that does it hash the kept chunks and make the exact-size copy. lstat, open, fstat and close are unchanged.
- src/core/book/versions.ts (T2): it imports BOOK_FILE_MAX_BYTES and CHECK_ERRORS_MAX from ./config.js (config.ts is not edited, and config.ts imports nothing from versions.ts) and VERSION_FILE_MAX_BYTES from ./read.js.
  - readHeads reads with the 65536 bound. too-large gives `the heads file is larger than 65536 bytes`, with no field. After both loops, the 200 cap plus the count problem follows the shape of config.ts.
  - readVersion reads with the 16 MiB bound. It maps not-regular, too-large and unreadable explicitly, and each pushes then continues, so the R2 counting is unchanged.
- New tests:
  - test/core/book/read-bounds.test.ts (T3)
  - test/core/book/versions-bounds.test.ts (T4)
  - test/cli/heads-bounds.test.ts (T5)
  - test/core/positions/version-size.test.ts (T6)

## Criteria against tests
- C1 cap (versions-bounds.test.ts, "criterion 1" block):
  - 5000 keys, a 45029-byte file asserted: 201 problems; the first 200 are k0000..k0199; the 201st has no field and reads `has 5000 faults`.
  - 200 keys give 200 problems and no count problem. 201 keys give 201 problems, the last `has 201 faults`.
  - 1 key gives the literal 58227f0 result.
  - A 100-code-point key (36 ASCII and 64 astral characters, well formed) is cut to 64 code points then `...`.
  - Extra case: `positions: 5` plus 300 keys keeps the build order and ends `has 301 faults`.
  - Through run(): test/cli/heads-bounds.test.ts. It uses a probe registry (opensBook true, mutates false) whose handler calls readHeads, on a book made by init. Text mode gives 201 `capdesk:` lines, at most 201 `  hint:` lines and no other lines. Two runs are byte-identical (NFR-01), and the book snapshot is unchanged (NFR-10).
- C2 heads bound (versions-bounds.test.ts):
  - 65537 bytes (null heads plus a comment holding a marker) give exactly 1 problem with the exact message. The marker and the padding are absent from JSON.stringify(result), and the book is unchanged.
  - 65536 bytes give `{ ok: true, policy: null, positions: null }`.
- C3 version bound (versions-bounds.test.ts):
  - A 16777217-byte `0001-<id16>.yaml` gives exactly 1 FILE_MODIFIED with `the stored version is larger than 16777216 bytes`, and not "does not match". The book is unchanged.
  - A 16777216-byte candidate named from its own SHA-256 reads ok with those bytes.
  - An intact candidate (V1 via storeVersion) beside an oversized one with the same id16 still gives the oversized one's FILE_MODIFIED (R2).
  - The fixtures are built at test time, under a 60 s per-test timeout. In the suite they run in well under a second each.
- readBookFile bound (read-bounds.test.ts):
  - Exactly N bytes read ok with bytes and sha256, for N = 1000 and N = 65546 (across the chunk edge).
  - N+1 and 10N+3 are exactly `{ ok: false, reason: "too-large" }`, with no bytes or sha256 key.
  - Bound 0 accepts an empty file and refuses 1 byte.
  - VERSION_FILE_MAX_BYTES is 16777216.
  - A 16777217-byte file read with no third argument (the real default) is too-large.
  - These assertions compare a size-only view of the result, so a failure never diffs megabytes. That matters: on 58227f0 a direct toEqual on a 16 MiB result crashed the worker with OOM.
- C4 (version-size.test.ts): MEASURED AND OVER THE LIMIT. The limit is one constant at the top of the file, `VERSION_SIZE_LIMIT = 4194304`. The assert test is `it.fails` (see below).
- C5: versions-bounds.test.ts "criterion 5" checks an init book (null heads) and V1/V2 from the helper (the same ids, files and bytes for the head and the parent). Every CAP-015 test passes unedited (full suite below).

## Criterion 4 measurement (the real buildScoped(null, null, change) plus serializeVersion)
The rows are position rows only, built with the shortest unique base-36 instruments, "1" figures and USD. Their generic CSV (`account,type,instrument,quantity,cost_basis,currency` header plus rows, LF) totals at most 1048576 bytes. Every account is well formed (no unpaired surrogate) and has no NUL. Version sizes:
- 1-char ASCII account "A": 45645 rows, CSV 1048556 bytes, **4882985 bytes**
- 1-char C0 account U+0001: 45645 rows, CSV 1048556 bytes, **5019926 bytes (worst)**
- 1-char C1 account U+0080 (escape set): 43743 rows, 4898196 bytes
- 1-char tag account U+E0001 (escape set): 40379 rows, 4682952 bytes
- 50-char C0 account: 14581 rows, 4461154 bytes
- 50-char C1 account: 8605 rows, 3493198 bytes
- 50-char U+200B account: 6103 rows, 2477386 bytes

The worst case is 5019926 bytes: 1.197 times 4194304, and a ratio of 4.79 to the CSV. This matches the Tech Lead's estimates (4,882,983 and 5,019,924, within 2 bytes). The per-row YAML overhead drives the size, not the escapes. A long escape-heavy account gives fewer rows and a smaller version.

**The criterion 4 assert fails as written.** I did not loosen it. The test "records every shape's size; the worst is at most the limit" is marked `it.fails`, and a comment there says why. Everything else is green. Once the Architect's gf-arch39 ruling sets the limit, the Orchestrator changes VERSION_SIZE_LIMIT and drops `.fails`. If the new limit holds, `it.fails` turns red, so the marker cannot linger. The single-account worst case (5.0 MB) is under the 16 MiB read bound. The Tech Lead's carry-forward concern (several such accounts in one position version giving more than 16 MiB) is not measured here and stays with the Architect.

The policy half is not written: CAP-010 is not merged. No skip and no policy case were added.

## Red-first evidence (new tests run against unchanged src at 58227f0)
- versions-bounds.test.ts plus heads-bounds.test.ts: 7 failed, 7 passed. The failures:
  - C1 5000 keys ("length of 201 but got 5000");
  - C1 201 keys (no count problem);
  - the build order (301 instead of 201);
  - C2 65537 (ok true instead of the refusal);
  - C3 oversized ("does not match" message);
  - C3 R2 (the same);
  - the CLI probe ("201 but got 5000").
  The ones that passed are the cases that must hold on both sides: 200 keys, 1 key, the 100-code-point cut, 65536 bytes, the exact 16 MiB read, and C5.
- read-bounds.test.ts: 7 failed, 2 passed. The failures are the too-large cases at both N, the bound-0 case, `VERSION_FILE_MAX_BYTES` (undefined), and the default 16777217. The exact-N reads passed. The first run used a direct toEqual and crashed with OOM on the 16 MiB diff, so I rewrote the asserts as described above and re-ran: red as listed.
- version-size.test.ts: the assert failed on base with `expected 5019926 to be less than or equal to 4194304`. That is the measurement, and it is unchanged by the fix.

## Integrity (T7)
- `git diff --diff-filter=MDRT --name-only 58227f0..HEAD -- test` is empty. Test files were only added.
- `git diff --name-only 58227f0..HEAD -- src` lists exactly src/core/book/read.ts and src/core/book/versions.ts.
- Skip count: 0 before and after. The branch JSON has numPendingTests 0 and numTodoTests 0. The skip markers at 58227f0 and at HEAD are the same five `it.skipIf(isRoot)`, which do not skip as non-root. `skip-integrity.js .grugops/test-skips.md --skip-count 0` exits 0 ("No findings").
- `it.fails`: there is one, the criterion 4 assert, reported above. vitest counts it as "1 expected fail", not as a skip.

## Gate (worktree, Node 26.12.1, all exit 0)
- npm ci 0
- npm run lint 0 (plain `eslint .`; this worktree holds no nested worktrees)
- npm run typecheck 0
- npm run build 0
- `npx vitest run --coverage`: 0. 92 files, 2085 tests: 2084 passed and 1 expected fail. Coverage over all files: statements 97.57, branches 93.84, functions 100, lines 98.28.
- node scripts/check-licences.mjs 0
- prettier --check on the 6 changed files 0
- skip-integrity 0

The first full run had 1 failure: the raw U+200B that CAP-058's guard caught. It was fixed in dce0388. The final full run was the one after that fix. No timeouts occurred.

## Deviations
- The first two commits are split as tests first, then the fix, so that the red-first state sits in the history.
- The extra C1 build-order case and the bound-0 case in T3 are additions to the plan's list.
- Nothing else deviates from T1 to T7.

## Not checked
- Criterion 4 covers only the single-account, position-only shapes listed above. A version mixing cash rows, or carrying other accounts forward, can be larger; that was not measured.
- That at most the bound plus 1 bytes are held is a review item, as the ticket states. No test reads a device.
