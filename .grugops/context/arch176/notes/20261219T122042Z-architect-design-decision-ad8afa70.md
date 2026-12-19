---
id: 20261219T122042Z-architect-design-decision-ad8afa70
kind: decision
by: architect-design
at: 2026-12-19T12:20:42.184Z
verified_by: 
confidence: high
refs:
  - CAP-176
  - CAP-178
  - ADR-0004
  - ADR-0011
  - ADR-0026
  - NFR-03
  - NFR-10
  - NFR-14
  - 3eb6310b
  - 5032b82e
supersedes: 
seal: sha256:e076e61a2afc772f3c1d3058ebf47a5c901e14544e3535a9de7e6b1a0124cd91
---

D-176-1 and D-178-1 answered (routing 3eb6310b). Both go BA/PM's way (option A). The ADR texts below are **drafts**: nothing is edited, and neither ticket is ready until the owner says yes.

| Question | Answer | Owner's yes |
|---|---|---|
| D-176-1 | **A.** The hints name the remedy, only in a folder that holds nothing but what an unfinished `init` leaves. capdesk deletes nothing | Draft 1 (ADR-0026, 0004, 0011) |
| D-178-1 | **A.** Accept the limit and write it down, with one case that BA/PM's reason did not cover | Draft 2 (ADR-0004) |

## Questions for the owner
1. **Draft 1:** If `capdesk init` stops halfway, may capdesk tell you to move everything except `.git` out of that folder and run `init` again, instead of today's hints, which lead in a circle?
2. **Draft 2:** Do you accept, as a known and very rare gap, that if another program swaps the ledger file while capdesk is writing, the command can report success although its entry is lost, and that in one special case `doctor` does not notice either?

I recommend yes to both.

## D-176-1: say it
**How it is recognised.** All of these must hold; anything else, or any failed read, keeps today's text:
- `.capdesk` is a real directory, and the ledger is absent, empty, or one line with no line feed;
- every other file is one of the six files `init` writes, byte for byte as `init` writes it, or capdesk's temp file for one of them holding the start of those bytes, or `.capdesk/lock`;
- every directory is one `init` makes; no link and no other entry;
- `.git` is a repository git can read, with no commit at HEAD. `init` makes `.git` before `.capdesk`, so an unfinished `init` always has it.

**Why it is safe for a real book.** One price file, stored version, instrument, note or draft is enough to keep today's text. If it were ever wrong, the remedy only moves files that hold nothing of the owner's, and `.git` stays.

**Rejected.**
- **B, clean up after a fault:** does not cover a kill, and adds code that deletes in the owner's folder.
- **C, a second `init` continues:** it would have to cut ledger bytes and take over a lock, and it changes the racing-`init` rule. It can come later on the same recognition.
- **"Delete the folder":** moving does the same and cannot lose anything.
- **Change the hint wherever `.capdesk` exists without a ledger:** moves existing lines in `cap087-book-check.test.ts`. See "Left over".

**Measured** with a throwaway prototype on b9a50b45 (built CLI, Node 26.15.1, Linux, tmpfs):
- A fault and a SIGKILL at each of the 62 file calls of `init`, plus half writes, in a new folder and in one with an empty repository: 280 stops.
  - 252 stopped halfway. `doctor` and the second `init` both gave the new hint; after following it, `init` exited 0, `doctor` had 0 findings and the ledger 1 entry, in all 252.
  - 8 stopped before `.capdesk` existed: `init` again just worked. 20 stopped after the whole entry was written: a whole book, today's texts.
- Real books (a price file; only an instrument), ledger emptied, cut or removed, with HEAD, without `.git`, and with a new empty `.git`: 18 cases, never the new hint, files unchanged. A healthy book: `BOOK_EXISTS` as today.
- A book holding only what `init` wrote, with its ledger damaged and a new empty `.git`, does get the hint. Nothing is lost there.
- Light tests in `test/cli` and `test/core/book`: 3556 passed, 4 failed. All 4 need a git checkout, which my copy was not. So no existing line there moves. Not run: the other test folders, heavy tests, lint, macOS.

## D-178-1: accept, and say it truthfully
**Correction to the BA/PM reason "it does not stay hidden".** That holds when the ledger is replaced by its copy from just before the write. It does not always hold for an **older** copy. Measured: adopt `strategy.md` as v1, then v2, then put v1 back and adopt while the ledger from after v1 is swapped in. The adopt exits 0, its entry and the v2 entry are gone, and `doctor` is clean. 4 of 4 (swap before the write or after the close, autocommit on and off).

