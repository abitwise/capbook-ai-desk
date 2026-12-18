---
id: 20261218T224636Z-software-engineer-observation-99dbc973
kind: observation
by: software-engineer
at: 2026-12-18T22:46:36.228Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - 433c2282
  - ab4285be
  - 9c40f68b
supersedes: 
seal: sha256:d928e0ccd7a5728e796212df2f029885926dd2bc4167fe245d1a856ce8a34981
---

CAP-041 fix round 2: F1, F2 and F4 of review 9c40f68b are fixed.
Commit: 433c22823b49d4ff7aa5c16f4a729036afaa4040 (on ab4285be, branch grugops/ticket-to-pr-CAP-041, not pushed)
Files: src/core/book/writer.ts, docs/commands.md (one sentence), test/core/book/writer-short-write.test.ts (new, 11 tests). No existing test line changed.

**F1.** `writeAll` in writer.ts loops until every byte is written. If a write throws or takes 0 bytes, it throws before the rename, and the existing clean-up removes the temp file.

**F2.** `applyInstall` passes `keepMode` for the adapter files. Only a marker file can still be present at that point, so other files are not affected. The temp file is opened 0600, then gets the old group and mode, then the bytes. Ledgered files keep the default mode.
- Choice for the reviewer: if the old group cannot be given to the new file (the file belongs to a group the user is not in), the group bits are dropped. Keeping them would let a different group read the file. So "keeps its mode" has this one exception.

**F4.** The sentence says: after a killed run, also run `capdesk doctor` after the rerun and move any file it names that ends in `.capdesk-tmp` out of the book.

**Each new test red without its fix** (one change to writer.ts at a time, then restored):
- Plain `writeSync` again: all 6 F1 tests fail. They are: continued (book file), continued (AGENTS.md), cannot finish (book file, ENOSPC and 0 bytes), cannot finish (AGENTS.md, ENOSPC and 0 bytes).
- Loop stops silently at 0 bytes: the 2 "zero" tests fail.
- `keepMode` not passed: AGENTS.md 0600, CLAUDE.md 0600, 0666 kept, and the group test fail.
- Temp file opened with the default mode: AGENTS.md 0600, CLAUDE.md 0600 and 0666 kept fail.
- Group bits not dropped: the group test fails.
- `keepMode` for every file: "a ledgered book file gets the default mode" fails. That test guards unchanged behaviour, so it stays green with F1 or F2 taken out.

**Built CLI, the reviewer's probe** (synthetic owner AGENTS.md, 24493 bytes, mode 600, `ulimit -f 12`): exit 1 with EFBIG; AGENTS.md has the same sha256 and mode; no temp file or lock left. The rerun without the limit exits 0, the mode is still 600, and doctor has no findings. Doctor names a planted `.capdesk-tmp` file in the book root, `.capdesk/` and `.capdesk/kit/`.

**Checks** (Node 26.15.1, one core): the new file alone, 11 of 11. The light test files that import writer.ts directly, plus the adapter, install-record and cap097-docs files: 74 files, 951 tests passed, none failed or skipped. lint, typecheck and build exit 0.

**For the follow-up** on ledger.ts:182 and lock.ts:64 (not changed): `writeAll` is the simpler shared helper. Both files write strings, so encode to bytes first. writer.ts imports both files, so the helper needs a module of its own.

Not checked: full suite, T1, heavy files (including those that import writer.ts), macOS, and test files that reach writer.ts only indirectly. No test covers giving the file to another group the user is in.
Risk, by reasoning only: ACLs of a marker file are not copied, as before. With an ACL, the group bits show its mask, so such a file could become readable by its group. For Security/NFR to weigh.
