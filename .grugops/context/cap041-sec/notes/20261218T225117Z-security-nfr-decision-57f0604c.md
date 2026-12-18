---
id: 20261218T225117Z-security-nfr-decision-57f0604c
kind: decision
by: security-nfr
at: 2026-12-18T22:51:17.285Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - 433c2282
  - ADR-0011
  - ADR-0036
  - ADR-0005
  - ADR-0004
  - NFR-04
  - NFR-08
  - NFR-10
  - NFR-14
  - 20e4e3d3
  - 99dbc973
  - 9c40f68b
  - a1f8d461
supersedes: 
seal: sha256:993afcf27b21e082ac7b026e416a636af9e33239e6727eeae6cb29e1516758c2
---

Security/NFR result: BLOCKED. One required fix, S-1 (HIGH). S-2 (LOW) goes in the same round.
Commit: 433c22823b49d4ff7aa5c16f4a729036afaa4040 (base e644e595), CAP-041. ASVS L1, `block_on: high`.

"Probed" means run on a scratch build of 433c2282 with throwaway books, Node 26.15.1. The ticket worktree is unchanged.

## S-1. HIGH, blocks, goes back with this ticket: generate commits a tampered ledger, and `doctor` then stops reporting it
**Where.** `src/core/book/writer.ts`: `onLocked` runs no chain check in `install` mode (line 422), then `applyInstall` calls `commitBook` (line 631).

**Cause.** A ledger that was rewritten with every hash recomputed is valid in itself. Only the comparison with the copy in git HEAD shows the change (chain rule f). Generate skips that comparison, adds its entry, and commits the whole ledger. HEAD then holds the tampered copy, so there is nothing left to compare with.

**Probed, autocommit on (the default):**
1. Book with an adopted `strategy.md` and a generated install. I changed the text of the owner's approval in the ledger and recomputed the hashes. `doctor`: `CHAIN_BROKEN`, line 2.
2. I deleted `.capdesk/kit/charter.md`. `doctor` adds `INSTALL_DRIFT`, whose hint says "generate the harness adapter again".
3. Generate: exit 0, no error and no warning. `doctor`: exit 0, no findings. HEAD holds the forged approval.
4. On a book tampered the same way, `run start` was refused with `CHAIN_BROKEN` before the generate. After it, `run start` got past that check.

Same cause, also probed:
- Ledger emptied to 0 bytes: generate succeeds and commits a ledger of 1 line. `CHAIN_BROKEN` is replaced by `FILE_UNTRACKED` and `UNCOMMITTED` findings.
- The approval entry cut off the end: `CHAIN_BROKEN` is gone in the same way.
- Still reported afterwards: a chain that is broken in itself, and any tampered ledger when autocommit is off. A generate with nothing to write commits nothing.

**Why HIGH.**
- It breaks NFR-04 (every change made outside the core is reported by `doctor`). The core itself removes the evidence.
- The owner can trigger it by following `doctor`'s own hint. An agent can trigger it with no approval, and the ask-rule does not match this command.
- CAP-039 R1 was accepted because the ledger and `doctor` detect tampering afterwards.
- It is new here. Every other command that commits to an existing book refuses `CHAIN_BROKEN` first, `ledger adopt` included.
- For a lower rating: whoever can edit the ledger can usually also run `git commit`, and the old ledger stays in git history. I keep HIGH because a trusted command does it silently.

**Effect on ruling 20e4e3d3.** It accepted the missing chain check because "`doctor` reports `CHAIN_BROKEN`". With autocommit on, that does not hold after the generate.

**Required outcome.** When `doctor` would report `CHAIN_BROKEN`, generate must not make that finding go away. Nothing in the book or in HEAD changes.

**Suggested fix.** Do what `ledger adopt` does: refuse on `CHAIN_BROKEN` alone, before the config check, with no `OUT_OF_BAND_PENDING`. Other out-of-band findings still do not stop generate. I tried this in a scratch copy, 3 changed lines in `onLocked`:
- the tampered book is refused and `doctor` still reports it;
- the crash, install, short-write and CLI adapter test files pass, 76 of 77. The one failure is criterion 1(a), which needs a git checkout and my copy was not one.

**For the Architect first.** ADR-0011 lists generate as exempt from step 2a and names the `CHAIN_BROKEN` refusal only for adopt. The Architect rules whether this fix changes an accepted decision. If it does, the owner must approve it before it is built.

**Tests to add,** each with the book, ledger and HEAD unchanged and `CHAIN_BROKEN` still in `doctor`: an approval text changed with hashes recomputed, the last entry removed, a ledger of 0 bytes, and the first case on a generated book with a kit file deleted. Also: a pending edit to `strategy.md` still does not stop generate. `docs/commands.md` says generate runs no scan, so it changes too.

