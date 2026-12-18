---
id: 20261218T233625Z-architect-design-decision-8d470eb9
kind: decision
by: architect-design
at: 2026-12-18T23:36:25.026Z
verified_by: 
confidence: high
refs:
  - CAP-171
  - CAP-041
  - CAP-009
  - ADR-0011
  - ADR-0004
  - ADR-0036
  - NFR-04
  - NFR-10
  - NFR-14
  - b27a7757
  - 640749b3
  - 816fef2f
  - d483d3b3
supersedes: 
seal: sha256:1fde3810fc96a24ac908553258b1822374e67a9a1dc5e3b60d82ec0fb27d00ea
---

**OWNER DECISION NEEDED (D-171-1). I recommend A, in a narrow form: refuse only when the ledger cannot be shown to be the committed one.** Nothing is applied; all ADR and docs text below is a draft. The question in plain words is at the end.

"Probed" means: scratch builds of c3ef3039 (CAP-041) and of a prototype of A, throwaway books, Node 26.15.1, git 2.53.0, Linux.

## What I found beyond the ticket
1. **Three states have this fault, not one.** HEAD's ledger object missing, damaged, or not readable (mode 000) all give the ticket's result. So does a packed book without that object.
2. **A slow git read does it too, with an intact `.git`.** Each git read in the scan has a 10 s limit. I stalled one read (`rev-parse HEAD`, `ls-tree` or `cat-file -s`) during a write to a book where `doctor` gave `CHAIN_BROKEN`. The write exited 0 and `doctor` was then clean. Security's reason for LOW ("it needs write access to `.git`") does not cover this case. It needs a changed ledger and a 10 s stall at the same moment, so it is still unlikely.
3. **ADR-0011 is right for the other git faults.** With `.git` removed, HEAD's commit or a tree object missing, or a garbage branch ref, the commit fails with `GIT_FAILED` under autocommit, and the evidence stays.
4. **The repair of an unchanged ledger happens only under `git.autocommit: true`.** Under `false` nothing is committed, so the object stays missing.

## Option A, as I recommend it
**Rule.** A write is refused when HEAD is there to compare with and the comparison could not be made:
- git names HEAD's ledger but cannot give its content, and the ledger on disk is not proven to be the same; or
- one of the scan's git reads ran into the 10 s limit before the comparison was done.

**The narrower refusal keeps the repair.** git's object id is a hash of the content. If the whole ledger on disk hashes to the id HEAD names, it is the committed ledger, and the write goes on without the object. Probed: an unchanged book with the object missing, damaged, unreadable or absent from its pack still writes with exit 0, and `doctor` is clean afterwards.

**Where the repair is lost.** If the disk ledger holds entries HEAD does not have (autocommit off, or an earlier failed commit), the hash of the whole file cannot match, and the write is refused even though nobody changed anything. With autocommit off, the first write after the owner's commit passes and the second is refused. Committing the book with git ends it (probed for the failed-commit case).

**Result**
- `GIT_FAILED`, exit 1, exactly one error, no `file`, `warnings[]` holds the lock warnings only. No new code.
- Message: `nothing was written: git could not read the committed ledger to compare it`
- Hint: `run the command again; if it still fails, restore .git from the newest backup or copy of the book, then run capdesk doctor`
- Order: after the blocking findings (which are reported as today), before the config check. It holds in every mode of `onLocked`, whatever `git.autocommit` says.
- `doctor` and the read commands do not change.

**Probed on the prototype:** `prices set`, `ledger adopt`, `adapter generate` and `run start`, autocommit on and off, changed ledger with the object missing. All 8 were refused, with every file, the index and HEAD unchanged, no lock left, and no object id or ledger text in the output. With the object back, `doctor` gives `CHAIN_BROKEN`.

**The cost: A changes accepted tests and a criterion.** CAP-009 criterion 21 says that `ls-tree`, `cat-file -s` and `cat-file blob` "failing or timing out" does not refuse a write. Six cases in `test/core/book/step2a.test.ts`, all under "a git failure never refuses a write", turn red:
- `cat-file blob` failing, and timing out, after a failed proof;
- `ls-tree`, `rev-parse --git-dir` and `rev-parse HEAD` timing out;
- "a fresh book: headState timing out gives no refusal".

The other cases there stay green. CAP-171 criterion 5 ("no existing assertion is weakened or removed") cannot hold with A as written; the owner's yes must cover these six by name. I ran 27 light test files on the prototype, 416 tests, with 8 failures: these six, one that needs a git checkout, and `doctor-seam-timeout.test.ts`, which failed only because my prototype added a field to `headState`'s result. The real build must keep that result as it is.

