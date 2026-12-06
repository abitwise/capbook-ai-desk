---
id: 20261129T184737Z-security-nfr-decision-28ea7a81
kind: decision
by: security-nfr
at: 2026-11-29T18:47:37.445Z
verified_by: 
confidence: high
refs:
  - CAP-067
  - ADR-0006
supersedes: 
seal: sha256:9b2c1aaaaffd94b66d74911d073e3249e37f8dffca4c913ed77d14b749782c91
---

Security/NFR delta re-check of CAP-067 criterion 6 (subtask cap-067-sec2), 2026-11-29. Branch grugops/ticket-to-pr-CAP-067, head 2d61837. Reviewed diff 9389ded..f23b191 (src/core/book/read.ts, versions.ts); f23b191..2d61837 is test-only (1 file, cap067-version-cap-qe.test.ts). Rule: ADR-0006 bullet "(gf-arch41) A stored version, the cap and one listing" (Architect note 8472890e, context gf-arch41). Read: my note c0cd5e92, Orchestrator db8f3fc0, routing cdc8c0ca, engineer 42816a17, re-check 5401657a, delta QE f711e9ba. ASVS L1, mode lean. Probed in a detached scratch worktree at 2d61837 (npm ci, build, dist probes, strace). The worktree and all probe files are deleted. Nothing committed. Board, tickets and queue not edited.

## Result: PASS_WITH_RISKS. No required fix.
CAP-067 can go to Ready for UAT once the Orchestrator records the owner's acceptance of R-067-3, R-067-4 and R-067-5 (all LOW, under the delegation; risk owner: the owner). WIP: Ready for UAT is 4/4 on the board, so the move makes it 5/4. Compliance: unchanged from c0cd5e92, no hand-off needed (no new read, write or output of holdings data).

## R-067-1: CLOSED
Re-ran my probe at 2d61837 (dist build, Node 26.12.1, 1-byte candidates sharing one id16):
- 2500: 13 ms; 5000: 21 ms; 10000: 39 ms; 20000: 67 ms. Before: 2500 = 762 ms, 5000 = 2998 ms. Time is now linear (the listing dominates).
- Every case: 201 problems, about 45.9 KB of JSON, last message `the directory holds <N> stored versions named with this id; reading stopped after the first 200 faults`.
- strace at 20000: `<kind>/` opened as a directory exactly once, the root once (locate), and exactly 200 candidate opens, all `O_RDONLY|O_NONBLOCK|O_NOFOLLOW|O_CLOEXEC`. At most 200 bounded reads: confirmed.
- Capped worst case, 250 sparse 16 MiB mismatched candidates (0 bytes on disk): 2986 ms, 201 problems. This is the "200 x 16 MiB" cost I accepted in c0cd5e92.
- The code matches gf-arch41: the cap check runs before each candidate, so the count problem appears only when a later id16 name exists; `file: <kind>`, no field, the FILE_MODIFIED hint; ENOENT at the open still `continue`s with no problem and no count.

## readListedFile (new export)
- Name validation: `components(name, false).length !== 1` throws TypeError before any fs call. components() is pure string work and rejects "", ".", "..", NUL and any "/". `dir` goes through components() too. QE confirmed no open on every malformed form.
- Flags, fstat, bound, close: one shared private readPath, so the code is the same as readBookFile's, not a copy. strace confirms the flags. fstat isFile runs before any read. Reads stop at maxBytes+1 (QE: exactly 16777217 bytes at the default). The fd is closed in `finally`: all 200 opens in my trace returned fd 20, so each fd was closed before the next open. QE covers the EIO throws.
- Surface: yes, it widens, but only in a latent way. readListedFile does not walk `dir` with locate: it does not check that each component is listed and is a real directory by lstat. Its doc says the caller must have just listed `dir` with listDir, and nothing enforces that. Probe: with `positions` a symlink to an outside directory, `readListedFile(book, "positions", "secret.yaml")` returned ok:true with the outside bytes. The only caller is safe. readVersion gets its entries from candidates() -> listDir, which refuses a linked kind dir. The same probe through readVersion gave FILE_MISSING and read nothing outside. -> R-067-3.
- Grep watch: yes, its callers should be watched. CAP-064's existing grep covers writers only, so this becomes a reader line next to it. At 2d61837, `git grep -n "readListedFile(" -- src` gives exactly 2 hits: the definition at src/core/book/read.ts:161 and the call at src/core/book/versions.ts:241. Any other hit needs a Security/NFR look, and the new caller must pass a `dir` it has just listed with listDir in the same call. BA/PM decides where the line goes: the CAP-064 Tech Lead match list, or an ADR-0006 note at the next touch.
- Default bound 16 MiB: same INFO as readBookFile's. A new caller names its own bound.

