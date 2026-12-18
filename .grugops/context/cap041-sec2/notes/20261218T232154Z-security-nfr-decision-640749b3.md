---
id: 20261218T232154Z-security-nfr-decision-640749b3
kind: decision
by: security-nfr
at: 2026-12-18T23:21:54.169Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - c3ef30398d5cac9cc07bfaed2d7f3c7c51fb550e
  - 57f0604c
  - 816fef2f
  - 923afe36
  - 4a8319ea
  - ADR-0011
  - ADR-0004
  - NFR-04
  - NFR-10
supersedes: 
seal: sha256:87b0bff8eb436484bfee9c510745e1b83ed8655a296010da9bd96c8827d7de15
---

Security/NFR re-check result: PASS_WITH_RISKS. S-1 (HIGH) and S-2 (LOW) are fixed. No required fix is left.
Commit: c3ef30398d5cac9cc07bfaed2d7f3c7c51fb550e (diff from 433c2282), CAP-041. ASVS L1, `block_on: high`. Scope: S-1, S-2 and what the diff opens; the rest of 57f0604c stands.

"Probed" means run on a scratch build of c3ef3039 with throwaway books, Node 26.15.1, Linux, as a normal user. 433c2282 was built as the control. The ticket worktree is unchanged.

## S-1: fixed
**Control first.** On 433c2282 the same script shows the fault: on a fresh book all three damaged ledgers give generate exit 0, and `CHAIN_BROKEN` is gone from `doctor` afterwards.

**On c3ef3039, 12 probes:** approval text changed with the hash recomputed, last entry cut off, ledger of 0 bytes; each on a fresh book and on a generated book with `.capdesk/kit/charter.md` deleted; each with autocommit on and off. In all 12:
- generate exits 2 with exactly the `CHAIN_BROKEN` object `doctor` gives, and no warning;
- every file (bytes, mode, inode, time), the git index and HEAD are unchanged, and no lock is left;
- `doctor` gives the same full result before and after.

**Autocommit off** has no test of its own. In these probes it was switched off through `ledger adopt` and the ledger was then committed by hand, so HEAD had a copy to compare with. Switching it off by an unrecorded edit of the config is refused the same way. I do not ask for a test: the check runs before the config is read.

**Also probed:**
- Garbage or unreadable (mode 000) ledger: `CHAIN_BROKEN`. Ledger missing, a link or a FIFO: `NOT_A_BOOK`. Nothing changes in any of them, and no ledger content is printed.
- Nothing to write, and a deleted config: still exactly `CHAIN_BROKEN`. `readonly` profile: `PROFILE_DENIED`.
- Recovery: ledger restored from HEAD, then generate exits 0 and `doctor` is clean.

## S-2: fixed
Modes before and after generate on an owner `AGENTS.md`: 4755, 2755 and 6755 become 755; 1644 becomes 644; 7777 becomes 777; 600 and 400 stay. The mask is `0o777` before the only `fchmodSync` in `copyMode`. Not run as root; that case now rests on the mask and the new test.

## Does the diff open anything new? No
- Generate now walks the book like every other write. With an intact chain, none of these stopped it, hung it or were hidden from `doctor`: an edited, missing, linked or FIFO `strategy.md`, an unreadable directory, a file name that is not UTF-8, an untracked `policy.yaml`.
- The recorded hashes now come from the ledger the scan checked, not from a second read. That is stricter.
- `docs/commands.md` matches what I saw for the refusal and the mode bits. No new dependency, message or code.

## New observation O-1: LOW, does not block, not from this ticket
**What.** If git's stored copy of HEAD's ledger is missing from `.git/objects`, the comparison with HEAD is skipped, the write goes on, and its commit succeeds. A changed ledger is then committed and `doctor` is clean, even after the missing object is put back.

**Probed** on c3ef3039 with `adapter generate`, `ledger adopt` and a plain guarded write: all three do it. Generate at 433c2282 did too. Before the write, `doctor` gives `GIT_FAILED` and not `CHAIN_BROKEN`, so S-1's required outcome holds.

**Why LOW.** It needs write access to `.git`, and whoever has that can commit the changed ledger directly (the same reasoning as ADR-0004 gf-arch77).

**Why it is worth recording.** ADR-0011 accepts the skipped comparison and says such a write ends in `GIT_FAILED` at the commit under autocommit. In this case it does not. The corrected limit in 816fef2f ("Two changes stay undetectable") does not list it either.

**Suggested route.** A new ticket for the Architect: either refuse a write when git can read HEAD but not its ledger, or correct the ADR text and accept it.

## For the owner's acceptance list (all LOW; risk owner architect-design)
A-1 to A-4 come from 57f0604c. The diff does not touch their causes and I did not probe them again.
- **A-1. Forged ledger entry.** Someone who appends a valid forged entry, or rewrites the ledger and commits it with git, and adds a matching install record, can make generate remove an unledgered file inside the book. They can already delete that file directly. No command can detect either change.
- **A-2. Ask-rule missing after an interrupted upgrade.** If an upgrade that changes `.claude/settings.json` stops partway (crash or full disk), the rule that makes the agent ask first is missing until generate is run again. `doctor` reports `INSTALL_DRIFT`, and the core approval check does not depend on the rule.
- **A-3. Access control lists are lost.** When generate rewrites an `AGENTS.md` or `CLAUDE.md` that has an ACL, named users lose access and the file's group can gain read access. Node has no ACL call. `docs/commands.md` now says so and tells the user to check the permissions.
- **A-4. Folder swapped during the write.** A parent folder replaced by a link between the check and the write is not detected (ADR-0004 residual). It needs someone writing in the book at that moment.

## NFRs and checks
- NFR-04: PASS for CAP-041, was FAIL on S-1. O-1 is the remaining gap, in every write command. NFR-10: PASS, every refusal probed left the book unchanged. NFR-08 and NFR-14: the diff changes nothing there.
- Compliance hand-off: not needed, `compliance_regime` is empty.
- `adapter-generate.test.ts` and `writer-short-write.test.ts` in a scratch clone of c3ef3039: 49 of 49.
- Not checked: full suite, T1, heavy files, macOS, running as root, speed on a large ledger.

## Next
1. QE on c3ef3039.
2. Orchestrator: A-1 to A-4 to the owner's acceptance list; O-1 to BA/PM for a new ticket.

Board: not moved. Security has nothing left open on CAP-041; QE is still to run before Ready for UAT.
