---
id: 20261129T182601Z-architect-design-decision-8472890e
kind: decision
by: architect-design
at: 2026-11-29T18:26:01.131Z
verified_by: 
confidence: high
refs:
  - ADR-0006
  - CAP-067
  - NFR-15
supersedes: 
seal: sha256:370697826b8f899b2c53bd9c82fea43cc3881cfbd203701c0e19c7da160b1f84
---

Architect ruling gf-arch41: CAP-067 Security/NFR R-067-1 and R-067-2 (context `cap-067`, note 20261129T181910Z-security-nfr-decision-c0cd5e92), routed by Orchestrator note 20261129T182004Z-orchestrator-decision-db8f3fc0.

Sources: the two notes above; ADR-0006 gf-arch22 item 4 with the gf-arch24, gf-arch25, gf-arch32 and gf-arch39 bullets; ADR-0004 gf-arch24 item 2; ADR-0007 gf-arch17; ADR-0020 gf-arch32; ADR-0026 gf-arch25 R2; the gf-arch39 note 9e2b9f33; CAP-067.md. Code read with `git show` at 9389ded: src/core/book/versions.ts, read.ts, lock.ts, writer.ts (onLockedBook), src/core/positions/store.ts, test/core/book/lock.test.ts. One probe in the scratchpad (deleted): Node 26.12.1 with `--max-old-space-size=32`, a heap abort exits 134 (SIGABRT) and runs neither a `finally` block nor a `process.on("exit")` handler. Edits: ADR-0006 (lines marked "(gf-arch41)"), memory-bank/plans/nfr/NFR-15.md (new) and one line in memory-bank/plans/nfr-catalog.md. `node tools/grugops/state-check.js .` reports no findings. No ticket, board, queue or code edited. Nothing committed.

## Item 1, R-067-1: the version-read cap. ADDITION, recorded in ADR-0006 (gf-arch41)
Why the time is quadratic, read at 9389ded: `readVersion` lists `<kind>/` once through `candidates()`. Then each `readBookFile` call runs `locate()`, which calls `readdirSync` on the root and on `<kind>/` again, and runs `names.includes` over N names. So each read costs O(N), and the whole read costs O(N^2).

The ruling, as the new item 4 bullet "(gf-arch41) A stored version, the cap and one listing":
- **One listing.** One call lists `<kind>/` exactly once. A candidate read lists no directory again. It opens the listed name with `O_RDONLY | O_NONBLOCK | O_NOFOLLOW` and `fstat`, under the 16777216-byte bound. The name comes byte for byte from the listing, so the exact-name rule of ADR-0004 gf-arch24 item 2 holds, and ADR-0004 needs no change. Re-checking the kind directory with `lstat` before each open is allowed. The Tech Lead picks the seam, for example a `readBookFile` variant that takes the listed entry.
- **Order.** Candidates come in listing order (names by code unit, as `listDir` sorts them), keeping only names with the id16. Each candidate gives at most one problem, with today's messages. A candidate that was listed and is gone at the open gives no problem and does not count.
- **The cap.** When the 200th problem (`CHECK_ERRORS_MAX`) is pushed, the read stops and opens no further candidate. If any candidate with this id16 comes later in the listing, exactly one problem follows:
  - `code: FILE_MODIFIED`
  - `file: <kind>` (`positions` or `policy`, no trailing slash)
  - no `field`
  - the `FILE_MODIFIED` hint
  - `message: the directory holds <C> stored versions named with this id; reading stopped after the first 200 faults`

  `<C>` is the decimal count of names in the one listing that match `<NNNN>-<id16>.yaml` with this id16, of any lstat kind, read or not, so `<C>` is at least 201. When the 200th problem came from the last such candidate, there is no count problem.
- **Why it is safe.** Under R2, one FILE_MODIFIED already fails the read and suppresses FILE_MISSING. R2's "for each candidate that is not intact" now means each one up to the cap, the way gf-arch17 reads "every failing row". ADR-0026 is not edited.
- **Cost.**
  - One listing, which is linear in the directory size.
  - At most 200 failing opens, each under the 16 MiB bound.
  - Intact candidates do not count toward the cap. With item 1 (one file per id) there is at most one per id, and each extra copy costs one bounded read. So the cost stays linear in the bytes on disk.
