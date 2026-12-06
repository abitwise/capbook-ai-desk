---
id: 20261201T072503Z-tech-lead-decision-96888fea
kind: decision
by: tech-lead
at: 2026-12-01T07:25:03.800Z
verified_by: 
confidence: high
refs:
  - CAP-115
supersedes: 
seal: sha256:1e032f3655178651b30599da48b7d72eeb4590e1c6e4f4567eeaf98741e454e6
---

# cap-tl-batch3: CAP-115 Tech Lead plan (class B2: openRegular checks the entry again with lstat on errno UNKNOWN)

The plan rests on gf-arch78 note 20261201T070647Z-architect-design-decision-45b3360a, section 1, and on the "(gf-arch78)" lines of ADR-0004 and ADR-0002. ADR-0004 was read, not edited. QE note 13e36fb9 (class B2) is cited, not restated. No suite or probe was run.

## Inputs (read-only, local main b5d2064)
- **`src/core/book/read.ts`.**
  - `errnoOf` is at lines 67 to 72; any code that is not an ASCII errno gives `UNKNOWN`.
  - `openRegular` is at line 203. Its catch runs from line 211: ENOENT gives missing; ELOOP, ENXIO and EOPNOTSUPP give not-regular, with the comment at 213 and 214; anything else gives unreadable with its errno.
  - `lstatSync` is already imported (line 16).
  - The callers of `openRegular` are `readPath` (line 234, used by `readBookFile` at line 163 and `readListedFile` at line 181) and `hashBookFile` (line 282).
  - The `hashBookFile` doc at line 275 names ENXIO and EOPNOTSUPP but not macOS. It stays.
- **`src/core/book/config.ts` lines 156 to 162.** The `readFault` check on `read.errno` ENXIO and EOPNOTSUPP is dead. It is flagged, not removed.
- **The seam precedents.**
  - `test/core/book/config-read.test.ts` lines 1 to 60: a hoisted state, and `vi.mock("node:fs")` with `{ ...wrapped, default: wrapped }`;
  - `test/core/book/read-walk.test.ts` lines 18 to 75;
  - the socket helpers `socketAt` at `cap067-version-cap-qe.test.ts:154` and `read-walk.test.ts:133`.
- **Existing tests that throw at the open with an unknown or malformed code, all against a regular file.** Each keeps its result under the new branch, because the second `lstat` sees a regular file:
  - `config-read.test.ts:128`;
  - `read-walk.test.ts:253`;
  - the `read-walk.test.ts:240` loop.
- **No existing test counts the `lstat` calls made after a failed open.** The other open-fault seams all throw named codes and so never take the branch: `cap080-qe` ERRNOS (EACCES, EIO, ELOOP, ENXIO, EOPNOTSUPP), `doctor-seam` EIO, and `read-walk` ENXIO and EOPNOTSUPP. So R-115-2 is not expected; the gate confirms it.
- **No in-flight ticket touches `read.ts`, `config.ts` or the new test file.**
  - CAP-103 touches `src/core/model/yaml.ts`, `test/core/model`, `test/build/heavy-files*` and `vitest.config.ts`.
  - CAP-113 touches `vitest.config.ts`.
  - CAP-114 touches three test files, ci.yml and workflow.test.ts.

## Scores (complexity rubric)
- F1 = 0. Two files: `src/core/book/read.ts` and one new test file.
- F2 = 0. The branch, its order, its results and the 29 test cases are named (criteria 1 to 5). gf-arch78 settled the design.
- F3 = 2. Security: NFR-14 and the book-file opener (ADR-0004 gf-arch24 item 2), with race semantics.
- F4 = 1. A new mix of known repo patterns: the fs seam of `config-read.test.ts` and `read-walk.test.ts`, plus a swap at the open as in `config-race-qe.test.ts` and `cap067-version-cap-qe.test.ts`, plus a count of the `lstat` calls made after the open.
- F5 = 1. New tests in one layer, `test/core/book`. `loadConfig` is in core/book too.
- F6 = 0. One private function changes, with no signature change. Its callers are `readPath` and `hashBookFile`. The public readers `readBookFile`, `readListedFile`, `hashBookFile` and `loadConfig` change only on an `UNKNOWN` open errno.

