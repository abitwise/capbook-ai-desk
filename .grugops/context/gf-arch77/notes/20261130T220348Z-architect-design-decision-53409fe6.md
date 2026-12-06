---
id: 20261130T220348Z-architect-design-decision-53409fe6
kind: decision
by: architect-design
at: 2026-11-30T22:03:48.905Z
verified_by: 
confidence: high
refs:
  - CAP-107
  - ADR-0004
  - ADR-0011
  - NFR-03
supersedes: 
seal: sha256:0d94018c9bb27cdf0df3fbb610486c6b9d49f86efe00a1446b64b98d9c9d08a9
---

Architect/Design, subtask gf-arch77, 2026-11-30. Rules the CAP-107 Security/NFR review (context cap-107, note 20261130T215604Z-security-nfr-decision-b133bd22). ADR-0004 and ADR-0011 are amended; every edit is marked "(gf-arch77)". No code, error code, exit, hint or stored format changes. No ticket or board edit.

Read: Security note b133bd22 in full; ADR-0004 gf-arch69 (status, item 5 "No replace refs", What it does not cover, Alternatives, Consequences, Rollback), gf-arch52 rule f, gf-arch67; ADR-0011 gf-arch69; CAP-104 Security note cb12bfe9 section (2); the CAP-107 ticket; src/core/book/git.ts, docs/commands.md and test/cli/cap107-chain-hint.test.ts at CAP-107 head 40c66c7 (git show).

## 1. ADR-0004 correction
- The gf-arch69 "What it does not cover" sentence "alternates or GIT_OBJECT_DIRECTORY cannot change the bytes behind an object id, so neither is in scope" is struck out and corrected. git does not re-hash what cat-file returns, so a forged loose object, pack or alternate changes the bytes behind an id. GIT_NO_REPLACE_OBJECTS does not cover these, because they are not replacements.
- A new bullet "(gf-arch77) Forged objects" follows. It holds Security's measurement and mine, and the ruling. It also names the same reasoned claim in cb12bfe9 section (2) as retracted by b133bd22. A sealed note is not edited.
- Measured here (git 2.53.0, Node v26.12.1, Linux, scratch repository under the session scratchpad, removed afterwards; every command under timeout, heap 4096):
  - R forged in the repository's own objects: cat-file blob R and git show HEAD:<path> both give the forged bytes. git fsck reports "hash-path mismatch".
  - R present in the repository and forged in an alternate (objects/info/alternates, or GIT_ALTERNATE_OBJECT_DIRECTORIES): cat-file gives the real bytes. The repository's own object wins.
  - R absent from the repository and forged in an env alternate: the forged bytes come back under the env, and exit 128 without it.
  - Hash cost on Node: 16 MiB 7 ms, 64 MiB 26-27 ms, for SHA-1 and SHA-256 alike.

## 2. R-107-SEC-1 (LOW): ACCEPTED, not hardened. Owner architect-design. No ticket.
- It is not a cloak. Each reader that resolves the id in the same environment gets the same bytes: capdesk, the owner's plain git show and git checkout, and doctor. A reader that cannot resolve it fails loudly (exit 128, or GIT_FAILED). R-104-S1 differed, because git --no-replace-objects and a remote saw other bytes.
- It needs write access to .git. That actor can already commit any bytes, and the chain has no key (gf-arch54).
- git fsck names the object, and a push fails. A book with no remote has only fsck.
- Trigger to harden: a forged object measured to give capdesk and the owner's plain git different bytes in the same environment.
- The hardening is sized in ADR-0004 Alternatives (gf-arch77), as a ready outline:
  - Where: headBlob in src/core/book/git.ts only. It computes the git blob id of the bytes read (SHA-1 for a 40-hex id, SHA-256 for a 64-hex id, as gf-arch52) and compares it with the ls-tree id. A mismatch is {state: "failed"}.
  - Reads covered: doctor UNCOMMITTED, step 2a UNCOMMITTED, and the gf-arch67 check after the commit.
  - Cost: one in-process hash pass and no extra git call.
  - Codes per ADR-0026: none new. doctor gives GIT_FAILED "git could not read the book's repository" (exit 1). Step 5 gives the gf-arch67 pair (exit 1).
  - Refusals: none new, because step 2a does not block on GIT_FAILED. Results change in a forged book only: doctor 0/2 -> 1, and a committing write 0 -> 1. That is within the ADR's rules, as gf-arch67 was.
  - Left out on purpose: rule f's step 4 blob read. A mismatch there would be a failed read, and step 2a skips rule f on one. So a forged HEAD ledger that gives CHAIN_BROKEN today would stop refusing writes. That loosens a refusal, so it would be an owner item. committedCount is left out too: it reads by name, with no id.
  - Tests: new tests only, unless the spied headBlob tests in test/core/book/git-read.test.ts or test/cli/doctor-seam.test.ts move. That is UNKNOWN - verify at plan time. Any line that moves needs the owner's sign-off by name.
  - Size S.

