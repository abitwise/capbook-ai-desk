---
id: 20261219T002319Z-software-engineer-observation-c3154e7d
kind: observation
by: software-engineer
at: 2026-12-19T00:23:19.455Z
verified_by: 
confidence: high
refs:
  - CAP-172
  - S166-3
  - ADR-0032
  - FR-05
  - NFR-14
  - f883699b
  - ce32194c
supersedes: 
seal: sha256:47770ea7bd80a9c16494205fb9e4e9bd0385e048b33dd537ef6986c9852cefd9
---

# CAP-172 built (cap172-dev)

**Head f0bb7c54** on `grugops/ticket-to-pr-CAP-172`, worktree /tmp/capdesk-cap172, base local `main` 83d6b336. Three commits, as planned: 6db40ef8 (T1 code + T2 docs), 0b957cb5 (T3 new test file), f0bb7c54 (T4 the 8 E-lines alone). Not pushed, not merged, board not moved. The ADR text is not on this branch.

## Plan followed exactly
- T1 `src/core/context/pack.ts`: `LINE = /^(?:\| |(?:- )?(?!\d{1,9}[.)](?:\s|$))[A-Za-z0-9])/` and the comment, as the plan words them.
- T2 `docs/commands.md` line 418: the one phrase changed, nothing reformatted.
- T3 `test/core/context/cap172-line-start.test.ts`: the Tech Lead's ready draft, unchanged (11 tests: n1 x5 starts, n2, n3 x5).
- No deviation, no new dependency, no change to `vitest.config.ts`.

## Evidence per criterion
1. Refused: n1 (U+00A0, U+3000, U+034F, U+00C9, U+1F916; bare and after `- `; first, later and last line) passes. At the old `pack.ts` it fails: run on the new file alone against the base rule gave 6 failed (the 5 n1 cases and n2), 5 passed (n3).
2. Still accepted: n3 (closed fence with the five starts, the five later in a `- Name: ` line, table row, empty line, "Not available: no policy version yet.") passes with bytes equal; passes at base too. The ASCII letters and digits are covered by the unedited `cap166-section-qe.test.ts`.
3. Nothing new accepted: n2 (every character U+0080 to U+FFFF at a line start: none accepted); the existing refusal tests (32 punctuation, white space, `- - `, ordered markers) pass unedited.
4. Text: the ADR text is on `grugops/planning` (0288122a), not here. `docs/commands.md` now says "with an ASCII letter or digit that does not begin a numbered-list marker"; `grep` finds the old phrase 0 times.
5. Tests and gate: the only edits to existing tests are E-172-1 and E-172-2 (below). Lint, typecheck and build exit 0 (checked each by its own exit code, core 0). The gate run itself (full suite, N skips) was NOT run, by routing: batch 54 holds the suite lock. UNKNOWN - verify at the gate.

## Runs (taskset core 0, no heavy file, no full suite)
- `vitest run --project light --changed 83d6b336`: 145 test files, 2582 of 2582 pass (every light file related to the 8 changed files), 641 s.
- The 19 light files that name `commands.md`, plus `test/cli/cap026-qe.test.ts`: 19 files, 320 of 320 pass.
- Note: no test failed outside the E-lines; no timeout was raised.

## E-lines for QE/E2E (commit f0bb7c54), applied as the plan words them
**E-172-1, 4 cases, accepted becomes refused (tightens).** `test/core/context/cap166-section-qe.test.ts`. Before: the "is accepted" `it.each` held 6 rows (NBSP `${raw(0xa0)}x`, ideographic space `${raw(0x3000)}x`, "Équipe: x", `${raw(0x1f916)} robot`, a table row, a tab inside the line). After: that table keeps the table row and the tab row; the four other rows, unchanged, are in a new `it.each` right after it, titled "a line led by %s is refused", calling `refusedLine(line)`, with a CAP-172 comment.
**E-172-2, 4 tests (5 lines), filler text only; no assertion changed.**
| File (under test/) | Line | Before | After |
|---|---|---|---|
| core/context/pack.test.ts | 141 | `part("é".repeat(2000))` | ``part(`x${"é".repeat(2000)}`)`` |
| core/context/pack.test.ts | 156 | ``line(big2, `${"é".repeat(2000)}\n`)`` | ``line(big2, `x${"é".repeat(2000)}\n`)`` |
| core/context/cap026-engine-qe.test.ts | 98 | `id === "c" ? "漢" : id` | `id === "c" ? "x漢" : id` |
| core/context/pack-property.test.ts | 20 | `"x", "é", "漢", "word\n"` | `"x", "xé", "x漢", "word\n"` |
| cli/cap026-qe.test.ts | 154 | `store(root, "é")` | `store(root, "xé")` |
Both go on the acceptance list; QE/E2E approves them, not the author (owner rule 2e23f8ee).

## Gaps and next
- Gate run, full suite and heavy files: not run (routing). Skip count N: UNKNOWN - verify.
- Before merge: 0288122a (ADR-0032 text) must be on `main`; repeat the `docs/commands.md` merge check against CAP-041, CAP-046, CAP-170 at the batch cut.
- After this: QE/E2E approves E-172-1 and E-172-2; Security confirms S166-3 closed (F3 carries the security tag).
- Not checked: build output was not run through any heavy file; only core 0 timings. The changed set was found by vitest's import graph, so a test that reads `pack.ts` by path only would be missed (the 19 docs files cover `commands.md`).

Note kind: observation, not artifact-ref, because an artifact-ref needs a gate_run id and content_hash and no gate run exists yet (routing). Full head sha f0bb7c540b02628f51c9921f66b94d3cbb1a6641.
