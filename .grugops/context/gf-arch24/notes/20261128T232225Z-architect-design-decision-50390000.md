---
id: 20261128T232225Z-architect-design-decision-50390000
kind: decision
by: architect-design
at: 2026-11-28T23:22:25.308Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - CAP-009
  - CAP-007
  - FEAT-001
  - NFR-04
  - ADR-0004
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - ADR-0026
  - memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md
  - memory-bank/50-decisions/ADR-0006-book-layout-m0.md
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - 20261128T225619Z-system-analyst-observation-6d029a38
  - 20261128T224318Z-ba-pm-decision-61307837
  - 20261128T221424Z-qe-e2e-observation-1490b1b5
  - 20261128T230230Z-qe-e2e-observation-a7e0fb15
  - 20261128T230138Z-architect-design-decision-73e13a53
supersedes: 
seal: sha256:46f09241b23402c2de258fbe1f0ddf186a3dcffa5e90014040e0a4efca167d08
---

Architect/Design, subtask gf-arch24, 2026-11-28. These are rulings on System Analyst SA-C08-1 to SA-C08-10 for CAP-008 `doctor` (context cap-008, note 20261128T225619Z-system-analyst-observation-6d029a38). The inputs also include:
- BA/PM gaps d, e and f (gf-plan14, note 20261128T224318Z-ba-pm-decision-61307837);
- CAP-007 QE gap 9 (note 20261128T221424Z-qe-e2e-observation-1490b1b5) and QE re-review new gap 4 (note 20261128T230230Z-qe-e2e-observation-a7e0fb15);
- the gf-arch22 version-read rule (note 20261128T230138Z-architect-design-decision-73e13a53).

I read the CAP-007 code on grugops/ticket-to-pr-CAP-007 (head 6bab330): ledger.ts, open.ts, git.ts, lock.ts, paths.ts, writer.ts and config.ts.

ADRs were amended in place with dated gf-arch24 sections:
- ADR-0004: the new section "(gf-arch24) doctor: how it reads, what the chain covers, git and the result", one step 5 sentence, a pointer in the doctor paragraph, and Alternatives, Consequences and Rollback entries;
- ADR-0011: the guard is not blocking, what the step 2a scan is, CAP-009 tests and Alternatives;
- ADR-0007: `file` is a data slot, doctor's exit 1 on GIT_FAILED, and neither doctor's list nor step 2a's is under the 200 cap;
- ADR-0026: a Status pointer (registry, reading, versions);
- ADR-0006: one gf-arch22 item 4 bullet (version reads use the book read).

No new code. No CAP-007 rule was changed. No ticket, feature file, board row or code was edited. No owner question: no ruling changes a design invariant or a section 9 rule, and NFR-04's "every out-of-band change is reported by doctor with its code" is kept by not capping the list.

## Rulings
- SA-C08-1, read rules (ADR-0004 gf-arch24 item 2). One book read in src/core/book serves doctor, step 2a and the gf-arch22 readers.
  - The walk uses lstat only. It never follows a symlink or descends through one.
  - A ledgered path is present only by an exact listing match through real directories.
  - Files are opened with O_RDONLY|O_NONBLOCK|O_NOFOLLOW plus fstat, and the hash is streamed.
  - At a ledgered path:
    - a symlink, FIFO, socket or device is FILE_MODIFIED. strategy.md gets OWNER_EDIT only when it is a regular file;
    - a directory is FILE_MODIFIED, and its contents are untracked;
    - a ledgered path below a symlink or file is FILE_MISSING, and the entry in the way is FILE_UNTRACKED at its own path;
    - an open that fails is FILE_MODIFIED, with the system error code in the message.
  - Untracked non-directory entries are FILE_UNTRACKED, blocking or not by location, and are never opened.
  - Directories are never findings, with two exceptions: a directory at a ledgered path, and one the walk cannot list. This confirms criterion 1 and the clone case.
  - A `.git` entry below the root is one FILE_UNTRACKED and is not descended into.
  - Core files:
    - a ledger that is not a regular file under a real .capdesk/ is CHAIN_BROKEN with no line. This covers QE re-review gap 4 for doctor;
    - a non-regular config is CONFIG_INVALID with no field;
    - a non-regular install.json, or an install-listed path that fails the spelling rules, is INSTALL_DRIFT.
  - Accepted residual: a directory swapped for a symlink between the listing and the open can make doctor hash one outside regular file, with no bytes output.
- SA-C08-2, autocommit (item 4):
  - Under git.autocommit false the UNCOMMITTED check does not run. The other checks run as before, the HEAD prefix rule included.
  - Value: the parsed boolean, otherwise true.
  - Edge: step 5 reads the config loaded at the head of step 3, before the change set is applied, as CAP-007 builds it. So an adopt that sets false is itself committed. This ratifies the build and adds one sentence to ADR-0004 step 5.
- SA-C08-3, chain rules (item 3), first failing line wins:
  - a. Genesis is required, so a 0-byte ledger is CHAIN_BROKEN at line 1.
  - b. Every line is an entry: UTF-8, LF-terminated, exactly the ADR-0004 keys (plus the ADR-0012 approval) and types, and files non-empty, sorted and unique. A torn line is never INTERNAL_ERROR.
  - c. The line bytes equal canonical JSON plus LF.
  - d. The links: seq, prev and hash.
  - e. Paths, below.
  - f. When HEAD holds the ledger, each HEAD line is on disk at the same line number, byte for byte. This catches a cut tail and a rewritten committed entry, in either autocommit mode.
  - The Capdesk-Ledger-Seq trailer was rejected: a hand commit has no trailer, and a rewrite of the same length is missed.