## 3. Docs follow-up: ONE ticket (BA/PM), P3, XS, after CAP-107 merges. Not folded into CAP-107.
- Folding it in would send CAP-107 (Ready for UAT) back through development and QE for a LOW/INFO docs change. That alternative is recorded as not chosen.
- The CHAIN_BROKEN hint is unchanged. "restore it from git" stays true, and a new value would move E-1 to E-5 again.
- docs/commands.md line 206 at 40c66c7 (the Recovery bullet) becomes exactly:
  - **After `CHAIN_BROKEN`:** copy `.capdesk/ledger.jsonl` out of the book first, as it may hold entries that git lacks. Then restore it from HEAD with `git --no-replace-objects checkout HEAD -- .capdesk/ledger.jsonl` and run `capdesk doctor` again. If doctor is still not clean, compare the copy with `git --no-replace-objects show HEAD:.capdesk/ledger.jsonl`. Then revert or adopt (`capdesk ledger adopt <path>`) what it still reports.
- docs/commands.md line 77 (the write paragraph) gains this sentence right after "so an ignore rule never keeps one out.", in the same line:
  Every git command capdesk starts, and every hook its commit runs, gets `GIT_NO_LAZY_FETCH=1` and `GIT_NO_REPLACE_OBJECTS=1`, whatever your own values are, so a hook that relies on fetching a missing object on demand or on replacement refs (`git replace`) can behave differently during capdesk's commit.
- OWNER ITEM: test/cli/cap107-chain-hint.test.ts line 253 (at 40c66c7), in B6 "the Recovery bullet copies the ledger out first and names the compare with git show". Its value changes from `git show HEAD:${LEDGER}` to `git --no-replace-objects show HEAD:${LEDGER}`. After the merge this is a merged test, so the line needs the owner's sign-off by name. The Tech Lead re-reads the line number after the merge.
  - B6's other assertions (lines 246-252) were checked by running B6's logic on the new text in a scratch script: they pass. The suite was not run.
  - A4 (cap107-replace-refs) and cap097-docs read lines that do not change.
- If the owner refuses line 253, the bullet uses the env form. It moves no line, because it keeps the substring line 253 checks:
  "... Then restore it from HEAD with `GIT_NO_REPLACE_OBJECTS=1 git checkout HEAD -- .capdesk/ledger.jsonl` and run `capdesk doctor` again. If doctor is still not clean, compare the copy with `GIT_NO_REPLACE_OBJECTS=1 git show HEAD:.capdesk/ledger.jsonl`. ..." (full text in ADR-0004 Consequences gf-arch77). It is POSIX shell, which covers the ADR-0016 platforms.
- New tests (additive):
  - the bullet holds both --no-replace-objects commands, and no plain "git show HEAD:" or "git checkout HEAD";
  - line 77 holds both variable names.
- ADR-0011 "Crash recovery" gains one sentence: the docs steps restore from HEAD and read with replacement refs off.

## NFRs
- NFR-03: the R-104-S1 caveat stays closed (Security). R-107-SEC-1 is recorded as a LOW accepted residual. The docs follow-up makes the owner's recovery read what doctor reads.
- NFR-10, NFR-14, NFR-15: no change.

## Open
- For the owner: sign-off by name on cap107-chain-hint.test.ts:253, when the follow-up ticket is built.
- UNKNOWN - verify, only if the hardening is ever pulled: whether the spied headBlob tests move.
