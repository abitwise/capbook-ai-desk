---
id: 20261219T111055Z-software-engineer-decision-5f4b88f7
kind: decision
by: software-engineer
at: 2026-12-19T11:10:55.662Z
verified_by: 
confidence: high
refs:
  - CAP-050
  - 63a6aeec
  - 13ebc0e3
  - 67b70c49
  - CAP-051
  - CAP-018
  - ADR-0021
  - ADR-0026
  - NFR-10
  - NFR-15
supersedes: 
seal: sha256:b8202a0aba75d79bf09ffba34f9ce018f5a7e83312468144a8f6697b3af78e45
---

Review: pass
Commit: 67b70c494f202f994cb64ce0e08dc01c91e28b42

Agent code review of CAP-050 against e85819e0 (11 files), by a senior engineer who did not write it. No required change, and one optional test (F1). A Security/NFR review is needed before landing. The command half of CAP-051 can build on this commit.

## Checklist

| Item | Result |
|---|---|
| Small diff, no unrelated refactor | Yes. The plan's 11 files; the only edit to existing run code is `export` on `checkedWrite` |
| Acceptance criteria | All 13 have a test that asserts the criterion's outcome. I read each one |
| Tests meaningful, not flaky | Yes. Four mutations in a scratch copy each turned tests red (below). The race test uses a lock seam, not timing |
| `.grugops/test-skips.md` | Not touched; no test is skipped |
| Error handling, logs | Every refusal comes before the first write. Messages hold no argument text |
| Secrets, migration | None |
| Security/NFR | Triggered, see below |

Checked in the code:
- The open-run check, the build and the manifest write check all run under one lock. `readOpenRun` checks the id's form before any path is built from it.
- `policy set` takes its bytes from `policy.yaml`, so a move back to a stored version is recorded too.
- A proposal path is in the writer's immutable list, so other bytes there are refused.
- Without `--run`, the three commands still take no lock.

## The three choices

1. **No `NO_CHANGE` on a repeat: accepted.** ADR-0021 decision 2 asks only for exit 0, the same `data.proposal` and no ledger entry. ADR-0026 item 4 gives `NO_CHANGE` the meaning "equal to the head, nothing to gate". On a repeat there is still an item to gate, so the warning would mislead. `context --run` does warn on its repeat; the docs state the difference for proposals.
2. **The `proposal:` line in text mode: accepted.** The kit's Strategist and Bookkeeper run these commands without `--json` and must return the proposal path. The line goes through `escapeValue`, and the text without `--run` is unchanged.
3. **An import's `--as-of` may differ from the run's: accepted.** ADR-0014 makes it the date the holdings are true, and the `AS_OF_MISMATCH` rule of ADR-0032 decision 7 is for packs. My probe used one date before and one after the run's. Both were recorded, the repeat wrote nothing, the run's `as_of` stayed, and the apply stored the proposal's id.

## Finding

**F1, low, optional.** No test covers choice 3, though `docs/commands.md` states it. A later as-of check in `recordProposal` would go unnoticed. One short case in `test/cli/dry-run-proposal.test.ts` is enough: an import with another `--as-of` than the run's is recorded. QE/E2E or the command half of CAP-051 can add it. It does not hold this commit.

No lean finding.

## Security review: needed

This is a new write path for investment data, it changes when `readonly` denies a command, and CAP-051 will trust the recorded bytes at the owner gate. Points to look at:
- `mutates` now depends on `--run` (`writes` in `src/cli/commands.ts`);
- the run id from argv to the path and the ledger entry;
- the refusal of `--run` on an apply until CAP-051;
- NFR-15: the engineer's probe at 1536 MiB (max RSS 1531 MiB, no abort). I did not repeat it.

It can run beside QE/E2E. The CAP-051 review does not replace it, because this ticket lands first.

## CAP-051, command half: can build on this

- **Interfaces.** `opts.run` is for the dry run only, and the apply still passes `ctx.run` to the writer, as T3 and T4 of plan 47bef408 expect. The recorder sets no approval, so the writer's two run checks skip it.
- **Merge.** 67b70c49 merges with the core half 239d631c without conflict, and the result typechecks.
- **Chain probe on that merge,** all three commands in one open run, the applies through the core functions: dry run, apply refused with `VERDICT_REQUIRED`, `PASS` through `addToRun` on the recorded id, apply written with the run and that item, next dry run `proposal: null`. Then `doctor` and `run finish` gave no error.
- **To remove there:** `runWithoutDryRun`, its three `checkFlags` uses, its test (E-051-2), and the matching text in `docs/commands.md`.
- CAP-018 must extend `dryRun`, which returns only the first item's entry.

## Runs (Node 26.15.1, cores 2 and 3, scratch copies)

| Tree | Result |
|---|---|
| 67b70c49 | Typecheck, build, and eslint on `src` and the new tests: clean. The 4 new files: 87 of 87. As-of probe: 2 of 2 |
| Merge with `main` 82fbe16d | No conflict; typecheck and build clean. 4 new files and as-of probe: 89 of 89 |
| Merge with 239d631c | Typecheck and build clean. 4 new files, `test/core/run`, `writer-run-gate.test.ts` and both probes: 248 of 248 |

| Mutation | Red tests |
|---|---|
| `readManifest` for `readOpenRun` | 6 of 9, race file |
| Repeat compared by path | 1 of 17, recorder file |
| One byte added to the proposal file | 15 of 60, CLI file |
| `mutates` left as `applies` | 6 of 60, CLI file |

Prettier warns on `docs/commands.md`; it does on the base too.

Not checked: the full suite, the other light files, the heavy files, the T1 gate, the CI-mode check, macOS, the memory probe, Node 26.14.0.
