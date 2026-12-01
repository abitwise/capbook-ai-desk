---
id: 20261201T080723Z-software-engineer-decision-08c038b7
kind: decision
by: software-engineer
at: 2026-12-01T08:07:23.226Z
verified_by: 
confidence: high
refs:
  - CAP-115
  - CAP-080
  - ADR-0004
  - ADR-0002
supersedes: 
seal: sha256:2d55f96e2219f4b0b2d5cd215595dab6f0658845aea0584d3dace79f542e9923
---

# cap-115: CAP-115 built (openRegular checks the entry again with lstat on an UNKNOWN open errno)

Branch `grugops/ticket-to-pr-CAP-115`, base b5d2064 (local main, recorded), head b921ef4. Two commits. Mid level. Built to the Tech Lead plan (note 96888fea) and gf-arch78 (note 45b3360a; ADR-0004 and ADR-0002 "(gf-arch78)" lines). No owner item. Nothing pushed, main untouched.

## Commits
1. 8da670e `test(CAP-115): red-first seam tests ...`: one new file, `test/core/book/read-open-unknown.test.ts`, 29 cases, with its own `vi.mock("node:fs")` seam (config-read.test.ts style). No shared helper edited.
2. b921ef4 `fix(CAP-115): openRegular checks the entry again with lstat ...`: `src/core/book/read.ts` only.

## Red then green
- Base run (commit 1 on b5d2064 src): exactly 12 failed, 17 passed, as the plan said. The 12 failing cases:
  - criterion 2, 9 cases: `readBookFile`, `readListedFile` and `hashBookFile`, each with a socket, a dir and a symlink at the open (title "<reader>: a <kind> at the open gives not-regular ...");
  - criterion 4, 3 cases: `loadConfig` with a socket, a dir and a symlink at the config open ("a <kind> at the config open is not a regular file").
  The 17 passing at base: the 9 criterion 3 cases, the 2 criterion 4 "cannot be read (UNKNOWN)" cases, and the 6 criterion 5 cases (named codes, 0 lstat after the open).
- Head: 29 of 29 pass. `vitest run test/core/book`: 76 files, 1199 tests passed.

## The src change (criterion 8): old and new text, `read.ts` `openRegular` catch
Old (lines 213 and 214):
```
    // ELOOP: a link swapped in after the lstat. ENXIO (Linux) or EOPNOTSUPP
    // (macOS): a socket swapped in after the lstat. A swapped entry is not regular.
```
New:
```
    // ELOOP: a link swapped in after the lstat. ENXIO: a socket swapped in after
    // the lstat on Linux. macOS gives a socket an errno Node cannot name
    // (UNKNOWN), so the branch below decides that case. A swapped entry is not regular.
```
Added, after the unchanged ELOOP/ENXIO/EOPNOTSUPP check and before the unchanged final `unreadable` return:
```
    if (errno === "UNKNOWN") {
      // gf-arch78: ask the file system what is there; it reads and opens nothing.
      try {
        if (!lstatSync(path).isFile())
          return { ok: false, reason: "not-regular" };
      } catch {
        // shortcut: a failed second lstat keeps unreadable (UNKNOWN), upgrade if a caller must tell why.
      }
    }
```
- The diff is +12 -2 in one file. `git diff b5d2064 -- src/core/book/config.ts` is empty. No import change (`lstatSync` was already imported). No `process.platform`, `node:os`, `.errno` or errno number added. Order stays lstat, open, fstat; nothing is opened and no byte is read after the second lstat.
- **Flag: dead `readFault` check.** `src/core/book/config.ts` lines 156 to 162 (`read.errno === "ENXIO" || read.errno === "EOPNOTSUPP"`, comment at 156 and 157) has been dead since CAP-080, because those codes reach `readFault` as `not-regular` with no errno. Not removed (rule 12); `config.ts` is unchanged. The PR must flag it too.

## Test file and the seam
- New file only: `test/core/book/read-open-unknown.test.ts` (criterion 6). `git diff --diff-filter=MDR --name-only b5d2064 -- test` is empty. No added line holds skip, todo, only, runIf, retry, repeats, `process.platform`, `os.platform` or `node:os`.
- Seam: the watched path's `openSync` first swaps the entry synchronously (real fs), then throws `code: "UNKNOWN", errno: -102`. Kinds: socket, dir, symlink, file, gone. The socket is a listening `node:net` server at `<dir>/s` (short path, under the 104-byte macOS limit), renamed onto the watched path inside the open, so `locate`'s first lstat sees a regular file. The plan's primary form worked; the fallback was not needed. `lstatSync` on the watched path counts calls after the open and can throw a configured code. All `readSync` calls are counted (0 expected); descriptors opened through the wrapper are tracked (0 left open). Counters are reset after setup, because `makeBook` runs git and reads files.
- Case count: criterion 2 = 9, criterion 3 = 9, criterion 4 = 5, criterion 5 = 6.

## Linux real-socket check (no message change)
A real listening socket at the real open, base and head compiled (esbuild, `read.ts` and `config.ts` of b5d2064 and of HEAD). Only the first lstat of the target was made to see a regular file so the open reaches the socket. Real open code on both: `ENXIO`. Results identical (cmp of the two JSON outputs: identical):
- `readBookFile` and `hashBookFile`: `{"ok":false,"reason":"not-regular"}`;
- `loadConfig`: one error `CONFIG_INVALID`, `the config file is not a regular file`, `file: .capdesk/config.yaml`.
So Linux gives ENXIO and the new branch is not taken: no message change.

## Gate at head b921ef4 (Linux, Node 26.12.1, non-root)
- `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`, `node scripts/check-licences.mjs`: each exit 0.
- Gate vitest run (CAP-099 form, under the shared suite lock, 900 s kill): exit 0. 258 files, 7738 tests, 7738 passed, 0 failed, numPendingTests 0, numTodoTests 0, so N = 0, no guard line. `skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings", exit 0.
- `npm test` alone (under the lock): exit 0, 258 files, 7738 passed.
- Totals: head 7738. Base total = 7738 - 29 = 7709 by construction (the only added test file is the 29-case file); the base suite was not run in full: `UNKNOWN - verify` for the base figure, though the diff is two files. Existing tests unedited; the CAP-080 seam tests and the existing UNKNOWN seam tests passed. R-115-2 did not occur.
- No reason value, message text or error code added.

## Deviations
- The single-file red and head probes of the new file ran without the suite lock (cheap, one file). The gate vitest run and `npm test` held it.
- One test-file lint fix: `swap` in the hoisted state is not asserted `as Swap`; the type check passes.

## Not checked
- macOS: the 4 real-socket tests and criterion 9 are checked only on the CI legs; the runner's exact err.code and errno stay `UNKNOWN - verify` (gf-arch78). The Security/NFR confirmation the Tech Lead recommended is the Orchestrator's call. No PR was opened.
