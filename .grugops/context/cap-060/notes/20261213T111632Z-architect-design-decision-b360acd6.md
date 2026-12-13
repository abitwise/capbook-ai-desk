---
id: 20261213T111632Z-architect-design-decision-b360acd6
kind: decision
by: architect-design
at: 2026-12-13T11:16:32.045Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - ADR-0004
  - EPIC-001
  - FEAT-001
  - NFR-01
  - NFR-03
  - NFR-10
  - NFR-14
  - NFR-15
  - CAP-104
  - memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md
  - 20261213T110902Z-ba-pm-decision-bd0fc140
  - 20261213T155500Z-orchestrator-decision-d466cc91
supersedes: 
seal: sha256:3c029bd8f028e9d251347598a2f3346112bee0908f8f1defa1fc945eaef39702
---

# Architect: D-060-1 ruled in ADR-0004 (cap-060-arch). A tree at a ledger-deleted path passes when the ledger accounts for every record under it. One helper serves both step 5 and doctor. No owner item, no split (task cap-060-arch)

I answered the question in BA/PM note bd0fc140 and Orchestrator note d466cc91. ADR-0004 is amended in place: a Status paragraph, the new section "(cap-060-arch) A deleted path that HEAD holds as a directory", one sentence each in gf-arch67 item 3 and the gf-arch24 `UNCOMMITTED` bullet, plus Alternatives, Consequences and Rollback lines. All are marked "(cap-060-arch)". No new ADR. I changed no code and edited no ticket or board.

## Ruling
A `delete` state at path `p` passes the gf-arch67 check after the commit, and doctor's `UNCOMMITTED`, in two cases:
- HEAD holds nothing at `p`, as before.
- HEAD holds a tree at `p`, and every record that `ls-tree -r` lists under `p` is a blob at a path whose replayed state is a `write`.

Everything else still fails:
- a blob at `p`, in any mode, a symlink included;
- a submodule (gitlink) at `p`;
- a tree holding an unledgered path, a ledgered delete or a submodule;
- a read that fails or times out.

The helper checks membership only. Each ledgered write is checked by its own rule.

**Limits, as the question asked.** A submodule at `p` does not pass, nor does a tree holding one. A tree passes only when the ledger accounts for everything in it.

## Where it lives (contract for the Tech Lead)
- One helper in `src/core/book/git.ts`, used by `headMatches` and by doctor's `UNCOMMITTED` pass (`src/core/book/doctor.ts`), so the two tests cannot drift.
- Its reads go through `gitRead` only. First the existing `ls-tree` record read. Then, only when that record is a tree, one `ls-tree -r -z --full-tree HEAD -- <p>`. All of gitRead's limits hold (10 s, SIGKILL, 64 MiB, literal pathspecs). A listing over 64 MiB fails closed.
- Paths are compared as bytes. "Replayed state" means the whole intact chain: doctor's `state`, and the replay of every entry `commitBook` is given.
- `headRecord` and `headBlob` keep "tree is `other`", which `test/core/book/git-read.test.ts` pins. Rule f (`headLedger`) is unchanged.
- In doctor, a failed read takes the existing `GIT_FAILED` path.

## Tradeoff (rejected: any tree passes)
- Making every tree pass mirrors the disk rule exactly ("a directory is never a finding in itself", gf-arch24 item 2). It is simpler and needs one read.
- It would turn the merged CAP-104 QE test "a pre-commit hook that puts a directory at the deleted path" (`test/core/book/cap104-qe.test.ts`) from the pair to ok. That moved line needs the owner's sign-off by name. It would also let a hook commit unledgered files under a deleted scope path with exit 0.
- The chosen rule keeps that test as it is, because its fixture commits the unledgered `d.txt/t`. It moves no merged line that I could find, so it stays within the Architect's rules.
- Also rejected:
  - a `tree` state in headRecord or headBlob, which moves git-read.test.ts lines;
  - checking the bytes under the tree in the helper, which reads them twice;
  - changing step 5 only, which makes the two tests drift;
  - dropping the deleted path from the check scope, which stops confirming the delete.

