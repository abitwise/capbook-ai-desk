---
id: 20261219T001716Z-architect-design-decision-3f34ebd0
kind: decision
by: architect-design
at: 2026-12-19T00:17:16.521Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - CAP-168
  - CAP-046
  - ADR-0004
  - ADR-0010
  - ADR-0013
  - ADR-0030
  - ADR-0032
  - ADR-0036
  - FR-05
  - NFR-10
  - 39e35882
  - 6b6c2aa7
  - 95c772ac
  - ad3a459f
  - 7d9f059c
supersedes: 
seal: sha256:e21e1c6b920db7a364a7513fcd6f4af1e44fad40aed199a8d3290b1b72b798a8
---

Architect/Design, task arch-prev168 (routing 39e35882), 2026-12-19. Read at local `main` 83d6b336, CAP-041 at 182aa503 and CAP-046 at 6b2f7e4c. Nothing outside this note changed.

## Result

1. **Previous status pack (CAP-173): the newest one from a `finished` `status` run.** The rule follows from the design and ADR-0013, so the Tech Lead can plan now. No ADR or criterion changes.
2. **D-168-2 (CAP-168): write the lock's text to a temp file first, then hard-link it to `.capdesk/lock`.** The lock then appears whole or not at all. It worked in a prototype.
3. **Criterion 7 can be met as drafted, on a file system with hard links.** Elsewhere the fault stays, so the criterion needs that condition.
4. **The kill case needs its own ticket.** It changes ADR-0004 text and 7 existing test files, and CAP-168 criterion 6 allows no edit to an existing test line.

**For the owner:** OQ-168-2 (the lock) and OQ-0030 (a fault next to part 1). Neither holds up the CAP-173 plan.

## 1. Which status pack is the previous one

**Rule.** Go through the run ids that end in `-status`, highest first. Take the first run that is `finished` and has a `status-pack` in `artifacts[]`. The previous status pack is the last `status-pack` entry of that run.

| Point | Source |
|---|---|
| Memory holds "the previous report" | Design 6.3; ADR-0008 fill step 5 |
| Only a `finished` run counts | ADR-0013: "a failed or abandoned status never becomes 'last shown'". ADR-0010 and ADR-0036 decision 4 use the same test for `changes` |
| Its last `status-pack` entry is the right one | ADR-0023: one chain per kind, so the head is the last entry. `outcomeReasons` already relies on it |
| It has a Compliance `PASS` | ADR-0013: otherwise the run is `failed`. A closed run takes no more verdicts |

**My inference (medium confidence): a finished run with no status pack is passed over.** Such a run can exist (ADR-0030 Consequences). It holds no report, so the previous report is an older one. Stopping there would make the pack say there is no earlier report when there is one. If this is wrong, only the stop condition and one test change.

**Trade-off.** After a failed status run, the analyst sees the last passed report and not the failed one or its reasons. The as-of does not select either: a run with an earlier as-of can get a report with a later one, as `changes` can. The section therefore names the run and its as-of.

**For the Tech Lead plan**
- **Walk:** share the one in `findStatusBase` (CAP-046), with its faults: a folder with no manifest is passed over, and a damaged manifest refuses with its one `FILE_MODIFIED`. The two stop conditions differ, so `changes` may stop at a higher run.
- **File:** read `path` and compare its SHA-256 with the entry's `hash`. Other bytes, not a regular file, or over 1048576 bytes: one `FILE_MODIFIED`. Gone: one `FILE_MISSING`. Never fall back to an older report.
- **Section:** not required, layer `memory`. A label line with the run id and the report's as-of, then the whole file through `mdFence`.
- **No earlier report:** the fixed line `No earlier report.` (proposed; it meets criterion 2).
- **Record,** in the form of plan 7d9f059c: kind `portfolio-analyst-report`, argument `portfolio-analyst-report/<run id>` or `portfolio-analyst-report/none`. With a run id, `show` reads that run and does not search, so it still finds the report after a newer run finishes.
- **Cases:** first status; a newer failed, abandoned and open run; a finished run with no pack above one with a pack; a run whose first pack got `FAIL` and whose revision passed; a newer run with an earlier as-of; a changed byte; a missing file with an older report present; a damaged manifest.

**OQ-0030 (owner). Should `changes` also skip a finished status run that stored no report?** ADR-0030 Consequences already holds this draft: "The `changes` default base is the latest `finished` status run whose manifest holds a `status-pack` artifact."
- **Today:** suppose a status run finishes with no report, for example because the analyst found the data too old. The next report then compares with that run. Changes between the last real report and that run are never shown to the owner.
- **A. Yes (recommended).** `changes` and the previous report then always come from the same run. It changes ADR-0010, ADR-0013 and ADR-0036 decision 4. CAP-046 criteria 10 and 20 need a status pack in their runs, and so do its tests (`status-base.test.ts` has none). I suggest a small ticket after CAP-046, not a change to CAP-046 now.
- **B. No.** The gap stays, and CAP-173 works either way.

## 2. D-168-2: a kill while the lock is being made

**Build spec,** in `src/core/book/lock.ts`:
1. Make `.capdesk/scratch` if it is missing (a clone has none), and remove it again afterwards if this call made it and it is empty.
2. Open `.capdesk/scratch/lock.<pid>.<n>.capdesk-tmp` with `wx`, mode 0600. If the name is taken, try the next `n` from 0. Never reuse or delete a file already there: containers can share a pid.
3. Write all of the text and close. If the write fails, remove the temp file and throw. The lock never existed, so criterion 3 holds.
4. `linkSync(temp, ".capdesk/lock")`. Success: we hold the lock. `EEXIST`: it is held, so judge it as today.
5. Remove the temp file in every case.
6. **Fallback.** If scratch is not a real directory, the temp file cannot be opened, or the link fails with any other error, create the lock with `wx` as today, with the full write and the cleanup of criterion 3.

