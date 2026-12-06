---
id: 20261129T181910Z-security-nfr-decision-c0cd5e92
kind: decision
by: security-nfr
at: 2026-11-29T18:19:10.326Z
verified_by: 
confidence: high
refs:
  - CAP-067
  - CAP-015
  - ADR-0006
supersedes: 
seal: sha256:b60184aaaa6b4c9ea12e1751fbc3f70ca583c36c912e29360c4c4e8f12408937
---

Security/NFR review of CAP-067 (subtask cap-067-sec), 2026-11-29. Branch grugops/ticket-to-pr-CAP-067 at 9389ded, based on local main 58227f0. ASVS L1, mode lean, block_on high.

Sources: ticket CAP-067 (on grugops/bootstrap-greenfield-capdesk); Tech Lead plan cb5ce5f3; engineer notes 58e533bc and 694181ea; Orchestrator re-check 9ab9e61c; QE 273c6f87 (PASS); Architect gf-arch39 9e2b9f33 and Orchestrator routing c4c4f2ad; my CAP-015 note de1895b0 (N4); ADR-0006 gf-arch32 and gf-arch39; ADR-0004 gf-arch35. I read the code with git show and git diff. I probed in a detached scratch worktree at 9389ded. The worktree, the merged extract and the probe files are deleted. Nothing was committed. I did not edit the board, the tickets or the queue.

## Result: PASS_WITH_RISKS. No required fix in CAP-067.
CAP-067 can go to Ready for UAT once the Orchestrator records the owner's acceptance of R-067-1 (MEDIUM) and R-067-2 (LOW) below. Both fall under the owner's delegation for LOW and MEDIUM items.
- WIP note for the Orchestrator: Ready for UAT is at 4/4 on the board, so this move would make it 5/4.
- Compliance: no hand-off is needed. CAP-067 adds no new read, write or output of holdings data. It refuses earlier and prints only fixed ASCII messages. The CAP-015 Compliance check (0c8593ba) already covers the data it reads. The Orchestrator records this as a waiver, or runs the check if it prefers.

## N4: CLOSED for readHeads and for readVersion
- readBookFile (read.ts at 9389ded):
  - It reads `min(65536, limit - total)` while `total < maxBytes + 1`. If `total > maxBytes`, it returns "too-large" before any createHash, decode or parse.
  - The default bound is 16777216, so no book read is unbounded.
  - The fd is closed in `finally` on every path.
  - QE measured exactly 65537 and 16777217 bytes read on 1 GiB sparse files, 0 hash calls, and every opened fd closed.
- readHeads:
  - It reads with BOOK_FILE_MAX_BYTES (65536, imported from config.ts) and refuses a larger file with the fixed message `the heads file is larger than 65536 bytes`.
  - After both loops it keeps CHECK_ERRORS_MAX (200) problems, plus one count problem.
  - My probes:
    - the P5 shape (20000 quoted keys, 240029 bytes) gives 1 problem in 0.3 ms;
    - a 4 GiB sparse state.yaml gives 1 problem in 0.1 ms;
    - 7000 keys (63029 bytes, under the bound) give 201 problems and 46642 JSON bytes, the last being `has 7000 faults`.
  - Before the fix, P5 gave 20000 problems.
- readVersion:
  - Each candidate is read with VERSION_FILE_MAX_BYTES (16777216). A larger one gets the fixed message `the stored version is larger than 16777216 bytes` and is never hashed.
  - The R2 order is kept: each refusal pushes a problem and continues.
  - At most one bounded buffer is alive per candidate. Only the matching candidate's bytes are kept.
- No file byte reaches a problem. Every new message is a fixed ASCII string built from constants. QE checked this with marker strings, JSON.stringify and stdout/stderr through run().
- Open flags: unchanged.
- Confirmed: BA/PM's reading of the deadline trigger is right. The trigger is the first change in which a CommandSpec handler reaches readHeads, readVersion or readBookFile, directly or through a core function such as storeScopedVersion.
- Reach at 9389ded, and on the four-branch merged tree below: no CLI caller.
  - `git grep` finds only store.ts (storeScopedVersion) as a caller of readHeads and readVersion.
  - The `readVersion()` in src/cli/commands.ts is the local package-version reader.

## CAP-070's open: CONFIRMED
readBookFile already opens with `O_RDONLY | O_NONBLOCK | O_NOFOLLOW`. It maps ELOOP to not-regular and checks `fstatSync(fd).isFile()` before it reads (read.ts on main 58227f0, unchanged by CAP-067).
- A FIFO or device swapped in after the lstat does not block the open and is refused by fstat.
- A file that grows after the fstat is still cut at bound+1.
- CAP-067 needs nothing from CAP-070. The accepted ancestor-swap residual (ADR-0004 gf-arch24) is unchanged.

