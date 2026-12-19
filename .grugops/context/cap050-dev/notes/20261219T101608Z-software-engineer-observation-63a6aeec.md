---
id: 20261219T101608Z-software-engineer-observation-63a6aeec
kind: observation
by: software-engineer
at: 2026-12-19T10:16:08.573Z
verified_by: 
confidence: high
refs:
  - CAP-050
  - 13ebc0e3
  - 67b70c49
  - ADR-0021
  - ADR-0025
  - ADR-0026
  - NFR-01
  - NFR-03
  - NFR-10
  - NFR-15
  - CAP-051
  - CAP-018
  - CAP-033
supersedes: 
seal: sha256:a7e80ed565c619b882345f470a411790cdcc6eec4b44cb64dabbfeb7bb8966be
---

CAP-050 implemented (task cap050-dev, 2026-12-19). Head `67b70c494f202f994cb64ce0e08dc01c91e28b42` on `grugops/ticket-to-pr-CAP-050`, one commit on e85819e0, worktree /tmp/capdesk-cap050, clean. Not pushed or merged; the board is not moved. Ready for code review and QE/E2E.

## What changed

The plan's 11 files: `src/core/run/proposals.ts` (new), `src/core/run/commands.ts` (`checkedWrite` exported), `src/core/policy/commands.ts`, `src/core/instruments/set.ts`, `src/core/positions/import.ts`, `src/cli/commands.ts`, `docs/commands.md` and the 4 new test files. No change to a criterion, an ADR, `vitest.config.ts` or a dependency, and no edit to an existing test (no E-line).

Two details the plan left open:
- `docs/commands.md` describes the shared behaviour once, in a new section "Proposals" under "Book checks". The three command sections point to it and keep their own points.
- The text line `proposal: ` is a header line: after `head: ` and `file: ` (policy), after `head: ` and `id: ` (import), first (instruments).

## Evidence per criterion

All in `test/cli/dry-run-proposal.test.ts`, unless another file is named. "All three" means `policy set`, `instruments set` and `positions import`.

| Criterion | Shown by |
|---|---|
| 1 | No policy head, setup run open; also with `--instruments`, and all three on a book with heads. Every other book file is compared |
| 2 | All three byte-identical to the applied file, and the approval item has the proposal's id. Cases: omitted defaults, a stored policy that is not the head, an instruments file that changes `unknowns.yaml`, and 5 generated inputs per command |
| 3 | All three: the whole result is equal on the repeat, nothing written |
| 4 | Invalid policy, invalid instruments, one unmapped row: the result equals the one without `--run`, nothing written |
| 5, 6, 11 | All three, with a new input and with one equal to the head. For criterion 6, `errors[]` holds `OWNER_EDIT` and `warnings[]` holds `OUT_OF_BAND_PENDING`, as on every write (ADR-0011) |
| 7 | All three, both inputs, while a run is open |
| 8 | `compute --json` output equal before and after |
| 9 | `test/core/run/proposals.test.ts` |
| 10 | All three |
| 12 | All three; also `RUN_NOT_FOUND` for `../x` and an unknown id |
| 13 | `test/core/run/proposal-race.test.ts`: all three, with `run abandon` and with a `run finish` that ends `failed`. With `readManifest` in place of `readOpenRun`, 6 of 9 tests are red |
| NFR-01 | `test/cli/dry-run-proposal-determinism.test.ts`: 24 environments, one book copy each |

Six more single-line mutations each turned at least one test red: the repeat's `NO_CHANGE`, the repeat compared by path, a stored file written again, `undefined` for `null`, the `p.file` trap, and `mutates` left as `applies` on `policy set`.

## Runs (core 0)

- `npm run test:changed`, before the commit on the same content: 165 files, 2946 of 2946 passed, 703 s. Node 26.15.1.
- 54 more light files that read the docs, use `dist/` or check the test tree: 1073 of 1078 passed. The 5 failures are all of `test/build/package-files.test.ts`; see the finding below.
- The 4 new files on Node 26.14.0, the gate's version: 87 of 87, 77 s for the run.
- Lint, typecheck and build: exit 0.
- T1 selector on this head: all five calibration files stay out, as planned.

## Memory probe (E-050-3, NFR-15): no abort

The largest accepted import (head of 241258 cash rows, 14235227 bytes; 17576 import rows; master at its bound) as a dry run, under the suite lock, 300 s limit per run. The run's manifest was near the reserve: 13293390 bytes, parse work 135147969 of 135168000, in 1107734 short strings.

| Heap limit | Form | Exit | Time | Max RSS |
|---|---|---|---|---|
| 1536 MiB | without `--run` | 0 | 102 s | 1520 MiB |
| 1536 MiB | `--run`, first record | 0 | 127 s | 1531 MiB |
| 1536 MiB | `--run`, repeat | 0 | 123 s | 1528 MiB |
| 1216 MiB | `--run`, a new record | 0 | 61 s | 1369 MiB |

So the plan's fallback (read the manifest twice) is not needed. Other work shared the core, so the times are not comparable. The head was stored in one write, not account by account as in the heavy test; its row count comes from the batch 54 gate log. Two earlier attempts hit the 300 s limit while building the fixture and measured nothing.

## For the reviewer: the plan's three choices, built as planned

1. **A repeat gives no `NO_CHANGE`.** If wrong: the filter at the end of `recordProposal` and the repeat assertions.
2. **The text line `proposal: <path>`, or `none`.** If wrong: drop `proposalLine` and its test.
3. **An import's `--as-of` may differ from the run's.** No check. The docs say so; no test covers a differing date.

## Finding, not from this ticket

`test/build/package-files.test.ts` fails 5 of 5 with npm 12.2.3 (Node 26.15.1, this shell's default) and passes 5 of 5 with npm 11.21.3 (Node 26.14.0, which the gate script pins). `npm pack --json` now prints an object keyed by package name, where the test expects a list. I did not run it on the base, but this diff touches nothing it reads for that. Hosted CI uses Node 26.x, so it may go red when its image moves to npm 12: `UNKNOWN - verify`. It needs its own ticket.

## For later tickets

- CAP-018: `dryRun` returns only the first item's entry as `data.proposal`; it must also hand back the second.
- CAP-051: `runWithoutDryRun` in `src/cli/commands.ts` and its test, marked "Until CAP-051", go away.

Not checked: the full suite, the heavy files, the T1 gate and the CI-mode check; macOS; the chain proposal, verdict, `run finish` (E-050-2, QE/E2E). Local `main` has moved since the cut, with planning files only.
