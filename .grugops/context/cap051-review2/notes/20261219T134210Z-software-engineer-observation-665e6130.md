---
id: 20261219T134210Z-software-engineer-observation-665e6130
kind: observation
by: software-engineer
at: 2026-12-19T13:42:10.590Z
verified_by: 
confidence: high
refs:
  - CAP-051
  - 87dd693e8b060acec1cdf922d52cdc78bfe9db7f
  - 489342c0d8c20ed08136bed3b75df511d680e568
  - 7dd2d27e
  - c510817e
  - 7671cd20
supersedes: 
seal: sha256:8fd9c585e44b9fb9f4191652587034d3467a75d03ff3600c825a95c712b1e598
---

Review: pass

Commit: 87dd693e8b060acec1cdf922d52cdc78bfe9db7f

**CAP-051, code review of the QE commit** (`489342c0..87dd693e`). No finding.

**The earlier passes carry over to 87dd693e:** the code review (7dd2d27e) and Security (c510817e, which states it holds for QE commits that only add tests). The commit changes no product code, doc, config or helper.

- **Only tests added:** one commit, one new file, `test/cli/cap051-qe.test.ts`, 218 lines, 9 tests. No existing line changed, no skip.
- **Titles match assertions:** I read all 9 against `gate.ts`, `writer.ts`, `commands.ts` and the replay helper. Seven mutations in a scratch clone each failed at least one test, among them the test whose title describes the fault: only the first item of a verdict counts; the content hash ignored; `LOCK_BROKEN` lost on a run-state refusal, and on a verdict refusal; only the first path fault reported; a `run:` line on every refusal; the replay helper counting a `FAIL`.
- **No invisible character:** the file is plain ASCII, and `test/build/invisible-chars.test.ts` passes.
- **No machine-dependent value:** fixed clock and host name, temp folders, and process ids taken at run time. None is compared with a literal.

**What I ran** at this commit, in a scratch clone, cores 8 to 11: the new file, `invisible-chars` and `run-gate`, 44 of 44 passed; `heavy-files` passed; typecheck clean; eslint and prettier clean on the new file. One earlier run failed a single `invisible-chars` case because I had put its temp folder inside the clone, and that case needs one outside any git repository. With the folder moved out it passes.

**Still open, not blocking:** the `FILE_MODIFIED` row in `docs/commands.md` (7dd2d27e, finding 1).

**Not checked:** a merge with `main`, the full light suite, heavy files, the T1 gate, macOS.