The stale-lock break uses the same steps to take the lock. `.capdesk/lock.break` stays a plain `wx` create. Judging, breaking and releasing do not change.

**Why scratch:** it is the only place in the book that `doctor` ignores and where a temp file fits. A leftover directly under `.capdesk/` would be `FILE_UNTRACKED` and block writes.

**How two live writers stay apart.** Creating a link fails if the name exists, exactly as `O_EXCL` does, so one process gets the name. The text is whole from the first moment, so no one can judge a half-made lock. An empty lock is still never broken.

**A lock left by an older version.** If its text is whole, nothing changes. An empty or cut one is still `BOOK_LOCKED` until someone deletes it, because an older capdesk may be alive and about to write it. Only the hint can improve (criterion B below). Old and new versions can use one book at the same time.

**Measured** (Linux, tmpfs, Node 26.15.1, prototype on 182aa503):

| Probe | Result |
|---|---|
| Real SIGKILL at each step, then `prices set` and `doctor` | Today: 2 of 4 steps leave the book blocked. New: none of 9, and none of 10 without a scratch folder |
| The same with the link failing (mocked `EPERM`) | Still blocked at 2 steps, as today |
| 6 processes competing, 72 rounds, with kills and with old and new code mixed | About 1.2 million locks taken, never two holders. The same check without a lock found 250840 overlaps |
| `ENOSPC` at once and after half a write; 5 link errors; scratch a link, a file or read-only | No lock or temp file left; the fallback takes the lock |
| Cost | About 6 microseconds more per write |

**Limits**
- A kill can leave one small file in `.capdesk/scratch/`. Nothing reports it, and it blocks nothing.
- If another live process has got the dead one's pid, the lock counts as held, as today.
- A power cut could still leave an empty lock. I recommend one `fsync` of the temp file before the link. Not in the prototype, and not measured.

**Existing tests that change.** 11 cases in 7 files fail with the prototype and pass without it. None of them found a locking fault:

| File | Cases | Why |
|---|---|---|
| `test/core/book/cap064-lock-race-qe.test.ts` | 1 | its hook waits for a `wx` open of the lock |
| `test/core/run/cap025-race-qe.test.ts` | 4 | the same |
| `test/core/book/layout-names-qe.test.ts` | 1 | its recorder does not see links |
| `test/cli/cap041-kill-qe.test.ts` | 1 | one more step in its exact list |
| `test/core/book/cap090-release.test.ts` | 2 | compares the mtime of `.capdesk/scratch` |
| `test/cli/cap097-strategy-loop.test.ts` | 1 | the same |
| `test/cli/ledger-adopt.test.ts` | 1 | the same |

They are E-lines for QE/E2E. I ran the light files most likely to be affected, not the whole suite, so there may be more.

**OQ-168-2 (owner). Approve this way of taking the lock?**
- **A. Yes, in its own ticket (recommended, P2).** The ledger fix in CAP-168 does not wait for it. The ticket carries the ADR text, criteria and test edits below.
- **B. Only a better hint.** The fault stays, but `BOOK_LOCKED` tells the owner which file to delete. No ADR-0004 step and no test hook changes.
- **C. Nothing.** The owner has to work out that `.capdesk/lock` must go. No data is lost.

**ADR-0004 text, drafted and not applied**
- Step 2, in place of "create `.capdesk/lock` with `O_EXCL` holding pid and host": "write pid and host to a new temp file in `.capdesk/scratch/` and hard-link it to `.capdesk/lock`, which fails if the lock exists; where that cannot be done, create `.capdesk/lock` with `O_EXCL`".
- gf-arch21 item 2c, after "no core command writes there": "except the lock's temp file (step 2), which is removed at once and which a kill can leave behind".

**Criteria, drafted and not applied.** The first replaces criterion 7 of ad3a459f; its changes are the file system condition and the pid.
- **A.** "**(Killed while making the lock)** **Given** a book on a file system with hard links, and a `capdesk prices set` killed with SIGKILL at each step from the start of taking the lock until `.capdesk/lock` holds its whole text, **when** `capdesk prices set` runs again after the killed process is gone and its pid is not in use, **then** it exits 0 with no file removed by hand and no warning other than `LOCK_BROKEN`, the ledger has exactly 1 new entry, and `doctor` has 0 findings."
- **B (the hint; also for option B).** "**Given** a `.capdesk/lock` that is a regular file and empty or cut short, **when** `capdesk prices set` runs, **then** it exits 1 with `BOOK_LOCKED`, the file is unchanged, and the hint says to remove `.capdesk/lock` if no capdesk process is running."
- **C.** "**Given** a file system where the hard link fails, **when** `capdesk prices set` runs, **then** it exits 0 and no lock or temp file is left."

Criterion 8 of ad3a459f (docs) does not depend on any of this and can stay in CAP-168.

## Not checked

macOS, a real disk, a real file system without hard links, and network file systems. Not run: the full suite and heavy files. The prototype is `lock.new.ts` in `/tmp/claude-1000/s/115087747462/scratchpad/arch-prev168/`; that folder does not survive a reboot, and the spec above is enough without it.

## Next

- **Orchestrator:** dispatch the CAP-173 plan with section 1. Put OQ-168-2 and OQ-0030 to the owner.
- **BA/PM:** move the kill case out of CAP-168 into its own ticket. CAP-168 then waits only for CAP-041, and for the owner's yes to criterion 8.
- **Architect, after a yes:** apply the ADR-0004 text, and the ADR-0010, 0013 and 0036 text for OQ-0030.