**Sum 4. Level: mid. Adapter: `grugops-software-engineer-mid`.** Mapping rules 5 and 7 fired.

## Dev tasks
### T1, commit 1: a new test file, red first
The file is `test/core/book/read-open-unknown.test.ts`; the name is a suggestion, and the engineer records the real one. No shared helper is edited.

**The seam.** It lives in this file only.
- **The hoisted state:**
  - the watched path;
  - the swap kind: `socket`, `dir`, `symlink`, `file` or `gone`;
  - the open code, `"UNKNOWN"` by default;
  - an optional code that the `lstat` after the open throws;
  - counters: `lstat` calls on the path after the open, `read` calls on descriptors of the path, and open descriptors.
- **`openSync` on the watched path:**
  - it first runs the swap with the real fs functions;
  - then it throws `Object.assign(new Error("forged"), { code, errno: -102 })`.
- **The swap, kind by kind.** It has to run synchronously inside the open, because `locate`'s first `lstat` must see a regular file.
  - socket: a server listens at a short sibling path (for example `<tempDir>/s`), set up asynchronously before the call; the swap then removes the file and renames that socket onto the watched path. Close the server in `afterEach`. Keep the bind path under 104 bytes, the macOS `sun_path` limit; the file runs on the macOS legs too;
  - dir: remove the file and make a directory;
  - symlink: remove the file and make a symbolic link to a regular file in the book;
  - file: nothing;
  - gone: remove the file.
- **`lstatSync` on the watched path:** it counts the calls made after the open, and it throws the configured code on the first of them.
- **`readSync`, `closeSync` and `fstatSync`:** they track the descriptors of the path, as in config-read.test.ts.
- **The fallback.** If renaming a socket fails on the host, the engineer may create the socket at the watched path instead. The seam's pre-open `lstat` then reports a regular file. The note records the choice.

**The cases: 29.**
- **Criterion 2: 9 cases, red at the base.** `readBookFile`, `readListedFile` and `hashBookFile`, each with a socket, a directory and a symlink at the open.
  - Each returns exactly `{ ok: false, reason: "not-regular" }`.
  - 0 reads, 0 open descriptors, and exactly 1 `lstat` on the path after the open.
  - For `readListedFile`, pass the parent directory and the basename.
- **Criterion 3: 9 cases, green at the base.** The same three readers, each with:
  - a regular file;
  - a socket whose post-open `lstat` throws EACCES;
  - the entry gone, where the post-open `lstat` throws ENOENT.

  Each returns exactly `{ ok: false, reason: "unreadable", errno: "UNKNOWN" }`, with 0 reads.
  - **Do not assert the post-open `lstat` count here.** The base never makes that call, and criterion 1 needs these cases green at the base.
  - The head proves the thrown-`lstat` path by returning without a throw.
- **Criterion 4: 5 cases, 3 of them red at the base.** `loadConfig` on `.capdesk/config.yaml` of a fresh `makeBook()`.
  - A socket, a directory or a symlink gives `the config file is not a regular file`.
  - A regular file, or a socket whose post-open `lstat` throws EACCES, gives `the config file cannot be read (UNKNOWN)`.
  - Each gives exactly 1 error, `CONFIG_INVALID`, with `file: .capdesk/config.yaml` and no `field` or `line`. 0 bytes are read.
  - Copy the expected shape from config-read.test.ts's `fault` helper into this file.
- **Criterion 5: 6 cases, green at the base.** The open throws EACCES, EIO or ENXIO with a socket at the open, through `readBookFile` and through `loadConfig`.
  - The results are the base's.
  - 0 `lstat` calls on the path after the open.

