---
id: 20261218T235657Z-architect-design-decision-20200f42
kind: decision
by: architect-design
at: 2026-12-18T23:56:57.899Z
verified_by: 
confidence: medium
refs:
  - CAP-031
  - CAP-033
  - CAP-046
  - CAP-047
  - ADR-0033
  - ADR-0010
  - ADR-0026
  - NFR-15
  - b60c6829
  - 33e40f32
  - cc17c802
  - 0e5f7c10
supersedes: 
seal: sha256:8c2925c174e640f1182810d8df6be0e2fe763edabd454586d8666a12efb645cb
---

Cost of `verify` for a draft with many render keys (task cap031-arch, 2026-12-18; routing b60c6829, plan 33e40f32). Read at CAP-046's 6b2f7e4c. **Proposed: a cap amends ADR-0033 decision 6, so the owner decides.** No file is edited, only this note is written.

## Recommendation

**Cap a draft at 8 render keys, and build the cap in CAP-031.** A render key is a block's as-of plus the stored versions it names (`policy=`, `positions=`, `base=`). Over 8, `verify` gives one error and reads no version, master, prices or unknowns file.

- A real status pack has 2 keys: one shared by its valuation, `stale` and `inbox` blocks, and one for `changes`. ADR-0033 says one; it was written before `changes` was built. 8 leaves room for `changes` blocks against several older versions.
- ADR-0010 "One as-of" already makes every artifact with two as-ofs fail, once CAP-047 is built. So the cap refuses no draft that could pass on many dates.

## The estimate

The plan's 12 to 15 hours is the right order of magnitude. It is not an upper bound.

Scratch timings: one process on one core of a busy machine, built code of 6b2f7e4c. Compare them with each other, not with CAP-030's 25.4 s.

| Large book (CAP-022 criterion 18 builder, one prices file) | Time |
|---|---|
| Policy version | 6.2 to 6.9 s |
| Position version | 11.0 to 12.5 s |
| `instruments.yaml` with the ref | 5.3 to 6.0 s |
| Prices file | 11.5 to 12.9 s |
| Figures and a `weights` body | 0.5 to 0.7 s |
| **One key, whole (`computeRead`)** | **33 to 40 s** |

- A 1 MiB file holds 2112 `weights` blocks (496 bytes each with a 2-byte body). At 25.4 s that is 14.9 hours; at 33 s, 19 hours.
- **Nothing bounds it from above.** Each key parses every prices file dated on or before its as-of again. One more full-size prices file adds about 12 s to every key.
- `changes` blocks are shorter: about 3166 fit with a hash in `base=`, and 3969 with `base=none`. Each is a key with at least one position version to parse.
- **An ordinary book is slow too.** 40 holdings, one prices file per date:

| Prices files | One key | 2100 keys | 8 keys |
|---|---|---|---|
| 1 | 18 ms | 0.6 min | 0.1 s |
| 52 | 101 ms | 3.5 min | 0.8 s |
| 250 | 461 ms | 16 min | 3.7 s |
| 1000 | 1786 ms | 63 min | 14 s |

- With the cap, the large book takes about 4.5 to 5.5 minutes at 8 keys (8 x 33 to 40 s, not run). It still grows with the number of prices files.

**Why it matters for CAP-033.** `artifact submit` runs `verify` in its change-set group, after it takes the book lock (ADR-0026). For all that time every other writing command is refused with `BOOK_LOCKED`, and the lock is not stale, because its process is alive. The cause is a bad draft, not an attack from outside: availability only, and the book is unchanged.

## Other ways, not recommended

- **Leave it.** A bad draft can hold the lock for hours, and the result is a refusal anyway.
- **Share the reads between keys with the same versions.** Measured: 0.46 s per further as-of on the large book, so about 16 minutes for 2112. It does not help when each block names another version, true or invented, and it keeps parsed files between keys, which decision 6 rules out.
- **Skip a block whose as-of is not the front matter's.** It bounds the dates but not the version refs, and it needs a valid `as_of`.
- **Wait for CAP-047's one-as-of check.** Steps 1 to 5 are listed together, so step 2 would still render every key first.
- **A time limit.** The result would depend on the machine.

## The cap in detail