## Option B
No code. The ADR says what really happens, and the risk is accepted as LOW.

## Trade-off
| | A (narrow) | B |
|---|---|---|
| Changed ledger, comparison not possible | refused, evidence kept | committed, evidence lost |
| Unchanged ledger, object unreadable | still repairs itself when all entries were committed | still repairs itself |
| A git read over 10 s | the write must be run again, unless the ledger is proven the same | the write goes on unchecked |
| Work | size S: `git.ts`, `doctor.ts`, `writer.ts` (about 60 changed lines in the prototype), tests, docs | XS, ADR text |
| Accepted tests changed | 6 | 0 |

**Why A.** The check exists to keep the evidence of a changed ledger, and finding 2 shows that evidence can be lost without anyone touching `.git`. The refusal is rare and changes nothing in the book.

**Rejected**
- **Refuse every time the object cannot be read.** Simpler, but it stops a healthy book that repairs itself today.
- **Also accept a match at an earlier line end,** which would keep the repair when entries are uncommitted. It hashes the ledger once per line: about 45 s for 20,000 entries (calculated from 4.5 ms per hash, 600-byte entries).
- **Write the entry but skip the commit.** It adds entries to a ledger that may be changed, as in option B of D-041-1.
- **Refuse on every git failure.** The other faults already end in `GIT_FAILED` under autocommit, and CAP-009 criterion 16 pins the `.git` removed case.

## ADR text for option A
**ADR-0011, Status:** "Amended <date>, owner-approved (Architect/Design, CAP-171; owner item D-171-1, option A; note <id>). A write is refused when HEAD's ledger is there but could not be compared. The edits are marked "(CAP-171)"."

**ADR-0011, "What the step 2a scan is", third bullet.** Keep it and add at the end:
"(CAP-171) That holds when git cannot make the commit either: git is not installed, `.git` is missing or is not a repository, or HEAD's commit or a tree is missing. Two cases refuse instead, because there the commit can succeed, and it would replace the only copy that shows the change:
  - HEAD's tree names a ledger blob that git cannot give (missing, damaged, unreadable, or the read timed out), and the git blob id of the whole disk ledger is not that blob's id. When the ids are equal, the disk ledger is the committed one and the write goes on; under `git.autocommit: true` its commit stores the ledger again.
  - Any other git read of the scan timed out (ADR-0004 gf-arch48).

  The refusal is exit 1 with exactly one `GIT_FAILED`, with its own fixed message and hint and no `OUT_OF_BAND_PENDING`. It comes after the blocking findings and before the config check, in both `git.autocommit` modes, and it also applies to `ledger adopt` and `adapter generate`. Nothing is written. A healthy ledger with entries that HEAD does not hold is refused too, because its id cannot match; the owner restores `.git`, or checks the ledger and commits it with git."

**ADR-0004, rule f (gf-arch52), "Failures are unchanged".** Add: "(CAP-171) Step 2a no longer skips the rule in every such case: ADR-0011 (CAP-171) says when it refuses."

**ADR-0004, Alternatives (gf-arch77), the line "Rule f's blob read".** Add: "(CAP-171) A failed read of that blob now refuses the write unless the disk ledger has the blob's id, so this mapping would no longer loosen the refusal."

## ADR text for option B
**ADR-0011, Status:** "Amended <date>, owner-accepted risk (Architect/Design, CAP-171; owner item D-171-1, option B; note <id>). Corrects what happens to a write when the HEAD comparison is skipped. No behaviour changes."

**ADR-0011, the same bullet.** Replace the sentence "The write then goes on as CAP-007 builds it: ..." with:
"The write then goes on. Under `git.autocommit: true` it ends `GIT_FAILED` at step 5 when git cannot make the commit: git is not installed, `.git` is missing or is not a repository, or HEAD's commit or a tree is missing. (CAP-171) It does not end so when only HEAD's ledger blob is missing, damaged or unreadable, or when a git read of the scan timed out. Then the commit succeeds. An unchanged ledger is stored again, which repairs the book. A changed ledger is committed, the write exits 0 with no warning, and doctor no longer reports the change, even after the blob is put back. Under `git.autocommit: false` nothing is committed, and doctor gives `CHAIN_BROKEN` once the blob can be read. Accepted as LOW, owner architect-design: it needs a changed ledger together with a damaged `.git` or a git read of more than 10 s, and whoever can write to `.git` can commit a changed ledger directly."

ADR-0004 needs only the limit below.

## The corrected limit, for either option
816fef2f was incomplete: it missed changes to uncommitted entries, a moved or deleted branch, a replaced `.git`, and a forged object. Each was probed, on both builds.