## R-067-1 (QE gap 1): readVersion lists one problem per bad candidate, with no cap, in quadratic time. MEDIUM. Accept, with a deadline.
- What happens. Every candidate whose name carries the head's id16 and that is not intact adds one FILE_MODIFIED. Each readBookFile call runs locate(), which lists the root and `<kind>/` again, so the time grows with the square of the count.
- My measurement, 1-byte candidates sharing one id16:
  - 2500 candidates: 762 ms, 570023 JSON bytes;
  - 5000 candidates: 2998 ms, 1140023 JSON bytes.
  - Doubling the count multiplies the time by 3.9. This matches QE's table (10000 candidates: 12 s and 2.29 MB; 20000: 63 s).
- Memory stays bounded: one buffer of at most 16 MiB+1 per read, freed before the next read.
- Pre-existing code. It is not introduced by CAP-067 and is outside its ruled scope. The Tech Lead dropped it explicitly, and gf-arch32 does not rule on it. N4 as I wrote it covered the heads problems and the unbounded read. This is a separate item.
- Severity. ASVS V5.2.1 is L1, so the default is high. I override it to MEDIUM, with this reason:
  - no CLI command reaches it today, on the branch or on the merged tree;
  - the impact is local availability only: CPU time and output volume, with escaping intact, no data exposure and no write (NFR-10 holds);
  - it needs a hostile write to the owner's private book repository, the same path as N4.
  - It is worse than N4 (LOW) because the time is quadratic and the output is MB-sized.
  - Named owner: the owner, accepted under the delegation by the Orchestrator.
- Not a required fix in CAP-067. Every CAP-067 criterion is met and the code is correct. Folding the fix into CAP-067 now would need a design choice that no ADR has made, plus a QE run and a Security delta.
- Alternative: the Orchestrator may still fold it into CAP-067 as a criterion 6 before merge. In that case CAP-067 does not go to Ready for UAT until a Security delta on that diff.
- Deadline: a fix merged to main before CAP-010 enters development.
  - CAP-010 is the first CLI caller that makes it reachable. In its Tech Lead plan (context cap-010, note 7b741391, line 187), `policy validate` without a file calls readHeads, then `readVersion(root, "policy", id, "policy")`.
  - CAP-010 is first in Ready for Dev, and cap-010-tl2 is claimed. Planning may continue. Development may not start until the fix is merged.
  - The same hard prerequisite applies to CAP-017, CAP-020 and CAP-062, whichever is pulled first. It takes the same form as CAP-067's rule.
- Recommended fix shape, for BA/PM and the Architect to confirm in ADR-0006 as an extension of gf-arch32:
  - readVersion stops reading after CHECK_ERRORS_MAX (200) problems and adds one count problem.
  - The count comes from the listing (the names with that id16), not from reading the rest, so the time stays linear.
  - Stopping early is safe: under R2, any FILE_MODIFIED already makes the result a failure, and no later match can change that.
  - The worst case is then 200 bounded reads (200 x 16 MiB of I/O and hashing), which is acceptable.
  - The fix could ride in the P1 write-cap ticket if the owner accepts P1, but it must not wait on that decision.

## R-067-2 (QE gap 2 plus the gf-arch39 parse heap): memory at the read bounds. LOW. Accept. An NFR target is needed.
- Transient copies, measured. An accepted 16777216-byte read raises arrayBuffers by 48.0 MiB (the chunks, Buffer.concat and the exact-size copy) and keeps 16 MiB. That is about 3 times the bound, briefly. The code before CAP-067 had the same pattern. The too-large path never concatenates. The ticket's NFR line "holds at most 16777217 bytes" is true for the file bytes read, not for the copies.
- Parse heap, re-measured by me as an order of magnitude. parseBook on a 16000016-byte row-shaped YAML raised heapUsed by 1124 MiB, with rss 1395 MiB, in 5.5 s. That agrees with gf-arch39 (1105 MiB in 4.4 s). This, not the 48 MiB, is the real memory cost of an intact 16 MiB version.
- Effect today: none. Nothing parses a stored version from the CLI.
- Effect once a CLI command parses a version:
  - one hostile but intact 16 MiB version costs about 1.1 GB and about 5 s on every command that parses it;
  - on a machine whose default V8 heap is small, it can end the process with an out-of-memory abort. That fails closed for the output.
  - UNKNOWN - verify: whether such an abort inside storeScopedVersion's locked closure leaves a stale lock, and whether CAP-060's recovery clears it.
  - UNKNOWN - verify: whether two parses overlap at the peak in CAP-062 diff, or in the store path's head parse plus its self-parse.
