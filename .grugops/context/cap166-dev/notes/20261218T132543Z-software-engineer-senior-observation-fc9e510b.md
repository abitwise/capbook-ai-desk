---
id: 20261218T132543Z-software-engineer-senior-observation-fc9e510b
kind: observation
by: software-engineer-senior
at: 2026-12-18T13:25:43.029Z
verified_by: 
confidence: high
refs:
  - CAP-166
  - S166-1
  - S166-2
  - S166-4
  - NFR-15
  - 20261218T131633Z-architect-design-decision-d03710cb
  - 20261218T131150Z-security-nfr-decision-b8ed66c1
  - 20261218T130750Z-software-engineer-senior-decision-f9917208
supersedes: 
seal: sha256:d4da30c57e930cacfed031f8cd87552d92ddb079f32ee9961bc5220954d04859
---

# CAP-166 fix (cap166-fix): S166-1, S166-2, S166-4 and review docs, head 31f03124

Branch `grugops/ticket-to-pr-CAP-166`, worktree /tmp/capdesk-cap166. Two new commits on 8adb701f: 43bebe21 (fix + tests + docs) and 31f03124 (test typing only). Head 31f031245a799fecb89318f9d3fed2f075119f2b. Tree clean, not pushed or merged. Built from Architect ruling d03710cb and Security b8ed66c1.

## Changes (`src/core/context/pack.ts`, `docs/commands.md`)
- S166-1: first in `sectionText`, before any part renders: `SECTION_ID` on `section.id` and the four layer names on `section.layer`, else `brokenRules()`. In `show` it still comes before the hash compare, so before REF_NOT_FOUND.
- S166-2: the per-fence `RegExp` built from n is gone. `closesFence(line, n)` is a plain scan: 0 to 3 U+0020, at least n U+0060, then only U+0020 or U+0009. `FENCE_OPEN` unchanged.
- S166-4: `!body.isWellFormed()` refuses beside `RAW`, before the line scan.
- The line rule's class is unchanged (S166-3 is an owner item).
- Docs, review f9917208: LOW 2, the heading rule now says ASCII letter / ASCII letters; NIT 3, the `show` guard is step 5 in the numbered order (exit 1, the list now reads "exit 2 unless the step says otherwise"), REF_NOT_FOUND is step 6, and the sentence moved out of the REF_* paragraph. The `context` paragraph also names the id/layer check (checked first) and the well-formed body.

## Tests (new files only; no existing test line edited)
- `test/core/context/cap166-section-check.test.ts` (58 tests, was 37): S166-1 four bad markers (id with LF/`## Omitted`/`<!--`, 49-char id, layer with LF/`## Omitted`, `standingx`), each required and omitted; a bad layer with a failing part gives the guard and the part is never rendered; the four layers accepted. S166-2 the 12-case close table (each also checked against the old RegExp), a fast-check property against the old RegExp (seed 166, 5000 runs, n 3 to 8, alphabet space, backtick, tab, `a`, U+00A0, `~`), the unclosed 6,000,000-backtick opener is the guard. S166-4 lone U+D800, required and omitted.
- `test/cli/cap166-pack-guards.test.ts` (39 tests, was 26): S166-1 `context` with and without `--run`, required and omitted, and `show` for all four bad markers (guard before REF_NOT_FOUND, with a non-matching hash). S166-2 a 6,000,000-backtick run in `mdFence`: `context` exits 0, the bytes from the marker on equal the hand-built bytes, id = sha256, no `stack:`; `show` of the same as an omitted section exits 0 with those bytes and id; the unclosed opener is the guard with and without `--run`. S166-4 lone U+D800 via `context` with and without `--run` (guard, no stack, book unchanged) and `show`. Criterion 1 now goes through the same `guardedBothWays` helper (same assertions).

## Evidence (one core, `taskset -c 0`, `--maxWorkers=1`)
- The two new files: 97 of 97 passed at 31f03124.
- On the 8adb701f engine (`pack.ts` restored from 8adb701f, then put back from HEAD): 16 tests fail, all S166 ones (layers, show markers, the 6M fence context and show, the surrogate cases). The two unclosed-opener cases pass on both engines (the old RegExp did not throw on them); they are "still fails" checks.
- Wider run at 43bebe21: `test/core/context` (4 files), cap026-context-run, cap026-context, cap026-qe, cap026-show, cap166-pack-guards, cap026-immutable-packs, render-golden, codes, escape-source, contract-qe, cap105-qe, cap116-docs, cap107-chain-hint, cap010-qe3, `test/docs`: 21 files, 363 tests, 362 passed, 1 failed = the E-166-2 test (`cap026-engine-qe.test.ts`, hostile subjects), unedited here as before; QE holds that item. 0 skipped.
- typecheck exit 0, `eslint . --ignore-pattern .claude/` exit 0 (at 31f03124).
- NFR-15, Security's p3 shapes on the built head (`timeout 300`, `node --max-old-space-size=4096 --expose-gc`, load average about 5.9, shared core), two runs: fence16 67 to 75 ms; shortLines 906 to 1235 ms; emptyish 1030 to 1102 ms; tableRows 345 to 371 ms; hugeOpener 213 ms; backtickLines 361 ms; digitLines 410 ms; RSS delta at most 51 MiB, peak 186 MiB. The line-heavy shapes are at or slightly over Security's 0.2 to 1.0 s band, plausibly the added `isWellFormed` pass and host load; memory is within the band and far under 1536 MiB. No time target is set; recorded, not pinned.

## Open items
1. E-166-2 (QE / owner), unchanged.
2. Review LOW 1 (more ordered-list cases) and NIT 4 were not in this task; not done.
3. Security re-check of p2, p4, p5; QE merges these commits onto grugops/qe-CAP-166; T1 gate.

Not checked: full suite and heavy files (not run, by instruction); macOS; a 16 MiB timing on an idle host.
