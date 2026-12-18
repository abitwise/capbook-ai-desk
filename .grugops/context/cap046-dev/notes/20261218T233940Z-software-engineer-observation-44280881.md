---
id: 20261218T233940Z-software-engineer-observation-44280881
kind: observation
by: software-engineer
at: 2026-12-18T23:39:40.004Z
verified_by: 
confidence: high
refs:
  - CAP-046
  - 56dab4a4
  - a618fa4d
  - 6b2f7e4c7c3799f9c309e0b32cf6c8cca27c1b19
  - ADR-0036
  - ADR-0010
  - ADR-0017
  - NFR-01
  - NFR-10
  - NFR-14
  - NFR-15
  - d264533f
supersedes: 
seal: sha256:89e633c4197439b288dfa992a31d4cb3de792c0b08e5f4e91516798b7b20c143
---

CAP-046 implemented (task cap046-dev), ready for QE/E2E and code review. Branch `grugops/ticket-to-pr-CAP-046`, worktree /tmp/capdesk-cap046, base 94716ae6, one commit, head **6b2f7e4c7c3799f9c309e0b32cf6c8cca27c1b19**, 30 files, tree clean. Not pushed, not merged, board not moved.

## Checks run (Node v26.15.1, one core)

- `npm run typecheck`, `npm run build`, `npx eslint . --ignore-pattern '.claude/'`: clean. Prettier is clean on the changed TypeScript files; `docs/commands.md` fails `prettier --check`, as it does on `main`.
- `npm run test:changed -- --maxWorkers=1`: exit 0, 156 files, 2774 tests passed, 963 s. Product code and tests were the committed ones.
- `test/cli/contract.test.ts`, `test/cli/cap008-lazy-fetch.test.ts` (both run `dist/`), the docs tests, `test/core/codes.test.ts` and `status-base`: 9 files, 71 tests passed.
- `test/cli/render-heap.test.ts` alone in the suite lock: exit 0, 5 of 5 passed, 458 s.
- Not a gate run: no T1, no full suite, no coverage figure.

## Evidence per criterion

| Criterion | Test |
|---|---|
| 1, 9, 10, 11, 20 | `test/cli/render-changes.test.ts`; 20 also `test/core/run/status-base.test.ts` |
| 2, 17 | `test/cli/render-golden.test.ts` (every kind: golden and the 24-run matrix); the matrix also on a real diff in `render-changes` |
| 3, 4, 13, 19 | `test/cli/render-status.test.ts`, golden `stale-mixed`, rows compared with `compute --json` |
| 5, 6, 7, 21 | `test/cli/render-status.test.ts` |
| 8 | `test/core/render/status-blocks.test.ts`, `render-changes`, the hostile book of `render-golden` |
| 12, 14, 15 | `render-status` (stale, inbox), `render-changes` (changes) |
| 13, last sentence (D-046-1) | `render-status`: Unvalued holdings 4, coverage 2 of 6, all three reasons present |
| 16, 22 | `test/cli/render-heap.test.ts` (a), (b) and the new (e): every child exits 0 under 1536 MiB |
| 18 | `test/core/compute/accounts.test.ts`, `compute.test.ts`, `compute-golden.test.ts` |

Walk over 100 abandoned status runs: 159 ms, on a busy core (recorded, not asserted).

## E-lines, for QE/E2E approval (none beyond the plan's eight)

- **E-046-1** `test/cli/compute.test.ts` `KEYS`. Before: 13 keys. After: 14, `accounts` added.
- **E-046-2** `test/fixtures/compute/{example,cash-sleeve,no-cash-sleeve,concentration}.golden.json`. Before: `"data":{"base_currency"`. After: `"data":{"accounts":[...],"base_currency"`. Nothing else changes. Written by hand, not from the output.
- **E-046-3** `test/fixtures/compute/{example,concentration}.golden.txt`. Before: no account line. After: 2 and 1 new `account: ` lines before `value: `. Written by hand.
- **E-046-4** `test/core/render/blocks.test.ts`. Before: `data()` without `accounts`; `bodyFor` knows `unknowns` and the valuation kinds; list and title of 7 kinds; the grammar case has two ref forms in one alternation. After: `accounts: []`; `bodyFor` handles the three kinds; list and title of 10; each kind is matched against its own refs only, which is stricter.
- **E-046-5** `test/cli/cap030-qe.test.ts`. Before: `VALUATION` leaves out `unknowns`; title "all 7 kinds". After: it leaves out the three new kinds too, so it is the same six; title "every kind".
- **E-046-6** `test/cli/book.test.ts` registry table. Before: ends the render rows at `render unknowns`. After: three more rows, `[name, true, false]`.
- **E-046-7** `test/core/context/cap166-section-check.test.ts`. Before: 7 goldens. After: 12, and the title.
- **E-046-8** `test/cli/render-heap.test.ts`. Before: (a) to (d). After: `stale` and `inbox` runs at the end of (a) and (b); (c)'s unknowns builder and its asserts moved to file scope unchanged; new (e); header text. No existing assert or timeout changed.

## The plan's three choices, for the reviewer

1. `changes` shows position and cash rows only; account dates are in `stale`. A moved date alone reads `No position or cash change since <id16>.`
2. `BLOCK_KINDS` grows to 10 instead of a second list (cause of E-046-4 and E-046-5).
3. A manifest's base whose file is gone is `FILE_MISSING`, `field: positions`, `data.missing.positions` = the base id.

## Deviations from the plan

- `renderChanges(root, since)` returns refs and body, and `render()` builds the envelope. The plan had `renderChanges(root, asOf, since)`. This avoids an import cycle for the command name.
- `render()` gained one local helper for the envelope tail, shared by all kinds.
- The manifest in heap case (e) uses 4-letter `omitted[]` items, so it is at the byte limit and near the parse-work limit.

## Gaps and risks

- **maxRSS and wall time of the heap children were not captured.** The default reporter for this session hides the console lines of passing tests, and the lock was then taken by the batch 54 gate. Run the file with `--reporter=default` (the gate form has it) to record them.
- **`REF_AMBIGUOUS` from `--since` has no test.** It needs two versions sharing 64 hash bits, and `renderChanges` has no test hook for the hash. `resolveRef`'s own tests cover the code; the `data.candidates.since` shape is untested.
- ADR-0036 decision 3 and the ADR-0010 `inbox` row still need the Architect's text before the merge (plan follow-up 1).
- CAP-041 shares `src/cli/commands.ts`, `test/cli/book.test.ts` and `docs/commands.md`: the second to land rebases and re-checks the registry table.

Not checked: a T1 or T2 gate, coverage, macOS, the CI-mode check, the T1 selector on the final diff.
