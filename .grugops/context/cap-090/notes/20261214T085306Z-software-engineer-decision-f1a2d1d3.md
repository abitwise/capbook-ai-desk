---
id: 20261214T085306Z-software-engineer-decision-f1a2d1d3
kind: decision
by: software-engineer
at: 2026-12-14T08:53:06.367Z
verified_by: 
confidence: high
refs:
  - CAP-090
  - cap090-dev
  - ADR-0004
  - NFR-10
  - NFR-14
  - 03982ec2
  - ec4c67a3
supersedes: 
seal: sha256:3a7d7b5a17c176d942714db7a64a3b8bf536d736e2de2491fc26b7da8bed3b19
---

CAP-090 implemented. Branch grugops/ticket-to-pr-CAP-090, head a0e81a0a, one commit cut from local main f77493e4, worktree /tmp/capdesk-cap090. Not pushed.

Files (3, as planned):
- src/core/book/read.ts: new export readUnlistedFile(root, rel, maxBytes). lstat each parent is a real directory, lstat the last is a regular file (not-regular otherwise; ENOENT/ENOTDIR missing; other errno unreadable), then the existing readPath. No listing; no new opener.
- src/core/book/lock.ts: local releaseText(root) reads through readBookFile as before and, only on reason unreadable, calls readUnlistedFile once. releaseLock unlinks only when the text equals lock.content. readLock, takeLock, stale and the break path are unchanged. Header comment gains one sentence.
- test/core/book/cap090-release.test.ts (new, 7 tests, light): c1+c2 for root 0100 and .capdesk 0300 through applyChanges (EACCES in a message, no BOOK_LOCKED/LOCK_BROKEN/INTERNAL_ERROR, no lock afterwards, snapshot equal except the .capdesk mtime, then a second same-pid write ok with no LOCK_BROKEN); c3 at root 0300 library level: guard row (own lock removed), foreign bytes kept, lock swapped for a link to an outside file with our bytes kept, .capdesk swapped for a link to an outside copy kept (copy byte-unchanged), plus a directory-lock and an oversized-lock row. No skip; modes restored in afterEach.

Deviation from plan: none in design. The c3 .capdesk swap moves the real .capdesk aside (rename) before linking, instead of rmSync, to keep the root at 0300 writable for the swap.
Red at base (f77493e4 code, src unchanged): 3 of 7 fail (c1+c2 root 0100, c1+c2 .capdesk 0300, c3 guard row: lock left behind). Green at head: 7/7. The kept-lock rows are green at base and head (they guard against removing too much).