- **Why it is not a rule change.**
  - A read with fewer than 200 problems gives the same result as at 9389ded, byte for byte.
  - A read with 200 or more problems still fails with FILE_MODIFIED. Only the length of its list changes.
  - No input accepted today is refused, and no input refused today is accepted.
- Also in ADR-0006: an Alternatives entry, a Consequences entry and a Rollback entry, plus a Status paragraph. Rejected alternatives:
  - counting every fault: this needs every read, so the cost grows again;
  - `data.errors_total` (the ADR-0020 gf-arch32 reason);
  - a cap on intact copies (see Rule changes).
- ADR-0007 is not edited. The rule sits in ADR-0006, beside the `state.yaml` cap, as gf-arch32 placed it.

### CAP-067 criterion 6, wording for BA/PM
"6. (Version-read cap and one listing, ADR-0006 gf-arch41) **Given** a book made by `init` whose `.capdesk/state.yaml` `positions` head is a full id H, and `positions/` holding 10000 regular files `00001-<h>.yaml` to `10000-<h>.yaml`, where `<h>` is the id16 of H and each file holds the 1 byte `x` (so its SHA-256 does not start with `<h>`; the test asserts this), **when** `readVersion(root, "positions", H, "positions")` runs, **then**:
   - it returns `ok: false` with exactly 201 problems, each `FILE_MODIFIED`;
   - the first 200 name `positions/00001-<h>.yaml` to `positions/00200-<h>.yaml`, in that order, each with the message `the stored version does not match the id in its name`;
   - the 201st has `file: positions`, no `field`, the `FILE_MODIFIED` hint, and the message `the directory holds 10000 stored versions named with this id; reading stopped after the first 200 faults`;
   - the call lists the `positions` directory exactly once and opens exactly 200 candidate files. The test counts both, never wall time: a spy on `readdirSync` and `openSync` of `node:fs`, or a counting seam the Tech Lead plan names. With 1000 such files instead of 10000, the counts are the same (1 listing, 200 opens), and the 201st message reads `holds 1000`;
   - two runs give results that are equal under `JSON.stringify` (NFR-01), and no candidate byte appears in the result.

   **Given** exactly 200 such files, **then** it returns exactly 200 problems, has no count problem, and opens 200 files. **Given** 201 such files, **then** it returns 201 problems, and the last is `the directory holds 201 stored versions named with this id; reading stopped after the first 200 faults`. **Given** 201 such files in `policy/` with the `policy` head, **then** the result is the same, with `file: policy` on the count problem. **Given** 199 such files and an intact file stored as `00200-<h>.yaml`, with H taken from its own SHA-256, **then** it returns the 199 problems and no count problem, as at 9389ded (R2). Before the fix, the 10000-file case gives 10000 problems and lists `positions` 10001 times, so the test is red first. Fixtures are written at test time into a temporary book and never committed."

