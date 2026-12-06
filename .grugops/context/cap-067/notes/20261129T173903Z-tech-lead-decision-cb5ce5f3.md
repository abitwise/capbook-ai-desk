---
id: 20261129T173903Z-tech-lead-decision-cb5ce5f3
kind: decision
by: tech-lead
at: 2026-11-29T17:39:03.821Z
verified_by: 
confidence: high
refs:
  - CAP-067
  - CAP-015
supersedes: 
seal: sha256:302cbc12455b33fd8cee14ade65ba867c73441672a277450924b819677eb23ee
---

Tech Lead plan, CAP-067 (subtask cap-067-tl; Workflow 04 step 2). The plan note; it carries no Move: line.

Result: dispatchable, no split, Size S holds. Level SENIOR, adapter `grugops-software-engineer-senior`. Sum 8 (F1 2, F2 1, F3 2, F4 0, F5 2, F6 1). Mapping rule 6 (8-12) gives senior; rule 7 (F3 = 2) agrees. Two pre-dispatch items, B1 for BA/PM and B2 for the Architect (below). B1 is a fixture restatement. B2 can run alongside the build, but the merge waits for it.

Sources read: CAP-067.md; ADR-0006 gf-arch22 item 4 "(gf-arch32) Output and read bounds" and its UNKNOWN sub-bullet; ADR-0004 gf-arch24 item 2 (gf-arch32, gf-arch35); cap-015 Security note 20261129T113332Z-security-nfr-decision-de1895b0 (N4, probe P5); main 58227f0 (`git show main:`): src/core/book/read.ts, versions.ts, config.ts, input-file.ts, src/core/positions/version.ts, store.ts, src/core/model/yaml.ts, escape.ts, test/core/book/read.test.ts, versions.test.ts, test/helpers/versions.ts; branches 82c1d2b (CAP-070), 105f7f0 (CAP-012), b12c8e9 (CAP-072), 923115c (CAP-063). Context cap-067 was empty before this note.

## Pre-dispatch items (the Orchestrator routes them; the TL cannot edit the ticket)
- B1 (BA/PM, acceptance clarification, not fundamental). Criterion 1's fixture conflicts with criterion 2. 20000 extra keys `k00000`..`k19999` take at least 140000 bytes even in flow form (`k00000,` = 7 bytes each), and about 260 KB in block form, which is Security's P5 shape. That is over the 65536-byte bound. Once criterion 2 is built, readHeads returns the single "the heads file is larger than 65536 bytes" problem, not 201. At most about 7278 block-form `kNNNN: 1` keys fit. Proposal: 5000 extra keys `k0000`..`k4999` in block form, about 45 KB. Then 201 problems, the first 200 are for `k0000`..`k0199`, and the 201st reads `the heads file has 5000 faults; only the first 200 are listed`. The test is still red before the fix (5000 problems). The 200, 201, 1 and 100-code-point cases already fit and stay as written.
- B2 (Architect, per ADR-0006 gf-arch32: "If either comes above 4 MiB, the bound is raised by an amendment here before the build merges"). TL estimate for criterion 4. I emulated stringifyBook (the same yaml options from node_modules and the same escape set) on a version from one scoped 1 MiB generic CSV:
  - 1-char ASCII account, 45645 rows `A,position,<base36 id>,1,1,USD`: 4,882,983 bytes (ratio 4.66);
  - a C0 account character: 5,019,924 bytes;
  - accounts of 50 escape-set characters: only 2.4x to 3.3x, because the rows are fewer.
  The YAML overhead per row (about 107 bytes against 23 CSV bytes) drives the size, not the escapes. So criterion 4 fails as written: above 4194304 bytes. The carry-forward makes it worse: four such accounts in one position version come to about 19.5 MB, over 16 MiB, so the core could write a head that it then refuses. The engineer's criterion 4 test is the measurement of record. Recommendation: the Orchestrator routes the Architect now, in parallel with the build. If the bound constant changes, the criterion 3 sizes and message change with it. The code builds the message from the constant, so only the constant's value and the test sizes move.