## Skipped per-open lstat, QE gap 2 (ENXIO window)
- The engineer's citation is correct. gf-arch41 makes the lstat optional, and ADR-0004 gf-arch24 already accepts a parent swapped for a link between the listing and the open. A per-open lstat would narrow that race, not close it, because Node has no openat. I do not require it.
- What changed: before, readBookFile's locate re-checked `<kind>/` just before each open, so the window was microseconds. Now it runs from the single listing to each candidate's open: up to about 3 s at the capped worst case, and longer with many intact copies (R-067-5).
- The effect of winning the race is bounded:
  - the open follows the swapped parent to a directory the attacker controls;
  - the last component is still O_NOFOLLOW + fstat;
  - bytes are returned only when the SHA-256 equals the head id the book already names;
  - messages are fixed ASCII. The ENXIO text carries only an errno filtered by `^[A-Z][A-Z0-9_]*$`, plus the book-relative file. No path, no byte.
  - Every outcome fails closed with FILE_MODIFIED, or "missing", which is the gone-file rule.
- The ENXIO message for a socket swapped in is not new (QE: same at 9389ded). -> R-067-4.

## `<C>` (QE INFO 3)
- `<C>` is `named.length`: the count of names in the one listing that match `<NNNN>-<id16>.yaml`. It is a decimal integer in a constant template.
- No leak: it reports a count of names in the owner's own book directory, with no name, path, size or byte.
- A name gone after the listing is still counted, and so is a candidate after the cap that would be gone at the open. Both match the rule ("read or not"). This does not break NFR-01: in a book nobody is changing, two runs are equal (QE).

## New
- Intact copies are not capped, and hard links and sparse files make them free on disk. gf-arch41's Cost says "the cost stays linear in the bytes on disk". That holds for apparent bytes, not for allocated bytes. Measured with N hard links of one intact 16 MiB file (16 MiB on disk): N=200: 2.9 s; 400: 4.6 s; 800: 8.9 s; ok:true each time. That is about 11 ms per link, with no upper limit on N. A sparse intact file (all zeros, with the id taken from its hash) works the same way, because readVersion hashes and does not parse.
- Pre-existing at 9389ded, where it was also quadratic. The code follows the rule: the Architect rejected a cap on intact copies as a rule change.
- Reach is the same as N4: no CLI caller today, and it needs a hostile local write to the book directory. A git checkout writes each copy in full, so through a pull the victim's disk bears the cost at checkout, before capdesk runs. -> R-067-5.

## Risks to accept (owner; Orchestrator applies the delegation)
- R-067-3, LOW. readListedFile trusts its caller for `dir`: there is no per-component listing or lstat walk, so a linked or unlisted dir is followed. Not reachable: the only caller lists first, and listDir refuses a linked kind dir. Control: the caller grep above. Deadline: the grep line is in place before the next ticket that adds a book read in src/core/book is planned (the CAP-010 plan refresh is the first). Severity reason: no CLI reach, the misuse needs a new core caller, and the grep catches that caller.
- R-067-4, LOW. The parent-swap race window is wider: listing-to-open instead of lstat-to-open, and an ENXIO message under a socket swap. This is the owner-accepted ADR-0004 gf-arch24 residual class. It fails closed and leaks nothing. No deadline. Optional and not required: an lstat of `<kind>/` before each open restores the old window at 1 syscall per candidate.
- R-067-5, LOW. readVersion's intact-copy reads have no cap, and hard links or sparse files make them free on disk (8.9 s for 800 links of 16 MiB). Pre-existing and inside gf-arch41. Recommendation: the Architect corrects the Cost wording ("apparent bytes; hard links and sparse files cost no disk") at the next ADR-0006 touch. Re-rate before any unattended, scheduled or monitor-profile run reads a stored version (CAP-064 trigger c), because nobody sees the stall there. A partial mitigation, reading each (dev, ino) once from fstat, covers hard links only. It is not required.

## R-067-2 and N4: they stand
- R-067-2, LOW, accepted: unchanged. The cap changes nothing per read: still one buffer of at most 16 MiB+1, about 48 MiB transient for an accepted read. Its deadline, a memory NFR target, is met by NFR-15 (commit 150b539). The per-ticket NFR-15 measurement is still owed by CAP-010, CAP-017, CAP-020 and CAP-062.
- N4: CLOSED for readHeads and readVersion, as in c0cd5e92. readVersion now reads through readListedFile with the same VERSION_FILE_MAX_BYTES bound and the same fixed messages. readHeads is untouched (QE: cap067-qe.test.ts and heads-bounds-qe.test.ts pass unedited).

## Checklist (ASVS L1, items touched) and NFRs
- V5.2.1: PASS for readVersion. The problem count is at most 201, the time is linear, and there are at most 200 failing bounded reads. The intact-copy cost is R-067-5.
- V2.2.1 / V2.2.2: PASS. The name and dir are validated in src/core before any fs call.
- V5.3.2: PASS for readVersion. readListedFile's dir contract is R-067-3.
- Failure records: every refusal is a FILE_MODIFIED problem with a fixed message, including the count problem. Gone-at-open is the defined no-problem case. No silent truncation: the count problem says that reading stopped.
- NFR-01: PASS (QE: two runs equal; my 4 runs gave stable output). NFR-10: PASS, read-only path. NFR-14: PASS for readVersion.
- Tests I ran in the worktree: cap067-version-cap, cap067-version-cap-qe and cap067-qe: 52/52 passed. The full gate is from QE f711e9ba and Orchestrator 5401657a; I did not re-run it.