- Severity LOW, the same reach and class as N4. Named owner: the owner, under the delegation.
- NFR target: needed. The catalog has no memory or resource NFR (NFR-01 to NFR-14). gf-arch39 justifies the 16 MiB bound by memory alone, so today nothing states the ceiling that the bound must hold.
  - Recommendation: the Architect adds one NFR (performance/reliability). It states the peak heap of one capdesk command at the book read bounds on Node's default heap, for example at most 1.5 GiB for one version at 16 MiB, with the measurement as its verification.
  - Deadline: before the first CLI command that parses a stored version is pulled (CAP-010, then CAP-017, CAP-020, CAP-062). Ideally it is ruled together with the owner's P1 decision, because P1 fixes the largest version the core can write.
- Optional and not required: drop one copy in readBookFile by allocating once at bound+1 and slicing to an exact-size copy. That lowers the transient to 2 times the bound. Low value next to the parse heap.

## INFO
- readBookFile's default bound is the largest one (16 MiB). New callers must name their own bound, as ADR-0006 says ("the caller names the bound"). CAP-008 T6 already does (install.json with BOOK_FILE_MAX_BYTES). Tech Leads should check this for CAP-010 T2 (instruments.yaml through readBookFile). It is not a CAP-067 defect.

## Merge order: no constraint among CAP-070, CAP-012, CAP-072, CAP-063
- Pairwise `git merge-tree --write-tree` of 9389ded with each of these exits 0:
  - CAP-070 82c1d2b (base 28face5);
  - CAP-012 105f7f0;
  - CAP-072 2074771, which contains 105f7f0;
  - CAP-063 bb0d9cc (base 28face5).
- The four branches change no file that CAP-067 changes. CAP-070 and CAP-012 edit config.ts but leave BOOK_FILE_MAX_BYTES and CHECK_ERRORS_MAX as they are.
- Scratch merges of all five, done as trees with no commits:
  - CAP-067 first, then CAP-070, CAP-072 and CAP-063: tree 34ce20c.
  - The other order (CAP-072, CAP-070, CAP-063, then CAP-067) gives the same tree, 34ce20c.
- Gate on 34ce20c, Node 26.12.1, with the same package-lock as 9389ded:
  - lint 0, typecheck 0, build 0;
  - vitest with coverage: 2644 tests, 2642 passed. The 2 failures were `git ls-files` tests (invisible-chars, src-layout) that cannot run in a non-git extract. Re-run in the scratch worktree with 34ce20c as the index, the 3 files invisible-chars, src-layout and src-layout-qe passed 199/199;
  - skip count 0, and skip-integrity exits 0.
- CAP-063's allow-lists accept CAP-067's imports (lint 0 on the merged tree). CAP-072's surrogate refusal does not break CAP-067's fixtures.
- Conclusion: CAP-067 merges in any order with the four. It must be on main before CAP-010, CAP-017, CAP-020 or CAP-062 enters development. If a branch merges first, the usual rebase and re-check applies.

## Checklist (ASVS L1, the items this change touches)
- V5.2.1 (accept only files of a size the app can process):
  - PASS for state.yaml (65536, 201 problems) and for each version read (16777217);
  - R-067-1 is the remaining V5.2.1 item, on readVersion's problem count and time;
  - R-067-2 is the parse-memory part.
- V2.2.1 / V2.2.2 (validation in the trusted core): PASS. The bounds are in src/core, before any decode.
- V5.3.2 (paths from internal data): PASS. Unchanged.
- Each failure mode leaves a visible record: every refusal is a FILE_MODIFIED problem with a fixed message and the hint on stderr, or an entry in --json errors (QE CLI tests). There are no silent drops.
- NFR-01: PASS. Two runs are byte-identical, in text and in --json (QE).
- NFR-10: PASS. Book snapshots and git HEAD are unchanged on every refusal (QE, including storeScopedVersion with a 64 MiB head and with a 65537-byte state.yaml).
- NFR-14: PASS. No link is followed, the open is unchanged, and YAML still takes no tags.

## Accepted risks, for the Orchestrator to record
- R-067-1: MEDIUM. Owner: the owner. Deadline: a fix on main before CAP-010, or CAP-017, CAP-020 or CAP-062, enters development.
- R-067-2: LOW. Owner: the owner. Deadline: the memory NFR target is added before the first CLI command that parses a stored version is pulled (CAP-010 first).
