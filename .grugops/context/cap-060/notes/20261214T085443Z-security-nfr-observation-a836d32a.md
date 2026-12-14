---
id: 20261214T085443Z-security-nfr-observation-a836d32a
kind: observation
by: security-nfr
at: 2026-12-14T08:54:43.996Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - cap060-sec
  - NFR-01
  - NFR-03
  - NFR-10
  - NFR-14
  - NFR-15
  - V1.2.5
  - V2.2.1
  - V5.2.1
  - V5.3.2
  - V15.3.1
  - ec146d33
  - 75a6b486
supersedes: 
seal: sha256:19e9dc9ef3e174ae4319eb9c7d63d2961e5064c4ad4c538a2670d1b145163aa6
---

# CAP-060 Security/NFR review: evidence, checklist, accepted risks (cap060-sec)

Reviewed 2026-12-14 between 08:50Z and 08:54Z. Product `grugops/ticket-to-pr-CAP-060` at d6952244 (base f71365a0); QE `grugops/qe-CAP-060` at c9031a02. Config: lean, ASVS L1, block_on high, compliance_regime []. I read the src diff (git.ts, doctor.ts, writer.ts, versions.ts) and the callers (writer.ts commitBook call, init.ts, paths.ts). Every vitest run was single-file under `taskset -c 0`, in throwaway worktrees (since removed). There was no full or heavy run, and I did not take the suite lock.

## Runs
- At c9031a02: cap060-gap2-seam 4/4, cap060-qe 7/7, cap060-qe-init 4/4.
- Probe file sec060-probe (4 cases, uncommitted; output in scratchpad cap060-sec/probe-out.json and probe-out-base.json). It ran at c9031a02 and again at base f71365a0, from the state "d committed, its delete failed by a hook, hook removed":
  - P1, symlink at `d` to a directory outside the book, then write `e`. Candidate and base give the same result: write 1 returns the gf-arch67 pair but its commit lands, and HEAD holds `d` as `120000 blob` (the link target, an absolute path). Write 2 exits 0, status is clean, and doctor lists `FILE_UNTRACKED:d` and `UNCOMMITTED:d`. Pre-existing, not a regression.
  - P2, the same symlink, then write `d/x`: PATH_REFUSED "symbolic link on the path", 0 commits, nothing written in the outside directory. Same at base. NFR-14 (no write outside the book root) holds on the newly supported "write under a once-deleted path" flow.
  - P3, a dangling symlink at `d`, then write `e`: same shape as P1, at candidate and base.
  - P4 (G2), an owner directory at `d` holding only `notes.txt`, then writes `e` and `e2`. Candidate: the pair on write 1 (commit lands), exit 0 on write 2. HEAD still holds blob `d`, `d/notes.txt` is not in the index, and doctor lists `UNCOMMITTED:d` and `FILE_UNTRACKED:d/notes.txt`. Base: both writes are `GIT_FAILED` "could not commit", 0 commits, `d/notes.txt` STAGED in the index, and `UNCOMMITTED` at d, e and e2. The candidate is strictly better.
- No delete exists in src: no command change set (prices, policy, run, instruments, positions import/store, init) holds a null (delete) entry, which matches ADR-0009. So Gap 2, G2 and the symlink case are latent until the first delete command.

## Code review points (each verified by reading the code at d6952244)
- git runs through `execFileSync("git", [...args])` with no shell, and `--literal-pathspecs` is on every call (git.ts `git`, `gitRead`, `gitBytes`). The new `ls-tree -r` goes through `gitRead` (10 s SIGKILL, 64 MiB maxBuffer, subcommand allowlist). A failed or timed-out read returns `failed`, which never passes (seam 4/4).
- `headDeleteState` gives clear only on at least 1 record, each a `blob` whose path bytes round-trip UTF-8 exactly and whose replayed state is `write`. Otherwise held, and a malformed record is failed. `commitBook` passes the whole chain (`[...entries, entry]`, writer.ts:283), so step 5 and doctor replay the same state. There is no drift.
- The Gap 2 filter uses `lstat` (a real directory only). A delete path is only ever left OUT of `add`/`commit` (it shrinks what is staged), and `headMatches` keeps the full scope.
- gitInit: (rev-parse OR init) AND rev-parse AND `symbolic-ref -q HEAD`. It returns the fixed pair with no git output. init runs it before `.capdesk/` exists, and init refuses any directory holding anything but `.git` (init.ts:140-160), so an init fault can never overwrite owner files.
- N2: IMMUTABLE first, then the rest; the ledger `files` stay sorted (makeEntry). N3: the digit width is checked before `BigInt`. The message is fixed ASCII built from the constant. The file name in it comes from a directory listing filtered by VERSION_NAME (digits, hex, .yaml), so it cannot carry control bytes or an absolute path.

