---
id: 20261219T114744Z-security-nfr-decision-aa293510
kind: decision
by: security-nfr
at: 2026-12-19T11:47:44.885Z
verified_by: 
confidence: high
refs:
  - CAP-050
  - 67b70c494f202f994cb64ce0e08dc01c91e28b42
  - 63a6aeec
  - 5f4b88f7
  - 13ebc0e3
  - aa257dc4
  - CAP-051
  - CAP-018
  - CAP-048
  - ADR-0021
  - NFR-03
  - NFR-04
  - NFR-10
  - NFR-14
  - NFR-15
supersedes: 
seal: sha256:57a01d585881de9d55d9dc426f7f633dcd8bf14eb270d7a4d88acb221a425059
---

Security/NFR review result: PASS_WITH_RISKS. No required fix.
Commit: 67b70c494f202f994cb64ce0e08dc01c91e28b42 (diff from e85819e0), CAP-050. ASVS L1, `block_on: high`. The verdict also holds for QE commits that only add tests.

"Probed" means: the CLI built from this commit in a separate copy, on throwaway synthetic books, now removed. Node 26.15.1, Linux, normal user. "Read" means from the code only. The branch is unchanged.

## The new write path
- **What is stored.** The file `runs/<run>/proposals/<kind>-<id16>.yaml` and the manifest, in one ledger entry with the run id. The path is built only from the checked run id, a fixed kind and hex digits. No owner text reaches it.
- **Run id (probed).** `../x`, `../../etc`, `0001-setup/../0001-setup`, wrong case, trailing slash, trailing line feed, an escape code, a leading space and an unknown id: each `RUN_NOT_FOUND`, exit 2. An empty value is `FLAG_VALUE_INVALID`. With `--run` given twice the last one counts.
- **Links and planted files (probed).** `proposals/` replaced by a link to a folder outside the book, a link at the new proposal's path, and a planted file there with other bytes or with the same bytes: each refused by the scan, exit 2. Nothing was written outside the book.
- **Closed run.** `RUN_NOT_OPEN` (probed). The check sits inside the lock, before the build (read). The race tests pass here.
- **Parallel runs (probed).** 6 dry runs at once: 1 recorded, 4 `BOOK_LOCKED`, 1 refused because my input was invalid. One ledger entry was added and `doctor` was clean.
- **Size.** The version's own limits apply in the build, then the manifest check at the reserve tier (read).
- In every refusal above, the book files, the HEAD commit and the list of paths were the same before and after.

## `readonly`
- **A denied command writes nothing.** With `--dry-run --run`, `PROFILE_DENIED` comes before the lock. A system-call trace of `policy set` showed no file opened for writing and no create, rename or delete.
- Denied too when `--profile interactive` follows `--profile readonly`, and when the recorder is called directly; the build does not run then.
- `--dry-run` without `--run` still works under `readonly` and changed nothing. `--run` without `--dry-run` is refused from argv.
- `--approval` on a recording dry run is `APPROVAL_NOT_APPLICABLE`.

## Can CAP-051 trust the recorded bytes?
**Yes, if it keeps comparing the hash of the bytes it is about to write, and never reads the proposal file as the source.** Its core half (239d631c, read) does that.
- **Same bytes.** The proposal and the dry run's output come from one build. `instruments set` and `policy set`: the applied file was identical to the proposal (probed). `positions import`: by the branch's test, which passes here.
- **A different apply.** Another input, head or `--as-of` that changes the bytes gives another hash, so the old PASS does not cover it.
- **Replaced after recording.** An edited proposal file is `FILE_MODIFIED` in `doctor` and blocks every normal write, the same dry run included (probed). The writer never overwrites a proposal with other bytes.
- **Limit, not new.** Someone who can write to the book folder can change a proposal while Compliance reads it and put it back before the next write. The apply would still store only the bytes with the approved hash.

## NFRs
- **NFR-14: PASS.** The `proposal:` line holds only the path, or `none`. An instrument name with an escape code and a text-direction character was stored as escaped ASCII. Refusals on the run id hold fixed text; the id as given is only in `data.run`.
- **NFR-15: PASS.** I did not repeat the engineer's import figures (63a6aeec: no abort at 1536 and 1216 MiB). I measured the case that was missing, `instruments set`: master 13604774 bytes, `unknowns.yaml` 16776500 bytes, manifest 13271273 bytes with parse work 134923855 of 135168000.

| Heap limit | Form | Exit | Max RSS |
|---|---|---|---|
| 1536 MiB | without `--run` | 0 | 1503 MiB |
| 1536 MiB | `--run`, first record | 0 | 1536 MiB |
| 1536 MiB | `--run`, repeat | 0 | 1502 MiB |
| 1280 MiB | `--run`, first record | 0 | 1363 MiB |
| 1152 MiB | `--run`, first record | 0 | 1269 MiB |
| 1152 MiB | without `--run` | 0 | 1302 MiB |
| 1024 MiB | without `--run` | abort | - |

So at least 384 MiB of heap is left with `--run`. `policy set` was not measured; its version limit is smaller.
- **NFR-10 and NFR-03: PASS** in every probe. **NFR-04: PASS** for `readonly`.
- **ASVS L1:** path building, output encoding and authorization were checked as above. No new parser, network call, secret or dependency. This is not a full L1 audit.

## Accepted-risk items (both LOW)
- **A-1. No limit on the number of proposals until CAP-048.** Each dry run with a different result keeps a file of up to 16 MiB for good, in the book and its git history. An agent that loops can fill the disk. Only the manifest's size stops it. Why LOW: local, availability only, and each one is ledgered. Risk owner: tech-lead, through CAP-048.
- **A-2. The lock is held while the import or master is checked.** On the largest books my runs took 51 to 71 s and the engineer's 61 to 127 s; other writes get `BOOK_LOCKED` meanwhile. The apply already does the same. Risk owner: architect-design.

## For other tickets, not blocking here
- **CAP-018 and CAP-051, mappings.** The recorder takes `source` unchecked: `../../evil` ended up in an entry's `id`, not in a path (probed through the library; no command can reach it today). CAP-018 must pass only a source that passed the `--source` form. Also, CAP-051's key drops the source, so a PASS on the mapping for `broker-x` would cover the same bytes for `broker-y` (read). CAP-018's plan should rule on it.
- **`docs/privacy.md`, optional.** It lists proposals as permanent. It does not say that a rejected proposal stays too, or that a positions proposal is a full copy with the account ids. One sentence would do.

## Compliance Officer hand-off (role stop rule: financial data)
This change stores new permanent copies of positions and policy. Compliance already looked ahead to CAP-050 in note aa257dc4 and found the data class the same as the stored version's; `compliance_regime` is empty. I do not settle it here. Before the ticket leaves In Security/NFR, the Orchestrator records that aa257dc4 covers it, or routes a short check.

## Not checked
- A kill between the proposal write and the ledger append. 41 timed kills left a clean book 40 times and `UNCOMMITTED` once; I cannot show that one hit that gap. By the planted-file probes, such a leftover blocks the next write.
- macOS, network file systems, running as root, the full suite, heavy files, lint and the gate.
- Run here: `proposals`, `proposal-race` and `dry-run-proposal` tests, 86 of 86. Not run: the determinism file.
- The commit merges with local `main` without a conflict; I did not build or test the merge.

## Next
Orchestrator: settle the Compliance point, put A-1 and A-2 on the owner's acceptance list, and wait for cap050-qe. I did not move the board.