Suggested NFR line for the ticket (BA/PM's call): "readVersion gives at most 201 problems and lists the kind directory once per read; worst case 200 bounded reads."

## Item 2, R-067-2: a peak-heap NFR. ADDITION, recorded as NFR-15
- The catalog is memory-bank/plans/nfr-catalog.md, and each NFR has its own file under memory-bank/plans/nfr/. NFR-01 to NFR-14 exist. state-check needs every catalog line to have a file, so adding NFR-15 meant creating nfr/NFR-15.md as well as the catalog line.
- **Name:** NFR-15, "Peak memory of one command at the book read bounds" (category: performance).
- **Value:** one capdesk command process completes under a V8 heap limit of 1536 MiB (`--max-old-space-size=1536`) when every book file it parses is at its read bound: each stored version at 16777216 bytes, and `state.yaml` and `config.yaml` at 65536 bytes. "Completes" means it gives the expected result (exit 0 or 2), not a heap abort.
- **Why 1536 MiB:** one 16 MiB parse used 1105 to 1124 MiB (gf-arch39, Security), which leaves about 35 per cent headroom. Pinning the limit makes the result the same on every machine. Node's default heap on smaller machines is `UNKNOWN - verify`.
- **How it is measured:**
  - Per ticket, a test runs the command, or the core function it calls, in a child process started as `node --max-old-space-size=1536`.
  - The fixture versions are built with the core's own serializer to between 16000000 and 16777216 bytes, in the shape with the most parse heap per byte (for positions, the gf-arch39 short-row shape).
  - Pass means the child gives the expected exit, not exit 134 or SIGABRT.
  - `process.resourceUsage().maxRSS` and the wall time are recorded as evidence and never asserted. The test is never skipped.
  - Buffer memory outside the V8 heap (the 48 MiB transient) is outside the target. maxRSS records it.
- **Owner:** tech-lead. security-nfr checks it at the gate.
- **Tickets that must meet it:**
  - CAP-010 (`policy show`, `policy validate` with no file, `policy set`);
  - CAP-017 and CAP-020 (store path: the head parse, then the self-parse);
  - CAP-062 (`positions diff`, two versions);
  - later CAP-022, CAP-031, and the render and context tickets.

  A command that parses two versions has the same limit, so it must not hold two parse peaks at once. Whether CAP-062 and the store path meet it as built is `UNKNOWN - verify`, and their measurement answers it.
- **Deadline (Security, unchanged):** before the first of these is pulled into development. With this note, the target exists. Each ticket's measurement is the BA/PM and Tech Lead's job.

### Relation to P1 (gf-arch39). P1 is not decided here.
- storeScopedVersion self-parses the built version before it writes (store.ts lines 72 to 78 at 9389ded). No bound limits that version, and a 23615129-byte parse took 1662 MiB (gf-arch39), which is over 1536.
- So for CAP-017, CAP-020 and CAP-010's `policy set`, NFR-15 can be met only when the built version is bounded before the self-parse. P1 does exactly that: it checks the size before the self-parse.
- If the owner accepts P1, NFR-15 holds as written. If the owner rejects P1, the Architect amends NFR-15 before the first writer ticket merges. That amendment would either name a residual or find a different bound. NFR-15 says this in its file.
- For the readers (CAP-062, CAP-022, CAP-031, CAP-010 show and validate), NFR-15 holds independently of P1, because the read bound refuses a larger version before any hash or parse.

### The stale lock after a heap abort: no test and no ticket
- **What happens.** A V8 heap abort kills the process (exit 134). Neither `finally` nor the exit handlers run (probe above), so `onLockedBook`'s `releaseLock` is skipped and `.capdesk/lock` stays, holding `{host, pid}` of a dead process. That is the same state as any process death while holding the lock (SIGKILL, power loss).
- **Recovery already exists.** The next command on the same host finds the pid dead (ESRCH) and breaks the lock under the `.capdesk/lock.break` guard, with the warning `LOCK_BROKEN` (ADR-0004 step 2, gf-arch21 item 4). lock.test.ts already tests this with a real dead pid ("breaks a lock whose pid is dead on this host, with LOCK_BROKEN"). On another host it gives `BOOK_LOCKED`, and a human removes the lock, as for any crash.
- **The book is unchanged.** In storeScopedVersion every parse (the head, then the self-parse) runs inside the step closure, before the change set is written. So an abort there leaves no temp file and no half-written change set. CAP-060 (N2, N3) is not needed for this case.
- **Why no OOM test.** It would need a heap-limited child process and a long fill, and the end state is the dead-pid lock already covered. It would add cost and flakiness and no new coverage.
- **Condition for the Tech Lead to check (CAP-017, CAP-020, CAP-010 `policy set`):** if a writer ever parses or builds something large after its first write in step 3, flag it, because an abort there would sit in CAP-060 N2 territory.
- This answers both Security UNKNOWNs on the lock. The "two parses overlap" UNKNOWN goes into NFR-15's measurement on CAP-062 and the store path.

## Rule changes: none recorded, and nothing proposed for the owner now
- Item 1 and item 2 are both additions. Neither refuses input accepted today.
- Considered and not proposed: a cap on intact copies of one version. It would refuse a book that reads OK today ("Two files with the same bytes are one version"), so it would be a rule change. It is not needed, because the cost stays linear in the bytes on disk.
- Conditional, for later: if a ticket cannot meet NFR-15 and the fix would be to lower the 16 MiB read bound, that would refuse versions accepted today. It would then go to the owner as a proposal, not an ADR edit.
- P1 stays with the owner, as the Orchestrator routed it (note c4c4f2ad).

## Routing
- BA/PM adds criterion 6 (the wording above) to CAP-067, plus the NFR line, and adds NFR-15 to the NFR lines of CAP-010, CAP-017, CAP-020 and CAP-062.
- Then the engineer builds it, followed by a delta QE and a Security delta on that diff.
- The working tree also shows memory-bank/plans/tickets/CAP-010.md modified. That was not done by this subtask.
