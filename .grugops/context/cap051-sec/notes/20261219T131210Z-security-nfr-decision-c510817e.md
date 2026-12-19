---
id: 20261219T131210Z-security-nfr-decision-c510817e
kind: decision
by: security-nfr
at: 2026-12-19T13:12:10.781Z
verified_by: 
confidence: high
refs:
  - CAP-051
  - 489342c0d8c20ed08136bed3b75df511d680e568
  - 61083118
  - 9c22f19e
  - b62223a7
  - 47bef408
  - aa293510
  - aa257dc4
  - CAP-018
  - CAP-033
  - ADR-0021
  - ADR-0024
  - NFR-03
  - NFR-04
  - NFR-10
  - NFR-14
  - NFR-15
supersedes: 
seal: sha256:99e105913da3f587074e659fb33a043d2eac5a36bfceac344d788196c2b515c4
---

Security/NFR review result: PASS_WITH_RISKS. No required fix.
Commit: 489342c0d8c20ed08136bed3b75df511d680e568 (CAP-051). ASVS L1, `block_on: high`. The result also holds for QE commits that only add tests.

**I found no way to apply a change in an open run with `--run` and without a latest `PASS` on exactly its bytes.** Two ways round the gate exist by accepted ADR; they are the risks below.

"Probed" means: the CLI built from the trial merge with `main` 836023dc (tree 8bf13525, no conflict), on throwaway synthetic books, now removed. "Read" means from the code only. The worktree is unchanged. Node 26, Linux, normal user.

## Attacks on the gate (probed)
Every refusal below was exit 2 and left all files, links and git HEAD the same.

| Attack | Result |
|---|---|
| All three commands: no verdict; a `PASS` on other bytes, on another kind, on the proposal's path only, or on six near-miss ids (cut, no prefix, upper case, trailing `@` or space, another hash after `@`) | `VERDICT_REQUIRED` |
| `PASS`, then `FAIL` | `VERDICT_REQUIRED` |
| No `--run` while a run is open | `RUN_FLAG_REQUIRED` |
| `PASS` but no approval; `PASS` under `readonly` | `APPROVAL_REQUIRED`; `PROFILE_DENIED` |
| A second import reviewed against the old positions head, applied with the new one | `VERDICT_REQUIRED` (the parent is in the bytes) |
| A `PASS` in an abandoned run; that run's id with a new run open; the new run's id | `RUN_NOT_OPEN`; `RUN_NOT_OPEN`; `VERDICT_REQUIRED` |
| Hiding the open run: manifest deleted or edited, `runs/` deleted or replaced by a link, a finished later run planted (also git-ignored, or listed in a planted `install.json`), the ledger cut back | Refused by the scan |
| An empty `runs/9999-status` | Hides nothing |

After each accepted apply, `doctor` was clean and the ledger entry named the run.

## The four points asked
1. **`ledger adopt` exemption: sound.** The mode test exempts adopt only. In an open run, adopt refused `instruments.yaml`, `policy.yaml`, `unknowns.yaml`, a policy or positions version, `state.yaml`, the manifest, a proposal, a mapping and a report (`NOT_ADOPTABLE`), and the next gated write was refused too. `--run` on adopt is `FLAG_UNKNOWN`. It did take `strategy.md`, with an approval: see 051-A-1.
2. **Item key: sound for the three kinds that exist.** The hash is of the bytes about to be written, never of the proposal file. An approval with no items would pass (read); no command can write with one today.
3. **Run id from argv: sound.** Ten bad forms (`../x`, trailing slash or line feed, wrong case, `00001-update` and others) on each command: `RUN_NOT_FOUND`. An empty value, also after a good one, is `FLAG_VALUE_INVALID`. With two values the last one counts. The form is checked before a path is built (read).
4. **Races: sound.** 108 timed races of an apply against a late `FAIL`, a `run abandon` or a `run start` (36 each). I checked each gated entry against the manifest in the git commit before it: no violation, `doctor` clean each time. With the verdict check switched off in a copy, the same replay reported violations in 4 of 12.

