---
id: 20261218T223721Z-software-engineer-observation-9c40f68b
kind: observation
by: software-engineer
at: 2026-12-18T22:37:21.829Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - ab4285be
  - ADR-0036
  - ADR-0005
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:50f0f1efc41a7962b3bfb45dcabf2e80f67e9d5a073bbb8dd4500f567b07e2b1
---

Review: changes
Commit: ab4285bee9ab2b6f50d032dafceab2c647daca0a (base e644e595)

One blocker: a short write can cut the owner's `AGENTS.md` or `CLAUDE.md` while the command reports success (F1). F2 should go in the same fix round. F3 to F6 do not block this ticket. The clear, record, write, commit order held at each of the 6 points where I really killed the process, apart from the leftover temp file in F4.

"Probed" below means run on a scratch build of ab4285be with temporary books. No vitest run; the worktree is unchanged.

## Findings

**F1. HIGH, blocks. `src/core/book/writer.ts:224` (`replaceFile`): a short write is taken as a full one, and the owner's text is lost.**
- `writeSync(fd, bytes)` may write fewer bytes than asked, for example on a nearly full disk. Its return value is ignored, so the cut temp file is renamed over the original.
- Probed: an owner `AGENTS.md` of 22890 bytes, generate run under a 12 KiB file size limit (`ulimit -f 12`). Result: exit 0, `errors: []`, and the file is 12288 bytes, cut in the middle of an owner line. `doctor` then reports `INSTALL_DRIFT`. The next generate appends the section to the cut file and records its hash as correct, so the drift report goes away.
- capdesk does not commit this file, so there may be no other copy.
- The line is older than this ticket. This ticket is the first to send the owner's own unledgered text through it, and it breaks "owner bytes outside the markers stay byte-identical".
- Fix: write until every byte is written, or throw before the rename when the count is short. Test: a `node:fs` mock whose `writeSync` writes only part; expect the whole file, or an error with the old file intact.
- Follow-up, not this ticket: `ledger.ts:182` and `lock.ts:64` ignore the count in the same way. A cut ledger line is at least refused by the next read.

**F2. MEDIUM, fix in the same round. `src/core/book/writer.ts:219` (`replaceFile`): rewriting a marker file resets its permissions.**
- The temp file is made with the default mode and replaces the original. Probed: an owner `AGENTS.md` with mode 600 was 664 after generate (umask 0002), so other users of the machine can read it.
- Fix: for a marker file that is present, give the temp file the old mode before the rename. Test: 0600 stays 0600.

**F3. MEDIUM, cannot happen today; must be settled before CAP-040. `src/core/book/adapter.ts`, `plan`, the `bytes === null` branch: a marker file that is no longer generated is deleted with the owner's text in it.**
- After a generate, the recorded hash covers the whole file, owner text included. If a later file set leaves out `CLAUDE.md`, the file counts as listed and unchanged, so it goes into `clear`.
- Probed through `installAdapter` with a file set without `CLAUDE.md`: a file holding `OWNER NOTES` and the section was removed, with `ok: true`.
- `generateClaudeCode` always makes both files, so no shipped command reaches this. A second harness (CAP-040) or a later kit could.
- ADR-0036 decision 5 says both "unchanged: removed" and "owner text outside the markers is kept", so the Architect should rule. My suggestion: take out only the section, and delete the file only when nothing else is left.

**F4. LOW. A real kill leaves a temp file that the rerun neither removes nor mentions.**
- The temp name holds the process id, so the next process does not clean it up. Probed with SIGKILL before each rename: the rerun exits 0, but `.capdesk/.install.json.<pid>.capdesk-tmp` or `.capdesk/kit/.charter.md.<pid>.capdesk-tmp` stays. The next `run start` is refused with `FILE_UNTRACKED`. The `doctor` hint (move it out) is right.
- The writer already behaved this way. What is new is that this command skips the scan, so it reports success, and `docs/commands.md` says an interrupted run "is finished by running the command again".
- Fix now: one sentence there, to run `capdesk doctor` after the rerun and move out any `.capdesk-tmp` file. Automatic clean-up would be a separate ticket.

**F5. LOW, follow-up. The one-line `CLAUDE.md` gap in ed86f8b6: no fix now.**
- Probed: with a changed line and a kill before the `CLAUDE.md` rename, the rerun keeps the old line and appends the marked section. No owner text is lost, and an upgrade that is not interrupted is correct.
- It needs a change to `CLAUDE_MD` in `src/core/adapters/claude-code.ts`. Make it a condition on the ticket that first changes that constant; existing tests pin the line, so the change will be noticed.

**F6. LOW, follow-up. `adapter.ts`, `plan`: a kit path that changes from a file to a folder blocks the upgrade.**
- If a kit has `foo` and a later one has `foo/bar.md`, `pathProblems` refuses the new path because its parent is a file. This comes before the old file could be cleared, and the hint does not say to move it. The shipped kit has no such case. Read from the code, not run.

## Checked, no finding
- **Kill points.** Before either removal: the rerun completes and `doctor` is clean. Before any of the 3 renames: it completes, with F4. Between the record and its ledger entry: the one documented conflict. The stale lock was broken each time with `LOCK_BROKEN`. Not killed: inside a write, inside the git commit, or at the `AGENTS.md` rename.
- **What may be removed.** A present record needs the ledger's hash; a ledgered path is a conflict; listed paths go through `pathProblems`; symlinks are refused. An absent record lists nothing, so it authorises no removal.
- **Case-folding disks.** `inspect` catches another spelling of a generated path. `trustedRecord` has no such check for `install.json` itself, so another spelling of that one name would be replaced. INFO; by reading only.
- **Edit between check and write.** An edit saved in that short window is lost. No lock covers the owner's editor. INFO.
- **Shared code.** `doctor` keeps its messages and gains the string check the Architect confirmed. In `writer.ts` the other commands keep their write order and temp clean-up. `bookKitVersion` returns only values the manifest reader accepts.
- **Checklist.** One ticket, no unrelated refactor, no new dependency, no `vitest.config.ts` or test-skip change, no secrets; messages are fixed text. The tests check real outcomes. No lean finding.
- The four E-lines are QE/E2E's; I did not rule on them.

## Next
The engineer fixes F1 and F2 with tests, and the F4 sentence. The Architect rules on F3 before CAP-040 is planned. BA/PM records F5, F6 and the F1 ledger and lock follow-up. QE and Security/NFR should see F1 and F2.

Not checked: the full suite, T1, any heavy file, macOS, and the engineer's test counts, which I did not rerun.