- **Counted:** the distinct keys, as written in the markers, of the blocks that pass `BLOCK_MALFORMED` and `BLOCK_ALTERED`. A ref that names no stored version counts. `unknowns` blocks have no key.
- **Checked:** in step 2, after those two checks and before the first read of a version, the master, prices or `unknowns.yaml`. The manifest read stays where it is.
- **Over 8:** exactly one error, at the begin line of the first block of the ninth key, with `file`, `line` and no `field`. No block gets a missing or stale reason. The malformed, altered and step 1 reasons are still listed.
- **Both modes.** `verify` is not on `main`, so no stored artifact has more than 8 keys today. Raising the number later is safe; lowering it could refuse stored artifacts.
- **Code:** new, `BLOCK_INPUTS_OVER_LIMIT`, error, exit 2. No registered code has this meaning.
  - Message: `the blocks of the artifact need more than 8 different sets of inputs (as-of and stored versions)`
  - Hint: `render every block at one as-of with capdesk render, and place each unchanged`

**ADR-0033 decision 6, draft.** Replace the last sub-bullet of "The re-render bound" with:

> So a status pack, which has two keys (one for `changes`, one for its other blocks), costs about one `compute` and one `render changes`. (cap031-arch) **At most 8 render keys.** After the `BLOCK_MALFORMED` and `BLOCK_ALTERED` checks, and before any read of a stored version, `instruments.yaml`, `prices/` or `unknowns.yaml`, `verify` counts the distinct keys of the blocks that passed both. Over 8, it gives exactly one `BLOCK_INPUTS_OVER_LIMIT` (error, exit 2), `line` the begin line of the first block of the ninth key, no `field`, in both modes, and checks no block further. The other step 1 and step 2 reasons are still listed. Why: each key parses every file again, measured at 33 to 40 s on the largest book, and `artifact submit` holds the book lock meanwhile. Wall time is recorded, never asserted.

The alternative "A cap on render keys now. Not chosen." gains "(cap031-arch) Chosen after the measurement, at 8."

## Where it goes, and the plan's tasks

**CAP-031, not CAP-033 or its own ticket.** It is one count at the point where the plan already groups the blocks. CAP-033 gets it through `checkArtifact`. A separate ticket would move the code-count pin again and would have to land before CAP-033.

| Task | If yes |
|---|---|
| T1 | A sixth code, and its docs row |
| T5 | The count, after the altered check and before the first group |
| T7 | (f3) no longer runs many keys. It records only the `stored`-mode warning output |
| E-031-1 | 83 to 89, or 88 to 94 after CAP-041; the constant holds 6 codes. If CAP-041 lands second, its pin is 94 |
| T2, T3, T4, T6 | No change |

Tests: the new criterion 19 below, in `verify.test.ts` and `verify-stored.test.ts`, with the plan's read counter. The 10 golden blocks need far fewer than 8 keys. If the answer is no, the plan stands as written.

## Criteria 10 and 17: the plan's wording needs four changes

The idea holds. A short body with its own correct hash passes `BLOCK_ALTERED`, and `BLOCK_STALE` with no `field` is given only when every derived ref was rebuilt equal and the re-rendered body differs. So the full read and render path runs at full size. What to change:

1. **Two exit codes are mixed.** With `BLOCK_STALE`, `verify` itself exits 2. Only the test's child process exits 0. NFR-15 accepts either result, as long as it is the expected one.
2. **`changes` must name a second full-size version.** On that book `render changes` gives `base=none`, which parses one version. The plan adds the second version in (f1), but the criterion does not require it.
3. **`unknowns.yaml` must be at its size limit.** The CAP-022 book is not described as having it; CAP-046's heavy case adds it. NFR-15 names that size.
4. **The counts must be exact,** or a run that skipped a block would pass.

**What criterion 10 does not prove:** that one key's figures are released before the next key. I kept the first key's result on the large book while the second ran under 1536 MiB, and it still completed (1577 MiB maxRSS, against 1562 when released). One key retains about 58 MiB. So the plan's inner function per group is checked at code review, not by this test. The cap also limits such a leak to about 400 MiB.

