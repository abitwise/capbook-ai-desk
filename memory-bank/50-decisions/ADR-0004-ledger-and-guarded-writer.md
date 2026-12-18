# ADR-0004: Ledger entry format, guarded writer and git auto-commit (O-13, part 2)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch).

Amended by ADR-0011 (pending out-of-band edits block writes, `ledger adopt` rules, crash recovery is revert and re-run) and ADR-0012 (optional `approval` field on ledger entries).

Corrected 2026-11-27 (subtask gf-arch3, owner decision 8): the example entry below listed `unknowns.yaml` for `positions import`. A refused import writes nothing, and a successful import does not write `unknowns.yaml`, so the example now shows what a successful import writes (ADR-0006, ADR-0014). Paths in every stored record are POSIX (ADR-0016).

Amended 2026-11-28 (Architect/Design, subtask gf-arch21). This answers the CAP-007 open points routed to the Architect:
- Q3 of the Tech Lead plan (context `cap-007`, note 20261128T213939Z-tech-lead-decision-0ac65d46);
- from the Tech Lead re-plan (note 20261128T222004Z-tech-lead-decision-82060276): Q8 (QE gap 4b), Q9 (QE gap 10) and where the F3 break guard lives.

The QE verdict is note 20261128T221424Z-qe-e2e-observation-1490b1b5. A new section, "(gf-arch21) Writer codes, recordable paths, deletes and the lock break", holds the rules. Steps 2 and 5 each gain one sentence. The edits are marked "(gf-arch21)". The four codes the Tech Lead proposed are ratified, and no other code is added.

Amended 2026-11-28 (Architect/Design, subtask gf-arch24). Answers System Analyst SA-C08-1 to SA-C08-10 for CAP-008 (context `cap-008`, note 20261128T225619Z-system-analyst-observation-6d029a38), with the BA/PM gaps d to f (context `gf-plan14`, note 20261128T224318Z-ba-pm-decision-61307837), CAP-007 QE gap 9 (note 20261128T221424Z-qe-e2e-observation-1490b1b5) and QE re-review new gap 4 (note 20261128T230230Z-qe-e2e-observation-a7e0fb15). A new section, "(gf-arch24) doctor: how it reads, what the chain covers, git and the result", holds the rules. Step 5 gains one sentence, and the doctor paragraph gains a pointer. The edits are marked "(gf-arch24)". No new code. The CAP-007 rules are not changed. The guard's place in the blocking set is in ADR-0011 (gf-arch24), and the `file` data slot in ADR-0007 (gf-arch24).

Amended 2026-11-29 (Architect/Design, subtask gf-arch29). Answers the BA/PM question on CAP-008 criterion 28 (context `gf-plan24`, note 20261129T105646Z-ba-pm-decision-ec1aa826), which carries the doctor half of the fix direction for CAP-007 Security/NFR risk N1 (context `cap-007`, note 20261129T104544Z-security-nfr-decision-8ec321b2). A `.capdesk/lock` that is not a regular file is one `FILE_UNTRACKED` with a fourth fixed hint. gf-arch24 item 2 (the walk) and item 6 (the hints) are amended, and the doctor paragraph gains one sentence. The edits are marked "(gf-arch29)". No new code. The writer rules and ADR-0011 are not changed: the blocking class follows from ADR-0011's "minus the ignored paths of ADR-0004".

Amended 2026-11-29 (Architect/Design, subtask gf-arch32). Answers CAP-066 Q2, the part about doctor (context `gf-plan26`, note 20261129T113710Z-ba-pm-decision-c71852b6), and gives the book read its bounds for CAP-015 Security/NFR N4 (context `cap-015`, note 20261129T113332Z-security-nfr-decision-de1895b0). gf-arch24 items 2 and 6 each gain one bullet, and Consequences gains one, all marked "(gf-arch32)". No new code. doctor's own findings stay uncapped.

Amended 2026-11-29 (Architect/Design, subtask gf-arch34). Answers CAP-069 P1 to P4 (context `gf-plan27`, note 20261129T115340Z-ba-pm-decision-39b0c2ee), the file-mode gap C4 of the CAP-015 Compliance check (context `cap-015`, note 20261129T113703Z-compliance-officer-decision-0c8593ba). A new section, "(gf-arch34) File and directory modes", holds the rules. Alternatives, Consequences and Rollback each gain lines marked "(gf-arch34)". No new code, and no file format changes. Ruling 4 waits for the owner's approval.

Amended 2026-11-29 (Architect/Design, subtask gf-arch45). Answers CAP-008 QE gap 7 (engineer D1; context `cap-008`, note 20261129T201517Z-qe-e2e-observation-0beb91ac) and the Tech Lead's proposed line (note 20261129T202635Z-tech-lead-decision-78ba28ac). gf-arch24 item 2 gains two bullets for an absent listed install path and a changed one, and the doctor paragraph now says only unchanged listed paths are ignored, as item 2 already did. The edits are marked "(gf-arch45)". A clarification of what doctor reports: no new code, and no command refuses anything it did not already refuse under item 2.

Amended 2026-11-29 (Architect/Design, subtask gf-arch48). Gives the fix direction for CAP-008 Security/NFR S-1 and S-2 (context `cap-008`, note 20261129T211226Z-security-nfr-decision-316927bd), ruled FIX by the Orchestrator (note 20261129T211341Z-orchestrator-decision-5db0f63f). gf-arch24 item 5 gains two bullets, "No lazy fetch" and "A time limit". Alternatives, Consequences and Rollback each gain lines. The edits are marked "(gf-arch48)". No new error code, no new hint, and no git version floor. A git version floor is an owner proposal in context `gf-arch48`, not part of this ADR.

Amended 2026-11-30 (Architect/Design, subtask gf-arch52). Rules CAP-009 Q4 (context `cap-009`, note 20261130T003010Z-tech-lead-decision-a1757f4f): the HEAD-ledger half of CAP-008 QE gap 3 (context `cap-008`, QE note 20261129T201517Z-qe-e2e-observation-0beb91ac, Security/NFR note 20261129T211226Z-security-nfr-decision-316927bd, Orchestrator notes 20261129T202734Z-orchestrator-decision-7702dfdf and 20261129T230515Z-orchestrator-decision-511a6494). Rule f (item 3f) gains one bullet, and Consequences gains lines, all marked "(gf-arch52)".
- The bullet says how rule f is computed, so that gitRead's 64 MiB output limit no longer turns a healthy book into a failed git read. The rule itself is not changed.
- No new code and no new hint. Item 5's allowed reads are unchanged: `cat-file -s` is `cat-file`.

Amended 2026-11-30 (Architect/Design, subtask gf-arch54). Rules the cost of step 2a's chain check (CAP-009, context `cap-009`, engineer note 20261130T020107Z-software-engineer-decision-dbe42264 and Orchestrator ruling 20261130T020208Z-orchestrator-decision-7fdd0ffa). Rule f (item 3f) gains one bullet, and Alternatives and Consequences each gain lines, all marked "(gf-arch54)".
- No rule changes. Rules a to f still run on every line, in doctor and in step 2a. The lines HEAD holds are not skipped.
- The cost is cut in the escape pass that canonical JSON uses (ADR-0002, gf-arch54). The output is the same bytes.
- Skipping rules c and d over the HEAD-proven prefix would weaken a tamper guarantee. It is an owner proposal in context `gf-arch54`, not part of this ADR.

Amended 2026-11-30 (Architect/Design, subtask gf-arch55). Rules CAP-090, which comes from CAP-087 Security/NFR R1 (context `cap-087`, note 20261130T022544Z-security-nfr-decision-2313b288; BA/PM context `gf-plan59`, note 20261130T022855Z-ba-pm-decision-8ca941de). Step 6 gains one sentence. Alternatives, Consequences and Rollback each gain lines. All are marked "(gf-arch55)".
- The release removes our own lock when the root or `.capdesk` can be searched but not listed. This is option (b).
- No new code, no new message or hint, and the ADR-0026 refusal order is unchanged. The write refuses as it does today; only the leftover lock goes.
- How a lock is taken, judged stale, broken or kept when it is not ours is unchanged.

Amended 2026-11-30 (Architect/Design, subtask gf-arch67). Rules CAP-097 Security/NFR R-S4 (context `cap-097`, note 20261130T115357Z-security-nfr-decision-a406d14a; QE note 20261130T114432Z-qe-e2e-decision-d000e758, G4): the commit can hold bytes that differ from the ledger. A new section, "(gf-arch67) The commit holds what the ledger records", holds the rule. Step 5 gains one sentence, and Alternatives, Consequences and Rollback each gain lines. All are marked "(gf-arch67)".
- Step 5 checks HEAD against the ledger after its commit, and a mismatch is `GIT_FAILED` with a second fixed message and hint.
- Staging the written bytes does not close the window, and neither does a check of the staged blob before the commit, because a pathspec commit reads the work tree again (measured).
- No new code, exit, stored format or product rule. Within the Architect's rules; it does not need the owner.

Amended 2026-11-30 (Architect/Design, subtask gf-arch69). Rules two LOW follow-ups of the CAP-104 reviews (context `cap-104`): Security/NFR R-104-S1 (note 20261130T130027Z-security-nfr-decision-cb12bfe9) and QE G3 (note 20261130T125339Z-qe-e2e-decision-026bbc43). gf-arch24 item 5 gains one bullet, "No replace refs". The rule f remedy line, gf-arch67 item 6, Alternatives, Consequences and Rollback each gain lines. All are marked "(gf-arch69)".
- R-104-S1: the CLI entry sets `GIT_NO_REPLACE_OBJECTS=1` next to `GIT_NO_LAZY_FETCH=1`. No git argument changes. Within the Architect's rules; it does not need the owner.
- G3: the check after the commit is not extended to the ledger file. The `CHAIN_BROKEN` hint changes instead, in ADR-0011 (gf-arch69). The owner signs only the existing test lines it moves.

Amended 2026-11-30 (Architect/Design, subtask gf-arch77). Rules the CAP-107 Security/NFR review (context `cap-107`, note 20261130T215604Z-security-nfr-decision-b133bd22). The gf-arch69 "What it does not cover" bullet is corrected, and a "Forged objects" bullet follows it. Alternatives and Consequences each gain lines. All are marked "(gf-arch77)".
- **Correction.** The gf-arch69 sentence "alternates or `GIT_OBJECT_DIRECTORY` cannot change the bytes behind an object id" is false. git does not re-hash the bytes `cat-file` returns, so a forged loose object, pack or alternate can change them (measured by Security/NFR, and here).
- **R-107-SEC-1 (LOW) is accepted, not hardened.** Every reader that resolves the id gets the same bytes as capdesk, and `git fsck` and a push report the damage. Re-hashing what `headBlob` reads is sized in Alternatives. It becomes the rule if a forged object is ever measured to give capdesk and the owner's plain git different bytes.
- **Docs follow-up.** The Recovery bullet reads git with replacement refs off and restores from HEAD. The write paragraph says which two variables the hooks inherit. The exact text is in Consequences. It is one ticket after CAP-107 merges, and it moves one assertion line of CAP-107's own test, which needs the owner's sign-off by name.
- No code, error code, exit, hint or stored format changes.

Amended 2026-12-01 (Architect/Design, subtask gf-arch78). Rules class B2 of the red CI on main (context `ci-red-diag`, QE note 20261201T065659Z-qe-e2e-decision-13e36fb9). On macOS, a socket swapped in after the `lstat` gives "cannot be read (UNKNOWN)" where CAP-008 criterion 30 and CAP-080 criterion 4 ask for "is not a regular file". The "Opening a file" list of gf-arch24 item 2 gains one bullet, and Alternatives, Consequences and Rollback each gain lines. All are marked "(gf-arch78)".
- **Cause.** On Darwin, open(2) on a socket fails with EOPNOTSUPP (102). libuv has no entry for that errno, so Node sets `code` to "UNKNOWN", and the CAP-080 branch, which tests for the code "EOPNOTSUPP", never fires. The socket is still refused and 0 bytes are read. Only the reason and the message are wrong.
- **Ruling.** When Node cannot name an open error, the entry's own type decides. `openRegular` runs `lstat` on the path once more. An entry that is present and not a regular file is not-regular. Every other case keeps today's result.
- No new reason, message, error code, exit or hint. ~~No Linux result changes.~~ (gf-arch80) No Linux result changes outside a race (Consequences, the gf-arch78 "Owner" line). No owner item.

Amended 2026-12-01 (Architect/Design, subtask gf-arch79). Rules the CAP-111 Security/NFR finding F1, residual R-111-SEC-1 (context `cap-111`, note 20261201T065746Z-security-nfr-decision-7d1255a8). gf-arch24 item 5 gains one bullet, "Old git: `core.useReplaceRefs`". The false gf-arch69 and gf-arch77 sentences are struck out and corrected in place. Alternatives, Consequences and Rollback each gain lines. All are marked "(gf-arch79)".
- **Correction.** On git 2.19.0 to 2.41.x, `core.useReplaceRefs=true` turns replacement refs back on after `GIT_NO_REPLACE_OBJECTS` and `--no-replace-objects`. So gf-arch69's "does not turn it back on" and "no version floor" hold only from git 2.42.0. Debian 12's git 2.39.5 is in range (measured), and so is Ubuntu 22.04's 2.34.1 (by source).
- **Ruling: option (a), with no git floor.** The CLI entry also appends `'core.usereplacerefs=false'` to `GIT_CONFIG_PARAMETERS`, after any value it inherits. ~~git reads that entry last of all config~~ (gf-arch80) git reads that entry after every config source that can set `core.useReplaceRefs`; only the argv `-c user.*` identity pairs that capdesk passes itself can come after it (CAP-116 TL-1), so it wins on every version measured. The documented commands gain `-c core.useReplaceRefs=false`.
- **What the tool refuses.** Nothing new. On git 2.19 to 2.41, doctor and the write reads then give what git 2.42 and later already give. No new code, exit, hint or stored format. The code needs no owner. The docs change moves three existing test lines, which need the owner's sign-off by name (Consequences).
- R-111-SEC-1 stays LOW until the ticket merges, and then closes.

Amended 2026-12-01 (Architect/Design, subtask gf-arch80). Wording corrections only, from CAP-115 Security/NFR S2 (context `cap-115`, note 20261201T082157Z-security-nfr-decision-731261a1) and CAP-116 Tech Lead TL-1 (context `cap-116-tl`, note 20261201T084803Z-tech-lead-decision-981f0441). The overstated gf-arch78 and gf-arch79 sentences are struck out and corrected in place, marked "(gf-arch80)".
- (gf-arch80) S2: Linux has open errnos that Node cannot name, so the gf-arch78 branch is reachable on Linux. Its effect there is message-only and race-only.
- (gf-arch80) TL-1: the appended `GIT_CONFIG_PARAMETERS` entry comes after the repository, global and system config, every include, `GIT_CONFIG_COUNT` and every inherited entry, but a commit's own argv `-c user.*` identity pairs come after it in the commit and its hooks. They cannot set `core.useReplaceRefs`, so the rule holds as written.
- (gf-arch80) No rule, code, error code, message, test line or owner item changes. CAP-116's docs text W stays verbatim.

Amended 2026-12-08 (Architect/Design, subtask gf-arch91). A clarification for CAP-129 (context `cap-129`, Tech Lead note 20261208T104604Z-tech-lead-decision-d3746247, item A-1; risk R-129-1). The "Opening a file" list of gf-arch24 item 2 gains one bullet, and the gf-arch78 function list and the ancestor-swap residual each gain words. All are marked "(gf-arch91)". No rule, error code, message, hint or exit changes. The scan's findings stay the same outside a race. Within the Architect's rules; no owner item.

Pointer (Architect/Design, subtask cap-024-arch2, 2026-12-13). The ledger entry's `run`: every write made in a run's name carries that run's id. These are `run start` (the id it creates), `run finish`, the manifest additions, `run abandon`, and the commands given `--run`. Every other entry carries `null`, `ledger adopt` included (ADR-0024 decision 4). `WriteContext.run` widens to `string | null`. There is no new check or code. ADR-0030 decision 9.

Amended 2026-12-13 (Architect/Design, subtask cap-060-arch). Rules CAP-060 open item D-060-1 (context `cap-060`, BA/PM note 20261213T110902Z-ba-pm-decision-bd0fc140; Orchestrator note 20261213T155500Z-orchestrator-decision-d466cc91). After CAP-060's Gap 2 recovery, HEAD holds a tree at a path whose ledgered state is `delete`. A new section, "(cap-060-arch) A deleted path that HEAD holds as a directory", holds the rule. A tree there counts as nothing at the path when every record under it is a ledgered write. The rule covers both step 5's check after the commit (gf-arch67) and doctor's `UNCOMMITTED` (gf-arch24 item 5), through one helper. gf-arch67 item 3 and the gf-arch24 `UNCOMMITTED` bullet each gain one sentence, and Alternatives, Consequences and Rollback each gain lines. All are marked "(cap-060-arch)". No new code, exit, message, hint or stored format. Within the Architect's rules; no owner item.

Pointer (Architect/Design, task arch-followups, 2026-12-18; CAP-168). Append-only is about entries. When an append fails part-way, the same call cuts its own unfinished bytes off, under the lock, and only when the file size shows that nothing else was added. A whole line is never cut, and a torn line found later stays `CHAIN_BROKEN`. The ruling is note 650d0a12 (context `arch-followups`), point 2. CAP-168 builds it. The text below is not edited.

## Context

§9: the core is the only writer of the book (except `strategy.md`, which the owner may edit by hand); it commits each state change to the book's git repository, on by default, and records it in a hash-chained ledger; `doctor` compares files with the ledger and reports anything changed outside the core; the owner adopts or reverts it (`ledger adopt`). §10.4: every write is checked against the run's capability profile. NFR-10: a validation failure leaves the book unchanged.

## Decision

