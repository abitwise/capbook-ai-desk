---
id: 20261219T140116Z-software-engineer-observation-c781c7d7
kind: observation
by: software-engineer
at: 2026-12-19T14:01:16.724Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - NFR-03
  - 714336d77a047a6991aa257296e1f2bf6cf05a11
supersedes: 
seal: sha256:d40271750011740f49f28ee2e74b88500fca8c2c622d7dfd3adde74b870aed45
---

CAP-168 on macOS: the size limit did not stop the append. The test's set-up is at fault, not the product. The new commit does not turn macOS green; an owner decision is needed (below).

**Cause (high confidence; read in Apple's source, not run on a Mac).**
- XNU `vn_write` (bsd/vfs/vfs_vnops.c; the function is identical in tags xnu-12377.1.9, .81.4, .101.15, .121.6 and `main`) compares RLIMIT_FSIZE with the descriptor's own offset plus the write length. For an O_APPEND write that offset is not the end of the file. It is 0 after a fresh open; the file system moves the write to the end later (seen in Apple's HFS source, hfs_readwrite.c).
- `appendEntry` opens the ledger afresh and writes one line of 381 bytes. XNU therefore compares 381 with 2048 (2 KiB in the Linux run) and lets the whole line through.
- Linux sets the position to the end of the file before it checks the limit (v7.0 fs/read_write.c, `generic_write_checks_count`), so the same test bites there.
- Inferred: APFS adds no check of its own (its source is closed). The exit 0 fits that. Which XNU tag macOS 26.7.3 runs was not checked.

**Ruled out, or less likely.**
- Unit of `ulimit -f`: Apple's bash 3.2 source uses 1024, as on Linux. Which bash the runner used is not known; the new message prints it.
- SIGXFSZ: Node 26.15.1 ignores it (src/node.cc, `ResetSignalHandlers`), so a write over the limit gives EFBIG.
- A product fault (NFR-03): `writeAll` returns only when the counts add up to the whole line, so exit 0 with a cut line would need a false count from the kernel. Very unlikely, but the hosted run did not reach the ledger assertion.

**Commit.** 714336d77a047a6991aa257296e1f2bf6cf05a11 on `grugops/fix-CAP-168-macos`, from local `main` b818acef, worktree /tmp/capdesk-cap168m. One file, test/cli/short-write.test.ts, +54 -2. No product change. Not pushed.
- The test now runs a probe under the same `ulimit -f`: one append of a line's length to a copy of the ledger, then the same write by position. It first expects the append to fall short. All earlier assertions stay.
- A failure names the exit code, signal, stderr, stdout, ledger size before and after, limit, line length, bash version, effective limit and both probe results.

**Existing lines changed (2), before and after.**
1. `const { git, HOST, makeBook, NOW, snapshot } =`
   `const { git, HOST, makeBook, NOW, snapshot, tempDir } =`
2. `    expect(child.status).not.toBe(0);`
   `    expect(child.status, facts).not.toBe(0);`

**Checks (Linux, Node 26.15.1, core 2).** short-write.test.ts and writer-short-write.test.ts: 26 of 26 passed. ESLint and Prettier on the file, and typecheck: clean. Three temporary mutations each turned criterion 4 red with the full message: limit removed (the append result expected on macOS), `writeAll` trusting a short count, probe crashing.

**Why no set-up with `ulimit -f` can work on macOS with these assertions.**
- The limit stops this append only when it is smaller than the line (381 bytes). bash counts in 1024 bytes, so only `ulimit -f 0` is smaller, and that already stops the lock file. No `prices set` option makes the line longer.
- A limit set in bytes by another tool fails too: XNU `ftruncate` refuses a length over the limit (`truncate_validate_common`). The ledger is already longer than 381 bytes, so `cutBack` could not restore it and "the ledger is as before" would fail.

**Question for the owner: how should criterion 4 hold on macOS?**
- A (my recommendation): `ulimit -f` counts on Linux only. On macOS the test asserts that the probe's append is not stopped, so it turns red if Apple changes this. Criteria 1 to 3 still cover short writes there, with a mocked disk. Cost: no real-limit proof on macOS.
- B: on macOS use a small disk image that is really full (ENOSPC) in place of `ulimit -f`. A real fault on both systems, but more set-up, and untried.
Both change criterion 4 or its test, so neither is built.

**Still unknown; only a hosted run can show it.** Expected on macOS: red at the new premise line, with prices set exit 0, the ledger 381 bytes longer, `"append":381`, and `byPosition` smaller than 381. If `byPosition` is also 381, the limit was not in force at all, and the printed `ulimit -f` value is the place to look. If `append` is short but prices set exits 0, it is a product fault.

Not checked: light project, heavy files and gate not run; nothing run on a Mac. Pushing this commit alone keeps hosted macOS red.
