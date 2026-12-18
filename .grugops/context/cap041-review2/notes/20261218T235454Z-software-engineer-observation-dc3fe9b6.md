---
id: 20261218T235454Z-software-engineer-observation-dc3fe9b6
kind: observation
by: software-engineer
at: 2026-12-18T23:54:54.008Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - 182aa503798ea6894f9d81ac535747398228f2cf
  - 9c40f68b
  - 95c772ac
  - 640749b3
  - CAP-168
supersedes: 
seal: sha256:d519ff8a5ecae05c53729b72970124233745c3e05aa99e0317f5a493a2c87d18
---

Review: pass
Commit: 182aa503798ea6894f9d81ac535747398228f2cf (merge base e644e595)

No finding blocks. F1, F2 and F4 of review 9c40f68b are closed, and so are Security S-1 and S-2. QE's gaps 1 and 2 can go to a follow-up.

"Probed" means run on the built CLI at 182aa503 with throwaway books. The worktree is clean.

## Earlier findings
- **F1 (HIGH, short write): closed.** `writeAll` in `src/core/book/writer.ts` writes until every byte is out, or throws before the rename; the clean-up then removes the temp file. The tests cover a write that continues, `ENOSPC` and a count of 0.
- **F2 (file mode): closed.** The temp file starts at 0600 and gets the old group and mode before any byte is written. If the group cannot be set, the group bits are dropped, which is the safe side.
- **F4 (docs): closed.** The sentence is in `docs/commands.md`, and the kill tests follow it.
- **S-1: closed.** Install mode runs the same scan as every write and refuses on `CHAIN_BROKEN` alone, before the config check. The recorded hashes now come from that checked chain. `write` and `adopt` modes behave as before (by reading).
- **S-2: closed.** The mask is `0o777`.
- **F3, F5, F6** were not for this round. The code for them is unchanged. F3 must still be settled before CAP-040.

## E-lines
The three edited older test files hold exactly E-041-1 to E-041-4 as note ed86f8b6 gives them and QE approved them (95c772ac), plus one explanatory comment each in `codes.test.ts` and `out-of-band-write.test.ts`. No other older test file changed.

## QE's LOW gaps 1 and 2: follow-up, not a fix before landing
Both texts are incomplete, but following them does not lose data, and the command's own hints lead out. QE killed an upgrade; I also probed a first install, with owner text in `AGENTS.md`.
- **Gap 1, kill halfway through the ledger line.** The docs name only the record conflict. The rerun gives `CHAIN_BROKEN` first, and its hint and the Recovery section cover it. Probed: ledger restored from git, then the record conflict, record moved out, generate exits 0, `doctor` clean, owner text kept.
- **Gap 2, kill just before the commit.** "Finished by running the command again" is not quite true: the rerun exits 0, writes nothing and leaves the record uncommitted. The docs already tell the owner to run `doctor` after a kill, and it gives `UNCOMMITTED` with a correct hint. Probed: the next generate that had something to write committed it, and `doctor` was clean.
- **Suggested text for the follow-up,** after "follow its hint first": "If it stopped while the ledger entry was being written, the next run gives `CHAIN_BROKEN`: see Recovery, then follow the hint of step 4. If it stopped just before the commit, the rerun writes nothing and `doctor` reports `UNCOMMITTED` until the next write that commits."
- **CAP-168 does not cover this as written.** BA/PM needs to add a docs line to its scope. It also lists QE's gap 3 (a kill that leaves an empty lock) as out of scope, so gap 3 needs its own ticket or a scope change.

## Checklist
- One ticket, no unrelated refactor. No change to `.grugops/test-skips.md`, `vitest.config.ts` or the dependencies, and no skipped test in the CAP-041 files.
- The new tests check real outcomes. The kill tests use a real SIGKILL and first check that the list of steps is complete.
- Errors are fixed text. No secret in the diff. No migration. Security passed at c3ef3039; only tests were added after it.
- No lean finding.
- The ADR-0011 and ADR-0026 text for D-041-1 is committed as 009c60a7 but is not on local `main` yet. It should land with or before this code.
- A trial merge with local `main` has no conflict, and `main` has changed none of these files since the base.

## INFO
`copyMode` lets a failed `fchmodSync` stop the command. On a disk that refuses mode changes, generate could fail with the marker file intact. By reasoning only; not tested.

## Checks run (Node 26.15.1, core 0, one worker, each file alone)
`writer-short-write` 12, `cap041-kill-qe` 15 (18 s), `test/core/book/cap041-qe` 7, `test/cli/cap041-qe` 6, `codes` 18, `adapter-generate` 37, `adapter-crash` 4: 99 of 99 passed.

Not checked: full suite, T1, heavy files, lint, typecheck on its own, macOS, QE's 71 mutations, and the other CAP-041 test files, which I did not rerun.