## Measured (raw git 2.53.0, Linux, scratch repository; the capdesk writer was not run)
- Gap 2 sequence, with a sibling `dd`, an untracked `d/notes.txt` and an excluded `d/cache.tmp`. The recovering commit of ledger + `d/x` exits 0.
- `ls-tree -z --full-tree HEAD -- d` gives `040000 tree <id>\td`.
- `--literal-pathspecs ls-tree -r -z --full-tree HEAD -- d` gives exactly `100644 blob <id>\td/x`. It does not list `dd` or either owner file.
- A submodule gives `160000 commit <id>\t<p>`, with and without `-r`.
- A pre-commit hook `git add -f -- z.txt` puts the unrelated `z.txt` into a pathspec commit `commit -- a` (exit 0). gf-arch67 does not see it, because z.txt is in no scope. That is unchanged and recorded as a residual.

## What changes
- A result changes in one case only: a tree at a deleted path made entirely of ledgered writes. There, step 5 gives ok where it gave the pair, and doctor drops `UNCOMMITTED` at `p`.
- No book reaches that state today outside tests. M0 has no delete (ADR-0009), and ADR-0011 refuses to adopt a deletion.
- Step 2a computes no `UNCOMMITTED`, so no write refusal changes.
- No new code, exit, message, hint or stored format. `docs/commands.md` is unchanged.

## Residual (accepted, LOW, owner architect-design)
- An owner's hand commit of an unledgered file under a once-deleted path (for example `d/notes.txt`) gives `UNCOMMITTED` at `d` until the file leaves HEAD. That is what doctor already gives today.
- The remedy is git. `ledger adopt` takes no untracked file but `strategy.md` (ADR-0011 gf-arch64).
- Hook extras outside every scope path stay unseen by step 5.

## For BA/PM (cap-060-ba2) and the Tech Lead
- Criterion 1's doctor outcome (0 `UNCOMMITTED` after the recovering write and the next 3) can hold under this rule. Criterion 2 is unaffected.
- Proposed new tests:
  1. A hook commits a tree at the deleted path with one ledgered write and one unledgered path: the pair, and doctor `UNCOMMITTED` at `p`.
  2. An owner's hand commit of an unledgered file under `p`: doctor `UNCOMMITTED` at `p`.
  3. A ledgered delete under `p` that HEAD still holds fails at both paths.
  4. A sibling `dd` does not count under `d`.
  5. The `-r` read failing or timing out gives the pair in step 5 and `GIT_FAILED` in doctor.
  6. These stay unedited: the CAP-104 QE tree and submodule tests, and the `headBlob` tests in git-read.test.ts.
- `UNKNOWN - verify` (Tech Lead, plan time): whether any test builds, at a deleted path, a HEAD tree made only of ledgered writes and expects the pair or `UNCOMMITTED`. Any such line needs the owner's sign-off by name.
- **Size.** One helper and its tests. No split recommended; M is expected to hold, and the Tech Lead re-sizes.
- **NFRs.**
  - NFR-14: texts stay fixed.
  - NFR-15: the `-r` listing stays under gitRead's 64 MiB limit and runs only for a tree at a deleted path.
  - NFR-01, NFR-03 and NFR-10: no change. No new NFR.

## Observation (no edit made)
The gf-arch77 alternative in ADR-0004 lists "step 2a's `UNCOMMITTED`" among the headBlob readers. Step 2a computes no `UNCOMMITTED`: the gf-arch67 alternative, gf-arch52 and `outOfBandScan` in `src/core/book/doctor.ts` all agree. It is a wording slip, left for a later wording pass.

## Next
1. BA/PM re-check (`cap-060-ba2`): fold the ruling in, close D-060-1, and move the ticket Backlog to Ready if the rest still passes.
2. No owner decision is needed.