## CAP-018: what must change, and where
**Confirmed (library call):** a `PASS` on a mapping for `broker-x` covers the same bytes for `broker-y`. Not reachable today, because no command has a mapping item. ADR-0021 decision 5 says "match by content hash", so this needs the owner's yes on the question already open in CAP-018. On a yes, CAP-018 changes:
- **`itemKey` in `src/core/run/gate.ts`:** for kind `mapping`, compare the whole id (`imports/mappings/<source>.yaml@sha256:<hex>`). It serves both the stored verdicts and the lookup, so this is the only change in the gate.
- **The approval items in `src/core/positions/import.ts`:** add the mapping item whenever the mapping file is written, or the gate never sees it. Build its id with the same code as `proposalEntry` in `src/core/run/proposals.ts`. This is needed on a no as well.
- **The source:** check it against the `--source` form before `recordProposal` gets it (note aa293510). Also needed on a no.
- **The replay helper `test/helpers/ledger-replay.ts`, `docs/commands.md` ("Run checks"), and the ADR-0021, 0025 and 0012 wording.**

On a no, the gap stays and needs a named risk owner.

## NFRs
- **NFR-15: PASS for `positions import`.** The E-051-5 probe is complete; I read its output and did not run it. Master 13780292 bytes, positions head 14235227 bytes, manifests with parse work near 135148000 of 135168000. Every case exited 0:

| Case | 1536 MiB heap: max RSS, time | 1280 MiB heap: max RSS, time |
|---|---|---|
| no run | 1490 MiB, 29 s | 1423 MiB, 43 s |
| large manifest, dropped before the build | 1492 MiB, 40 s | 1376 MiB, 46 s |
| 339554 verdict items, kept during the build | 1516 MiB, 44 s | 1474 MiB, 51 s |

  The case to watch passes with at least 256 MiB of heap to spare. `instruments set` and `policy set` with such a manifest were not measured on the apply.
- **NFR-03, NFR-10: PASS** in every probe. **NFR-04: PASS** for `readonly`.
- **NFR-14: PASS (read).** Messages are fixed text; text mode escapes the values; the run id as given is only in `data.run`.
- **ASVS L1:** business-flow order, input validation and path building checked as above. No new parser, network call, secret or dependency. Not a full L1 audit.

## Accepted-risk items (both LOW, both decided in an ADR)
- **051-A-1. `ledger adopt` stores an edit of `strategy.md`, the config or a prices file in an open run with no Compliance verdict** (ADR-0024 decision 4). An agent could edit the strategy by hand and adopt it. Why LOW: it needs an approval, the entry is marked `ledger adopt` with `run: null`, and policy, positions and the master are out of reach. Risk owner: architect-design; look again when CAP-033 stores strategies.
- **051-A-2. `run abandon`, then an apply, needs no verdict** (ADR-0021 decision 5; probed), and the `RUN_FLAG_REQUIRED` hint names that command. The core cannot tell the owner's approval text from an agent's. So the gate stops a skipped review, not an agent that sets out to avoid it. Why LOW: local, and the ledger shows the abandon and an entry with `run: null`. Risk owner: architect-design.

## For CAP-033, not blocking here
- **The gate trusts `verdicts[]` as it finds it.** A `FAIL` that names a proposal only by path, or with a misspelt id, does not revoke a `PASS`. So the `VERDICT_SUBJECT_INVALID` check (criterion 6) is part of this gate. It should also refuse a `subject` under `runs/<id>/proposals/`.
- **Until CAP-033, no command records a verdict.** So a gated apply in an open run is always refused from the CLI, and abandoning the run is the only way on. That is the safe side, but the workflows cannot finish a gated step before CAP-033.

## Compliance Officer
This change stores no new kind of data; the new output holds kinds, hashes and a run id. `compliance_regime` is empty. CAP-050's stored copies were settled by note aa257dc4. I see no need for a new check; the Orchestrator records that or routes one.

## Not checked
macOS, network file systems, running as root, a kill in the middle of an apply, heavy files, the full suite, lint and the T1 gate. I ran 4 test files on the trial merge (`run-gate`, `writer-run-gate`, `gate-race`, `unknowns`): 81 of 81 passed.

## Next
Orchestrator: put 051-A-1 and 051-A-2 on the owner's acceptance list, add the CAP-018 and CAP-033 points to those tickets, settle the Compliance line, and wait for cap051-qe. I did not move the board.
