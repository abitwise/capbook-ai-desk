---
id: 20261129T232013Z-software-engineer-decision-84a410d2
kind: decision
by: software-engineer
at: 2026-11-29T23:20:13.725Z
verified_by: 
confidence: high
refs:
  - CAP-062
supersedes: 
seal: sha256:5941861952b9e028085a34e3d8468ef197fcb9ef1fe4c2f69b86d18a76aba788
---

CAP-062 integration round (cap-062-dev2): merged local main 9614e79 (batch 12, CAP-008 doctor) into grugops/ticket-to-pr-CAP-062 with a merge commit. Head 5dd92e1 (parents 3ed6a6a, 9614e79). Not pushed.

Conflict resolutions (also in the merge commit message):
- src/cli/commands.ts: kept both specs. DEFAULT_COMMANDS = [initCommand, doctorCommand, positionsDiffCommand] (init first, doctor merged first on main, then positions diff; this is also alphabetical after init).
- test/cli/book.test.ts: the registry list is init, doctor, positions diff.
- test/core/codes.test.ts: kept the CAP008 and CAP062 groups and both length checks; total 56 (55 + REF_AMBIGUOUS).
- Auto-merged and checked: docs/commands.md code table has 56 rows in code-unit order (LC_ALL=C sort -c passes); codes.ts; main.ts; prettier clean.
- read.ts (CAP-008 refactor: per-entry errno, openRegular, walkBook, hashBookFile) merged cleanly. versions.ts (readHeads, readVersion, resolveRef) still uses readBookFile, readListedFile, listDir and VERSION_FILE_MAX_BYTES, all with unchanged signatures. One behaviour change comes in from main: a non-ENOENT lstat failure in locate is now "unreadable" with an errno, not "missing". versions.ts already maps "unreadable" to FILE_MODIFIED "cannot be read (<errno>)". The readVersion tests are unedited since 876970c and pass.

Gate on the merged tree 5dd92e1 (Node, Linux, clean npm ci): npm ci 0; npm run lint 0 (NODE_OPTIONS=--max-old-space-size=4096); typecheck 0; build 0; vitest run --coverage: 157 files, 3064 tests, 3064 passed, 0 failed, 0 skipped, 0 todo; coverage printed: All files 98.16 stmts / 94.6 branch / 100 funcs / 98.74 lines; full-suite wall 2:16.42, maxRSS 1685800 KB; check-licences ok; prettier --check on the 15 files changed against 9614e79 plus read.ts: clean; skip-integrity --skip-count 0: No findings.

T7 (NFR-15, test/cli/positions-diff-heap.test.ts, child heap 1536 MiB, v1 284342 rows, v2 284341 rows):
- Run alone: H1 maxRSS 1601 MiB, wall 21733 ms; H2 maxRSS 1571 MiB, wall 26733 ms; vitest 68.94 s; process maxRSS 1669276 KB. An earlier run alone also passed (69.19 s, 1663496 KB).
- In the full suite: H1 maxRSS 1570 MiB, wall 47106 ms; H2 maxRSS 1593 MiB, wall 31183 ms. Passed.

Watch: local main moved during this round to d9339e0 (batch 13, CAP-078 ledger). This branch does not contain it yet; the next integration round must merge it.