- SA-C08-4, slot: one CHAIN_BROKEN, with `file: .capdesk/ledger.jsonl` and `line` = the smallest failing line, which is the first bad seq. A cut tail gives the lines on disk plus 1. A non-regular ledger gives no line.
- SA-C08-5, beside CHAIN_BROKEN: no ledger-derived finding. Still reported: the config finding, INSTALL_DRIFT and GIT_FAILED.
- SA-C08-6, forged paths (item 3e): every files[].path must pass the writer's own spelling function and be well-formed Unicode. Otherwise that line is CHAIN_BROKEN, and the path is never read. A symlink on the path is disk state (item 2), not chain.
- SA-C08-7, lock (item 1): doctor takes no lock, never touches lock or lock.break, and writes nothing.
  - Concurrent writes can give transient findings. The docs and kit say to re-run before acting. Whether a reader can see a part-written append is UNKNOWN - verify.
  - The guard edge, ruled in ADR-0011 gf-arch24: FILE_UNTRACKED at exactly .capdesk/lock.break is non-blocking. doctor still reports it (criterion 7 holds), and adopt is still NOT_ADOPTABLE.
- SA-C08-8, git unreadable (item 5):
  - One GIT_FAILED with a fixed text ("git could not read the book's repository"). The two git checks are skipped, every other finding is still reported, and the exit is 1. This holds in both autocommit modes.
  - An unborn HEAD is not a failure: the HEAD prefix rule passes, and under true every ledgered path is UNCOMMITTED.
  - Allowed git calls are read-only: rev-parse, cat-file (no textconv or filters) and ls-tree. Nothing that writes .git or refreshes the index.
- SA-C08-9, result (item 6):
  - Findings go in errors[] with code, a fixed message, file, line or field where they apply, and a fixed hint per class.
  - ADR-0007 gf-arch15 is amended so that `file` is a data slot for a book path from a listing, the ledger or install.json.
  - Order: GIT_FAILED, CHAIN_BROKEN, the config findings in the config check's order, then by file byCodeUnit, then by code. Ties break on the raw bytes.
  - No cap (NFR-04).
  - A non-UTF-8 name is always FILE_UNTRACKED. `file` is decoded with U+FFFD, and the message says so as fixed text.
- SA-C08-10, UNCOMMITTED: one finding per ledgered path whose replayed state is not what HEAD holds, judged by the HEAD blob content.
  - The ledger file is not listed.
  - A path can be both FILE_MODIFIED and UNCOMMITTED.
  - Only doctor computes it. Step 2a does not.

## Follow-ups
- CAP-007, for Security/NFR at its review. These are not changed here.
  - (1) notABook uses stat, so a symlinked ledger passes the book check, and the writer appends and locks through a symlinked .capdesk or ledger (QE re-review gap 4). doctor and, once CAP-009 lands, step 2a report and refuse these. Recommended: the writer checks its fixed paths with lstat and opens the ledger with O_NOFOLLOW.
  - (2) config.ts and ledger.ts read with readFileSync, which follows links and blocks on a FIFO. Recommended: move them to the book read when CAP-008 lands it (the Tech Lead's call: CAP-008 or CAP-009), unless Security/NFR wants it in CAP-007.
  - (3) Item 3e follows the writer's spelling rules. If QE re-review gap 1 or rule e narrows them, a ledger that already holds such a path becomes CHAIN_BROKEN. Before M7 only test books can hold one.
  - (4) The step 5 config sentence ratifies the build.
- CAP-009 (step 2a, ADR-0011 gf-arch24):
  - it runs the same book read and chain rules, the HEAD prefix rule included;
  - it computes only blocking findings, with no UNCOMMITTED and no INSTALL_DRIFT;
  - when git is unreadable, it skips the HEAD rule and does not refuse on that ground;
  - errors[] is in doctor's order, with no cap;
  - a leftover guard no longer blocks: the FEAT-001 write-side row changes;
  - tests: a FIFO at a ledgered path refused without a hang; an emptied ledger refused, so no second genesis; a cut tail refused.
- Security/NFR:
  - forged entry paths are never read (3e);
  - the ancestor-swap residual;
  - whether cat-file, ls-tree or rev-parse reads core.fsmonitor is UNKNOWN - verify;
  - a huge regular file at a ledgered path costs time in proportion to its size (no cap; ADR-0011 cost note);
  - QE gap 8 (.git as a symlink or gitfile): doctor follows whatever is ruled.
- BA/PM and System Analyst:
  - the FEAT-001 rows marked "pending SA-C08-n" can take these rulings;
  - criterion 3 becomes exactly 1 finding, with line = the first bad seq;
  - the new cases are listed in the ADR-0004 gf-arch24 Consequences;
  - the Tech Lead re-sizes (M may become L).

## Open (UNKNOWN - verify)
- A part-written append seen by a concurrent reader.
- Whether any book reaches hundreds of findings. A cap would be an owner question, because it changes NFR-04's wording.
- core.fsmonitor and the read-only git calls.
- macOS name normalisation against the exact-name match. M0 core paths are believed ASCII, unverified.

Scan: grep -P over the five touched ADRs for the hidden-character class gave 0 lines each, and every added line is ASCII.

Board: CAP-008 can move In Design -> Ready for Dev once BA/PM folds the rulings into the criteria. The design is settled. The Architect makes no board edit here, per the brief.