**Ledger file.** `.capdesk/ledger.jsonl` (the design's `.capdesk/ledger`; the extension is added for tooling). UTF-8, one JSON object per line in the canonical form of ADR-0002, append-only. One entry per state change (one core command that wrote anything), not one per file:

```json
{"at":"2026-11-27T21:30:00Z","command":"positions import","files":[{"op":"write","path":".capdesk/state.yaml","sha256":"<64hex>"},{"op":"write","path":"imports/9f8e7d6c5b4a3f2e.csv","sha256":"<64hex>"},{"op":"write","path":"imports/mappings/generic.yaml","sha256":"<64hex>"},{"op":"write","path":"positions/0002-1a2b3c4d5e6f7a8b.yaml","sha256":"<64hex>"}],"hash":"<64hex>","prev":"<64hex>","profile":"interactive","run":"0003-update","seq":2}
```

- `seq`: 1-based, contiguous. `prev`: the previous entry's `hash`; the first entry (written by `init`) has `prev` = 64 zeros.
- `files[]`: sorted by `path`; `op` is `write` or `delete`; `sha256` is of the file bytes after the write (`null` for `delete`). Paths are book-relative, POSIX, no `..`.
- `command`: the CLI command name without arguments. `run`: run id or `null`. `profile`: the effective profile. `at`: the injected `now` from the CLI (audit only; ADR-0002).
- `hash`: SHA-256 of the canonical JSON of the entry without `hash`.
- `ledger adopt <path>…` writes an entry with `command: "ledger adopt"` recording the current hash of out-of-band-changed files the owner accepts.

**Guarded writer.** `src/core/book` exposes one function that takes a change set (`path → bytes | delete`) and applies it:
1. Check the profile allows every path (M0 implements `interactive` and `readonly`; `monitor` arrives in M2 with the full table of §10.4). Denied → exit 2, `PROFILE_DENIED`, nothing written.
2. Take the book lock: create `.capdesk/lock` with `O_EXCL` holding pid and host; a lock whose pid is not alive on the same host is broken with a warning. Held → exit 1, `BOOK_LOCKED`. (gf-arch21) A stale lock is broken only while the breaker holds the break guard `.capdesk/lock.break` (section below).
3. Validate the whole change set before writing anything (schemas, immutability: refuse to rewrite an existing content-addressed file with different bytes).
4. Write each file to a temp file in the same directory, fsync, rename. Then append the ledger entry and fsync.
5. If `git.autocommit` is on (default): `git add` and `git commit` limited to the ledger file and the paths of every ledger entry not yet committed, with message `capdesk: <command>` and trailer `Capdesk-Ledger-Seq: <seq>`. The user's git identity is used; with none configured, the commit passes `-c user.name=capdesk -c user.email=capdesk@localhost.invalid`. (gf-arch21) `git add` passes `-f`, so an ignore rule never keeps a ledgered path out of the commit. (gf-arch24) Step 5 reads `git.autocommit` from the config loaded at the head of step 3 for the same write, before its change set is applied, as CAP-007 builds it. So an adopt that sets it to `false` is itself committed, and one that sets it to `true` is not; the next write commits it. (gf-arch67) After `git commit` exits 0, step 5 checks that HEAD holds the ledgered state of every path in its scope; a mismatch is `GIT_FAILED` with its own fixed message and hint (section "(gf-arch67) The commit holds what the ledger records").
6. Release the lock. (gf-arch55) The release reads the lock through the book read (gf-arch24 item 2) and removes it only when it holds exactly the bytes this process wrote. When that read returns `unreadable`, it reads the lock once more by the same rules, but without listing any directory. That happens when the root or `.capdesk` can be searched but not listed, as at mode 0100 or 0300.
   - The second read: `lstat` finds `.capdesk` a real directory and the lock a regular file. The lock is opened with `O_RDONLY | O_NONBLOCK | O_NOFOLLOW`, `fstat` finds a regular file, and at most the lock's 4096-byte bound plus 1 byte is read.
   - The lock is removed only when those bytes are exactly ours. Any other result keeps it: missing, a link, not a regular file, over the bound, unreadable, or other bytes. Nothing is reported either way.
   - Step 2's stale-lock judgment still reads through the book read alone.
   - Residual: the same as the book read's (a parent swapped for a link between the `lstat` and the open is not detected). Without the listing, a name is not matched byte for byte. That match adds nothing for the fixed ASCII path that step 2 created through the same path string without a listing.

A crash between step 4's renames and the ledger append leaves files the ledger does not know; `doctor` reports them as out-of-band and the owner reverts with git or adopts. A failed commit (step 5) leaves files and ledger consistent and is retried by the next successful commit, because commit scope is "every ledger entry not yet committed".

**doctor.** Replays the ledger, checks the chain (`prev`/`hash`/`seq`), derives the expected hash of every ledgered path, and compares it with the disk. Reports, each with a stable code: `CHAIN_BROKEN`, `FILE_MODIFIED`, `FILE_MISSING`, `FILE_UNTRACKED` (present, not in the ledger, not ignored), `OWNER_EDIT` (`strategy.md` changed: expected, adopt to record it), `UNCOMMITTED` (ledgered but not in git HEAD), `INSTALL_DRIFT` (adapter or kit file differs from `.capdesk/install.json`, ADR-0005). Ignored paths: `.git/`, `.capdesk/lock`, `.capdesk/scratch/`, and the ~~paths listed in `.capdesk/install.json`~~ (gf-arch45) unchanged paths listed in `.capdesk/install.json` (gf-arch24 item 2). Exit 0 when clean, 2 when anything is reported. (gf-arch24) Read this paragraph under the gf-arch24 section below: how doctor reads, the full chain rules, git, exit 1 on `GIT_FAILED`, and the result. (gf-arch29) `.capdesk/lock` is an ignored path only while it is a regular file or absent (gf-arch24 item 2).

**(gf-arch21) Writer codes, recordable paths, deletes and the lock break (CAP-007).**

1. **Codes (plan Q3), ratified as the Tech Lead named them.**

   | Code | Kind | Exit | When |
   |---|---|---|---|
   | `PATH_REFUSED` | error | 2 | Step 3: a change-set path breaks a path rule (NFR-14 and items 2 and 3 below). `file` names the path. The message is fixed text giving the reason. |
   | `FILE_IMMUTABLE` | error | 2 | Step 3: an existing content-addressed file (ADR-0006) would get different bytes. `file` names it. Identical bytes pass. |
   | `GIT_FAILED` | error | 1 | Step 5: any git failure. The message and hint are fixed text. Git stderr and hook output are not echoed. Files and ledger stay as written. |
   | `LOCK_BROKEN` | warning | — | Step 2: a stale lock was broken. The message is fixed text. The host string in the lock is not echoed. |

   - These sit with `PROFILE_DENIED` (exit 2) and `BOOK_LOCKED` (exit 1), which this ADR already names.
   - The names follow the `<NOUN>_<STATE>` pattern. Exit 1 for git follows ADR-0007 Exit codes ("1 unexpected failure: I/O, git, book locked").
   - No existing code fits:
     - `ADAPTER_TARGET_REFUSED` is only for the adapter target (ADR-0005).
     - `PRICE_CONFLICT` is only for a price entry.
     - doctor's `FILE_*` codes are findings, not refusals.

2. **Every path the writer accepts is one git can record (re-plan Q8, QE gap 4).** Step 3 refuses with `PATH_REFUSED` every path that git would refuse to add, and step 5 never lets an ignore rule drop a ledgered path. So the `GIT_FAILED` hint ("the next successful write commits them") holds whenever git itself works. Hooks, identity and repository health are outside this rule.
   - **a. `.git` in any segment,** case-insensitive. This is git's own rule (re-plan F2, gap 4a).
   - **b. No symbolic link on the path.**
     - The rule: a path is refused when any existing component of it below the book root is a symbolic link, the final component included. This holds whether the link points into the book or out of it.
     - Why: git refuses such a path ("beyond a symbolic link", measured below). With auto-commit on, the path would stay in commit scope, so it would jam every later commit.
     - This replaces the Tech Lead's default "a symlink to a directory inside the book is allowed" (plan T4, re-plan F2).
     - It also closes QE gap 2 by construction (`g -> .git`, `c -> .capdesk`). The resolved-path check of F2 may stay as defence in depth.
     - Where the rule starts: realpath(root). The book root's own path (the `--book` argument and its ancestors) may hold symlinks.
   - **c. `.capdesk/scratch/` and everything under it is reserved for the writer.** The comparison is case-insensitive, as for `.capdesk/ledger.jsonl` and `.capdesk/lock`. ADR-0006 says scratch is "git-ignored, not ledgered". Agents draft there directly, and no core command writes there.
   - **d. Ignored paths are committed.**
     - Step 5 runs `git add -A -f -- <stage set>`. The `-f` touches only the listed paths.
     - So a ledgered path is committed even when an ignore rule covers it. That holds for the book `.gitignore`, a nested `.gitignore`, `.git/info/exclude` and `core.excludesFile`.
     - Why: the ledger decides what the book tracks, not the ignore files. Step 5 already scopes the commit to every ledgered path not yet committed. doctor reports a ledgered path missing from HEAD as `UNCOMMITTED`.
   - **e. git's NTFS and HFS spellings of `.git` belong to the same class.** Examples: `.git.`, `git~1`, and `.git` with Unicode-ignorable code points on HFS+. Which of them the path rule refuses is for Security/NFR to rule at the CAP-007 review (QE gap 11). `UNKNOWN - verify`.
   - **Measured** 2026-11-28 (gf-arch21) with git 2.53.0 on Linux, in a scratch repository outside the product repository:
     - With `in` a symlink to a directory inside the repository, `git --literal-pathspecs add -A -- in/x` exits 128 ("pathspec 'in/x' is beyond a symbolic link").
     - For a path that `.git/info/exclude` ignores, `add -A` exits 1. `add -A -f` exits 0, and a pathspec `commit -- <path>` then records the path.

3. **Deleting a path that does not exist (re-plan Q9, QE gap 10) is refused.**
   - Step 3 refuses it with `PATH_REFUSED`, with `file` naming the path and a fixed reason. Nothing is written, and no entry is made.
   - "Does not exist" means `lstat` finds nothing at the path.
   - It sits with the re-plan F4 checks (a directory target, an ancestor that is a file).
   - Why:
     - No M0 command deletes a file. ADR-0009 says "M0 has no delete", and ADR-0011 refuses to adopt a deletion. So such a delete is a core bug, and refusing it makes the bug loud and deterministic.
     - A recorded no-op entry would claim a state change that did not happen.
     - Dropping the delete silently would change the caller's change set without telling it.

4. **Where the break guard lives (re-plan F3): `.capdesk/lock.break`, not under `.capdesk/scratch/`.** This changes the Tech Lead's default. Why:
   - `.capdesk/scratch/` is the agent drafting area. Agents write and clear it directly, not through the core. If a held guard is deleted mid-break, the window F3 closes opens again: two breakers can each unlink and create the lock.
   - `.capdesk/` always exists in a book, because the ledger lives there. `.capdesk/scratch/` is an empty directory that git does not track, so a clone lacks it, and the lock code would have to create it.
   - doctor ignores `.capdesk/scratch/`. A guard left by a crash blocks every write with `BOOK_LOCKED`. At `.capdesk/lock.break`, doctor reports it as `FILE_UNTRACKED`, so the owner can find it.

   What follows from the new place:
   - No ignore line is added, and the `.gitignore` that `init` writes is unchanged (ADR-0006). The guard lives for one break, and every `git add` and `git commit` is limited to ledgered paths, so it never enters a commit.
   - The path joins the writer-reserved set, compared case-insensitively.
   - A `BOOK_LOCKED` given because the guard exists carries a fixed hint. The hint names `.capdesk/lock.break` and says to remove it when no capdesk process is running.
   - The guard is never broken automatically, so a leftover guard fails safe.
   - The rest of F3 stands as the Tech Lead wrote it: the invariant and the suggested mechanism.

**(gf-arch24) doctor: how it reads, what the chain covers, git and the result (CAP-008).**

1. **No lock, no write (SA-C08-7).**
   - doctor takes no lock. It never creates, reads as data or removes `.capdesk/lock` or `.capdesk/lock.break`.
   - It writes nothing: no file, directory, ledger entry, commit, git index or ref. Its git calls only read (item 5).
   - So it answers while a stale lock or a leftover guard exists, which is when the owner needs it.
   - During a concurrent write it may show transient findings: a temp file, a file renamed before the append, or possibly a part-written last line (`CHAIN_BROKEN`). The user docs and the Desk Lead kit say: before acting on a finding, run doctor again when no capdesk command is running. Whether a reader can see a part-written append on the supported platforms is `UNKNOWN - verify`.
   - Step 2a runs the same scan under the writer's own lock (ADR-0011).

2. **How doctor reads the book (SA-C08-1, BA/PM gap d).** One function in `src/core/book`, here called the book read, does it. doctor, step 2a (ADR-0011) and the readers of ADR-0006 (gf-arch22, item 4) all use it.
   - **The walk.**
     - It starts at the book root. The root's own path may hold symlinks (gf-arch21, item 2b).
     - It lists each directory and inspects each entry with `lstat`, never `stat`.
     - It never follows a symbolic link, and never descends through one. It descends only into real directories.
     - Not walked, compared by exact name: the root's `.git`; `.capdesk/scratch` whatever its type; ~~`.capdesk/lock` whatever its type~~ (gf-arch29: the lock moved to the next bullet).
     - (gf-arch29) **`.capdesk/lock`, compared by exact name, is listed but never descended into.** The walk lists it with its `lstat` type, like any entry of `.capdesk/`. That `lstat` is doctor's only call on it: it is never opened, read, followed or descended into.
       - A regular file, or no entry, is ignored. This is a live or stale lock, which doctor does not judge (item 1; CAP-008 criterion 25).
       - Any other type is one `FILE_UNTRACKED` at `.capdesk/lock`, with the lock hint (item 6). That covers a symbolic link (dangling or not), a FIFO, a socket, a character or block device and a directory. Nothing inside a directory there is listed or reported.
       - Why: the core creates the lock only as a regular file (`O_EXCL`, step 2), so any other type was put there outside the core. git stores links, so a pulled commit can carry one. After CAP-064 such a lock makes every write return `BOOK_LOCKED`, and before CAP-064 a write can hang on it (CAP-007 N1). doctor names the cause.
       - Blocking: the entry is no longer an ignored path, so ADR-0011's `.capdesk/` class makes it blocking, with no new exception. A read command warns `OUT_OF_BAND_PENDING`. A write stops at `BOOK_LOCKED` in step 2, before step 2a.
       - With `CHAIN_BROKEN` it is not reported, like every `FILE_UNTRACKED` (item 3). With a symlinked `.capdesk` it is never listed, because the walk does not descend the link. The ledger rule then gives `CHAIN_BROKEN` (CAP-008 R1, ADR-0026 gf-arch26).
       - A swap between the `lstat` and the end of the run can only hide or show the finding. Nothing is opened, so no swap can make doctor read or block (item 1, transient findings).
       - A path in `.capdesk/install.json` equal to `.capdesk/lock` fails item 3e as a reserved path. It gives `INSTALL_DRIFT` naming `.capdesk/install.json`, and the path is never read (CAP-008 R2, ADR-0005 gf-arch26).
     - An entry named `.git` in any letter case below the root is one `FILE_UNTRACKED` at its own path, whatever its type. It is not descended into, so a nested repository's internals are never listed.
   - **Exact names.** A ledgered path is present only when each of its components appears, byte for byte, in its parent's listing, and every parent on the way is a real directory. So a ledgered path below a symlink, below a file or below a directory that cannot be listed is `FILE_MISSING`. The entry in the way is reported at its own path: `FILE_UNTRACKED` when it is not ledgered, or by the table below when it is. A file renamed only in letter case on a case-insensitive file system is therefore `FILE_MISSING` plus `FILE_UNTRACKED`. Unicode normalisation by macOS file systems against this match is `UNKNOWN - verify`. M0 core paths are believed to be ASCII, which is not verified.
   - **Opening a file.**
     - A file is opened only when the listing shows a regular file at a ledgered path, at a path listed in `.capdesk/install.json`, or at a core file the reader needs (the ledger, the config, `state.yaml`, a version candidate).
     - It is opened with `O_RDONLY | O_NONBLOCK | O_NOFOLLOW`, then `fstat` is called on the descriptor. If it is not a regular file now (the entry was swapped after the listing), it is treated as not regular. This is the ADR-0026 (gf-arch15) input read with `O_NOFOLLOW` added, because a book entry is never followed.
     - (gf-arch78) **An open error Node cannot name.** When the open fails and `errnoOf` gives `UNKNOWN`, the path is checked with `lstat` once more. If the entry is present and is not a regular file (a socket, FIFO, device, directory or symbolic link), the result is not-regular, as for a swap that `fstat` finds. If it is a regular file, or if this `lstat` fails for any reason, the result stays `unreadable` with errno `UNKNOWN`. The codes Node does name keep their rules: ENOENT is missing; ELOOP, ENXIO and EOPNOTSUPP are not-regular (CAP-080); any other code is `unreadable` with that code.
       - The second `lstat` reads no byte and opens nothing, and nothing is opened after it. It only chooses between two refusals that already exist. A swap between the failed open and this `lstat` can change which refusal is named. It can never turn a refusal into a read. This is the transient class of item 1, not a new race.
       - The rule names no platform and no errno number (ADR-0002, gf-arch78). It sits in `openRegular`, so `readBookFile`, `readListedFile`, `hashBookFile`, `hashListedFile` (gf-arch91) and `loadConfig` all get it, each with its existing not-regular text.
     - (gf-arch91) **The scan hashes from the walk's listing** (CAP-129). Every caller of the scan (ADR-0011) hashes a ledgered file by its name from the walk's one listing, byte for byte, and only after the walk showed a regular file there with no errno. It lists no directory again and calls no second `lstat`. The open, the `fstat` check and the streamed hash are the rules above (`hashListedFile`, the ADR-0006 gf-arch41 rule that `readListedFile` follows). A file gone since the listing is missing. `hashBookFile`, which checks each component itself, stays for a path with no walked entry, such as a path listed in `.capdesk/install.json`.
     - The hash is computed by streaming, so memory stays bounded. There is no size cap, so the time grows with the file (the ADR-0011 cost note).
     - (gf-arch32) **A read that returns the bytes has a bound.** A core file the reader parses is read with a byte bound, reading at most the bound plus 1. `.capdesk/config.yaml` and `.capdesk/state.yaml` have 65536 bytes (ADR-0020 rule 1 and ADR-0006, both gf-arch32), and a version candidate has 16777216 bytes (ADR-0006, gf-arch32). A larger file is that file's own fault, as those ADRs give it. doctor's hash of a ledgered file holds no bytes, so it keeps no size cap. The ledger keeps none either, because it grows by design.
       - (gf-arch35) **`.capdesk/install.json` has the same 65536-byte bound.** It is a core-written, fixed-shape file that doctor parses whole, and it is book text (Security/NFR gf-sec1). A larger file is one `INSTALL_DRIFT` naming `.capdesk/install.json`, with no `field`, the `INSTALL_DRIFT` hint and the message `the install file is larger than 65536 bytes`. Nothing of it is decoded or parsed, and it is handled as a misshapen list (ADR-0005 gf-arch26): no listed path is read. The bound also caps the number of `INSTALL_DRIFT` findings a list can give, while doctor's list stays uncapped. `UNKNOWN - verify`: the size of a real install.json. CAP-041 measures it for each harness, and if it is over 16384 bytes, the Architect raises the bound by amendment before CAP-041 merges.
     - The descriptor is always closed.
     - Untracked entries are listed and never opened.
   - **At a ledgered path whose replayed state is a write,** by what `lstat` shows:

     | Entry | Finding |
     |---|---|
     | regular file, same SHA-256 | none |
     | regular file, other bytes | `FILE_MODIFIED`; `OWNER_EDIT` for `strategy.md` |
     | symbolic link, FIFO, socket, or character or block device | `FILE_MODIFIED`, `strategy.md` included. `OWNER_EDIT` is only for a regular file, because adopt reads it as UTF-8 text. The entry is never opened or followed |
     | directory | `FILE_MODIFIED`, and the walk descends: each entry inside is untracked |
     | nothing | `FILE_MISSING` |
     | regular, but the open or read fails (`EACCES`, `EIO`, a swap) | `FILE_MODIFIED`. The message names the system error code, which is fixed ASCII from Node, as for `INPUT_FILE_UNREADABLE` |

     A path whose replayed state is a delete is not in the state. Anything present there is untracked. M0 has no delete (gf-arch21, item 3).
   - **Everywhere else,** every entry that is not a directory and not ignored, and is not in the ledger state, is `FILE_UNTRACKED`, blocking or not by location (ADR-0011). That covers a regular file, a symbolic link, a FIFO, a socket and a device.
   - **A directory is never a finding in itself,** empty or not, present or absent. This confirms CAP-008 criterion 1 and the clone that lacks the empty init directories (ADR-0006, gf-arch21). There are two exceptions:
     - a directory at a ledgered path (table above);
     - a directory the walk cannot list (`EACCES`). It is `FILE_UNTRACKED` at its own path, with the system error code in the message, because what it holds is unknown.
   - **Core files.**
     - `.capdesk/ledger.jsonl` must be a regular file reached through a real `.capdesk/` directory. Otherwise it is `CHAIN_BROKEN` with `file` and no `line` (item 3). This covers QE re-review gap 4 (the ledger or `.capdesk` as a symlink) for doctor.
     - `.capdesk/config.yaml`, when it is not a regular file reached that way, is `CONFIG_INVALID` with `file` and no `field`, as for a missing file (ADR-0026, gf-arch10).
     - `.capdesk/install.json`: when it is absent, no adapter was generated and there is no install check. When it is not a regular file, or is not readable, it is `INSTALL_DRIFT` naming it.
   - **Paths listed in `.capdesk/install.json`** (ADR-0005).
     - A listed path must pass the spelling rules of item 3e. A path that fails them is never read, and gives `INSTALL_DRIFT` naming `.capdesk/install.json`.
     - A listed path is read by the rules above. Not regular, or other bytes, gives `INSTALL_DRIFT` naming the path. An unchanged path is ignored.
     - (gf-arch45) **A listed path where `lstat` finds nothing** gives one `INSTALL_DRIFT` naming that path, with the message `the installed file is missing` and the `INSTALL_DRIFT` hint. "Finds nothing" has the meaning of gf-arch21 item 3. An `lstat` that fails with any other errno is not "nothing": it is the class `the installed file cannot be read (<ERRNO>)`.
     - (gf-arch45) **A listed path that is not unchanged is not ignored.** It gets its `INSTALL_DRIFT`, and the rules above also apply at that path. So a listed path that is not in the ledger state and is present but not unchanged (other bytes, or not a regular file) gives two findings, both naming it: `INSTALL_DRIFT` and `FILE_UNTRACKED` (blocking or not by location, ADR-0011). An absent listed path gives no `FILE_UNTRACKED`, because nothing is present.
       - Why two findings, not one: they say different things and carry different weight. `INSTALL_DRIFT` says the adapter or kit no longer matches what generation wrote (ADR-0005). It is not book state, so it never blocks a write, and step 2a does not compute it (ADR-0011). `FILE_UNTRACKED` says a file changed outside the core is in the book. Folding the second into the first would let `.capdesk/install.json` exempt any bytes at a listed path from the out-of-band rules and from step 2a. A listed path is trusted only while its bytes are the ones generation recorded.
   - **Residual: an ancestor swap.** `O_NOFOLLOW` guards only the last component, and Node has no `openat`. A directory swapped for a symlink between the listing and the open can make doctor hash one regular file outside the book. None of its bytes are output. A FIFO or a device there fails the `fstat` check and is never read. Accepted, owner architect-design. Security/NFR may revisit it.
     - (gf-arch91) For the scan, "the listing" is the walk's (CAP-129, R-129-1). So the window runs from the walk's listing to each file's open, and one swap can make the scan hash every ledgered file below that directory that it opens after the swap. None of their bytes are output. That raced scan can show `FILE_MODIFIED` or nothing at those paths, where a per-file check would have shown `FILE_MISSING`. The next scan sees the link and reports it. This is the window `readListedFile` already has (ADR-0006 gf-arch41), and it is accepted on the same terms.
   - **Why.** A FIFO at a ledgered path would hang doctor and every write's step 2a scan. Following a link would let a book entry make the core read outside the book, and a cloned book can carry links, because git stores them. The writer refuses every symlink (gf-arch21, item 2b), so the core never puts one there.

3. **What the chain covers (SA-C08-3, SA-C08-4, SA-C08-5, SA-C08-6, BA/PM gap e).** The ledger is read as bytes and split at LF. Every rule below is a chain rule. The first line that fails any of them is the one `CHAIN_BROKEN`.
   - **a. Genesis.** Line 1 holds `seq` 1 with `prev` = 64 zeros. A ledger of 0 bytes is `CHAIN_BROKEN` at line 1. The book check (ADR-0026: the file exists) does not change, so such a directory is still a book, and `init` there gives `BOOK_EXISTS`. doctor does not tell an emptied ledger from one that never had an entry.
   - **b. Each line is an entry.**
     - It is valid UTF-8 and ends with LF.
     - It parses as JSON with exactly this decision's keys: `at`, `command`, `files`, `hash`, `prev`, `profile`, `run` and `seq`, plus `approval` where ADR-0012 allows it, in ADR-0012's shape.
     - `seq` is a safe integer, `hash` and `prev` are 64 lowercase hex, and `run` is a string or `null`.
     - `files` is not empty, is sorted by `path` with `byCodeUnit`, and holds no path twice. Each item is exactly `{op, path, sha256}`: `op: "write"` with a 64-hex `sha256`, or `op: "delete"` with `null`.

     A torn, unterminated, blank, non-JSON or misshapen line is `CHAIN_BROKEN` at that line, never `INTERNAL_ERROR`. doctor is the diagnosis tool. CAP-007's `parseLedger` may keep throwing for the writer: once CAP-009 lands, step 2a refuses first.
   - **c. Canonical bytes.** The line equals the canonical JSON (ADR-0002 rule 4) of its parsed entry, plus LF, byte for byte. So an added key, reordered keys, extra whitespace or another escape fails, even with a recomputed `hash`.
   - **d. Links,** as this decision already says: `seq` equals the line number, `prev` equals the previous line's `hash`, and `hash` is the SHA-256 of the canonical JSON of the entry without `hash`.
   - **e. Paths (SA-C08-6).**
     - Every `files[].path` passes the writer's spelling rules, through the same function the writer uses. In CAP-007 those are: not empty, not absolute, no backslash or NUL, no empty, `.` or `..` segment, no `.git` segment in any letter case, and not a reserved path.
     - It is also well-formed Unicode (no lone surrogate).
     - A path that fails makes its line `CHAIN_BROKEN`, and doctor never reads it. A forged entry with a recomputed hash therefore cannot point doctor's hash read outside the book.
     - The disk half of the writer's rule (a symlink on the path) is disk state, not chain: item 2 gives `FILE_MISSING` or `FILE_MODIFIED`.
     - When the writer's spelling rules change, this check follows. That is the QE re-review gap 1 fix and Security/NFR's rule e.
   - **f. The HEAD prefix.**
     - When git HEAD holds `.capdesk/ledger.jsonl`, each of its lines must be on disk at the same line number, byte for byte, LF included. The first HEAD line that the disk lacks or holds differently is the bad line.
     - This catches a tail cut from committed entries (QE gap 9). It also catches a committed entry that was rewritten, even when every later hash was recomputed.
     - It holds whatever `git.autocommit` says, and it does not need the commit to be a capdesk commit.
     - With no HEAD commit, or no ledger in HEAD, this rule passes. Item 5 says how HEAD is read.
     - (gf-arch52) **Comparing with HEAD's ledger at any size (CAP-009 Q4, CAP-008 QE gap 3).** gitRead holds at most 64 MiB of output. On main, a healthy book whose HEAD ledger is larger than that gets a failed read: doctor gives `GIT_FAILED` on every run, and step 2a (ADR-0011) would skip this rule without a word. The rule is computed in this order, in the scan that doctor and step 2a share:
       1. `ls-tree` gives HEAD's ledger record, as now. Absent: the rule passes. Not a blob, or a failed read: as now.
       2. `cat-file -s <id>` gives the blob's size `N`. Output other than ASCII digits and an optional LF, or a value that is not a safe integer, is a failed read.
       3. **The prefix proof.** `N` is at most the disk ledger's length, and the git blob id of the disk's first `N` bytes equals `<id>`. The id is the hash of `blob <N>`, a NUL byte, then those bytes: SHA-1 for a 40-hex id, SHA-256 for a 64-hex id. Then HEAD's bytes are a byte prefix of the disk, every HEAD line is on disk at its number, and the rule passes. HEAD's bytes are not read. This is the healthy case, at every size.
       4. Otherwise HEAD's bytes are read with `cat-file blob <id>`, with an output limit of `N` + 1 for that one call, when `N` is at most the disk ledger's length plus 67108864. The rule is then checked line by line, as now.
       5. When `N` is larger than that, the disk lacks more than 64 MiB of HEAD's bytes, and they are not read. The rule fails, giving one `CHAIN_BROKEN` with `file: .capdesk/ledger.jsonl`, no `line`, the message `the ledger is more than 67108864 bytes shorter than the ledger in git HEAD` and the usual hint. This and a ledger that is not a regular file are the two cases with no `line`.
       - **Memory.** At most the disk ledger plus HEAD's blob (the J7 bound). A blob more than 64 MiB larger than the disk ledger is never held. Every other gitRead call keeps the 64 MiB limit.
       - **Failures are unchanged.** A failed or timed-out read in step 1, 2 or 4 is a failed git read, as before: doctor gives `GIT_FAILED`, and step 2a skips this rule (ADR-0011). Step 4 runs only when the proof failed.
       - **Cost.** Step 2 adds one git call, and step 4's blob read runs only when the proof fails. So the healthy path makes as many git calls as now, and the failing path makes one more.
       - **Where it differs from the line check as built.** Step 5 fails a HEAD whose bytes past the disk are one unterminated tail of more than 64 MiB, which the line check ignores. capdesk appends whole lines and commits after the append, so such a HEAD is not a ledger the core wrote. Rule b says that every line ends with LF.
       - **Residual: the proof trusts the blob id.** A SHA-1 collision between the disk prefix and HEAD's blob would pass it. The disk's bytes must still pass rules a to e, and collision blocks are not canonical UTF-8 JSON lines. Accepted, owner architect-design.
     - (gf-arch54) **What the prefix proof shows, and what it does not.** It shows that the disk's first `N` bytes are HEAD's bytes. It does not show that those bytes passed rules a to e. HEAD can be any commit: this rule does not need a capdesk commit, and an owner or agent `git commit` of a hand-edited ledger moves HEAD to that ledger. So rules a to e run on every line, the lines in HEAD's prefix included, in doctor and in step 2a alike. The residual above also depends on it.
   - **One finding (SA-C08-4).**
     - The finding is `CHAIN_BROKEN`, with `file: .capdesk/ledger.jsonl` and `line` = the smallest line number that fails any of rules a to f.
     - Up to the bad line the ledger is good, so line `k` holds `seq` `k`. So `line` is the first bad `seq` that CAP-008 criterion 3 names.
     - A tail cut gives `line` = the number of lines on disk plus 1. A ledger that is not a regular file gives no `line`.
     - No second `CHAIN_BROKEN` is listed, because nothing after the first bad line can be trusted.
   - **What is still reported beside it (SA-C08-5).**
     - With a broken chain the expected state is unknown. So no ledger-derived finding is reported: no `FILE_MODIFIED`, `FILE_MISSING`, `FILE_UNTRACKED`, `OWNER_EDIT` or `UNCOMMITTED`.
     - Still reported: the config finding (ADR-0020 rule 1), `INSTALL_DRIFT`, and `GIT_FAILED` (item 5).
     - The remedy stays ADR-0011's: restore the ledger from git and run doctor again. A replay up to the last good line would list every file of the later entries, and for an emptied ledger every book file, with "delete it" as the remedy.
     - (gf-arch69) When rule f fails, either copy can be the true one: the disk ledger may hold an entry whose commit took other ledger bytes (QE G3 of CAP-104). So the hint now says to copy the disk ledger out of the book before restoring it (ADR-0011, gf-arch69). The finding, its `line` and its message are unchanged.
   - **The honest limit stays.** Entries cut before any commit leave no copy. Their loss shows only as `FILE_MODIFIED` or `FILE_UNTRACKED` (Alternatives).

4. **`git.autocommit` (SA-C08-2, BA/PM gap b).**
   - The `UNCOMMITTED` check runs only when `git.autocommit` is `true`.
   - Under `false` it does not run. Every other check is unchanged, the HEAD prefix rule included. So doctor exits 0 after writes in that mode when nothing else is found.
   - The value used: the parsed `git.autocommit` when the file parses and the value is a boolean. Otherwise `true`, the value `init` writes, so an unreadable value errs toward reporting. The config finding is reported beside it as usual.
   - Which config step 5 reads is in step 5 (gf-arch24).

5. **git (SA-C08-8, SA-C08-10).**
   - **Read only.**
     - Calls go through the CAP-007 helper, with an explicit `--git-dir` and `--work-tree` and `--literal-pathspecs`.
     - Allowed: `rev-parse` to find HEAD, `cat-file` for the blob at `HEAD:<path>` (no `--textconv` or `--filters`), and `ls-tree`.
     - Not allowed: any command that writes `.git` or refreshes the index, such as `status`, `add`, `update-index` or a diff against the work tree.
     - Whether any allowed command reads `core.fsmonitor` is `UNKNOWN - verify` (Security/NFR).
     - (gf-arch48) **No lazy fetch** (CAP-008 Security/NFR S-1). In a repository whose config names a promisor remote (`extensions.partialClone` or `remote.<n>.promisor`), a read of a missing object makes git fetch it. That fetch runs `remote.<n>.uploadpack` through the shell, can reach the network, and writes into `.git` (measured: it wrote `remote.<n>.partialclonefilter` into `.git/config`). That breaks item 1 and the product's no-network rule.
       - The CLI entry `src/cli/index.ts` sets `GIT_NO_LAZY_FETCH=1` in its own process environment once, before `run`. Every git child the process starts inherits it: doctor's reads, step 5's reads and commit, and step 2a's scan (CAP-009).
       - It is a fixed value. The CLI reads nothing to set it, and `src/core` still reads no `process.env` (ADR-0002 rule 1 unchanged). An owner's own value is overwritten.
       - It blocks only the on-demand fetch. An explicit `git fetch` in an owner's hook still runs (measured). Hooks that capdesk's commit runs inherit the variable, the same as under git's own `--no-lazy-fetch`.
       - A book whose HEAD objects are missing (a partial clone that never fetched them) then gives `GIT_FAILED` under "another git failure" below, and the git checks are skipped. Before, doctor fetched them. That fetch was the breach, so this is not a new refusal.
       - git honors the variable from upstream 2.45.0, and in the April 2024 security maintenance releases (verified in `promisor-remote.c` at v2.39.4, v2.40.2, v2.41.1, v2.42.2, v2.43.4 and v2.44.1, and absent at v2.43.0 and v2.44.0; measured on Debian 12's 2.39.5 and on 2.53.0). An older git without that backport ignores it, and S-1 stays open there as it is today. Nothing is refused on any git version.
     - (gf-arch69) **No replace refs** (CAP-104 Security/NFR R-104-S1, LOW).
       - **The problem.** git reads objects through replacement refs (`refs/replace/`) by default. A hook can run `git replace <raced blob> <ledgered blob>` during capdesk's commit. Then every read through `gitRead` sees the ledgered bytes, while HEAD's tree really holds the raced blob. Three readers are fooled: step 5's check after the commit (gf-arch67), doctor's `UNCOMMITTED`, and rule f's read of HEAD's ledger.
       - **Measured** 2026-11-30 (gf-arch69), git 2.53.0, Node v26.12.1, Linux, on CAP-104's head cc76770 built in a scratch worktree. A pre-commit hook hashed the ledgered `unknowns.yaml`, wrote and staged `raced`, and ran `git replace <raced> <ledgered>`.
         - As built: `init` exit 0, `ok: true`. `git --no-replace-objects cat-file blob HEAD:unknowns.yaml` gives `raced`, but plain `git show` gives the ledgered bytes. doctor lists only `FILE_MODIFIED` (the disk), with no `UNCOMMITTED`.
         - With the line below added and nothing else changed: `init` exit 1 with exactly the gf-arch67 pair. doctor lists `FILE_MODIFIED` and `UNCOMMITTED` at the path. The full suite still passes: 223 files, 5290 of 5290 tests.
       - **The rule.** The CLI entry `src/cli/index.ts` sets `GIT_NO_REPLACE_OBJECTS=1` in its own process environment once, before `run`, next to `GIT_NO_LAZY_FETCH=1`. Every git child the process starts inherits it: doctor's reads, step 2a's scan, step 5's reads, `add` and commit, and the owner's hooks that the commit runs.
         - It is a fixed value, the same as gf-arch48's. The CLI reads nothing to set it, and `src/core` still reads no `process.env` (ADR-0002 rule 1). git checks only that the variable is present, so an owner's own value makes no difference (measured: `GIT_NO_REPLACE_OBJECTS=0` also turns replacement off). ~~A repository's `core.useReplaceRefs=true` does not turn it back on (measured, in the repository config and as `-c`).~~ (gf-arch79) That held on git 2.53.0, where it was measured. On git 2.19.0 to 2.41.x, `core.useReplaceRefs=true` from any config source turns it back on (measured on 2.39.5). See "Old git" below.
         - No git argument changes, so `gitRead`'s argv and the tests that pin it stay as they are.
         - Version: git honors the variable by presence in `setup_git_env` at v2.11.0 (read in `environment.c`), and at 2.53.0 (measured). This sets no version floor. (gf-arch79) The variable alone is not enough on git 2.19.0 to 2.41.x. The "Old git" bullet closes that, still with no floor.
       - **What it does not cover.** The owner's own `git show` in their shell still reads through replacement refs, so it can disagree with doctor. doctor's `UNCOMMITTED` is then the true reading of HEAD's tree. `git --no-replace-objects` gives the same reading by hand (gf-arch79: on git 2.19 to 2.41 only with `-c core.useReplaceRefs=false` as well; see "Old git" below). A push or a clone does not carry `refs/replace` by default, so a remote sees the real blob. Grafts change only parents, ~~and alternates or `GIT_OBJECT_DIRECTORY` cannot change the bytes behind an object id, so neither is in scope~~ so they are not in scope (gf-arch77). (gf-arch77) Alternates and `GIT_OBJECT_DIRECTORY` can change the bytes behind an object id; the struck-out text was reasoned, not measured, and is false. The variable does not cover them, because they are not replacements. See "Forged objects" below. In-process callers of the core that do not go through the CLI entry (the tests) do not get the variable. That is the same as for `GIT_NO_LAZY_FETCH`.
       - (gf-arch77) **Forged objects** (CAP-107 Security/NFR R-107-SEC-1, LOW, owner architect-design). This corrects the sentence struck out above. It also corrects the same reasoned claim in the CAP-104 Security/NFR note cb12bfe9, section (2), which Security/NFR's CAP-107 note b133bd22 retracts.
         - **The fact.** git finds an object by its id and does not re-hash the bytes that `cat-file` returns. So these change the bytes behind an id: a loose object or a pack written under the id with other bytes, or such an object in an alternate (`objects/info/alternates`, `GIT_ALTERNATE_OBJECT_DIRECTORIES`) or under `GIT_OBJECT_DIRECTORY`. `GIT_NO_REPLACE_OBJECTS` does not touch any of them.
         - **Measured by Security/NFR** on CAP-107's head 40c66c7 (git 2.53.0, Node v26.12.1, Linux). A pre-commit hook staged `raced` (id R), then overwrote R's loose object with the ledgered bytes.
           - `init` exits 0 with `errors []`. doctor lists only `FILE_MODIFIED` (the disk).
           - `git fsck` reports a `hash-path mismatch`. A push to a bare remote is rejected with `missing necessary objects`.
         - **Measured here** 2026-11-30 (gf-arch77), git 2.53.0, Node v26.12.1, Linux, in a scratch repository outside the product repository. A forged loose object was written for a committed blob id R:
           - R forged in the repository's own objects: `cat-file blob R` and `git show HEAD:<path>` both give the forged bytes. `git fsck` reports `hash-path mismatch`.
           - R present in the repository and forged in an alternate, named by `objects/info/alternates` or by `GIT_ALTERNATE_OBJECT_DIRECTORIES`: `cat-file` gives the real bytes. The repository's own object wins.
           - R absent from the repository and forged in an alternate named only by `GIT_ALTERNATE_OBJECT_DIRECTORIES`: `cat-file` gives the forged bytes under that variable, and exits 128 without it.
         - **Ruled: accepted, not hardened.**
           - It is not a cloak. In every measured case, each reader that resolves the id in the same environment gets the same bytes: capdesk, the owner's plain `git show` and `git checkout`, and doctor. A reader that cannot resolve it fails loudly: exit 128, or `GIT_FAILED` in doctor. R-104-S1 differed: there `git --no-replace-objects` and a remote saw other bytes than capdesk did.
           - In the measured case every local reader sees the ledgered bytes, so the commit reads as the ledger says. What is lost is the object's integrity, and `git fsck` names the object. A push fails too, but a book with no remote has only fsck.
           - It needs write access to `.git`, as R-104-S1 does. That actor can already commit any bytes and rewrite history, and the chain has no key (gf-arch54). A forged object adds no access.
         - **When to harden.** If a forged object is ever measured to give capdesk and the owner's plain git different bytes in the same environment, re-hashing what `headBlob` reads becomes the rule. Alternatives (gf-arch77) sizes it.
       - (gf-arch79) **Old git: `core.useReplaceRefs`** (CAP-111 Security/NFR R-111-SEC-1, LOW, owner architect-design).
         - **The problem.** From git 2.19.0 (the setting is absent at v2.18.0) to 2.41.x, `git_default_core_config` in `config.c` assigns the global `read_replace_refs` from `core.useReplaceRefs` (read at v2.41.0 here; Security/NFR read v2.19.0, v2.30.0, v2.41.0 and v2.41.2). Config is read after `--no-replace-objects` and `GIT_NO_REPLACE_OBJECTS` set it off, so a `true` from any config source turns it back on. git 2.42.0 holds the setting per repository, and config can then only turn replacement off ("disable replace refs globally and per repository", 2.42.0 release notes).
         - **Where `true` can come from.** Measured: the repository config, `include.path`, `includeIf`, the owner's global config, `GIT_CONFIG_COUNT` (also through an `include.path` it names), and an inherited `GIT_CONFIG_PARAMETERS` in either quoting form (also through an `include.path`). Every one of them reopens the cloak on 2.39.5. The global config was not in Security/NFR's list.
         - **Measured** 2026-12-01 (gf-arch79) on two gits, the host's 2.53.0 (Node v26.12.1, Linux) and Debian 12's 2.39.5 (offline container `node:22-bookworm`, Node v22.23.5). Real capdesk was built from main 7b4d95b in a scratch directory, with two prototypes of the fix.
           - Pure git, in a scratch repository with a blob, tree or commit replacement over the ledger, and each route above. On 2.39.5, every reader that relies on the flag or the variable alone gives the forged bytes: `--no-replace-objects`, capdesk's read today, and `ls-tree` plus `cat-file`. With `core.useReplaceRefs=false` last, every reader gives the true bytes, for every replacement kind and route. That holds as `-c` in argv, or appended to the inherited `GIT_CONFIG_PARAMETERS`. Put first in `GIT_CONFIG_PARAMETERS`, ahead of an inherited `true`, it loses. On 2.53.0 every reader gives the true bytes.
           - Real capdesk on 2.39.5, the C1 cloak of Security/NFR (HEAD holds `evil: 1` for the ledgered `.gitattributes`, and a replace ref shows the ledgered bytes). As built, doctor exits 0 with "no findings" under each of five routes. With either prototype, it exits 2 with `UNCOMMITTED` under all five, as 2.53.0 does as built.
           - The opposite case, a clean book with replace refs over its HEAD commit, ledger blob or a ledgered blob. On 2.39.5 as built, doctor gives `UNCOMMITTED` where 2.53.0 gives a clean result. So three merged CAP-107 QE tests fail on 2.39.5 today (`test/cli/cap107-qe.test.ts`, "a replace ref for ...: doctor is clean, with core.useReplaceRefs on in the book and in the parent's env config"): 3 failed and 7 passed of the two CAP-107 files. With either prototype, 10 of 10 pass on 2.39.5 and on 2.53.0.
           - git reads `GIT_CONFIG_COUNT` before `GIT_CONFIG_PARAMETERS`, and an argv `-c` is appended to `GIT_CONFIG_PARAMETERS`. So the entry appended last comes after the repository, global and system config, every include, `GIT_CONFIG_COUNT` and every inherited entry. `git config --show-origin` lists it last on both gits.
         - **The rule.** The CLI entry `src/cli/index.ts` keeps both variables and also appends one entry to `GIT_CONFIG_PARAMETERS` in its own process environment, once, before `run`. The entry is `'core.usereplacerefs=false'`, the single-quoted `key=value` form that every git version parses (read at v2.30.0, measured on 2.39.5 and 2.53.0). It is added after one space when the inherited value is set and not empty, and it is the whole value otherwise.
           - Every git child inherits it, as it inherits the two variables: doctor's reads, step 2a's scan, step 5's reads, `add` and commit, and the hooks the commit runs (measured: the pre-commit hook sees the inherited entries, then this one). (gf-arch80, CAP-116 TL-1) When `commitBook` passes its fallback identity (`identityArgs`, `-c user.name=capdesk` and `-c user.email=capdesk@localhost.invalid` for each identity key that is not configured), git appends those pairs after this entry, so the commit and its hooks see them last. They set only `user.*`, so `core.useReplaceRefs` stays `false` (Tech Lead probe, git 2.53.0).
           - The inherited entries stay, so an owner's own `git -c` settings still reach capdesk's git. Measured: `user.name` from an inherited `GIT_CONFIG_PARAMETERS` still names the commit's author. A malformed inherited value makes every git call fail, with or without the entry: rc 128 for git, and `GIT_FAILED` exit 1 for doctor (measured on both gits). So it adds no refusal.
           - The CLI reads `GIT_CONFIG_PARAMETERS` to append to it. That is allowed in `src/cli`, the one place the process state is read (ADR-0002 rule 1). `src/core` still reads no `process.env`, and no git argument changes.
           - `GIT_NO_REPLACE_OBJECTS=1` stays. It covers git before 2.19, which has no such setting.
         - **Version.** No git floor. The entry works from git 2.19.0 on, and the variable covers older git. ADR-0016 (gf-arch79) records the floor that was not chosen.
         - **CAP-061 (Backlog).** That ticket builds git's environment in `src/cli` and rules which inherited `GIT_*` variables survive (its D1). Whatever it rules, every git child must still get `GIT_NO_LAZY_FETCH=1`, `GIT_NO_REPLACE_OBJECTS=1` and this entry ~~as the last one in `GIT_CONFIG_PARAMETERS`~~ (gf-arch80) after every inherited entry of `GIT_CONFIG_PARAMETERS`. Only argv `-c` pairs that capdesk passes itself may follow it, and none of them may set `core.useReplaceRefs`; today those are the `user.*` identity pairs of `commitBook` (CAP-116 TL-1). Removing an inherited `GIT_CONFIG_PARAMETERS` or `GIT_CONFIG_COUNT` does not make the entry unneeded: the repository config, includes and the global config remain routes.
         - **What it does not cover.** The owner's own git in their shell does not get the entry. The documented commands carry `-c core.useReplaceRefs=false` for that (Consequences). A hook that runs its own `git -c core.useReplaceRefs=true` turns replacement back on for that one command, which is the hook's own choice and is not capdesk's read.
       - **Who can plant it.** Only an actor with write access to `.git`, who can already rewrite history (§10.4, "not a sandbox"). The variable closes the cloak, not the access.
     - (gf-arch48) **A time limit** (CAP-008 Security/NFR S-2). Each `gitRead` call passes `timeout: 10000` (milliseconds) and `killSignal: "SIGKILL"` to `execFileSync`. A call that does not finish in time is a failed call. A failed call also reports whether it timed out: a boolean, true when the thrown error's `code` is `ETIMEDOUT` (measured on Node v26.12.1: `code` `ETIMEDOUT`, `signal` `SIGKILL`). Nothing else of the throw is kept. A timed-out `rev-parse --verify -q HEAD` reads as `failed`, never as unborn. So a hang gives `GIT_FAILED` (exit 1), and every failed call ends the git checks, so a run waits at most one limit. Step 5's commit keeps no limit, because the owner's hooks and signing prompts are never cut short.
   - **Three states.**
     - A repository with a HEAD commit: both git checks run.
     - A repository with no HEAD commit, for example after `init`'s genesis commit failed: the HEAD prefix rule passes. With `git.autocommit: true`, every ledgered path is `UNCOMMITTED`.
     - git cannot read the repository: git is not installed, `.git` is missing or is not a repository, HEAD does not parse, or another git failure occurs. Then there is one `GIT_FAILED` error, with a fixed message ("git could not read the book's repository") and a fixed hint. Git output is not echoed (gf-arch21, item 1). Both git checks are skipped, and every other finding is still reported. This holds in both `git.autocommit` modes, because the HEAD prefix rule belongs to the chain check in both, and `init` always makes the book a repository. Reporting every ledgered path `UNCOMMITTED` instead would hide the cause.
   - **`UNCOMMITTED`: one finding per path (SA-C08-10).**
     - A ledgered path is `UNCOMMITTED` when its replayed state is not what HEAD holds. For a write state, that means the path is absent from HEAD, or the SHA-256 of the HEAD blob differs from the ledger's `sha256`. For a delete state, it means HEAD still holds the path. (cap-060-arch) A tree at the path does not count as holding it when every record under it is a ledgered write (section "(cap-060-arch) A deleted path that HEAD holds as a directory").
     - `file` names the path.
     - The ledger file is not listed, because it is in no entry's `files[]`.
     - A path can be both `FILE_MODIFIED` and `UNCOMMITTED`.
     - So a fixture whose failed-commit write touched one path gives exactly one finding (CAP-008 criterion 4).
     - The HEAD blob content decides, not the count of HEAD's ledger lines that step 5 uses for its commit scope, because a hand commit can carry other bytes.
   - **Exit.** 1 when `GIT_FAILED` is present (ADR-0007: 1 is a git failure, and the check is incomplete). Otherwise 2 on any finding, and 0 on none.

6. **The result (SA-C08-9, BA/PM gap f).**
   - **Shape.**
     - `ok` is `false` on any finding or on `GIT_FAILED`.
     - Each one goes in `errors[]` as `{code, message, file, line?, field?, hint}`, as step 2a lists them (ADR-0011).
     - `message` and `hint` are fixed text for each code and class. ~~`FILE_UNTRACKED` has three hints: one for a core-managed path, the BOOK_LOCKED guard hint for `.capdesk/lock.break`, and one for any other path.~~
     - (gf-arch29) `FILE_UNTRACKED` has four hints:
       - one for a core-managed path;
       - the BOOK_LOCKED guard hint, for `.capdesk/lock.break` of any type;
       - the lock hint, for `.capdesk/lock` (item 2, gf-arch29). It is new fixed ASCII text. It names `.capdesk/lock`, says it is not a regular file, and says to remove it when no capdesk process is running. It differs from the other three hints and from the held-lock BOOK_LOCKED hint ("wait for it to finish"), which would never come true here. It holds no link target and no system error code. The engineer pins the words in docs/commands.md;
       - one for any other path.

       The `message` of the lock finding is the ordinary `FILE_UNTRACKED` message. It adds no message class.
     - `warnings[]` is empty. The Tech Lead plan names `data`, and it holds no book text.
   - **`file` is a data slot.** It holds a book-relative path taken from a directory listing, the ledger or `.capdesk/install.json`, which is book text. ADR-0007 (gf-arch24) widens the gf-arch15 rule to name it.
   - **Order (NFR-01).**
     1. `GIT_FAILED`.
     2. `CHAIN_BROKEN`.
     3. The config findings, in the config check's own order.
     4. Every other finding, by `file` with `byCodeUnit`, then by `code` with `byCodeUnit`.

     Ties (two names that decode to the same text, below) are broken by the raw name bytes.
   - **No cap.**
     - This decision, ADR-0011 and NFR-04 say that every out-of-band change is reported with its code. The ADR-0007 cap of 200 names only the import, policy and instrument checks.
     - A cap would change NFR-04's wording, so if a measured book needs one, it goes to the owner.
     - Whether any M0 book reaches hundreds of findings is `UNKNOWN - verify`.
     - (gf-arch32) **The config findings come from the config check as it returns them,** so at most 200 plus its count problem (ADR-0020 rule 1, gf-arch32). doctor adds no cap and removes none. This is not a cap on doctor's list, and NFR-04 holds. The out-of-band change is the edit of `.capdesk/config.yaml`, which init ledgered. doctor reports that edit at its path with its own code (`FILE_MODIFIED`, item 2), whatever the config check lists. The config findings describe one file's schema faults. They are not separate out-of-band changes. The count problem stays in the group 3 position of the order above, after the 200.
   - **Names that are not UTF-8.**
     - The walk lists raw bytes. Such a name can never be ledgered, because the ledger is UTF-8 and rule 3e needs well-formed text. So it is always `FILE_UNTRACKED`, blocking or not by location.
     - Its `file` is the path decoded with each invalid sequence replaced by U+FFFD (the WHATWG UTF-8 decode). The message says, as fixed text, that the name is not valid UTF-8.
     - Two such names can show the same `file`. Both are listed, so the count is exact.
     - Entries below a directory whose name is not UTF-8 are decoded the same way.

7. **Codes.** No new code.
   - CAP-008 registers `CHAIN_BROKEN`, `FILE_UNTRACKED`, `OWNER_EDIT`, `UNCOMMITTED` and `INSTALL_DRIFT` as `error`, exit 2. It registers `FILE_MODIFIED` and `FILE_MISSING` as ADR-0026 (gf-arch22, item 3) says.
   - `CONFIG_INVALID` and `GIT_FAILED` (exit 1) are already registered (CAP-007). doctor's `GIT_FAILED` carries its own fixed message and hint.
   - `FILE_MODIFIED` and `FILE_MISSING` agree with the gf-arch22 version-read rule. A version file that is not a regular file is not intact (ADR-0006, gf-arch24 bullet).

**(gf-arch34) File and directory modes (CAP-069).**

1. **Code and docs (P1).** The code closes the book to other local users. The docs say what the code does not cover. A docs answer alone would leave the default open, and a single-owner desk should be private without a step the owner must remember.
2. **The modes (P2).**
   - **The book root is 0700.** This is the control. Other users cannot enter the root, so nothing under it can be read by them, `.git/` included. `init` sets it with one `chmodSync(book, 0o700)` after the target checks pass and before `git init` (re-plan F5 order). The chmod gives the exact mode under any umask.
   - **`.git/` is left to git.** capdesk does not pass `--shared` to `git init`, and it does not set `core.sharedRepository` or change the mode of anything under `.git/`. git creates its files from the umask (measured below). The 0700 root covers them.
   - **Each file capdesk creates in the book is 0600: M_f.** The mode goes to `openSync` as its third argument: the writer's temp file (`writer.ts`; the rename keeps it), the ledger (`ledger.ts`; `0o666` becomes `0o600`), and the lock and the break guard (`lock.ts`).
   - **Each directory capdesk creates in the book is 0700: M_d.** The mode goes to `mkdirSync`: `.capdesk/`, the empty directories `init` makes, and the parent directories the writer makes. With `recursive: true`, Node gives the mode to every directory it creates, and leaves existing ones alone (measured below). A missing ancestor of the `--book` path that `init` creates is 0700 too.
   - **Why these modes as well as the root.** One argument on each of the 7 create calls. A copy that keeps modes (`cp -a`, `rsync -a`, `tar`) then stays private outside the root. git records only the executable bit, so 0600 and 0644 give the same blob, tree and commit ids. The book's bytes and the ledger do not change.
   - **No umask read (ADR-0002 rule 1).** The core never calls `process.umask()`, to read it or to set it. It passes fixed modes. The kernel removes umask bits, so a created entry is never wider than 0600 or 0700. Under any umask that leaves the owner's bits alone (022, 002, 077, 000) it is exactly 0600 or 0700. A umask that removes owner bits is the owner's own setting and out of scope. Apart from the root chmod, the core does not chmod after creating. A `process.umask` call in `src/core` is in the "other `process` reads" class that ADR-0002 (gf-arch14) leaves to review. No lint ban is added.
   - **Platforms (ADR-0016).** Linux and macOS apply the modes the same way. On native Windows (FEAT-040), Node ignores the mode on create, and `chmodSync(…, 0o700)` only sets the read-only flag, which 0700 leaves off, so it does nothing and does no harm. A WSL book on `/mnt/c` is `UNKNOWN - verify` and not promised, as ADR-0016 already says.
3. **Existing books (P3): not changed and not reported.** A write never chmods the root or an existing directory. The ledger is appended in place and keeps its mode. A file the writer replaces goes through the temp file and the rename, so it becomes 0600. That follows from rule 2 and is not a migration. doctor adds no mode finding, because the mode is not content, it has no meaning on native Windows, and a new code would be needed. No user book exists before the M0 release, which is CAP-069's deadline, so only development and test books are older. The docs give the one command for them.
4. **`init` on an existing empty directory (P4): set to 0700.** This covers an empty directory, and one that holds only an empty git repository (the accepted targets at a2211f7 and 28371f6). `init` gives it the same chmod as a directory it creates, and leaves an existing `.git/` inside it as git made it. A chmod that fails (the owner does not own the directory, `EPERM`) is thrown and becomes `INTERNAL_ERROR`, as other fs errors already do (CAP-007 class, Compliance C2). It happens before `git init`, so nothing else has been created. No new code. **Owner approval needed:** this changes the mode of a directory that capdesk did not create, which the owner can see (for example, a group member loses access). If the owner declines, `init` leaves an existing directory's mode as it found it, and the docs command covers it. Rules 1 to 3 hold either way.
5. **The docs (CAP-068's page).** `docs/privacy.md` gains `## File permissions` after `## Removing data`. It states:
   - the root 0700, files 0600 and directories 0700 that capdesk creates;
   - that `.git/` follows git and the umask, under the root;
   - that a clone, a copy that does not keep modes, or a push to a host is not covered;
   - the one command for a book made before this change: `chmod 700 <book>`.
6. **Measured** 2026-11-29 (gf-arch34), Node v26.12.1 and git 2.53.0 on Linux, in a scratch directory outside the product repository. Under umask 022, 000 and 077:
   - `mkdirSync(a/book, { recursive: true, mode: 0o700 })` with `a` missing gives 0700 for both `a` and `book`, and `x/y` below gives 0700 for both;
   - `openSync(t, "wx", 0o600)` gives 0600, and the mode stays 0600 after `renameSync`;
   - an `O_APPEND | O_CREAT` open with `0o600` gives 0600;
   - `git init -q` in the 0700 root leaves the root at 0700. `.git/` is 0755, 0777 and 0700, and an object file is 0444, 0444 and 0400, in that umask order.
   - macOS: `UNKNOWN - verify`. CAP-069 criterion 1 measures it on the CI macOS leg.

**(gf-arch67) The commit holds what the ledger records (CAP-097 Security/NFR R-S4).**

1. **The problem.**
   - Step 5 stages by path from the disk (`git add -A -f -- <stage set>`) and then makes a pathspec commit.
   - Security/NFR raced a busy-loop writer against `ledger adopt`. In 12 of 12 trials, the commit `capdesk: ledger adopt` held a `strategy.md` blob that differs from the ledger's `sha256` and from the approval item.
   - doctor detects it (`OWNER_EDIT` and `UNCOMMITTED`), but the write itself exits 0.
   - The cause is in `commitBook` (`src/core/book/git.ts`, read at local main 3b1fe93), so every writer has it, not only adopt. CAP-097 did not cause it.
2. **Measured** 2026-11-30 (gf-arch67) with git 2.53.0 on Linux, in a scratch repository outside the product repository:
   - The expected bytes were staged with `hash-object -w --stdin` and `update-index --cacheinfo`, and the file was then edited. `git --literal-pathspecs commit -- a` committed the edited bytes from the work tree, not the staged blob. Afterwards the index held the edited blob too.
   - The same staging with a commit that has no pathspec committed the staged blob.
   - A pre-commit hook that writes other bytes to the path and runs `git add` on it puts those bytes into a pathspec commit. A hook that only writes, with no `add`, does not.
   - So, with a pathspec commit, git reads the work tree again at commit time. Staging the written bytes does not close the window, and neither does a check of the staged blob before the commit. Only a check after the commit sees what was committed.
3. **The rule: a check after the commit.**
   - When `git commit` exits 0, `commitBook` checks every path in its commit scope against the ledger. The scope is every path of every entry not yet committed. The ledger file is not checked here (item 6).
   - Replay the entries `commitBook` was given, to get each path's last state.
     - A `write` state passes when HEAD holds a blob at the path whose SHA-256 equals the ledger's `sha256`.
     - A `delete` state passes when HEAD holds nothing at the path. (cap-060-arch) A tree at the path counts as nothing when every record under it is a ledgered write (section "(cap-060-arch) A deleted path that HEAD holds as a directory").
   - This is doctor's `UNCOMMITTED` test (gf-arch24 item 5), run on the scope paths only. It reads the HEAD that git gives after the commit, so a post-commit hook that moves HEAD is checked as doctor would see it.
   - The reads go through `gitRead` only (`ls-tree`, then `cat-file blob <id>`, as `headBlob` does). So they have the read list, the 10 s limit with `SIGKILL` (gf-arch48), and `GIT_NO_LAZY_FETCH=1` inherited from the CLI entry. The check runs no `add`, `update-index`, `status`, `reset` or second commit. The commit itself still has no time limit.
   - Allowed shortcut, the Tech Lead's choice: for a path of this write's change set, compare the blob id that `ls-tree` gives with the git blob id of the bytes in hand. That is SHA-1 for a 40-hex id and SHA-256 for a 64-hex id, as rule f's prefix proof computes it (gf-arch52). It skips the `cat-file` and gives the same answer. It also keeps a large written file clear of `gitRead`'s 64 MiB output limit, which would otherwise fail the check closed. The largest bound gf-arch32 names is 16777216 bytes. Whether any written file can pass 64 MiB is `UNKNOWN - verify` (Tech Lead, at plan time).
4. **On a mismatch.** A mismatch is any path that fails the check, or any check read that fails or times out. The check fails closed.
   - `commitBook` returns one `GIT_FAILED` error (exit 1) with a second fixed pair:
     - message: `git could not confirm that the commit matches the ledger`;
     - hint: `a file may have changed while capdesk committed it; run capdesk doctor`.
   - Both texts are fixed ASCII. They hold no path, sha or git output (NFR-14; gf-arch21 item 1). There is no `file`, as with the other `GIT_FAILED` pairs. `init` already has its own pair, so one code with more than one fixed pair is not new.
   - The files, the ledger entry and the commit all stay. Nothing is reset, amended or committed again, because the owner's refs and hooks are the owner's.
   - doctor then lists the path (`OWNER_EDIT` or `FILE_MODIFIED`, and `UNCOMMITTED`) with its own hint. Recovery is ADR-0011's: adopt an owner edit, or revert and re-run.
   - The writer's result is the same as for a failed step 5 today: `{ok: false}` after the files and the ledger are written. The kind and exit of `GIT_FAILED` in `codes.ts` are unchanged.
5. **Which writers.** `commitBook` has one caller, `writeChangeSet` (`src/core/book/writer.ts`), so the check covers every writer that commits:
   - `init` (its genesis write);
   - the guarded writes through `applyChanges` and `applyChangesOrUnchanged` (the positions store at 3b1fe93);
   - `ledger adopt` (`adoptPaths`);
   - each later writer built on these.

   Under `git.autocommit: false` there is no commit and so no check. Tests that call `commitBook` directly get the check too.
6. **Residual (accepted, LOW, owner architect-design).**
   - The check detects; it does not prevent. A racing writer can still get its bytes into the capdesk commit. The command now says so at once, with exit 1, where before it exited 0.
   - After a mismatch, the next capdesk write does not commit that path again. The commit scope counts HEAD's ledger lines, and they now include the entry. So the first half of the `UNCOMMITTED` hint ("the next write that commits includes it") is not true for this path; the second half ("or commit it with git") is. A hand commit that carries other bytes has the same gap (gf-arch24 item 5). It is not changed here (Alternatives).
   - The ledger file's own committed bytes are left to the chain and rule f (doctor).
     - (gf-arch69) This stays the rule (CAP-104 QE G3, LOW, owner architect-design). A race on the ledger file during the commit exits 0. doctor and the next write's step 2a then refuse with `CHAIN_BROKEN` and write nothing, so the gap lasts at most until the next command. The risk was the remedy: the old hint, "restore .capdesk/ledger.jsonl from git", overwrote the only true copy with HEAD's raced one. ADR-0011 (gf-arch69) changes that hint. Extending this check to the ledger file is not chosen (Alternatives).
   - A pre-commit hook that rewrites a ledgered file and stages it now gives this `GIT_FAILED`. That is true: the commit does not hold the ledgered bytes.
7. **Within the rules.** These are the writer's internals, which this ADR owns. No new code, exit or stored format, and no product rule changes. `GIT_FAILED` gains one fixed pair, and the `GIT_FAILED` text in `docs/commands.md` gains it too. The owner is not needed.

**(cap-060-arch) A deleted path that HEAD holds as a directory (CAP-060 D-060-1).**

1. **The problem.**
   - CAP-060 Gap 2: a ledgered file `d` is deleted while the commit fails, and a later write puts `d/x`. Once CAP-060 fixes the commit path lists, the recovering commit holds `d/x` and no file `d`.
   - HEAD then holds a tree at `d`. `headRecord` (`src/core/book/git.ts`) reads a tree as `other`, not `absent`. So the gf-arch67 check fails with its pair (exit 1), and doctor lists `UNCOMMITTED` at `d` for good. That happens even though HEAD and the ledger agree on every file.
   - **Measured** 2026-12-13 (cap-060-arch), git 2.53.0, Linux, in a scratch repository outside the product repository. The capdesk writer was not run.
     - Steps: commit `d` and a sibling `dd`. Delete `d`, stage the deletion, and have a pre-commit hook refuse the commit. Remove the hook. Write `d/x`, an untracked `d/notes.txt` and a `d/cache.tmp` that `.git/info/exclude` ignores. Then `add -A -f` and `--literal-pathspecs commit` the ledger and `d/x` only.
     - The commit exits 0. `ls-tree -z --full-tree HEAD -- d` gives exactly one record, `040000 tree <id>\td`.
     - `--literal-pathspecs ls-tree -r -z --full-tree HEAD -- d` gives exactly `100644 blob <id>\td/x`. It does not list the sibling `dd` or either owner file.
     - A submodule at a path gives `160000 commit <id>\t<path>`, with and without `-r`.
     - A pre-commit hook that runs `git add -f -- z.txt` puts the unrelated `z.txt` into a pathspec commit `commit -- a`. The commit exits 0, and HEAD holds `z.txt`. The gf-arch67 check does not see it, because `z.txt` is in no scope.
2. **The rule.** A `delete` state at path `p` passes when HEAD holds one of these at `p`:
   - nothing, as before;
   - a tree, where every record that `ls-tree -r` lists under `p` is a blob at a path whose replayed state is a `write`.

   Everything else fails, as before:
   - a blob at `p`, in any mode, a symbolic link included;
   - a submodule (gitlink) at `p`;
   - a tree holding any record that is not a ledgered write: an unledgered path, a path whose state is a delete, or a submodule;
   - a read that fails or times out.

   Notes on the rule:
   - "Replayed state" means the replay of the whole intact chain. In doctor that is its `state`. In step 5 it is the replay of every entry `commitBook` is given (gf-arch67 item 3).
   - Only membership is checked here. Each ledgered write under `p` is checked by its own rule: in step 5 when it is a scope path, and in doctor always.
   - **Why.** The ledger tracks files. On disk, a directory is never a finding in itself (gf-arch24 item 2), and this treats HEAD the same way. But step 5's check is there to confirm that the commit holds what the ledger records. CAP-104 QE pinned that a tree at a deleted path fails closed. Its fixture is a hook that commits the unledgered `d.txt/t` there (`test/core/book/cap104-qe.test.ts`, "a pre-commit hook that puts a directory at the deleted path"). This rule passes a tree only when the ledger accounts for all of it, so that test keeps its result.
3. **Where it lives.** One helper in `src/core/book/git.ts`. `headMatches` (step 5) and doctor's `UNCOMMITTED` pass both use it for every `delete` state, so the two tests cannot drift. The Tech Lead picks its name and shape.
   - It reads through `gitRead` only. First it makes the `ls-tree` that `headRecord` already makes. Only when that record is a tree does it make one more read, `ls-tree -r -z --full-tree HEAD -- <p>`. The read list, the 10 s limit with `SIGKILL` (gf-arch48), the 64 MiB output limit and `--literal-pathspecs` all hold. A listing over 64 MiB is a failed read, so it fails closed.
   - Record paths are compared as bytes, as `headRecord` compares them. A name that is not the UTF-8 bytes of a ledgered path is not a ledgered write.
   - `headRecord` and `headBlob` keep their contract. A tree stays `other` there, as `test/core/book/git-read.test.ts` pins. Rule f (`headLedger`) does not change.
   - When HEAD holds nothing at the deleted path, the helper makes one `ls-tree`, as today. Every read after the commit is still an `ls-tree` or a `cat-file blob`.
   - In doctor, a failed read in the helper takes the existing path: `GIT_FAILED`, and the pass's findings are dropped. The unborn-HEAD branch does not change.
4. **What changes.**
   - A result changes in one case only: HEAD holds a tree at a deleted path, and every record under it is a ledgered write. In that case step 5 gives `ok` where it gave the pair, and doctor gives no `UNCOMMITTED` at `p`.
   - No book reaches that state today outside tests. No M0 command deletes (ADR-0009), and ADR-0011 refuses to adopt a deletion. Step 2a computes no `UNCOMMITTED`, so no write refusal changes.
   - No new code, exit, message, hint or stored format.
5. **Residual (accepted, LOW, owner architect-design).**
   - Say the owner commits an unledgered file under a once-deleted path by hand, for example `d/notes.txt` after Gap 2. doctor then lists `UNCOMMITTED` at `d` until that file leaves HEAD, beside the disk's `FILE_UNTRACKED`. That is what doctor gives today for any tree there.
     - The remedy is git: remove the file from HEAD.
     - `ledger adopt` does not take an untracked file other than `strategy.md` (ADR-0011, gf-arch64).
     - The first half of the `UNCOMMITTED` hint ("the next write that commits includes it") is not true here, as gf-arch67 item 6 already records for another case.
   - A hook that stages unledgered files outside every scope path (`z.txt` above) is still not seen by step 5. That is not changed here.
6. **Within the rules.** These are writer and doctor internals, which this ADR owns. No existing test line is expected to move, so the owner is not needed.
   - Read here: the CAP-104 QE tree test commits an unledgered path, so it still gets the pair. The CAP-104 QE submodule tests are unchanged. The `git-read.test.ts` lines pin `headBlob`, which does not change.
   - `UNKNOWN - verify` (Tech Lead, at plan time): grep for any test that builds, at a deleted path, a HEAD tree made only of ledgered writes and expects the pair or `UNCOMMITTED`. Any such line needs the owner's sign-off by name.

## Alternatives

- One ledger entry per file: more lines, and loses the grouping of one command's writes, which is what git commits and `doctor` reports need.
- Ledger as YAML or markdown: harder to append safely and to hash canonically.
- Relying on git alone (no ledger): git cannot tell a core write from an agent's direct edit; the ledger's chain can, and works with auto-commit off.
- Signing entries: any key in the book is readable by an agent; the chain plus git history is the honest level of protection, as §10.4 states ("not a sandbox").
- Overriding user git hooks and signing (`--no-verify`, `commit.gpgsign=false`): would silence the owner's own settings. Not done; see Consequences.
- (gf-arch21) **Refuse an ignored path in step 3 (`git check-ignore`).** Rejected. A pattern in the owner's global excludes file, such as `*.csv`, would refuse every import because of a setting outside the book. Validation would also depend on git config.
- (gf-arch21) **Leave ignored paths out of the commit.** Rejected. It jams auto-commit (QE gap 4), and doctor reports `UNCOMMITTED` forever.
- (gf-arch21) **`-f` overrides the owner's settings, as `--no-verify` would.** Not the same case. `-f` touches only paths the ledger already holds. A hook is the owner's check on a commit. An ignore rule on a ledgered path contradicts the book contract.
- (gf-arch21) **Allow in-book symlinks and commit the resolved path.** Rejected. The ledger path and the git path would differ, and doctor compares ledger paths.
- (gf-arch21) **Record, or silently drop, a delete of a missing path.** Rejected; see item 3 of the gf-arch21 section.
- (gf-arch21) **The break guard under `.capdesk/scratch/`** (the Tech Lead's default). Rejected; see item 4 of the gf-arch21 section.
- (gf-arch24) **Compare the disk's last `seq` with HEAD's `Capdesk-Ledger-Seq` trailer** (BA/PM gap e). Rejected:
  - a hand commit (`git.autocommit: false`) carries no trailer;
  - a rewrite of the same length is missed;
  - doctor would have to parse commit messages, which are text anyone can write.

  The HEAD prefix rule (item 3f) needs only the ledger blob.
- (gf-arch24) **Replay up to the last good entry and report beside `CHAIN_BROKEN`.** Rejected; see item 3.
- (gf-arch24) **doctor takes the lock.** Rejected. It would not answer when a stale lock or a leftover guard exists, and it writes nothing that a lock would protect.
- (gf-arch24) **A symlink at a ledgered path as `FILE_MISSING` plus `FILE_UNTRACKED`.** Rejected. `FILE_MODIFIED` is one finding at the path that `git checkout` restores, and the remedy is the same.
- (gf-arch24) **`INTERNAL_ERROR` for a torn ledger in doctor**, as CAP-007's `parseLedger` throws. Rejected. doctor is the diagnosis tool, and a crash during the append can tear the last line.
- (gf-arch24) **New codes** (a truncated ledger, a non-regular entry, an unreadable file). Rejected. Each has the same remedy as an existing code.
- (gf-arch24) **`UNCOMMITTED` per entry.** Rejected. CAP-008 criterion 4 names a path, and the remedy acts on paths.
- (gf-arch24) **Non-UTF-8 names shown with `\xNN` text.** Rejected. A book name may hold a real backslash, so the text would be ambiguous, and a JSON string cannot carry raw bytes.
- (gf-arch24) **A cap on doctor's list.** Not chosen; see item 6.
- (gf-arch29) **Keep skipping `.capdesk/lock` whatever its type.** Rejected. A planted lock would block every write while doctor reported 0 findings and exit 0, against NFR-04.
- (gf-arch29) **Fold the lock into the core-managed hint.** Rejected. That hint is for an untracked file under a core-managed location, where adopt or revert is the remedy, and the lock is a reserved path that the writer refuses, so adopt cannot record it. The remedy here is to remove the entry.
- (gf-arch29) **Fold it into the guard hint, or reuse the held-lock BOOK_LOCKED hint.** Rejected. The guard hint names another file, and "wait for it to finish" never comes true for a link or a directory.
- (gf-arch29) **A new code (a lock that is not a regular file).** Rejected, as gf-arch24 rejected codes per entry type. The code's meaning holds (present, not in the ledger, not ignored), and the hint carries the remedy.
- (gf-arch29) **Open the lock with `O_NOFOLLOW` and `fstat` it.** Rejected. The `lstat` type decides, and an open adds a read path for nothing.
- (gf-arch29) **Descend a directory lock and report what it holds,** as the walk does below a directory guard. Rejected. It is one wrong entry with one remedy, as for `.git` below the root. Its contents were never core files.
- (gf-arch29) **Report the lock beside `CHAIN_BROKEN`.** Rejected. It would add an exception to item 3, and the remedy there (restore the ledger, run doctor again) shows it on the next run.
- (gf-arch34) **Docs only.** Rejected. The default stays readable by others, and the owner must remember a step.
- (gf-arch34) **The root only, with default file and directory modes.** Rejected. It costs one call less. But a copy that keeps modes would leave readable files outside the root.
- (gf-arch34) **`git init --shared=0600` or `core.sharedRepository`.** Rejected. It writes the book's git config. It does nothing for a `.git/` that the owner made before `init`. The root already covers `.git/`.
- (gf-arch34) **Read `process.umask()` and chmod each entry to an exact mode.** Rejected. It is a process read in the core (ADR-0002 rule 1), and a call after every create. Passing a fixed mode gives the same result under every normal umask.
- (gf-arch34) **Change an existing book on the next write, or report it in doctor.** Rejected. No user book exists before M0. A write that chmods the root acts outside its change set. A doctor finding needs a new code for something that is not content.
- (gf-arch34) **Leave an existing empty directory's mode alone.** This is the fallback if the owner declines ruling 4. It was not chosen, because the common path (`mkdir`, `git init`, `capdesk init`) would then give no protection and say nothing.
- (gf-arch48) **`--no-lazy-fetch` in `gitRead`'s fixed flags.** Rejected. The flag exists only from git 2.45.0 (not in v2.44.0's `git.c`). Older git exits 129 ("unknown option"), measured on 2.39.5, so every doctor run would give `GIT_FAILED` on git that runs doctor today. That is a version floor, which is the owner's call.
- (gf-arch48) **A fixed, complete `env` on `gitRead`'s `execFileSync`** (for example only `GIT_NO_LAZY_FETCH=1`). Rejected. With an `env` option, Node looks `git` up on that env's `PATH`, never the parent's, and with no `PATH` on a default list (measured on Node v26.12.1: `/usr/bin/git` was found; a git only in a directory on the parent's `PATH` gave ENOENT). A Homebrew, Nix or `/usr/local` git would fail, or doctor and the commit would run different gits. With no `HOME`, git also skips the owner's global config, so doctor and the commit would read different configs. Adding `PATH` or `HOME` means reading the host, which the core may not do. `GIT_CONFIG_GLOBAL=/dev/null`, `GIT_CONFIG_NOSYSTEM` and `GIT_TERMINAL_PROMPT=0` do not touch S-1, whose source is the repository config.
- (gf-arch48) **`-c` options per call.** Rejected. No config key turns off lazy fetch for all remotes. `-c remote.<n>.promisor=false` does not undo `extensions.partialClone` (measured: the marker was still written). `-c protocol.allow=never` stops the transport, but a repository's own `protocol.file.allow=always` overrides it (measured: marker written), and the fetch child still wrote `.git/config`.
- (gf-arch48) **The CLI passes an explicit env into the core,** down to `gitRead`. Not chosen. It works the same on every git, but it threads a parameter through doctor, `headState`, `headBlob` and their tests, and it covers only doctor's reads. Step 5's own reads (`git show HEAD:<ledger>`, `ls-tree HEAD`) have the same trigger.
- (gf-arch54) **Step 2a skips rules c and d for the lines in HEAD's proven prefix** (the per-write cost, CAP-009). Not part of this ADR: it is an owner proposal in context `gf-arch54`, and the Architect recommends declining it.
  - It weakens step 2a. Measured on a scratch copy of CAP-009 at 2c1ca22, with the skip built in: a committed hand edit of the last entry's `sha256`, with no hash recomputed, let a write through. So did a committed non-canonical line (R-078-2). Without the skip, step 2a refused both with `CHAIN_BROKEN` at the edited line. doctor would still report both.
  - It saves little once the escape pass is fixed: on a 20,000-entry ledger, 0.10 to 0.13 s of scan time against 0.29 to 0.32 s. The JSON parse, rule b, rule e and the replay stay O(ledger), so the cost per write stays O(ledger) either way.
  - Its effect also depends on git state. Under `git.autocommit: false` HEAD may never move, so no line is in the prefix and nothing is saved.
- (gf-arch54) **A memo of the last verified ledger** (a hash or a line count stored in the book). Rejected. It is a new stored format. A hand edit can change the memo too, because everything in the book is out-of-band editable, and the core never writes `.git` (item 5).
- (gf-arch54) **Compute rule d from rule c's text,** so each line takes one canonical pass instead of two. Allowed by the rules, but not chosen. Once rule c has passed, the line is the canonical JSON of its entry, and removing the `"hash"` member gives the canonical JSON of the entry without `hash`. It would save about 0.1 s on 20,000 entries, at the cost of a second derivation of the canonical form to prove and test.
- (gf-arch55) **Option (a): list the root and `.capdesk` before the lock and refuse with the errno** (Security/NFR's preference in R1). Not chosen for CAP-090. No code fits it within the rules:
  - `NOT_A_BOOK` is wrong because the book check has passed: `.capdesk` and the ledger are there. CAP-087's QE test also pins that no command gives `NOT_A_BOOK` at 0100. That covers doctor, a read and a write.
  - `CONFIG_INVALID` before the lock would put one code at two places in the order, naming a file that is not the fault.
  - A new code would be for writes only, while a read and doctor give their own results at the same modes.

  Whether a permission fault becomes a named refusal is a question across commands. It is already open with CAP-079 (Security/NFR R2). And (a) checks at one moment, while the lock leaks at the release.
- (gf-arch55) **Both (a) and (b).** Rejected. (b) alone ends the leftover lock. (a) would add a code only for naming the fault.
- (gf-arch55) **Read without listing on every release, not only after an `unreadable` result.** Rejected. It would change the read path of every release, which the CAP-064 tests pin. The fallback changes only the case that leaks today.
- (gf-arch55) **Let step 2 judge a stale lock with the unlisted read too.** Rejected. It changes how a stale lock is broken, which CAP-090 leaves out. At these modes a held lock stays `BOOK_LOCKED`, which fails safe.
- (gf-arch67) **Stage the written bytes** (`hash-object -w --stdin` plus `update-index --cacheinfo`), Security/NFR's first suggestion for R-S4. Rejected: the pathspec commit reads the work tree again and commits the racing bytes anyway (measured).
- (gf-arch67) **Check the staged blob ids before the commit, then refuse or repair.** Rejected for the same reason. The check would pass, and the commit could still take other bytes.
- (gf-arch67) **A private index** (`GIT_INDEX_FILE`) holding HEAD plus the expected blobs, committed with no pathspec. Rejected. The core would have to build the git child's environment from `process.env` (ADR-0002 rule 1), and gf-arch48 already rejected an `env` option on git children.
- (gf-arch67) **`commit-tree` plus `update-ref`.** Rejected. It skips the owner's hooks, which step 5 never bypasses.
- (gf-arch67) **Stage the expected blobs and commit with no pathspec when nothing outside the scope is staged.** Not chosen now. It means two commit modes, and an owner's staged change can still land between that test and the commit, so the check after the commit is needed anyway. It may come later as hardening, in its own amendment.
- (gf-arch67) **On a mismatch, commit again or reset.** Rejected. A second commit needs the exact staging rejected above, and a reset rewrites the owner's refs.
- (gf-arch67) **Widen the commit scope to every path doctor would report `UNCOMMITTED`**, so the next write heals the path. Not chosen. Step 2a's scan does not compute `UNCOMMITTED` (doctor does, after the scan), so every write would read the HEAD blob of every ledgered path, a cost that grows with the book. The residual is recorded in item 6 of the gf-arch67 section.
- (gf-arch69) **`--no-replace-objects` in `gitRead`'s fixed flags** (R-104-S1). Rejected. It also closes the cloak, measured by Security/NFR, ~~and needs no version floor~~ (gf-arch79: on git 2.19 to 2.41 the flag loses to `core.useReplaceRefs=true` too, measured on 2.39.5). But it moves 11 existing tests in 2 files whose spies parse git's argv (Security/NFR measured 11 failed and 1893 passed). It also covers only the reads. The commit and `add` go through `git()`, so a second flag list would be needed there too. The environment variable covers every git child and moves no test (measured, 5290 of 5290).
- (gf-arch69) **A fixed `env` on the git children, or `GIT_CONFIG_NOSYSTEM`, `GIT_CONFIG_GLOBAL` or a forced `core.hooksPath`.** Not taken up. gf-arch48 already rejected an `env` option. The config variables do not touch a replacement ref, which lives in the repository's refs. Hooks are the owner's, and step 5 never bypasses them. None of these is needed for R-104-S1.
- (gf-arch69) **Extend the check after the commit to HEAD's ledger blob** (CAP-104 QE G3; Security/NFR's first suggestion). Not chosen.
  - It would not remove the risk. The pair's hint says to run doctor, and doctor's `CHAIN_BROKEN` hint was the trap.
  - `commitBook` holds parsed entries, not the ledger's bytes. The expected bytes would be rebuilt as the `entryLine` of each entry. That equals the disk only because step 2a's canonical-bytes rule (item 3c) passed first. Otherwise `writeChangeSet` would have to pass the bytes in, which changes `commitBook`'s signature for every direct caller in the tests.
  - It adds a read to the sequence that CAP-104's QE test pins exactly ("5 step 2a reads, then ls-tree and cat-file blob per path, and nothing else", `test/core/book/cap104-qe.test.ts` at cc76770). Once CAP-104 merges, that is an existing test to move.
  - Detection is already one command away (gf-arch67 item 6). It may come later as hardening, in its own amendment.
- (gf-arch77) **Re-hash the bytes capdesk reads from git** (R-107-SEC-1; Security/NFR's hardening option). Not chosen now. This is the change to make if the trigger in "Forged objects" (gf-arch77) is ever met.
  - **Where.** Only `headBlob` in `src/core/book/git.ts`. After `cat-file blob <id>`, it computes the git blob id of the bytes it read, and compares it with the id that `ls-tree` gave. The id is the hash of `blob <N>`, a NUL byte, then the bytes: SHA-1 for a 40-hex id and SHA-256 for a 64-hex id, as rule f's prefix proof computes it (gf-arch52). A mismatch is `{state: "failed"}`.
  - **Which reads it covers.** doctor's `UNCOMMITTED`, step 2a's `UNCOMMITTED`, and step 5's check after the commit (gf-arch67). All three read through `headBlob`.
  - **Cost.** One hash pass in the process over a blob already in memory, and no extra git call. Measured 2026-11-30 (gf-arch77) on Node v26.12.1, Linux: 7 ms for 16 MiB and 26 to 27 ms for 64 MiB, the same for SHA-1 and SHA-256.
  - **Codes** (ADR-0026 registry). None new. A mismatch follows the existing path of a failed read:
    - doctor: the `GIT_FAILED` pair `git could not read the book's repository`, exit 1;
    - step 5: the gf-arch67 pair, exit 1, after the write.
  - **What the tool refuses.** Nothing new. Step 2a does not block on `GIT_FAILED`, so no write that passes today is refused. The results change in a forged book only: doctor exits 1 where it exited 0 or 2, and a committing write exits 1 where it exited 0. That is within this ADR's rules, as gf-arch67 was. The owner is needed only if an existing test line moves.
  - **Left out on purpose.**
    - Rule f's blob read (gf-arch52 step 4). A mismatch there would be a failed read, and step 2a skips rule f on a failed read. A forged HEAD ledger that differs from the disk gives `CHAIN_BROKEN` today and refuses writes. Mapped to a failed read, it would stop refusing them. That loosens a refusal, so it would need the owner. On its healthy path the prefix proof already checks the id against the disk's bytes.
    - `committedCount`, which reads `HEAD:.capdesk/ledger.jsonl` by name to size the commit scope. It has no `ls-tree` id to compare with. Any failure there makes the scope wider, not narrower.
  - **Tests.** New tests only, unless an existing test gives `headBlob` bytes that do not hash to the id. The candidates are the spied `headBlob` tests in `test/core/book/git-read.test.ts` and `test/cli/doctor-seam.test.ts`. Whether any of them moves is `UNKNOWN - verify` at plan time. Any existing line that moves needs the owner's sign-off by name.
  - **Size** S, one PR.
  - **Why not now.** It is not a cloak (see "Forged objects"). It guards one route of an actor who already has more direct ones, and `git fsck` already finds it.
- (gf-arch77) **Fold the docs follow-up into CAP-107 before it merges** (Security/NFR's offer). Not chosen. B6 is still a new file there, so no owner item would arise. But CAP-107 is in Ready for UAT, and it would go back to development and QE for a LOW/INFO docs change. The follow-up ticket costs one owner sign-off on one line instead.
- (gf-arch78) **Match `err.errno === -102` when the code is `UNKNOWN`.** Rejected. Errno numbers belong to the platform. 102 is EOPNOTSUPP on Darwin and ENETRESET on Linux, where EOPNOTSUPP is 95 (read from `os.constants.errno` on Linux with Node 26). Telling the platforms apart needs `process.platform` or `node:os`, and ADR-0002 rule 2 refuses both in `src/core`. A bare number is also a magic constant that a reader cannot check. The gf-arch78 rule asks the file system what the entry is, which is the question CAP-080 meant to answer.
- (gf-arch78) **Pass the platform's errno table in from `src/cli`.** Rejected. It adds a seam and an argument through every reader to name one errno, and it still bases a refusal on a number.
- (gf-arch78) **Run `lstat` again after every open failure other than ENOENT (the QE proposal).** Not chosen, because it changes Linux results. A socket, FIFO or device without read permission, swapped in after the `lstat`, fails the open with EACCES before the type check. Measured on Linux with Node 26: a mode-000 socket gives EACCES, and a mode-755 socket gives ENXIO. Its message would move from "cannot be read (EACCES)" to "is not a regular file". Both are refusals, but it would change a message on a supported platform with no defect behind it, so it would need the owner. It can come back if the owner wants one message per entry type on every platform.
- (gf-arch78) **Drop the CAP-080 code branch (ELOOP, ENXIO, EOPNOTSUPP) and let the second `lstat` decide for every code.** Rejected. CAP-080's seam tests throw those codes for a regular file and expect not-regular (CAP-080 criterion 4). The branch as it stands also covers a later libuv that names EOPNOTSUPP.
- (gf-arch79) **`-c core.useReplaceRefs=false` in the fixed flags of `git()`, `gitBytes()` and `gitRead()`** (Security/NFR's option (a) in argv). Rejected. It closes R-111-SEC-1 as the appended entry does (measured on 2.39.5: real capdesk, the C1 cloak and the two CAP-107 files, all as the entry). But it moves existing tests whose spies parse git's argv. In a scratch copy of main, 7 test files that spy on `execFileSync` gave 14 failed and 91 passed with the flag, against 105 of 105 without it (`test/core/book/step2a.test.ts` 12, `test/core/book/rule-f.test.ts` 2). The full suite was not run. The appended entry changes no argv and needs no second flag list.
- (gf-arch79) **A git floor of 2.42.0 in ADR-0016, with doctor refusing older git** (option (b)). Rejected. It refuses the git that Debian 12 (2.39.5, measured) and Ubuntu 22.04 (2.34.1) ship. Apple Git in macOS's Command Line Tools has been 2.39.x in some releases (a user report shows 2.39.3, Apple Git-146). Which version the current Xcode ships, and whether Apple's build carries the 2.42.0 change, are `UNKNOWN - verify`. A floor is a new refusal and a platform change, so it is the owner's (ADR-0016). Option (a) closes the gap on the git these platforms ship, so no floor is needed. A git floor stays an owner proposal, as in gf-arch48.
- (gf-arch79) **Re-hash what `headBlob` reads** (option (c), the gf-arch77 alternative). Not enough. It catches a blob replacement only. A tree or commit replacement gives `ls-tree` a forged id whose bytes do hash to it, and on 2.39.5 that cloaks capdesk's read too (measured: `ls-tree` plus `cat-file` give the forged bytes). It stays the R-107-SEC-1 trigger and nothing more.
- (gf-arch79) **Set `GIT_CONFIG_PARAMETERS` to the one entry, dropping what is inherited.** Rejected. The owner's own `git -c` settings, such as the identity when capdesk runs from a git alias or hook, would no longer reach capdesk's git (reasoned from the appended case, where they do). That is CAP-061's D1 to rule, not this risk's.
- (gf-arch79) **Put the entry in `GIT_CONFIG_COUNT`, or first in `GIT_CONFIG_PARAMETERS`.** Rejected. git reads `GIT_CONFIG_COUNT` before `GIT_CONFIG_PARAMETERS`, so an inherited `GIT_CONFIG_PARAMETERS` holding `true` wins over either (measured for the first-place entry on 2.39.5). `GIT_CONFIG_COUNT` is also absent before git 2.31 (read at v2.30.0).
- (gf-arch79) **Fold the fix into CAP-111.** Not chosen. CAP-111 is a docs ticket in Ready for UAT, and the code change needs its own tests. CAP-111 ships as it is.
- (cap-060-arch) **Any tree at a deleted path passes.** This is exactly the disk rule. Not chosen.
  - For: it is the simplest form, with one read, and it treats a hook's extra files under a deleted path like `z.txt`, which step 5 does not see either.
  - Against: it turns the merged CAP-104 QE test "a pre-commit hook that puts a directory at the deleted path" from the pair to `ok`. That moved line needs the owner's sign-off by name. It also lets a hook commit unledgered files under a deleted scope path while the write exits 0.
  - It may come later in its own amendment, if the residual's `UNCOMMITTED` proves noisy.
- (cap-060-arch) **A `tree` state in `headRecord` and `headBlob`.** Rejected. It moves the `git-read.test.ts` lines that pin `other` for a tree, and rule f would have to map it back to `other`.
- (cap-060-arch) **Check the bytes under the tree in the helper too.** Rejected. Each ledgered write already has its own check, so the bytes would be read twice.
- (cap-060-arch) **Change step 5 only, not doctor.** Rejected. gf-arch67 defines the check as doctor's test. Splitting them would leave the recovering write `ok` while doctor still lists `UNCOMMITTED` at `d`.
- (cap-060-arch) **Leave a deleted path that is a directory on disk out of the check's scope.** Rejected. The scope is every path of every entry not yet committed. Skipping it would stop confirming that the deletion reached HEAD.
- (cap-060-arch) **Split Gap 2 into its own ticket** (BA/PM's option in note bd0fc140). Not recommended. The rule adds one helper and its tests, which does not make Gap 2 large, and risk K7 stays open until both halves land either way.

## Consequences

- `doctor` can prove what the core wrote and expose what it did not. It cannot stop a direct edit (§10.4, three-layer defence).
- An entry's `at` makes the ledger non-reproducible byte for byte; it is audit data, not computed output, so NFR-01 does not apply to it.
- Open (`UNKNOWN - verify`, for the M2 scheduler work): a user's commit hook or commit-signing prompt can block an unattended auto-commit. The scheduler wrapper must detect this; the fix is decided in M2.
- (gf-arch21) CAP-007. BA/PM adds the criteria; this ADR edits no ticket.
  - The `GIT_FAILED` hint holds with no exception for gap 4b.
  - The engineer's case in `test/core/book/paths.test.ts`, "allows a path through a symlink to a dir inside the book", flips to `PATH_REFUSED`. This is a planned contract change, and the PR names it. It is not a weakened test.
  - The QE tests in `test/core/book/writer-qe.test.ts` and `writer-qe-gaps.test.ts` stay unchanged and still pass under these rules.
  - Security/NFR re-checks items 2 and 4 at its CAP-007 review.
- (gf-arch24) CAP-008. BA/PM adds the criteria; this ADR edits no ticket or feature file.
  - Criterion 3: exactly 1 finding, `CHAIN_BROKEN` with `line` = the first bad `seq`.
  - New cases, one each:
    - a changed last `hash`;
    - a tail cut from committed entries;
    - an emptied ledger, and a 0-byte ledger with no history;
    - a torn last line;
    - a non-canonical line with a recomputed `hash`;
    - an entry path with `..` and a valid `hash`;
    - the ledger and `.capdesk` each as a symlink;
    - a symlink, a FIFO and a directory at a ledgered path, where the FIFO case must finish and not hang;
    - a symlinked parent directory;
    - an untracked FIFO;
    - `git.autocommit: false` after a write;
    - `.git` removed (`GIT_FAILED`, exit 1);
    - a non-UTF-8 name;
    - the `errors[]` order.
  - The FEAT-001 rows marked "pending SA-C08-n" can take these rulings. The rows with a leftover `.capdesk/lock.break` change on the write side (ADR-0011, gf-arch24).
  - The Tech Lead re-sizes. The System Analyst estimated that M may become L.
- (gf-arch24) CAP-009 inherits items 2, 3 and 5 through step 2a (ADR-0011, gf-arch24).
- (gf-arch24) Follow-ups for the CAP-007 review. Security/NFR decides; this ADR changes no CAP-007 rule.
  - `notABook` uses `stat`, so a symlinked ledger passes the book check. The writer appends and locks through a symlinked `.capdesk` or ledger (QE re-review gap 4).
    - doctor reports both as `CHAIN_BROKEN` (item 2). Once CAP-009 lands, step 2a refuses every write on them.
    - Until then, CAP-007 writes through the link. Recommended: the writer checks its fixed paths with `lstat` (`.capdesk` a real directory, the ledger a regular file) and opens the ledger with `O_NOFOLLOW`.
  - `config.ts` and `ledger.ts` read with `readFileSync`, which follows links and blocks on a FIFO. Recommended: they move to the book read when CAP-008 lands it. The Tech Lead may place the move in CAP-008 or CAP-009, unless Security/NFR asks for it in CAP-007.
  - Item 3e follows whatever Security/NFR rules on the reserved-path holes (QE re-review gap 1) and on rule e. If the rule is narrowed, an existing ledger that holds such a path becomes `CHAIN_BROKEN`. Before M7 only test books can hold one.
  - The step 5 sentence (gf-arch24) ratifies CAP-007 as built.
- (gf-arch29) CAP-008 criterion 28 and its scope bullet stand as BA/PM wrote them. This ADR edits no ticket.
  - The Tech Lead amends plan gf-tl6: T1 `walkBook` yields `.capdesk/lock` with its kind and never descends it, and it is no longer in the skip set; T3 reports it when its kind is not a regular file, with the lock hint class and `blocking: true`; T8 pins the lock hint in docs/commands.md. The criterion-to-test map gains criterion 28: `test/cli/doctor.test.ts`, the open recorder and the blocking flag in `scan.test.ts`, and a walk case in `read.test.ts`.
  - The gf-plan19 bullets in CAP-008 that still say `.capdesk/lock` is not walked "whatever their type" and that there are three hints are older text. Criterion 28 and this ADR win. BA/PM may annotate them.
- (gf-arch29) CAP-009 inherits the lock finding through step 2a: a read command warns `OUT_OF_BAND_PENDING` on it. Its owner may add the read-warning case.
- (gf-arch32) CAP-008 and CAP-010 keep their criteria. CAP-066 lands first (its hard prerequisite), and the config read that doctor and the read commands use then carries the bounds. A config with more than 200 faults gives doctor 200 config findings plus the count problem, beside its other findings. BA/PM may add that case to CAP-008. This ADR edits no ticket.
- (gf-arch29) CAP-064 is unchanged. Its writer still gives `BOOK_LOCKED` with the existing hint for a lock that is not a regular file. Whether that hint should point to doctor is for CAP-064's Tech Lead plan.
- (gf-arch34) CAP-069. BA/PM keeps criteria 1, 2, 3, 4 and 5, with M_f = 0600, M_d = 0700 and the root at 0700. This ADR edits no ticket.
  - Criterion 2's check: under umask 022 and 000, the root is exactly 0700, and no entry under it outside `.git/` has a group or other bit. Entries under `.git/` are not asserted. The root covers them.
  - Criterion 4 asserts: in a book with a 0755 root and 0644 files, one store leaves the root, the existing directories and the ledger at their old modes. Each file the store writes or replaces is 0600.
  - A P4 case: an existing empty directory at 0755, and one that holds only an empty git repository, are both 0700 after `init`.
  - CAP-068 must merge first, for the docs section.
  - Size stays S.
  - After CAP-069 is Done, the Tech Lead step 2 grep in CAP-069 applies: a new create call in `src/core/book` passes M_f or M_d.
- (gf-arch34) The CAP-007 and CAP-015 tests are expected to pass unedited, because no test at a2211f7 or 28371f6 is known to assert a mode. `UNKNOWN - verify`: CAP-069 criterion 5 proves it.
- (gf-arch48) CAP-008 integration round (cap-008-dev3). The engineer's tasks and the red-first tests are in note `gf-arch48`. This ADR edits no ticket.
  - Whether Ubuntu 24.04's patched 2.43.0 and Apple's 2.39.5-based git carry the April 2024 backport is `UNKNOWN - verify`. Without it, S-1 stays open on that git.
  - `GIT_FAILED`'s fixed hint does not name a partial clone. The hint is unchanged.
  - With an explicit `--git-dir`, git skips its `safe.directory` ownership check (measured on 2.53). This is how CAP-007 already calls git, and lazy fetch was the one route to running code that the CAP-008 review found, so nothing changes. Security/NFR is told.
  - `SIGKILL` stops git itself. A process git started is not killed and can outlive the run (measured with a shell child: `execFileSync` returned at the limit while the shell's own child kept running). Under the variable, the read calls start no process; on a git that ignores the variable, a lazy-fetch shell is such a process.
  - Step 5's git calls and `init`'s keep S-2's hang, reads included (`show`, `ls-files`, `ls-tree`, `config`): a FIFO in the config hangs a write as it hung doctor. Security/NFR named this exposure, and it is not ruled here.
- (gf-arch48) CAP-009 inherits both bullets through step 2a. A lock held during a hung read is held for at most one limit.
- (gf-arch52) CAP-009 builds the rule f bullet in the shared scan, so doctor gets it too. doctor's output changes in two cases only, both of which give `GIT_FAILED` (exit 1) on main: a healthy book whose HEAD ledger is over 64 MiB now gets no git finding, and step 5 of the bullet now gives `CHAIN_BROKEN`. CAP-009 tests, with the 64 MiB constant passed to the shared function as a parameter, so that a test can use a small value with real git:
  - a healthy disk, where HEAD is a byte prefix: no finding, and no `cat-file blob` call;
  - a tail cut from such a HEAD: `CHAIN_BROKEN` at the first missing line, through step 4;
  - a disk shorter than HEAD by more than the limit: `CHAIN_BROKEN` with no `line`;
  - each of `ls-tree`, `cat-file -s` and `cat-file blob` failing or timing out: doctor gives `GIT_FAILED`, and step 2a does not refuse on that ground.
- (gf-arch52) The other half of QE gap 3 is not changed: a committed ledgered file other than the ledger, over 64 MiB, gives `GIT_FAILED` in doctor's `UNCOMMITTED` check.
  - Step 2a computes no `UNCOMMITTED`, so writes are not affected, and doctor stays loud.
  - No core writer writes a ledgered file that large: versions are capped at 16 MiB (`VERSION_TOO_LARGE`), and input files at 1 MiB.
  - The decision note (context `gf-arch52`) recommends re-accepting it as LOW past CAP-009's merge, with the deadline Security/NFR named: before a core writer can write a ledgered file over 64 MiB.
- (gf-arch48) NFR-01: doctor's output depends on timing only when one git read takes more than 10 s. A 60 MiB blob read through `execFileSync` took 43 to 55 ms with a warm cache (three runs, 2.53.0). A cold-cache time was not measured (`UNKNOWN - verify`).
- (gf-arch54) **The chain check's cost (CAP-009 step 2a, doctor).** It is O(ledger lines and bytes) for every write and every doctor run, as before. Almost all of it was the escape pass, which walked each canonical string one code point at a time. ADR-0002 (gf-arch54) replaces that loop with one regular expression built from the same set. Measured on a scratch copy of 2c1ca22 on Node v26.12.1, Linux, three runs each, with the host lightly loaded (load average about 1):

  | Book | Write, before | Write, after | Scan alone, before | Scan alone, after | doctor, before | doctor, after |
  |---|---|---|---|---|---|---|
  | 20,000 entries, committed (7.6 MB) | 4.67 to 4.84 s | 0.49 to 0.52 s | 4.45 to 4.50 s | 0.29 to 0.32 s | 4.45 to 4.59 s | 0.33 to 0.36 s |
  | one entry with a 1 MiB approval | 0.82 to 0.86 s | 0.05 to 0.07 s | 0.80 to 0.83 s | 0.02 to 0.03 s | 0.83 to 0.90 s | 0.05 to 0.06 s |

  - The worst case for the new pass is a string made only of escape-set members. A 1 MiB approval of 524,000 soft hyphens (a 3 MB line) took a 0.17 to 0.19 s write (0.28 to 0.30 s before), measured while the host carried another test run.
  - Each line still costs two canonical passes and a hash (rules c and d). Under full-suite load the times rise, as the engineer's did (3.3 s and 5.1 s before). The after times under load were not measured (`UNKNOWN - verify`); CAP-009 measures them.
  - No NFR names a write-latency target. A proposed one is in context `gf-arch54` for the owner.
- (gf-arch54) Tamper coverage is unchanged, because no line is skipped. A committed hand edit (made with `git commit`) and an uncommitted one are both checked by rules a to e. An edit to a committed line that was not committed also fails rule f. A whole chain rewritten with every hash recomputed and then committed passes rules a to f, before and after. The chain uses no key, so it does not authenticate the ledger against someone who can rewrite it and commit. That limit is not new.
- (gf-arch55) CAP-090. BA/PM rewords criteria 1 and 2; this ADR edits no ticket.
  - Root at 0100, and `.capdesk` at 0300: the write refuses as it does today, and `.capdesk/lock` is absent afterwards. In the same process, once the modes are restored, the next write succeeds with no `LOCK_BROKEN` and no `BOOK_LOCKED`.
  - The refusal is the first failing check, unchanged:
    - on ba6a8ac, `CONFIG_INVALID` with `the config file cannot be read (EACCES)` (Security/NFR, probed);
    - with CAP-009, step 2a's `CHAIN_BROKEN` with `the ledger cannot be read (EACCES)` and the `OUT_OF_BAND_PENDING` warning (measured by gf-arch55 at 354b30f).

    So a test pins `EACCES` in a message, not the code.
  - NFR-10: no file's bytes change. The lock is created and removed, so the mtime of `.capdesk` changes, as for every refusal after step 2.
  - Not covered: `.capdesk` at 0100. The lock's create fails with `EACCES` and the write ends in `INTERNAL_ERROR`, with no lock left (measured at 354b30f). That case stays with CAP-079.
  - Step 2a's hint, "restore .capdesk/ledger.jsonl from git", is wrong for a permission fault. It is doctor's existing hint, and it goes to Security/NFR with CAP-079's question.
- (gf-arch67) R-S4 becomes one ticket for BA/PM, P2, size S to M, with a deadline of before EPIC-001 (M0) closes. This ADR edits no ticket.
  - It does not depend on CAP-097, which does not touch `git.ts` or `writer.ts`. It can branch from local main 3b1fe93 or later.
  - Code: `src/core/book/git.ts` (`commitBook`, the check and the second `GIT_FAILED` pair). The replay doctor uses may move to `ledger.ts` if importing it into `git.ts` would make an import cycle. `writer.ts` does not change.
  - Docs: the `GIT_FAILED` text in `docs/commands.md` gains the pair.
  - New tests:
    - a pre-commit hook that writes other bytes to a written path and runs `git add` on it. The write gives exit 1 with `GIT_FAILED` and the fixed pair, the files and the ledger entry stay, there is exactly one new commit, and doctor then lists `UNCOMMITTED` for that path;
    - the same through `ledger adopt` on `strategy.md`, using a node:fs hook between the rename and the commit, as CAP-097 QE's close hook does. This is a deterministic form of the 12/12 race;
    - a delete in scope that HEAD still holds after the commit gives the pair;
    - a check read that fails or times out gives the pair (a stubbed `gitRead`);
    - a clean write and an earlier failed commit retried are `ok` as today.
  - Existing tests: no assertion should move. `UNKNOWN - verify`: if an existing test builds a ledger that names bytes the disk does not hold and expects a commit to succeed, it would move. The Tech Lead greps for that at plan time, and any such line needs the owner's sign-off by name.
  - NFR-15 (heap): the check holds one HEAD blob at a time, under `gitRead`'s 64 MiB output limit, as doctor's `UNCOMMITTED` pass does. It adds one or two git reads per scope path to each committing write. No NFR sets a write-latency target (gf-arch54).
- (gf-arch69) R-104-S1 and G3 become **one ticket** for BA/PM, P2, size S, branched from main **after CAP-104 merges**. Deadline: before EPIC-001 (M0) closes, the same as R-S4 (gf-arch67). This ADR edits no ticket.
  - Code: one line in `src/cli/index.ts` (`GIT_NO_REPLACE_OBJECTS=1`, with a comment naming ADR-0004 gf-arch69), and the `CHAIN_HINT` constant in `src/core/book/scan.ts` (ADR-0011 gf-arch69).
  - Docs: in `docs/commands.md`, the `CHAIN_BROKEN` hint line, and one sentence on doctor: capdesk reads git with replacement refs off, so `git --no-replace-objects show HEAD:<path>` shows what doctor compares. (gf-arch79) Both halves of that sentence are false on git 2.19 to 2.41 under `core.useReplaceRefs=true` (measured on 2.39.5). The gf-arch79 ticket makes the first half true and changes the command (gf-arch79 Consequences).
  - New tests, through the built CLI, as for `GIT_NO_LAZY_FETCH` (`test/cli/cap008-doctor-qe3.test.ts`, `cap008-lazy-fetch.test.ts`):
    - the gf-arch69 probe: a pre-commit hook that races a written path and plants `git replace <raced> <ledgered>`. `init` exits 1 with exactly the gf-arch67 pair, and doctor lists `UNCOMMITTED` at the path;
    - a PATH git shim logs `GIT_NO_REPLACE_OBJECTS`: every git child of `init` and `doctor` sees `1`, also when the parent has it unset or set to `0`;
    - the CHAIN_BROKEN hint tests in ADR-0011 (gf-arch69).
  - Existing tests: none move for R-104-S1 (measured, 5290 of 5290 at cc76770 with the line). The G3 hint moves 7 tests in 4 files. ADR-0011 (gf-arch69) lists them, and each line needs the owner's sign-off by name before merge.
  - If the owner does not sign off on the hint lines, the ticket ships the R-104-S1 line alone, and G3 stays open as a known LOW gap.
  - NFR-03 holds the R-104-S1 caveat until the ticket merges. NFR-14: the new hint is fixed ASCII with no path text beyond the fixed ledger name (ADR-0011). NFR-15: no change. No new code, exit or stored format.
- (gf-arch77) R-107-SEC-1 is a residual (LOW, accepted, owner architect-design). No ticket opens for it. Security/NFR's NFR-03 verdict records it in place of the closed R-104-S1 caveat (note b133bd22).
- (gf-arch77) **Docs follow-up: one ticket** for BA/PM, P3, size XS, branched from main **after CAP-107 merges**. It covers CAP-107 QE G1 and G3 and Security/NFR G2. It changes `docs/commands.md` only, plus tests. The `CHAIN_BROKEN` hint is unchanged: "restore it from git" stays true, and a new value would move E-1 to E-5 again. This ADR edits no ticket.
  - **The Recovery bullet** ("After `CHAIN_BROKEN`", line 206 at CAP-107's head 40c66c7) becomes exactly:
    `` - **After `CHAIN_BROKEN`:** copy `.capdesk/ledger.jsonl` out of the book first, as it may hold entries that git lacks. Then restore it from HEAD with `git --no-replace-objects checkout HEAD -- .capdesk/ledger.jsonl` and run `capdesk doctor` again. If doctor is still not clean, compare the copy with `git --no-replace-objects show HEAD:.capdesk/ledger.jsonl`. Then revert or adopt (`capdesk ledger adopt <path>`) what it still reports. ``
    - Both commands read with replacement refs off, so they give the bytes doctor compares (gf-arch79: on git 2.42.0 and later only; on 2.19 to 2.41 a `core.useReplaceRefs=true` turns them back on, measured on 2.39.5 by Security/NFR and here). (Security/NFR measured that plain `git checkout HEAD --` and `git show` read through a replace ref). Naming HEAD answers G3: the index and HEAD can differ.
  - **The write paragraph** ("A write then goes through the guarded writer", line 77 at 40c66c7) gains one sentence, right after "so an ignore rule never keeps one out.", in the same line:
    `` Every git command capdesk starts, and every hook its commit runs, gets `GIT_NO_LAZY_FETCH=1` and `GIT_NO_REPLACE_OBJECTS=1`, whatever your own values are, so a hook that relies on fetching a missing object on demand or on replacement refs (`git replace`) can behave differently during capdesk's commit. ``
    - It says "can": on a git older than gf-arch48's versions, `GIT_NO_LAZY_FETCH` has no effect.
  - **The one existing line that moves.** `test/cli/cap107-chain-hint.test.ts` line 253 (at 40c66c7), in the B6 test "the Recovery bullet copies the ledger out first and names the compare with git show". Its value changes from `` `git show HEAD:${LEDGER}` `` to `` `git --no-replace-objects show HEAD:${LEDGER}` ``. Once CAP-107 merges, this is a merged test, so the line needs the owner's sign-off by name before the follow-up merges. The Tech Lead re-reads the line number after the merge. The other B6 assertions (lines 246 to 252) pass unedited on the new text: B6's own logic, as read at 40c66c7, was run on the new text in a scratch script. A4's doctor-section check (`test/cli/cap107-replace-refs.test.ts`) and `test/cli/cap097-docs.test.ts` read lines that do not change. The suite was not run.
  - **New tests**, additive: the Recovery bullet holds both `--no-replace-objects` commands and no plain `git show HEAD:` or `git checkout HEAD`; the write paragraph holds both variable names.
  - **If the owner does not sign off line 253**, the bullet uses the variable form instead, which keeps the substring that line 253 checks and moves no line: `` - **After `CHAIN_BROKEN`:** copy `.capdesk/ledger.jsonl` out of the book first, as it may hold entries that git lacks. Then restore it from HEAD with `GIT_NO_REPLACE_OBJECTS=1 git checkout HEAD -- .capdesk/ledger.jsonl` and run `capdesk doctor` again. If doctor is still not clean, compare the copy with `GIT_NO_REPLACE_OBJECTS=1 git show HEAD:.capdesk/ledger.jsonl`. Then revert or adopt (`capdesk ledger adopt <path>`) what it still reports. `` It is POSIX shell syntax, which covers the ADR-0016 platforms. The new tests then check for the variable form. (gf-arch79) CAP-111 uses the flag form. The variable form loses to `core.useReplaceRefs=true` on git 2.19 to 2.41 as the flag does (measured on 2.39.5), so it is no fallback for gf-arch79.
  - NFR-03: the owner's recovery reads what doctor reads. NFR-14 and NFR-15: no change. No code, error code, exit, hint or stored format changes.
- (gf-arch78) **The B2 fix.** It is one branch in `openRegular` in `src/core/book/read.ts`, with its comment. The comments next to it that say macOS gives EOPNOTSUPP are corrected. In `config.ts`, `readFault`'s ENXIO and EOPNOTSUPP check has been dead since CAP-080, because those codes reach it as not-regular with no errno. It is flagged, not removed (coding rule 12). BA/PM words the ticket, and this ADR edits no ticket. Size XS.
  - Tests: new seam tests only, red first on Linux. The open throws an error with code `UNKNOWN` and errno -102 while the entry is a listening socket, a directory or a symbolic link (not-regular), or a regular file (`unreadable`, `UNKNOWN`). One more case makes the second `lstat` throw (`unreadable`, `UNKNOWN`). The cases run through `readBookFile`, `readListedFile` and `hashBookFile`, and through `loadConfig` with "the config file is not a regular file". No existing test is edited. The existing `UNKNOWN` seam cases (`config-read.test.ts`, `read-walk.test.ts`) open a regular file, so their results hold.
  - Evidence on the platform: the four macOS failures (`cap067-version-cap-qe` x2, `config-race-qe`, `cap008-doctor-qe`) pass unedited on both macOS legs.
  - Owner: none. What is refused does not change, and 0 bytes are read before and after. ~~No Linux result changes, because Linux names every open errno these readers meet (a socket gives ENXIO).~~ (gf-arch80, CAP-115 Security/NFR S2) Outside a race, no Linux result changes: a socket gives ENXIO, which Node names, and an unnamed errno on a regular file stays `unreadable` `UNKNOWN`. Node cannot name some Linux open errnos: ESTALE (116), EDQUOT (122), ENOMEDIUM (123), EMEDIUMTYPE (124), ENOKEY (126), EKEYREVOKED (128) and EKEYREJECTED (129) all give `UNKNOWN` (`util.getSystemErrorName`, Node 26.12.1, checked by Security/NFR and again by gf-arch80). So the branch is reachable on Linux. The listing or the first `lstat` saw a regular file, so the result moves only if the entry is swapped for a non-regular one before the second `lstat`. Then only the message moves, from "cannot be read (UNKNOWN)" to "is not a regular file". The code, the blocking and the refusal stay. This is the transient class of item 1, the same race-only kind of change gf-arch78 weighed against the QE proposal, but rarer and toward the more accurate text. On macOS the message becomes the text that CAP-008 criterion 30 and CAP-080 criterion 4 already require. That brings macOS up to accepted criteria and takes no new decision.
  - `UNKNOWN - verify`: whether XNU checks permission or type first when a mode-000 socket is opened. If permission comes first, macOS gives EACCES, as Linux does. If type comes first, macOS gives not-regular where Linux gives EACCES. Both refuse, and the difference shows only in a race.
  - NFR-14: unchanged (0 bytes read from a socket). NFR-04: a swapped socket names its real cause on macOS too.
- (gf-arch79) **R-111-SEC-1: one ticket** for BA/PM, P2, size S, branched from main **after CAP-111 merges**, because it edits CAP-111's docs lines and tests. Deadline: before EPIC-001 (M0) closes, the same as R-104-S1 (gf-arch69), which this reopens on old git. This ADR edits no ticket. CAP-111 ships as it is.
  - **Code.** `src/cli/index.ts` only: the appended `GIT_CONFIG_PARAMETERS` entry of the "Old git" bullet, next to the two variables, with a comment naming ADR-0004 gf-arch79. Size: a few lines. `src/core` does not change.
  - **Docs** (`docs/commands.md`; line numbers as at CAP-111's head 049dce2, which the Tech Lead re-reads after the merge):
    - The doctor sentence (line 121) becomes: `` capdesk reads git with replacement refs off, so `git --no-replace-objects -c core.useReplaceRefs=false show HEAD:<path>` shows what doctor compares. ``
    - In the Recovery bullet (line 206), each command gains `-c core.useReplaceRefs=false` after `--no-replace-objects`: `` `git --no-replace-objects -c core.useReplaceRefs=false checkout HEAD -- .capdesk/ledger.jsonl` `` and `` `git --no-replace-objects -c core.useReplaceRefs=false show HEAD:.capdesk/ledger.jsonl` ``. The rest of the bullet is unchanged. Measured: this flag order gives the true bytes for a blob, tree and commit replacement with `true` set in the repository config, `GIT_CONFIG_COUNT` and an inherited `GIT_CONFIG_PARAMETERS` at once, on 2.39.5 and 2.53.0, and `status` is clean after the restore.
    - In the write paragraph (line 77), sentence W's `` gets `GIT_NO_LAZY_FETCH=1` and `GIT_NO_REPLACE_OBJECTS=1`, `` becomes `` gets `GIT_NO_LAZY_FETCH=1`, `GIT_NO_REPLACE_OBJECTS=1` and the setting `core.useReplaceRefs=false` (added last to `GIT_CONFIG_PARAMETERS`), ``. The rest of the sentence is unchanged. (gf-arch80) W stays verbatim: "added last" names capdesk's own append, which puts the entry after everything it inherits. A commit that uses the fallback identity also gets its two `-c user.*` pairs after the entry (CAP-116 TL-1); they do not touch `core.useReplaceRefs`.
    - All three texts are ASCII.
  - **The existing lines that move** (owner sign-off by name on each, before the ticket merges). Measured on a scratch copy of CAP-111's head with the three docs texts: 2 failed and 23 passed in `cap107-chain-hint.test.ts`, `cap107-replace-refs.test.ts` and `cap097-docs.test.ts`.
    - `test/cli/cap107-chain-hint.test.ts` line 253 (CAP-107 B6; CAP-111's O-1 already moved it once): `` `git --no-replace-objects show HEAD:${LEDGER}` `` becomes `` `git --no-replace-objects -c core.useReplaceRefs=false show HEAD:${LEDGER}` ``. Measured failing.
    - The same file, CAP-111 T1, lines 271 to 273 (one `toContain` on the checkout command; measured failing) and line 274 (the show command, the same value as line 253; it fails once 271 to 273 pass). Each gains `-c core.useReplaceRefs=false` the same way.
    - T1's two `not.toContain` lines, T2, T3 and the other B6 lines pass unedited. So does A4 in `cap107-replace-refs.test.ts`, because the doctor sentence still holds `git --no-replace-objects` (measured).
  - **If the owner does not sign off those lines**, the two commands stay as CAP-111 has them, and the bullet gains one sentence at its end. That moves no line (measured, 25 of 25): `` On git older than 2.42, add `-c core.useReplaceRefs=false` after `--no-replace-objects` in both commands, because there a repository or user setting can turn replacement refs back on. `` The doctor sentence and sentence W change as above in either case. This fallback leaves a copy-paste trap on old git, but it is loud: a restore that takes forged bytes stays `CHAIN_BROKEN` in doctor (Security/NFR measured on 2.39.5, C2), and after the code change doctor reads the true bytes.
  - **New tests**, additive:
    - a PATH git shim logs `GIT_CONFIG_PARAMETERS` for every git child of `init` and `doctor`, and for the pre-commit hook. The last entry is `'core.usereplacerefs=false'` when the parent has the variable unset or empty, and when it holds `'user.name=x'`. In the last case that entry comes first and stays. (gf-arch80, CAP-116 TL-1) For the hook this holds when the child's environment has an identity configured; without one, the hook sees `commitBook`'s two `-c user.*` pairs after the entry, so the test gives its child a configured identity. This test is red on the base with any git;
    - through the built CLI, the C1 cloak with `core.useReplaceRefs=true` from the repository config, `include.path`, `GIT_CONFIG_COUNT` and an inherited `GIT_CONFIG_PARAMETERS`: doctor exits 2 with `UNCOMMITTED` at the path. On git 2.42 and later this passes before the change too. It is red first only on git 2.19 to 2.41;
    - an inherited `user.name` in `GIT_CONFIG_PARAMETERS` names the author of capdesk's commit;
    - the docs: the doctor sentence and both Recovery commands hold `-c core.useReplaceRefs=false`, and sentence W names `core.useReplaceRefs=false`.
  - **Evidence on old git.** CI's runners have git 2.42 or later (`UNKNOWN - verify`), so CI cannot show the fix. QE runs the two CAP-107 files and the new tests on Debian 12's git 2.39.5 in an offline container, as here (3 failed before, 10 of 10 after). A CI job on an old git would change a CI workflow, which is the owner's, and it is not ruled here.
  - **Existing tests and the code change.** None of the 105 tests in the 7 files that spy on `execFileSync` moves, because no argument changes: they pass 105 of 105 as built, and they do not load `src/cli/index.ts`, where the entry lives. No test on main names `GIT_CONFIG_PARAMETERS`. The full suite was not run, so any other moved line is `UNKNOWN - verify` at plan time and needs the owner's sign-off by name.
  - `UNKNOWN - verify`: which git the owner's own macOS machine and the macOS CI image use. If it is Apple Git 2.39.x without the 2.42.0 change, the three CAP-107 QE tests above already fail there today.
  - NFR-03: the R-111-SEC-1 caveat holds on git 2.19 to 2.41 until the ticket merges. NFR-14 and NFR-15: no change. No new code, exit, hint or stored format.
- (cap-060-arch) **CAP-060 carries the code.** No new ticket. This ADR edits no ticket: BA/PM folds the ruling into CAP-060, and D-060-1 closes with it.
  - Code: the helper in `src/core/book/git.ts`, called from `headMatches` and from doctor's `UNCOMMITTED` pass in `src/core/book/doctor.ts`. `writer.ts`, `scan.ts` and `docs/commands.md` do not change. The `UNCOMMITTED` text there stays true.
  - Under this rule, CAP-060 criterion 1's doctor outcome can hold: `d/x` and `d/y` are ledgered writes, so the tree at `d` passes. Criterion 2's owner files never enter HEAD, so they do not affect the rule.
  - New tests (proposed for BA/PM and the Tech Lead):
    - a hook commits, at the deleted path, a tree with one ledgered write and one unledgered path. The write gives the pair, and doctor lists `UNCOMMITTED` at the path;
    - an owner's hand commit of an unledgered file under the deleted path gives `UNCOMMITTED` at it in doctor (the residual);
    - a ledgered delete under the deleted path that HEAD still holds fails at both paths;
    - a sibling with a longer name (`dd` beside `d`) does not count under `d`;
    - the `-r` read failing or timing out gives the pair in step 5, and `GIT_FAILED` in doctor (a stubbed `gitRead`);
    - unedited: the CAP-104 QE tree and submodule tests, and the `headBlob` tests in `git-read.test.ts`.
  - Size: one helper and its tests. CAP-060 need not split. The Tech Lead re-sizes, and M is expected to hold.
  - NFR-14: every text is fixed as before. NFR-15: the `-r` listing is held under `gitRead`'s 64 MiB limit, one path at a time, and runs only when HEAD holds a tree at a deleted path. NFR-01, NFR-03 and NFR-10: no change. No new NFR.

## Rollback

The ledger is append-only JSONL with a format carried by its fields; a new format starts with an entry `{"command":"ledger migrate", …}` whose `prev` is the old chain's last hash, so history stays verifiable. Supersede this ADR.

(gf-arch21) The path rules and `-f` are code in `src/core/book`. Loosening any of them needs an amendment here and new CAP-007 tests. No ledger entry changes, because a refusal writes nothing. Moving the break guard means changing one constant. A guard left at the old path is then removed by hand once.

(gf-arch24) The doctor rules are code in `src/core/book`, with no stored format. Dropping the HEAD prefix rule, or loosening the line rules, needs an amendment here and new CAP-008 and CAP-009 tests. The canonical-bytes rule (item 3c) ties every stored line to ADR-0002's canonical form. A change to that form after the first real book is a migration with a `ledger migrate` entry, as ADR-0002 already says.

(gf-arch29) To undo the lock finding, put `.capdesk/lock` back in the skip set, drop the lock hint, amend items 2 and 6, and remove CAP-008 criterion 28. No stored data depends on it.

(gf-arch34) The modes are arguments on 7 create calls plus one chmod in `init`, with no stored format. To undo, drop them and the CAP-069 mode tests. A book made in the meantime keeps its modes, and the owner can widen them with `chmod`.

(gf-arch48) The variable is one line in `src/cli/index.ts`, and the limit is two options plus the timed-out flag in `gitRead`, with no stored format. To undo either, drop it and its CAP-008 tests. S-1 or S-2 then reopens.

(gf-arch54) Nothing to roll back here: no rule and no stored format changed. The escape pass rolls back under ADR-0002 (gf-arch54).

(gf-arch55) The second read is code in `src/core/book`, with no stored format. Dropping it brings back the leftover lock at these modes (R1, LOW).

(gf-arch67) The check after the commit is code in `commitBook`, with no stored format. Dropping it, with its message pair, docs line and tests, brings back R-S4 as it was: detected by doctor only, and the write exits 0.

(gf-arch69) The variable is one line in `src/cli/index.ts`, with no stored format. Dropping it with its tests reopens R-104-S1. The hint rolls back under ADR-0011 (gf-arch69).

(gf-arch77) No code changes. The docs follow-up rolls back by restoring the two docs lines, line 253 of `test/cli/cap107-chain-hint.test.ts` (with the owner's sign-off by name again) and dropping its new tests.

(gf-arch78) The fix is one condition and one `lstat` in `openRegular`, with no stored format. Dropping it with its tests brings back "cannot be read (UNKNOWN)" for a socket on macOS. The socket stays refused.

(gf-arch79) The entry is a few lines in `src/cli/index.ts`, with no stored format. Dropping it with its tests reopens R-111-SEC-1 on git 2.19 to 2.41. The docs roll back by restoring the three docs texts and the moved test lines, with the owner's sign-off by name again.

(cap-060-arch) The helper is code in `src/core/book/git.ts`, with no stored format. Dropping it with its tests brings back the jam: after a file becomes a directory, the recovering write exits 1 with the gf-arch67 pair, and doctor lists `UNCOMMITTED` at the path for good.