**Home: ADR-0004, item 3, directly after "The honest limit stays".**
"(CAP-171) **Ledger changes that stay undetected.** The chain has no key, so a ledger rewritten with valid hashes is found only by comparing it with the ledger in git HEAD. When the files in the book fit the changed ledger, no command reports these as a broken chain:
  1. **The change is only in entries that HEAD's ledger does not hold:** an entry added at the end, or an uncommitted entry changed or removed. Under `git.autocommit: false` that is every entry since the owner's last commit. After `.git` is restored from an older backup, it is every entry newer than the backup.
  2. **HEAD no longer holds the true ledger:** someone committed the changed ledger with git, moved or deleted the branch, or replaced `.git`. doctor can give `UNCOMMITTED` until the next write commits, and nothing after that.
  3. **A forged git object** stands behind the id of HEAD's ledger (gf-arch77). `git fsck` reports it.

  Whoever makes such a change and adds a matching install record can make `adapter generate` remove an unledgered file inside the book. That person can already delete the file directly. Accepted as LOW, owner architect-design."

**Option B only, after item 3:** "4. **HEAD's ledger could not be read during a write** (its blob is missing, damaged or unreadable, or a git read timed out), and the write committed the changed ledger. Before that write, doctor gives `GIT_FAILED`, or `CHAIN_BROKEN` when git was only slow. See ADR-0011 (CAP-171)."

**Pointers.** ADR-0011, at the end of the `adapter generate` line under "Exempt from step 2a", and ADR-0036, as a Pointer line for decision 5: "Which ledger changes stay undetected is in ADR-0004 item 3 (CAP-171)."

## For A, what follows after the owner's yes
**Docs (`docs/commands.md`)**
- Out-of-band edits: replace "A git failure never stops a command: the git checks are skipped." with "After a git failure the git checks are skipped and the command goes on, except for the write described next."
- After the "A write" paragraph, add: "Every writing command except `init` is also refused, exit 1 with one `GIT_FAILED` and nothing written, when git could not read the committed ledger (it is missing or damaged in `.git`, or git took more than 10 seconds) and capdesk cannot show that the ledger on disk is the same."
- Recovery, a new bullet: "**After `nothing was written: git could not read the committed ledger to compare it`:** run the command again. If it still fails, restore `.git` from the newest backup or copy of the book and run `capdesk doctor`. With no backup, check `.capdesk/ledger.jsonl` yourself and commit it with git. Only the owner should do this: after that commit, capdesk can no longer report an earlier change to it."
- Codes table, `GIT_FAILED`: add "every writing command except `init`, when the committed ledger could not be compared".

**BA/PM, in CAP-171**
- Criterion 1: code `GIT_FAILED`, exit 1. Add the damaged and unreadable object and one timed-out read.
- Criterion 2: when all entries were committed, the write exits 0, and under autocommit `doctor` is then clean. With uncommitted entries it is refused. Restoring an older `.git` leaves `UNCOMMITTED` until the next write.
- Criterion 5: name the six test cases.
- FEAT-001 line 141: its last sentence says a write's step 2a "does not refuse on that ground". Limit it to the cases ADR-0011 still names.

**Order.** After CAP-041 merges, as the ticket says.

**NFRs** (owner architect-design): NFR-04 and NFR-10 improve with A; NFR-14 holds. With B, NFR-04 keeps this gap as an accepted risk.

## Not checked
macOS, an older git, the full suite, heavy files, lint. In a partial clone the commit failed with `GIT_FAILED` on both builds, with the ledger changed or not; I did not look into why.

## The question for the owner (D-171-1)
Before every write, capdesk compares the book's ledger with the last copy saved in git. That is how it notices that someone changed the ledger, for example the text of one of your approvals. Sometimes git cannot hand over that copy, because a file inside `.git` is missing or damaged, or because git takes longer than 10 seconds. Today capdesk then skips the comparison and saves anyway. If the ledger had been changed, the changed version becomes the saved one, and capdesk never reports it. This is unlikely, and Security rates it LOW. What should capdesk do?

- **A. Stop and write nothing (recommended).** You run the command again, or restore `.git` from a backup. If capdesk can show that the ledger is exactly the saved one, it carries on and repairs the book as it does today. A book with entries that are not yet saved in git can be stopped even though nothing is wrong with it. Choosing A also approves changing the ADR-0011 rule, the last sentence of CAP-009 criterion 21, and the six tests listed above that now expect the write to go on.
- **B. Leave it as it is, and write the risk down.** No code changes. In this rare case a changed ledger can be saved without anyone being told.