## Checklist (ASVS L1, the items this change touches; all others n/a: no HTTP, auth, session, token, crypto or browser surface)
- V1.2.5 OS command injection: PASS. execFileSync with an argv array, no shell, literal pathspecs (above).
- V2.2.1 input validation for decisions: PASS. Version-number width bound D=32 on candidate and next number (cap060-width 7, QE N3).
- V5.2.1 size the app can process: PASS. The `-r` listing is under the 64 MiB / 10 s gitRead cap and fails closed past it (NFR-15).
- V5.3.2 file paths from trusted data: PASS. paths.ts refuses a symlink on the path (P2), and a delete path that is a real directory is never `add -f`'d (criterion 2, P4).
- V13.4.1 source-control metadata: n/a (the book is a git repository by design, local CLI).
- V15.3.1 minimal fields: PASS. Errors are fixed text, with no git output or absolute path (criteria 3, 8).

## NFRs reviewed
- NFR-01 PASS: ledger bytes are unchanged by the write order (criterion 7, LINE_I and LINE_III re-captured by QE).
- NFR-03 PASS with R2: one edge (G2) leaves a delete uncommitted.
- NFR-10 PASS with R1: a refused init leaves 0 book files for every HEAD fault except the G1 ref-to-missing-object case, which is pre-existing. A write fault leaves 0 heads naming a missing version (criterion 6, QE N2).
- NFR-14 PASS with R3: only ledgered paths are staged, and an unledgered file under a deleted directory is never staged (criterion 2, P4). The pre-existing symlink case commits owner link content at a ledgered delete path.
- NFR-15 PASS: the new read is bounded and fails closed.

## Accepted risks (observation; owner-delegated acceptance, risk owner the owner, as with K7, N2 and N3, note 19dc8eaf)
- R1 = QE G1, LOW. init half-makes a book when HEAD names a branch whose ref points at a missing object. It is pre-existing and needs a corrupt object store. It fails visibly (exit 1, then a re-run gives `BOOK_EXISTS`). No owner file is at risk, because init only runs on a directory empty except for `.git`. The cleanup is manual. Not measured: what the failed genesis commit writes under `.git/` (index, loose objects); UNKNOWN - verify. Fix owner: the G1 follow-up ticket that BA/PM is cutting (cap060-ba), planned by the Tech Lead. Deadline: before the M0 release.
- R2 = QE G2, LOW. An owner directory at a deleted path, with no ledgered file under it, means the delete never commits. Doctor keeps `UNCOMMITTED:d`, the first write returns the pair, and later writes exit 0. It is latent (no delete command) and visible, and the candidate improves on base (P4). Fix owner: BA/PM ruling (cap060-ba). Deadline: before the first delete command.
- R3 = new, the M20 surface, LOW, pre-existing. A symlink the owner puts at a deleted path is committed into HEAD by the next write, as a link whose blob is its target path, and the writer returns the pair. QE's "both forms fail closed" is half right: the pair is returned, but the commit lands with unledgered owner content. The `statSync` mutant M20 would leave a symlink to a directory out instead. It is the same class as CAP-097 R-S4 (commitBook stages from disk) and as G2. It is latent (no delete command), and doctor reports it (`FILE_UNTRACKED:d`, `UNCOMMITTED:d`). Fix direction for the Tech Lead, not a CAP-060 change: at a path whose replayed state is `delete`, never stage on-disk content and stage only the removal. That would also close R2. Fix owner: BA/PM, to fold into the G2 ruling or follow-up. Deadline: before the first delete command.
- R4 = QE G4, INFO. After a pointer-write fault, the N2 orphan version blocks the next store (`FILE_UNTRACKED`, `OUT_OF_BAND_PENDING`) until the owner moves it. It fails closed and is reported. Base was worse (a head naming a missing version, `FILE_MISSING`). Owner: the owner. CAP-008 owns the report.
- R5 = QE G5, UNKNOWN - verify. macOS git behaviour for the corrupt-HEAD init and the D/F pathspec commit was not measured. Owner: the Orchestrator, at the CI run on merge (macos-latest).