**ADR-0004 is also too broad today.** gf-arch69 says a race on the ledger during the commit ends in `CHAIN_BROKEN`. When the file on disk is replaced before git reads it, HEAD and disk agree, so there is no `CHAIN_BROKEN`.

**What a check costs.** Comparing the open file with the path (`fstat` and `lstat`) takes about 1.3 microseconds. The cost is in the code: a new message pair, tests, docs, size S.
- **Right after the append** (BA/PM's B) it covers almost nothing: append open to close took 0.06 ms, close to exit 40 ms with autocommit on (medians of 30, tmpfs, where fsync is nearly free; a real disk is `UNKNOWN - verify`).
- **At the end of the write, after the commit,** with the ledger still open, it would cover nearly all of it. That is the one to build if this is ever wanted.

**Weighed against NFR-03.** It is a real exception to "every core write is in the ledger", so it must be written down. I still accept it: it needs a second program to replace the ledger within milliseconds, and the silent case also needs an older ledger and a file put back to its older bytes. Anyone who can do that can rewrite the ledger between two commands too. **Build the end check before the first unattended writer (M2 `monitor`), or at the first real report.**

## Draft 1 (marked "(D-176-1)")
**ADR-0026**
1. **Status**, after the last bullet (OQ-170-1):
   > Amended <date>, owner-approved (Architect/Design, task arch176; CAP-176, D-176-1 option A). After an `init` that did not finish, the hints name the way out. A new section, "(D-176-1) An `init` that did not finish", holds the rule; the `BOOK_EXISTS` row and the gf-arch53 absence bullet each gain a sentence. No new code or exit, and capdesk deletes nothing.
2. **Table, row `BOOK_EXISTS`**, end of Detail:
   > (D-176-1) In a folder with an unfinished `init`, the same code with its own message and hint.
3. **gf-arch53, bullet "An absence"**, at the end:
   > (D-176-1) In a folder with an unfinished `init`, the hint is the unfinished-`init` hint; the message does not change.
4. **New section**, after the `init` target check rules (gf-arch21, gf-arch55, gf-arch56):
   > **(D-176-1) An `init` that did not finish (CAP-176).**
   > - **The state.** All of these hold: `.capdesk` is a real directory; the ledger is absent, empty, or holds no line feed; every other file is a file `init` writes with exactly the bytes `init` writes (any `--dispatch` value), or the writer's temp file for one of them holding a prefix of those bytes, or a regular `.capdesk/lock`; every directory is one `init` creates; there is no other entry, `.git` at the root apart; and git reads `.git` as a repository whose HEAD is unborn. Any other entry, other byte or failed read means it is not this state.
   > - **The hint**, fixed ASCII, one constant: `capdesk init did not finish in this folder: if no capdesk process is running, move everything except .git out of it, hidden files too, then run capdesk init again`.
   > - **Where.** `NOT_A_BOOK` for an absent ledger, in both forms of the book check. `CHAIN_BROKEN` at line 1, for every command that carries the finding (ADR-0011). `BOOK_EXISTS` from `init`, with the message `an unfinished book is in <dir>`. A racing `init` that loses the mkdir keeps today's text.
   > - **How it reads.** Files through the book read with a small bound, directories listed without following a link, git last and through `gitRead` only. It runs only when the ledger is absent or fails at line 1, and for `init` when `.capdesk` exists. It writes nothing.
   > - **Residual (LOW, owner architect-design).** A book that never got past its genesis bytes and whose ledger and git history are both gone looks the same. Nothing in it is the owner's. A later version that writes other genesis bytes does not recognise an older unfinished `init`, which then gets today's text.
5. **Alternatives**, at the end:
   > - (D-176-1) **A failing `init` removes what it made.** Rejected. It does not cover a kill, and it adds code that deletes.
   > - (D-176-1) **A second `init` continues.** Not chosen. It must cut ledger bytes and take over a lock. It may come later on the same state check.
6. **Consequences**, at the end:
   > - (D-176-1) CAP-176 builds the state check, its three uses and one Recovery bullet in `docs/commands.md`. BA/PM words the criteria.
7. **Rollback**, at the end:
   > (D-176-1) The state check is code with no stored format. Dropping it with its tests and docs brings back today's hints.

**ADR-0004**
1. **Status**, last:
   > Amended <date>, owner-approved (Architect/Design, task arch176; D-176-1). gf-arch24 item 3a gains one sentence. The rule is in ADR-0026 (D-176-1).
2. **gf-arch24 item 3a**, after "doctor does not tell an emptied ledger from one that never had an entry.":
   > (D-176-1) One case is told apart, for the hint only: a folder that holds nothing but what an unfinished `init` leaves (ADR-0026, D-176-1).

**ADR-0011**
1. **Status**, last:
   > Amended <date>, owner-approved (Architect/Design, task arch176; D-176-1). `CHAIN_BROKEN` at line 1 in a folder with an unfinished `init` carries the hint of ADR-0026 (D-176-1). The code, message, `file`, `line` and blocking do not change.
2. **gf-arch69 G3, bullet "It is one hint for every `CHAIN_BROKEN`, as before."**, at the end:
   > (D-176-1) One exception: an unfinished `init`, where git holds no ledger to restore.

D-79-1 (a hint for a ledger that cannot be read) is separate: that finding has no `line`.

## Draft 2 (ADR-0004, marked "(D-178-1)")
1. **Status**, last (after Draft 1's line if both pass):
   > Amended <date>, owner-approved (Architect/Design, task arch176; CAP-178, D-178-1 option A). gf-arch67 item 6 names the ledger file replaced during a write as an accepted limit, and corrects the gf-arch69 bullet. No code changes.
2. **gf-arch67 item 6**, a new bullet after the "(gf-arch69) This stays the rule" bullet:
   > - (D-178-1) **The ledger file replaced during a write. Accepted (LOW, owner architect-design); an exception to NFR-03.** Another program renames a file over `.capdesk/ledger.jsonl` after the append opened it and before the command ends. The command can exit 0 and print its `seq` while the entry is in neither the ledger on disk nor HEAD.
   >   - Replaced by the ledger as it was before the write: doctor and the next write name each file the lost entry recorded.
   >   - Replaced by an older ledger: the same, except for a file whose bytes equal what that older ledger records for it. If that holds for every file, nothing reports the loss, and doctor exits 0 (measured with `ledger adopt`).
   >   - gf-arch69's "doctor and the next write's step 2a then refuse with `CHAIN_BROKEN`" holds when HEAD and the disk differ. When the disk file is replaced before git reads it, they agree, and rule f has nothing to find.
   >   - Revisit before the first unattended writer (M2 `monitor`), or at the first real report. The check to add then is at the end of the write, after the commit, with the ledger still open: the open file and the path are the same file.
3. **Alternatives**, at the end:
   > - (D-178-1) **Check right after the append that the entry is on disk.** Not chosen. The commit that follows is the far longer part of the window, and it stays open.
   > - (D-178-1) **Check at the end of the write.** Not chosen now. It is cheap to run and covers nearly all of the window, but not a file changed in place or replaced after the check. It needs a new message pair, tests and docs for a case that needs a second program in the same milliseconds.

## Criteria that can be fixed (BA/PM edits, after the owner's yes)
**CAP-176:** all five. Size S holds.
- **1, 2, 4, 5:** as written. In 1, "what the output says" is the one new hint.
- **3:** as written. Please add a book whose only change is one instrument, and a `.git` made new and empty: those are the closest to the unfinished state.
- Suggested extra stop: a kill halfway through one of the six files, which leaves a temp file.
- Drop the sentence about option B after criterion 5, and the open question. CAP-168 still has to merge first.

**CAP-178:** option A, size XS, no code. Criteria 2 to 6 go. Criterion 1 needs new words, because "doctor and the next write report the file" is not always true:
> **Given** ADR-0004, **then** gf-arch67 item 6 names a ledger replaced during the append or the commit, says that the command can exit 0 without its entry, names the case that `doctor` does not report, the risk owner and when to revisit. No file under `src/` changes.

Writing Draft 2 into the ADR meets it, so the ticket can close with that edit.

## Left over, for BA/PM
A real book whose ledger file was **deleted** still gets "run capdesk init there" from `doctor`, and `init` says `BOOK_EXISTS` (6 of the 18 real-book cases above). No file is touched, but the hint is wrong. Fixing it moves existing lines in `cap087-book-check.test.ts`, so it needs the owner by name. It is outside CAP-176's seven stops.

## Next
Orchestrator: the two questions to the owner. After a yes, an Architect task writes the drafts in, and BA/PM updates the two tickets. No board move by me. OQ-176-1 (M0) stays the owner's and is not affected.
