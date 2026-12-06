---
id: 20261129T115829Z-architect-design-decision-497ff372
kind: decision
by: architect-design
at: 2026-11-29T11:58:29.218Z
verified_by: 
confidence: high
refs:
  - CAP-069
  - ADR-0004
  - ADR-0006
  - CAP-015
  - NFR-08
supersedes: 
seal: sha256:db77ff36f81d78844753b68d69fa6c1a4e8e05c78e0af724ab723e3f4e601e62
---

Architect gf-arch34, 2026-11-29: CAP-069 P1 to P4, the book file and directory modes (CAP-015 Compliance C4). Recorded in ADR-0004 as the section "(gf-arch34) File and directory modes", with a pointer bullet in ADR-0006 "What init writes". Inputs: BA/PM note 20261129T115340Z-ba-pm-decision-39b0c2ee (context gf-plan27) and Compliance note 20261129T113703Z-compliance-officer-decision-0c8593ba (context cap-015). The create calls were read with git show / git grep only, at a2211f7 (CAP-007) and 28371f6 (CAP-015). The 7 create calls and their line numbers are the same on both.

## Rulings
1. P1, code and docs. The code closes the book. The docs section in CAP-068's page says what the code does not cover.
2. P2, the modes.
   - The book root is 0700: one chmodSync(book, 0o700) in init after the target checks and before git init. This is the control, and it covers .git/.
   - M_f = 0600: the mode argument on openSync for the writer temp file (the rename keeps it), the ledger (0o666 -> 0o600), and the lock and break guard.
   - M_d = 0700: the mode on mkdirSync for .capdesk/, init's empty directories and the writer's parent directories.
   - .git/ is left to git: no --shared and no core.sharedRepository.
   - The core never calls process.umask() (ADR-0002 rule 1). It passes fixed modes, so an entry is never wider than 0600 or 0700, and exactly that under umask 022/002/077/000. No new lint ban; the gf-arch14 "other process reads" class goes to review.
   - git records only the exec bit, so ids and bytes do not change (NFR-01 holds).
3. P3, existing books: not changed and not reported. No write chmods the root or an existing directory. The ledger keeps its mode. A file the writer replaces becomes 0600 through the rename. That is a side effect, not a migration. doctor gets no mode finding and no new code. No user book exists before M0, the deadline. The docs give `chmod 700 <book>`.
4. P4, init on an existing empty directory, or one with only an empty git repo: chmod to 0700, with its .git/ left as git made it. EPERM is thrown -> INTERNAL_ERROR (C2 class), before git init. No new code.

## Owner approval
- Ruling 4 needs it: it changes the mode of a directory capdesk did not create, and the owner can see that (a group member loses access).
- If the owner declines, init leaves an existing directory's mode as found, and the docs command covers it.
- Rulings 1-3 need no approval. They only narrow access to what capdesk itself creates. They are reversible, with no stored format, and inside the owner-accepted C4 that the Orchestrator routed to the Architect.
- The owner's answer is needed before the CAP-069 Tech Lead plan is confirmed. BA/PM can make the ticket Ready with ruling 4 marked pending.

## Measured (scratch dir outside the repo; Node v26.12.1, git 2.53.0, Linux)
- Under umask 022, 000 and 077:
  - recursive mkdir with 0o700 gives 0700 for every created directory, ancestors included;
  - openSync "wx" 0o600 gives 0600, and the mode survives the rename;
  - an append-create with 0o600 gives 0600.
- git init leaves the 0700 root alone. .git/ comes out 0755, 0777 and 0700 and objects 0444, 0444 and 0400 (in umask order), all under the 0700 root.
- macOS: UNKNOWN - verify. CAP-069 criterion 1 on the CI macOS leg measures it.
- Native Windows: the modes are a no-op, out of scope (FEAT-040). WSL /mnt/c: UNKNOWN - verify, not promised (ADR-0016).

## For BA/PM (CAP-069)
- Keep criteria 1-5, with M_f 0600, M_d 0700 and the root 0700.
- Criterion 2: the root is exactly 0700, and no entry outside .git/ has a group or other bit. .git/ is not asserted.
- Criterion 4: a 0755 root and 0644 files; after one store, the root, the existing directories and the ledger keep their modes, and the written files are 0600.
- Add a P4 case: an empty directory and an empty-git-repo directory, each 0755 -> 0700.
- The docs section `## File permissions` lists the modes, .git/ under the root, what is not covered (clone, a copy that does not keep modes, a push), and `chmod 700 <book>`. CAP-068 merges first. Size stays S.

Not done: no ticket, board, queue, code or other context was edited. Nothing was committed, claim.js was not run, and no tests were run.