## Scope (where the change reaches)
- Callers. `readBookFile` has 2 non-test callers, both in src/core/book/versions.ts: readHeads and readVersion. `readHeads` and `readVersion` have one non-test caller, src/core/positions/store.ts (storeScopedVersion), which no CLI command reaches yet. `ReadBookFileResult` is consumed only in versions.ts. src/index.ts exports nothing. There are no new error codes (FILE_MODIFIED exists), so codes.ts and docs/commands.md stay unchanged.
- Constants. `BOOK_FILE_MAX_BYTES` (65536) and `CHECK_ERRORS_MAX` (200) exist on main in src/core/book/config.ts (CAP-066 merged first). CAP-067 reuses them by import and does not edit config.ts. The new constant is `VERSION_FILE_MAX_BYTES = 16777216`.
- Tests. Existing test files stay byte-unchanged: read.test.ts calls `readBookFile(root, rel)` with 2 args, and tsconfig typechecks test/**. That is why the bound is an optional third parameter with a bounded default (T1).
- Dropped:
  - moving loadConfig onto readBookFile (an unrelated refactor; a separate read path that CAP-070 hardens);
  - a write-side size check in storeScopedVersion (the Architect's call under B2);
  - bounding the ledger or doctor's streaming hash (gf-arch32: not bounded);
  - any change to the YAML alias bound;
  - a cap on readVersion's per-candidate FILE_MODIFIED count. Hostile `positions/` files that share one id16 each give one problem. gf-arch32 does not rule on it. It is flagged for Security/NFR as a residual, not built here;
  - any change to the open flags (see CAP-070 below).
- Never-cut floor:
  - the bound is checked before any decode, hash or parse, and at most bound+1 bytes are read or held;
  - no byte of an oversized file reaches a problem (fixed ASCII messages only);
  - the descriptor is closed on every path;
  - a refused read changes nothing in the book (NFR-10);
  - output stays deterministic (NFR-01);
  - the R2 order: not-intact before FILE_MISSING, and before a match.

## CAP-070's open (O_NOFOLLOW|O_NONBLOCK + fstat)
readBookFile already uses this open on main. read.ts opens with `O_RDONLY | O_NONBLOCK | O_NOFOLLOW`, maps ELOOP to not-regular, and calls fstat with `isFile()` (ADR-0004 gf-arch24 item 2, CAP-015 T1). CAP-070 brings loadConfig up to the same open. readBookFile takes nothing from it, so there is no open change in CAP-067 or in CAP-008. CAP-008 adds its walk to read.ts and inherits the open. The accepted residual (a parent swapped between the listing and the open) is unchanged.

## Dev tasks
T1. src/core/book/read.ts.
- Add `export const VERSION_FILE_MAX_BYTES = 16777216;` with the comment: a stored version's bound (ADR-0006 gf-arch32), the largest book read bound, and readBookFile's default.
- Signature: `readBookFile(root, rel, maxBytes: number = VERSION_FILE_MAX_BYTES)`. Both production callers pass the bound explicitly (ADR: "the caller names the bound"). The default exists so no read is ever unbounded and the CAP-015 tests stay unedited.
- `ReadBookFileResult` gains `{ ok: false; reason: "too-large" }`.
- The read loop reads `min(CHUNK, limit - total)` with `limit = maxBytes + 1` and stops at EOF or at `total === limit`. If total > maxBytes, it returns too-large and has hashed nothing. Otherwise it hashes the chunks, then makes the exact-size copy (as now).
- The lstat/open/fstat/close code is unchanged.
- Considered and rejected: a required parameter, because it forces an edit to read.test.ts and criterion 5 says the CAP-015 tests stay unedited. The engineer may deviate and must record why.

T2. src/core/book/versions.ts. Import `BOOK_FILE_MAX_BYTES` and `CHECK_ERRORS_MAX` from `./config.js` (a relative src/core import: no cycle, since config.ts imports nothing from versions.ts) and `VERSION_FILE_MAX_BYTES` from `./read.js`.
- readHeads:
  - Call `readBookFile(root, STATE_YAML, BOOK_FILE_MAX_BYTES)`.
  - Map `too-large` to `fail(\`the heads file is larger than ${BOOK_FILE_MAX_BYTES} bytes\`)`: no field, the FILE_MODIFIED hint.
  - After the two loops: `const total = errors.length; if (total > CHECK_ERRORS_MAX) { errors.length = CHECK_ERRORS_MAX; errors.push(fileModified(STATE_YAML, \`the heads file has ${total} faults; only the first ${CHECK_ERRORS_MAX} are listed\`)); }`. This is the config.ts shape. The build order is unchanged: head keys first, then the extra keys in Object.keys order.
  - The 64-code-point cut is unchanged.
- readVersion:
  - Call `readBookFile(root, file, VERSION_FILE_MAX_BYTES)`.
  - Map the three refusals explicitly: not-regular gives "the stored version is not a regular file"; too-large gives `fileModified(file, \`the stored version is larger than ${VERSION_FILE_MAX_BYTES} bytes\`)`; unreadable gives the errno message. Each pushes and continues, so the R2 counting is unchanged. `missing` still means continue.

T3. New test/core/book/read-bounds.test.ts. Precedent: read.test.ts.
- G a regular file of exactly N bytes, W readBookFile(root, rel, N), T ok with the exact bytes and the sha256 of those bytes.
- G N+1 bytes, W the same call, T exactly `{ ok: false, reason: "too-large" }`: no bytes and no sha256 key.
- G 10*N+3 bytes, W the same call, T too-large.
- Use a small N (e.g. 1000). Add one case across a chunk edge, N = 65536 + 10, to cover the multi-chunk path.
- G VERSION_FILE_MAX_BYTES, T it is 16777216.
- G a file of 16777217 bytes, W readBookFile(root, rel) with no third argument, T too-large. This is the one case through the real default constant.

T4. New test/core/book/versions-bounds.test.ts (criteria 1 to 3, core). It uses the test/helpers/versions.ts helpers unchanged and writes fixtures into a temp book at test time.
- C1 cap:
  - G `policy: null`, `positions: null` and the B1 key count, W readHeads, T: 201 problems, all FILE_MODIFIED with file .capdesk/state.yaml; problems 1 to 200 equal the extra-key problems for the first 200 keys in order; the 201st has no field, the FILE_MODIFIED hint and the exact count message.
  - G 200 keys, T 200 problems and no count problem.
  - G 201 keys, T 201 problems; the last is `the heads file has 201 faults; only the first 200 are listed`.
  - G 1 key, T toEqual the literal pre-change result: one FILE_MODIFIED, the field is the key, the main 58227f0 message.
  - G a 100-code-point key, T the field is its first 64 code points then `...`, with the cut message.
  - Extra case: G `positions: 5` plus 300 extra keys, T problem 1 is the head problem, then 199 extra-key problems, then `has 301 faults`. That is the build order.
- C2 heads bound:
  - G state.yaml of 65537 bytes (null heads padded with a YAML comment holding a marker string), W readHeads, T exactly 1 problem: FILE_MODIFIED, file .capdesk/state.yaml, no field, the hint, message `the heads file is larger than 65536 bytes`; JSON.stringify(result) does not contain the marker.
  - G the same padded to exactly 65536 bytes, T `{ ok: true, policy: null, positions: null }`.
- C3 version bound:
  - G state.yaml whose positions head id16 names `positions/0001-<id16>.yaml` of 16777217 bytes, W readVersion(root, "positions", headId, "positions"), T exactly 1 FILE_MODIFIED naming that path with `the stored version is larger than 16777216 bytes`, and the message is not "does not match the id in its name".
  - G a 16777216-byte candidate named from its own SHA-256, with that id in state.yaml, T ok with those bytes and that file.
  - G a second, intact candidate with the same id16 beside the oversized one, T the result still holds the oversized one's FILE_MODIFIED (R2).
  - Build the 16 MiB buffers once per test and write them at test time. Never commit them, and never use a device.
- C5 part:
  - G a book from `init`, T readHeads is ok with null heads.
  - G V1/V2 from the helper, T readHeads and readVersion give the same ids and the stored bytes, the same as at 58227f0.
  - Fixtures use only well-formed strings: no lone surrogates, because CAP-072 makes parseBook refuse them.

T5. New test/cli/heads-bounds.test.ts (criterion 1 through run()). Precedent: test/cli/config-bounds.test.ts (CAP-066). It uses a probe registry (`opensBook: true`, `mutates: false`) whose handler calls readHeads, on a book made by init.
- G state.yaml with the B1 fixture, W run() twice in text mode, T: stderr holds at most 201 problem lines plus their hint lines; the two runs give byte-identical stdout, stderr and exit code (NFR-01); a book snapshot is byte-identical before and after (NFR-10).

T6. New test/core/positions/version-size.test.ts (criterion 4).
- G a synthetic scoped change for one account whose rows, written as the generic CSV (header plus rows), total at most 1048576 bytes and are built to maximize output, W buildScoped(null, null, change) then serializeVersion, T record the byte size (in the test title or an annotation, and in the engineer's note), then `expect(size).toBeLessThanOrEqual(4194304)`.
- Per B2, this assert is expected to fail at 4194304. The engineer cross-checks two shapes: the short-row shape (1-char account, minimal rows) and an escape-heavy account.
- No lone surrogates: the CSV input is fatal-UTF-8, and after CAP-072 such a version would not read back.
- The policy half is skipped: CAP-010 is not merged. Do not add a skip. Write no policy case, and say so in the engineer's note.
- If the assert fails, the engineer stops per the ticket and records it. The Orchestrator holds the merge until the Architect's B2 amendment, then the constant and the threshold follow that amendment.

T7. Test integrity and the full gate (criterion 5).
- `git diff --diff-filter=MDRT --name-only main...HEAD -- test` is empty: test files are only added. `git diff --name-only main...HEAD -- src` lists exactly src/core/book/read.ts and src/core/book/versions.ts.
- Every CAP-015 test passes unedited, including read.test.ts, versions.test.ts, cap015-qe.test.ts, version.test.ts and test/helpers/versions.ts.
- Skip count: capture N on main before branching with `npx vitest run --reporter=json --outputFile=<f>` (numPendingTests + numTodoTests), then the same on the branch. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>` exits 0, with N unchanged.
- Full gate, each exit 0:
  - `npm ci`;
  - `npm run lint` (or `npx eslint . --ignore-pattern '.claude/'` in a checkout with worktrees);
  - `npm run typecheck`;
  - `npm test` (coverage threshold held);
  - `npm run build`;
  - `node scripts/check-licences.mjs`.
- Red first: the T4 C1/C2/C3 cases and the T3 too-large cases fail on main 58227f0 before T1 and T2.

## Scores
- F1 = 2. 6 files: read.ts and versions.ts (modified), plus 4 new test files (T3 to T6).
- F2 = 1. Exact files, changes and G/W/T are named. One fixture (B1) needs BA/PM to restate it, and criterion 4's outcome waits on the Architect (B2). The approach is designed by gf-arch32: no F2 = 2.
- F3 = 2. Tags: security (V5.2.1; an untrusted book file from a remote pull; output and memory bound) and test integrity (CAP-015 tests unedited; skip count).
- F4 = 0. Same shape as existing code: the bounded read of src/core/book/input-file.ts and config.ts loadConfig, and the cap with a count problem of config.ts checkConfig.
- F5 = 2. Cross-layer: core unit tests plus a CLI run() probe registry, with large fixtures built at test time (16 MiB).
- F6 = 1. readBookFile gains an optional parameter and a result variant: 2 non-test callers (versions.ts). readHeads and readVersion signatures are unchanged (1 caller, store.ts).
- Sum 8: rule 6 gives senior; rule 7 agrees. No XL and no split.

## Merge order against branches waiting or in flight
Checked with `git diff --stat main...<sha>` and `git merge-tree --write-tree` (each branch onto main, and pairwise: all clean, exit 0).
- CAP-070 82c1d2b (base 28face5): config.ts plus 2 new tests. No shared file with CAP-067. CAP-067 imports BOOK_FILE_MAX_BYTES and CHECK_ERRORS_MAX, which CAP-070 does not touch. Order-independent.
- CAP-012 105f7f0 (base 58227f0): config.ts (the approval_mode hunk only), ledger.ts, writer.ts, approval.ts, cli, codes and tests. No shared file. The constants are untouched. Order-independent.
- CAP-072 b12c8e9 (base 58227f0): yaml.ts, ledger.ts and version.test.ts. No shared file, but there is a semantic link: parseBook will refuse an unpaired-surrogate scalar, so readHeads and readVersion change for such files. CAP-067's fixtures must stay well-formed (T4, T6). Order-independent.
- CAP-063 923115c (base 28face5): eslint.config.js and test/build and test/lint. No shared file. CAP-067 adds no new import specifier outside the allow-lists: read.ts keeps node:crypto, node:fs and node:path, and versions.ts adds only the relative `./config.js` (src/core). It adds no banned global: Buffer and TextDecoder are not on the list. Order-independent. The src-layout scan covers the new code once both are on main.
- Conclusion: no shared file and no textual conflict. CAP-067 can merge in any order with these four. It must be on main before CAP-010, CAP-017, CAP-020 or CAP-062 is pulled (the hard prerequisite). If any of the four merges first, rebase onto the current local main and re-run T7 before QE.
- Branch: grugops/ticket-to-pr-CAP-067 from local main 58227f0 (not pushed).

## Security/NFR
Required. CAP-067 closes the owner-accepted CAP-015 risk N4 (V5.2.1) on an untrusted book file. Review items:
- at most bound+1 bytes are read or held;
- nothing is hashed, decoded or parsed past the bound;
- the descriptor is closed;
- no file bytes appear in a problem;
- the count problem;
- N4 is closed;
- the deadline-trigger reading for CAP-010 is confirmed;
- the residual is recorded: readVersion's per-candidate problems are uncapped, and gf-arch32 is silent on it.

## Proposed `## Tech Lead plan` section for the ticket (the Orchestrator writes it)
Level senior, adapter `grugops-software-engineer-senior`, sum 8 (F1 2, F2 1, F3 2, F4 0, F5 2, F6 1), note <this note id>.
- Scope: read.ts (optional bound, too-large) and versions.ts (heads cap and bound, version bound), plus 4 new test files.
- Dropped: loadConfig refactor, write-side size check, ledger and doctor bound, alias bound, readVersion count cap, open-flag change.
- Floor: bound before decode, hash and parse; bound+1 max; no file bytes in problems; fd closed; NFR-10; NFR-01; R2.
- Before dispatch: B1 (BA/PM restates the criterion 1 key count). Before merge: B2 (the Architect, about the 4 MiB check).
- Security/NFR: required.
