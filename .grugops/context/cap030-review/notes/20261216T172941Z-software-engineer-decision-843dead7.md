---
id: 20261216T172941Z-software-engineer-decision-843dead7
kind: decision
by: software-engineer
at: 2026-12-16T17:29:41.262Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - ff4d977c
supersedes: 
seal: sha256:ae1c87f86c75c7324cb7c27fd07e74ee659a80ed112c53dca705dd9d9b0308b8
---

Review: pass
Commit: ff4d977c00884b41116496c12f32b00b5eb621a6

# Agent code review of CAP-030 (cap030-review, a context that did not write it)

## Changes asked for
None that block the merge. Two follow-ups have an owner below: F1 before CAP-026 calls `mdFence`, F2 for the CAP-030 QE branch.

## Follow-ups (not blocking)
- F1 (MEDIUM for CAP-026, not reachable today). `src/core/model/escape.ts:103-106`, `mdFence`: `Math.max(0, ...runs)` spreads one argument per backtick run. Measured: 100000 runs work, 130000 runs (a 260 KB text) throw `RangeError: Maximum call stack size exceeded`. `mdFence` has no caller in `src/`, so no command can hit it at this commit. CAP-026's plan (T3) reuses it, for whole embedded texts. Fix: take the longest run in a loop or with `reduce`, and add a test with about 200000 runs. It must land before or with CAP-026's first caller.
- F2 (LOW, test gaps; the code is right). Six one-line mutants of `src/core/render/blocks.ts` survive the light CAP-030 tests:
  - the `country_max` breach type dropped from `concentrationBody`;
  - the `non_base_currency_max` breach type dropped there;
  - the gap count of country and currency taken from sector, in the body with figures;
  - the `- No sleeve:` items dropped from `weights` under WEIGHTS_UNAVAILABLE;
  - `m()` removed from an unknown's `subject`;
  - `m()` removed from an unknown's `raised_in`.
  Fix: in `test/core/render/blocks.test.ts`, one concentration case with both breach types and unequal gap counts, one `noFigures({ no_sleeve: [...] })` case, and hostile text in every free-text unknowns field. The first two matter most: a lost line there would hide a breach from the owner.

## What I checked
- Figures: every figure in `blocks.ts` is a `ComputeData` string, or `compute`'s valued and holdings counts. The only arithmetic is N = holdings - valued and list lengths. Nothing is reformatted. Each column, limit and breach type reads the right key.
- Refs: `policy`, `positions` and `prices` are `data.inputs`. `instruments` covers held ids plus every policy vehicle, whole entries, sorted by id, shares through `numberText` (ADR-0034 1a, 1b). It comes from the same master read as the figures. `unknowns` is the parsed list. `body` hashes exactly the bytes between the marker lines.
- `compute` after the refactor: same reads, order, refusals, `data` and warnings; it passes no `refIds`, so it builds no ref. `readHeldInstruments` without `refIds` returns the same object as before.
- Errors and warnings: both head codes in order, then the first fault only; `data.missing` is passed through; scan warnings come first, then the per-kind filter.
- `docs/commands.md`: the new section and the changed code rows match the code. `--profile readonly` gives the same block (run).
- Probes: integer-like and `constructor` sector names render; `__proto__` is refused by the schema for `compute` and `render` alike; a lone surrogate is refused in `parseBook`, before any hash (read, not run). Both concentration breaches and their gap counts render correctly when run by hand.
- Mutants: 22 on the light CAP-030 tests (without the c16 matrix) and `compute.test.ts`. 15 killed, 7 survived: the six in F2, and one with the same output (`compute` building an unused ref).

## Merge soundness
- With main e27aea8c: no conflict. Since the merge base 917dc430, `src` changed only in `book/init.ts`, `book/lock.ts` and `book/read.ts`. `render` takes no lock; `readBookFile` is unchanged and `readUnlistedFile` is only an addition. `vitest.config.ts` keeps both the CAP-161 `testTimeout: 15_000` and the new heavy entry. Typecheck 0.
- With grugops/batch-50 ccccd575, which lands first: no conflict, typecheck 0, and gate-tier 19/19, gate-tier-qe 10/10, heavy-files 4/4.
- Single-file light runs, all green. On the main merge: blocks 47, instruments-ref 5, md-escape 7, number-text 12, render 18, render-faults 7, render-golden 22, codes 18, book 21, out-of-band-read 8, cap129 listings 4, master-held 4, heavy-files 4. On the batch-50 merge: compute 41, compute-golden 9, compute-concentration 15, figures 48, inputs 3, prices-listing-once 1, cap097-docs 8, cap128-docs-qe 6, escape-source 11.
- 5000 ms default: no new test uses it as a speed check, so none needs a declared `5_000`. The new files with no declared timeout are pure unit tests or small library reads.

## LOW remarks
- `test/cli/render.test.ts` declares 10_000 on criterion 14 and on the usage cases. That is now below the 15_000 light default, so it is tighter than no declaration. These are not speed checks and each ran in under 1 s here. Watch them in the first hosted survey.
- Lean lens: no finding. `mdFence` has no caller yet, but the ticket asks for it.

## Not covered
- `test/cli/render-heap.test.ts` was read, not run (heavy, suite lock). No full suite on either merged tree: the batch gate must do that.
- Hosted runners, macOS, and how a real markdown renderer shows the blocks.
- Security/NFR and QE verdicts, which run separately.
- Some short runs used cores 17 and 18 as well as 16. Core 0, the batch-50 tree and the suite lock were not touched.