**Criterion 10, draft:**
> **Given** the CAP-022 criterion 18 book with `unknowns.yaml` at its NFR-15 size and a second position version at its size limit, and an artifact holding one block of each of the 10 M0 kinds, each with the refs `render` gives on that book (`changes` with `--since` the second version), where `inbox` keeps its rendered body and each other block has a short body that matches its own `body=` hash (the rendered blocks do not fit in 1048576 bytes), **when** `capdesk verify <file> --json` runs in a child `node --max-old-space-size=1536` process, **then** the child ends normally, not with a heap abort (SIGABRT, exit 134), and `verify`'s result is exit 2 with exactly 9 `BLOCK_STALE`, none with a `field`, and no other error. maxRSS and wall time are recorded, never asserted.

**Criterion 17, draft, if the cap is approved:**
> **Given** the CAP-022 criterion 18 book and a draft holding as many `weights` blocks of one render key as fit in 1048576 bytes, each with the refs `render` gives on that book and a short body that matches its own `body=` hash, **when** `capdesk verify <file> --json` runs in a child `node --max-old-space-size=1536` process, **then** the child ends normally, not with a heap abort (SIGABRT, exit 134), and `verify`'s result is exit 2 with 200 `BLOCK_STALE`, none with a `field`, and `data.errors_total` equal to the number of blocks. **Given** a stored artifact of that size with one render key, on the example book, whose `instruments=` and `prices=` have both moved, **then** the size of its warning output is recorded, never asserted.

**Criterion 19, new, if the cap is approved:**
> **Given** a draft whose intact blocks need 8 render keys, **when** `capdesk verify <file> --json` runs, **then** no `BLOCK_INPUTS_OVER_LIMIT` is given. **Given** a ninth key and one more block with a changed digit, **then** it exits 2 with exactly one `BLOCK_ALTERED` and one `BLOCK_INPUTS_OVER_LIMIT`, in line order, the second with `line` the begin line of the first block of the ninth key and no `field`, and no stored version, `instruments.yaml`, prices file or `unknowns.yaml` is read by the check. A stored artifact with 9 keys gives the same error in `stored` mode.

**If the cap is not approved:** criterion 10 as above. Criterion 17 keeps its first sentence as above and the plan's second draft "on the example book". No criterion 19.

Criterion 10 also settles the open "7 or 10 kinds" question as 10. If the owner wants 7, drop `changes`, `stale` and `inbox` and the second version, and expect 7 `BLOCK_STALE`.

## Checked and not checked

- Checked: the timings above, block sizes from `blockOf`, two keys in one process under 1536 MiB, the submit order in ADR-0026, the lock rule in `lock.ts`. Probes: `/tmp/claude-1000/s/115087747462/scratchpad/probe/` (the synthetic books are deleted).
- Not checked: no test, suite or heavy file was run. `verify` does not exist yet, so its own cost is `UNKNOWN - verify`; the figures are for the read path it will call. macOS and other machines: `UNKNOWN - verify`.

## Next

- **Orchestrator:** ask the owner the question below. The criteria wording here replaces the drafts in 33e40f32 and cc17c802, so ask about both together.
- **Architect:** on a yes, write the ADR-0033 text.
- **BA/PM:** apply the approved criteria to CAP-031.
- **Tech Lead:** on a yes, amend T1, T5, T7 and E-031-1. T2, T3, T4 and T6 can start without the answer, once CAP-046 is on local `main`.

## Question for the owner

`verify` checks each computed block in a draft by calculating it again from the book. Blocks with the same date and the same stored versions share one calculation. A normal status pack needs 2. A faulty draft could need over 2000: about 16 minutes on an ordinary book with 250 price files, and more than 12 hours on the largest book we support. When the draft is submitted, nothing else can write to the book during that time.

1. **May `verify` refuse a draft that needs more than 8 different calculations, with one clear error?** I recommend yes, built in CAP-031. The risk is that a future kind of report needs more than 8; the number can then be raised. If no, such a draft runs to the end, however long it takes.
2. **Do you approve the new wording of criteria 10 and 17, and criterion 19 if you say yes to 1?** The current wording of 10 and 17 cannot be tested: one full-size block is about 4.8 MB, and a draft may be at most 1 MiB. The new wording uses short bodies and still makes `verify` do the full-size calculation.
