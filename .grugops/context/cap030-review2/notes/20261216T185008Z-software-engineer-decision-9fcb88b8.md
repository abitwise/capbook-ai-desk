---
id: 20261216T185008Z-software-engineer-decision-9fcb88b8
kind: decision
by: software-engineer
at: 2026-12-16T18:50:08.963Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - a6c897ba
supersedes: 
seal: sha256:7ee0412cc6624f4b7326118314731cf1418eb9a7233a3ef93ba1d2786e71bfc9
---

Review: pass
Commit: a6c897bae0acf54e09ddeccf5654d26d69a251fc

# Code review of ff4d977c..a6c897ba (d010ae15, 0a173c0c, a6c897ba), cap030-review2

By reading only. I ran no test or probe. Run results below are the engineer's (note 0e5f7c10) and the plan's (note 5ad1312b).

## Changes asked for
None. My F1 and F2 (note 843dead7) are closed.

## What I checked
- `textEscape` gives the same string as the old loop for every input:
  - U+0000 to U+001F: the same test for LF and tab, else `\xNN`.
  - U+0020 to U+007E: the old code asked `inEscapeSet`, whose lowest member is U+007F, so both leave it unchanged.
  - U+007F to U+009F: one whole range of the set, so both write `\xNN`.
  - Above U+009F: both write `\u{...}` exactly for members of the set.
  - Runs: both walk the same string iterator. `at` adds `c.length`, so every slice starts and ends between two iterator steps and never splits a pair. A lone surrogate is one step of length 1, is not a member, and is copied as it is, also next to a run border. Each inserted piece is ASCII, so it cannot form a new pair. The slices and the pieces, in order, are the old concatenation.
- `mdFence`: same pattern, same greedy runs, same longest length (0 with none), same `max(3, longest + 1)`. No argument spread is left. F1 closed.
- `escape.test.ts`: the oracle is the old loop line for line, over the test's own ADR ranges, not the import. Every code point, every code unit in three contexts, random strings and border cases are compared for both escapes. It proves identity; it is green on old and new by design and says so.
- `md-escape.test.ts`: 200000 runs and one run of 7 need a fence of 8. The old code throws there, so the test is red without the fix.
- `cap030-qe.test.ts` covers all six F2 survivors: all 7 breach types are present and the lines are compared exactly; gap counts are 1, 2 and 3; the no-sleeve item is pinned with no weights; every free-text unknowns field is hostile and decoded back.
- Heap case (d) is fair as the regression case for R1, and bounded. The master is within 16777216 bytes and the parse budget, a 17th entry is over, and each entry fits the 1 MiB input bound. Every pipe is doubled and each name is written twice. U+0101 forces two-byte strings. The child has the 1536 MiB limit and the 240 s kill timer inside a 900 s test timeout. The engineer recorded a heap abort on the old code and a pass on the new.
- The harness line `if (r.code === 0 && argv.includes("--json"))` loosens nothing. A `--json` run is parsed and asserted as before. A text run has a null summary, and its exit code, stderr and size are asserted on their own. If the `--json` run gave no summary, the size compare would fail, not pass. All else in the file is added. No existing assertion changed.

## LOW remarks
- (d) is not the heaviest known book. The plan's combined book (pipe names with many cash rows, rates and sleeves) needs up to 320 MiB at quarter scale, about 1280 MiB at full size by estimate. No test runs it at full size. That is a margin under 1536 MiB, but an estimated one. Security/NFR decides whether it needs a test.
- `test/cli/cap030-qe.test.ts`, comment on `mixedBook`: it says six breach types; the test asserts 7.
- `escape.test.ts`, `differences()`: it builds the `shown` text for every input, also when nothing differs, over more than a million inputs. Building it only on a difference would make the file faster. The whole file took 3.6 s.

## Not covered
- The harness edit still needs the QE/E2E approval note (AGENTS.md "Approvals"); this review is not that approval.
- The ticket needs a new gate at a6c897ba: `src` and a heavy file changed after the last gate at ff4d977c.
- Not run: any test, a merge with the current main or batch 51, macOS, hosted runners.
- Correction to note 843dead7: its runs used cores 16, 17 and 18. The owner's rule puts every local test run on core 0.