## S-2. LOW, does not block, fix in the same round: special mode bits are copied
`writer.ts:234` (`copyMode`) keeps `0o7777`, so setuid and setgid are included. The new file belongs to whoever runs capdesk and keeps the other person's bytes.
- Probed as a normal user: 6755 became 755, because Linux clears those bits when the content is written. No exposure.
- By reasoning, not run: root is exempt from that clearing. So root running generate on someone else's book could create a setuid-root file with that person's content.
- Fix: mask with `0o777`. Test that `fchmodSync` is never given a special bit.

## The questions in the routing note
- **R1 (CAP-039): met for detection.** With the ask-rule edited out, `doctor` gives `INSTALL_DRIFT` and generate refuses to overwrite the file. With the file deleted, `doctor` gives `INSTALL_DRIFT`. S-1 is a separate hole in the ledger half of that control.
- **R2 (CAP-039): met.** Every generated path and every listed path to remove goes through `pathProblems`. The `../escape.md` kit key test exists and passes.
- **Architect limit 1, chain not checked: not accepted as it stands.** See S-1. What remains after the fix is A-1.
- **Architect limit 2, ask-rule missing after a crash: accepted.** See A-2.
- **F1 (short write): fixed.** Probed with a 12 KiB file limit on a 24000-byte owner `AGENTS.md`: exit 1, same hash and mode, no temp file or lock left. The rerun keeps every owner byte.
- **F2 (file mode): fixed.** 600 stays 600 and 400 stays 400. The temp file starts at 0600. Dropping the group bits when the group cannot be kept is the right choice, because it fails closed.
- **What a forged record can remove.** Record edited alone: refused. Record and ledger both forged: an unledgered file inside the book can be removed. `../`, `.git/config`, the ledger and a ledgered `strategy.md` are refused.
- **Links and special files.** A linked `AGENTS.md`, `.claude`, `.capdesk/kit/roles` or `install.json`, and a FIFO as `CLAUDE.md`, are refused. Nothing outside the book changed.
- **Messages.** No file content in any output I saw, garbage ledger lines included. Text output is escaped (read, not probed). An `INTERNAL_ERROR` can show an absolute path of the book, as in other commands.

## Accepted risks (LOW; owner architect-design; for the owner's acceptance list)
- **A-1.** Someone who appends a valid forged ledger entry and a matching record can make generate remove an unledgered file in the book. They can already delete it directly. An appended entry that is valid in itself is not detectable, for any command.
- **A-2.** If an upgrade that changes `.claude/settings.json` stops after the clear, the ask-rule is missing until the rerun. A full disk can cause this as well as a crash. `doctor` reports `INSTALL_DRIFT`, and the core approval check does not depend on the rule.
- **A-3. ACLs, now confirmed by probe.** `AGENTS.md` at 600 plus an ACL giving one user read access became plain 640. The file's group can now read it, and the named user has lost access. It needs an ACL on that file, and Node has no ACL call. Suggest one sentence in `docs/commands.md`.
- **A-4.** A parent folder swapped for a link between the check and the write is not detected (ADR-0004 residual). It needs someone already writing in the book at that moment.

## Checklist and NFRs
- ASVS L1 items that apply: V2.2.1 (input validation) PASS, strict record shape and fixed harness values. V5.2.1 (file size) PASS, 65536-byte bounds, while other existing files are hashed as a stream. V5.3.2 (file paths) PASS, probes above. V15.2.1 (components) PASS, no new dependency. The HTTP, session, token and browser items do not apply.
- NFR-04: **FAIL** (S-1). The `readonly` half passes: `PROFILE_DENIED`, nothing written.
- NFR-14: PASS. NFR-08: PASS, no network code in the diff. NFR-10: the refusals I probed changed nothing in the book.
- NFR-01: not checked here; criterion 11's test is QE's to confirm.
- Compliance hand-off: not needed, `compliance_regime` is not set and the command handles kit text.

## Checks run
`writer-short-write`, `adapter-install` and `adapter-crash` test files on 433c2282: 49 of 49. Not checked: full suite, T1, heavy files, macOS, case-folding disks, running as root.

## Next
1. The Architect rules on S-1 against ADR-0011, and corrects the limit in 20e4e3d3.
2. The engineer fixes S-1 and S-2 with tests.
3. Security re-checks only those two parts. QE is better run after that, because S-1 changes when the command refuses.

Board: not moved. CAP-041 is not ready for UAT.
