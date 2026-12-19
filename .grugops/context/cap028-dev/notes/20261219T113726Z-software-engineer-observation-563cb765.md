---
id: 20261219T113726Z-software-engineer-observation-563cb765
kind: observation
by: software-engineer
at: 2026-12-19T11:37:26.025Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - bbe714ab859afb8e739ac46d5bdf11da8de21aeb
  - 7d9f059c
  - e85d92a5
  - b04fee70
  - ADR-0008
  - ADR-0032
  - ADR-0030
  - FR-05
  - NFR-01
  - NFR-07
  - NFR-14
  - NFR-15
supersedes: 
seal: sha256:6d9fa6080d6d09446f6d6c508be8ba416b72da1237586b675069a641230cb3da
---

CAP-028 built (plan 7d9f059c amended by e85d92a5).

Commit: bbe714ab859afb8e739ac46d5bdf11da8de21aeb
Branch `grugops/ticket-to-pr-CAP-028`, two commits on `main` 52b38121, worktree /tmp/capdesk-cap028. Not pushed, not merged, no board move. Trial merge with local `main` 82fbe16d: no conflict.

## Result
`context desk-lead` (setup, status, update) and `context strategist` (setup) work, with 7 record kinds for `show`. New: `src/core/book/texts.ts`, `src/core/book/kit-copy.ts`, `src/core/context/roles/{shared,desk-lead,strategist}.ts`. Changed: `registry.ts` (`BUILDERS` is now `packBuilders(kit)`), `kit.ts` (`roleBudget`), `kitInvalid` and `unvaluedRead` exported, `commands.ts`, `docs/commands.md`, `docs/privacy.md`. No dependency, engine, error-code or `vitest.config.ts` change.

## Criteria and tests
| Criterion | Test |
|---|---|
| 1, 2, 4, 5 | `test/cli/packs-desk-lead.test.ts` |
| 3, 6 | `test/cli/packs-strategist.test.ts` |
| 7 | `test/cli/packs-hostile.test.ts`: 18 fields, 12 values each, read from the stored file |
| 8 | `assertLabelled` on the four golden packs and every hostile pack |
| 9, 11 | `test/cli/packs-show.test.ts` |
| 10 | `test/cli/render-heap.test.ts` case (f) |
| 12 | personal-data table in 7d9f059c; `test/docs/cap166-privacy.test.ts` |
| Kit source (the Architect's three tests) | `test/cli/packs-kit.test.ts`, `test/core/book/kit-copy.test.ts` |
| Current digest and profile; budgets and kinds | `test/core/book/texts.test.ts`; `test/core/context/roles.test.ts` |

Golden sizes: Desk Lead 7122 bytes (example book) and 6031 (fresh), of 12288; Strategist 9852 and 7709, of 49152. The digest and profile in the example are short invented texts, so a real Desk Lead pack is larger (the plan's warning stands).

## E-lines, for QE/E2E to approve
- **E-028-1** `test/docs/cap166-privacy.test.ts`, the pinned paragraph.
  - Before: `It can hold positions, account ids, policy, strategy, profile and report text.`
  - After: `It can hold positions, account ids, policy, strategy, strategy digest, profile, open unknowns and report text.`
- **E-028-2** `test/cli/render-heap.test.ts`: header, imports, new case (f), and the build of (a) moved unchanged into `buildA()`, which both cases share. Its book sits outside the per-test clean-up and is removed in `afterAll`. No existing assert or timeout changed.

No other existing test changed.

## Deviations from the plan
1. The kit tests for both roles are in one new file, `packs-kit.test.ts`, not repeated in the two role files.
2. One more fixed line: `Not available: the ledger is broken, so the current strategy text is not known.`, for `strategy.md` gone with a broken ledger. "No strategy text yet" could be false there.
3. Over 10 unknowns, an empty line also stands before the pointer line in the inbox.
4. The record-name prefix is a parameter of `bookSection`, `currentSection` (a small wrapper for `current` arguments) and `reportSection`, as the routing asks.
5. Goldens hold `core_version` 0.0.0; the test puts the package's version in, so a release does not break them.

## Runs (Node 26.15.1, not core 0)
- At the final commit, 83 light files (the new tests, the pack tests, `test/build`, `test/docs`, `test/lint`): 5524 of 5529 passed. The 5 failures are all `test/build/package-files.test.ts` (npm 12, CAP-175).
- Before the first commit, 107 light files that touch the changed code or docs: 5949 of 5954, the same 5 failures. After it only `packs-show.test.ts` changed.
- `test/cli/render-heap.test.ts` whole, under the suite lock, at the final commit: 6 of 6, 496 s. Case (f) takes 176 s, and (a) with the shared build 132 s.
- Typecheck, ESLint on `src` and `test`, Prettier on every changed `.ts`: clean. `docs/commands.md` already fails Prettier on `main`.
- 11 mutants (10 of the new code, 1 of a table escape): 9 killed. The other two (the argument prefix; `none` for a book that has a report) led to new tests, which kill them.
- T1 selector at the final commit: all five calibration files excluded.

## Memory (criterion 10), children under `--max-old-space-size=1536`, no heap abort
| Child | Exit | maxRSS MiB | Wall s |
|---|---|---|---|
| `context desk-lead --run` | 0 | 1616 (1605 in an earlier run) | 43.0 |
| `context desk-lead` | 0 | 1536 (1556) | 33.9 |
| `context strategist --run` | 0 | 1390 | 14.4 |
| `context strategist` | 0 | 851 | 5.3 |
| `show desk-lead-inbox`, wrong hash | 2 | 1524 | 34.4 |
| `show desk-lead-unknowns` | 0 | 1123 | 7.0 |
| `show strategist-policy` | 0 | 852 | 4.7 |
| `show` digest, both profiles, strategy | 0 | 231 to 238 | under 1 |

The book: case (a)'s, with `unknowns.yaml` at its bound, 1048576 bytes of U+0001 in each of the strategy, digest and profile, 11000 ledger entries after them, and an open `0001-setup` manifest about 4 KB under its reserve, padded with 4-letter items (denser than the plan's padding).

`context desk-lead --run` is the closest to the limit, as the plan expected. maxRSS includes memory outside the heap, so it does not give the heap margin; I did not measure that margin. For Security/NFR to judge.

## For review
- Choice 3 (the 10-unknown limit) is still open for confirmation.
- A clone without the copied kit files gets no pack until `adapter generate` runs (documented).

Not checked: the full suite, the full light project, T1/T2, coverage, the CI-mode check, macOS.
