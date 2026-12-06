---
id: 20261201T212748Z-software-engineer-decision-01530a10
kind: decision
by: software-engineer
at: 2026-12-01T21:27:48.189Z
verified_by: 
confidence: high
refs:
  - CAP-122
  - CAP-017
supersedes: 
seal: sha256:8e08d1cb7bf7a1dde49576b05283be4fa91b34e79256346e312cc803d045a2c9
---

CAP-122 built by SE mid cap-122-dev, as the Tech Lead plan "G" set (note d56b6a9f). Branch `grugops/ticket-to-pr-CAP-122`, base df8f6f1 (local main at claim).

Commits (oldest first):
- b15bd70 test(core): red tests, import-origin and shell vectors
- 7287155 feat(core): the check and the quoting function
- 7727844 test(core): narrow the store result type and check the parent (the first typecheck of the test files failed on `.file` of a failed StoreResult; test-only fix)

Files (4, as planned): src/core/positions/version.ts (G1), src/core/model/shell.ts (new, `quoteArg` and `joinCommand`, G2), test/core/positions/import-origin.test.ts (new), test/core/model/shell.test.ts (new).

G1: in `buildScoped`, right after the row-account check, a `TypeError("buildScoped: the import origin names another account")` when `origin.kind === "import"` and `origin.account !== change.account`. It runs before the as-of check, `unchanged` and any version, so no mismatched origin reaches a result. A `manual` origin is untouched. No existing assertion changed (none of the existing import-origin sites passes a mismatch, as the Tech Lead found).

G2: `quoteArg` writes an argument bare only when it matches `^[A-Za-z0-9_./:@%+,-]+$`; any other argument, and the empty one, is wrapped in single quotes with each `'` written `'\''`. `joinCommand` quotes each argument and joins with one space.

Red: 5 failed + 3 passed in import-origin.test.ts (the 3 are the manual-origin and matching-origin cases that must hold either way), and shell.test.ts failed to load (module absent). Green: 8/8 in import-origin.test.ts and all of shell.test.ts; test/core/positions plus shell.test.ts 26 files, 370 tests passed.

Vectors (criterion 2, exact): `ETF-WORLD` -> `ETF-WORLD`; `A 1` -> `'A 1'`; `a'b` -> `'a'\''b'`; `$(id)` -> `'$(id)'`; `~x` -> `'~x'`; `é` (built as U+00E9) -> `'é'`; empty -> `''`; `isin:IE00B4L5Y983=ETF-WORLD` -> `'isin:IE00B4L5Y983=ETF-WORLD'`. Extra: the full bare set stays bare; `=`, `~` and shell metacharacters always quote; a lone `'` and `''`; join of `capdesk positions import 'A 1' ''`.

Criterion 1 test (core, store-guard pattern): books with accounts A and B (marker ids), a change for A with an import origin for B throws the exact TypeError; message, stack, JSON and own properties hold neither marker, the file hash, the source or the book root; the snapshot is byte-identical, no `.capdesk/lock`, positions listing unchanged; the next store for A gets 0003 with the old head as parent. `buildScoped` direct: later as-of, null head, a would-be `unchanged` change, and as-of before head all throw the same TypeError.

Gate at the final head (CAP-099 form, kill bound 1500 s, shared suite lock held for the full runs): npm ci 0, eslint 0, typecheck 0, build 0, check-licences 0; vitest exit 0, 8380/8380 tests, 298 files, pending 0, todo 0, N = 0; skip-integrity exit 0; `npm test` alone exit 0 (298 files, 8380/8380).

Not checked: Node 24.11 and macOS (Node 26 on Linux only). The one `buildScoped` caller today is `storeScopedVersion`; CAP-017 is the first that passes an import origin and its CLI path (criterion 26) is not tested here.