**The base run.** It must show exactly 12 failed and 17 passed. The note names the 12 failing cases.

### T2, commit 2: `src/core/book/read.ts`, in `openRegular`'s catch only
- **The new branch.** It goes after the ELOOP, ENXIO and EOPNOTSUPP check and before the final `return { ok: false, reason: "unreadable", errno }`.
  - The test is `errno === "UNKNOWN"`.
  - It calls `lstatSync(path)` once. If the entry is present and `isFile()` is false, it returns `{ ok: false, reason: "not-regular" }`.
  - A throw from that `lstat` is caught and dropped, with a comment in the `closeQuietly` style so the empty catch passes lint. The flow then falls through to the existing unreadable return.
  - The branch carries one comment line naming gf-arch78.
- **The comment at lines 213 and 214.** It is corrected: macOS gives an errno that Node cannot name (UNKNOWN), and the new branch decides that case.
- **Nothing else changes.**
  - The commit makes no other edit: not `config.ts`, not `input-file.ts`, and no import change, because `lstatSync` is already imported.
  - The order stays `lstat`, open, `fstat`. Nothing is opened, and no byte is read, after the second `lstat`.

### T3 to T5: the checks
- **T3, the head run.** The new file passes 29 of 29, with 0 skipped.
- **T4, the gate (criterion 7).**
  - The gate form exits 0, with N = 0 and the registry check exiting 0.
  - These pass unedited:
    - the CAP-080 seam tests (ENXIO, EOPNOTSUPP, ELOOP and EACCES);
    - `config-read.test.ts:128`;
    - `read-walk.test.ts:240` and `:253`.
  - The total is the base's total plus 29.
  - Lint, typecheck, build and the licence check each exit 0.
  - No new reason, message or code.
- **T5, the diff checks (criteria 6 and 8).**
  - `git diff --diff-filter=MDR --name-only <base> -- test` is empty.
  - `git diff <base> -- src` touches `read.ts` only.
  - No added line in src/core holds `process.platform`, `node:os`, `.errno` or an errno number, comments aside.
  - The engineer note and the PR both flag the dead `readFault` check (`config.ts` lines 156 to 162).

## Dropped
- **QE's wider form**, a second `lstat` after any failure other than ENOENT.
- **Matching errno -102, an errno table, or a platform check.**
- **Removing the CAP-080 branch or the dead `readFault` check.**
- **Any change to `input-file.ts`.**
- **A shared seam helper.**
- **A second new test file.** One file holds the four reader paths.
- **Editing any existing test.**

## Floor (never cut)
- **NFR-14 holds in every case.** 0 bytes are read from a non-regular entry, and 0 descriptors are left open.
- **No refusal becomes a read.**
- **Linux keeps every result and message.**
- **ADR-0002 rule 2 holds.** No platform check, no `node:os` and no errno number in core.
- **No existing test is edited, and no test is skipped.**
- **Every probe runs under `timeout 300`.**

## Risks
- **R-115-1 to R-115-3,** as written in the ticket.
- **TL-115-a: renaming a socket inside the open hook.** The fallback is in T1.
- **TL-115-b: the new file runs on the macOS legs too.** The mock throws before the real open, so the results are the same on every platform. The socket bind path must stay short.
- **TL-115-c: the security route.** NFR-14 is triggered. gf-arch78 rules no new TOCTOU class. Whether the ticket routes through In Security/NFR is the Orchestrator's call. The Tech Lead recommends a short Security/NFR confirmation at the gate, because it is the book-file opener.

## DoR
**PASS.** The gf-plan83 verdict holds:
- the lines were re-read at b5d2064;
- there is no owner item;
- the files do not overlap with any in-flight ticket.

## Order
- **Build.** Build it now, in parallel with CAP-114 and CAP-103.
- **Merge.** Merge it after its gates, in any order relative to CAP-114 and CAP-113. It needs no other ticket.
