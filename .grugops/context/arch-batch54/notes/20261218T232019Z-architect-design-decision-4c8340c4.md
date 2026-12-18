---
id: 20261218T232019Z-architect-design-decision-4c8340c4
kind: decision
by: architect-design
at: 2026-12-18T23:20:19.177Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - CAP-041
  - CAP-031
  - CAP-046
  - CAP-168
  - CAP-169
  - CAP-170
  - ADR-0035
  - ADR-0003
  - ADR-0004
  - ADR-0010
  - ADR-0011
  - ADR-0026
  - ADR-0033
  - ADR-0036
  - 7ba7f2e7
  - 8b1cdf9e
  - 923afe36
  - d264533f
supersedes: 
seal: sha256:12686a4ba688ff721f74e5a010c07bf2c6cbd7278bc684faa817a273f0186fe7
---

Both parts are written and uncommitted in the main checkout. I touched no code, ticket, board or worktree.

## Part 1, for batch 54
- `memory-bank/50-decisions/ADR-0035-gate-tiers-and-heavy-fixture-cache.md`
- `AGENTS.md`: not changed by this task. The uncommitted text still holds: at 7ba7f2e7 and on `grugops/batch-54` its rule picks the same 4 files (fixture-cache, gate-tier, gate-tier-qe, test-totals), none of them heavy, and `vitest.config.ts` still throws as the text says.

**ADR-0035, checked against 7ba7f2e7:**
- **§1.4:** the approved sentence on the checkout's path and the cache's own path.
- **§2.4, slash rule:** replaces the list of division positions and the two same-line bullets that are no longer true.
- **§2.4, spread:** a spread before `import(`, `require(` or `createRequire(…)(` does not hide it, and `...DIST(` is read.
- **§2.4, silent forms:** now a list marked "known examples, not a complete list". It holds the forms of ddc9ff41, 09d76734 and cda6f298, and one I found: `createRequire?.(…)(…)`.
- **Status:** a second amendment line.

**How I checked:** I read the selector in full and ran about 130 small sources through its exported `closure`, covering each listed silent form, the fail-closed forms and the slash positions. The text matches those results. I did not rerun the searches or the TypeScript comparison on today's closures; those sentences rest on 533d7588 and ddc9ff41. No vitest run.

**For the owner to know.** The owner approved §2.4 before the slash rule, the spread fix and the longer list existed. The new text describes the code and changes no gate rule, and the Status line says the owner has not read these parts one by one. The Orchestrator decides whether to show them before batch 54 lands.

## Part 2, separate commit
All under `memory-bank/50-decisions/`:
- `ADR-0003-computed-block-markers.md`: D-31-1 A, step 4's last sentence names `BLOCK_OUTDATED`.
- `ADR-0004-ledger-and-guarded-writer.md`: the CAP-168 pointer.
- `ADR-0010-block-inputs-and-status-pack-blocks.md`: D-31-1 A, and the `inbox` sentence (D-046-1 A).
- `ADR-0011-out-of-band-edits-and-adopt.md`: D-041-1 A, the exempt list.
- `ADR-0026-remaining-m0-error-codes.md`: D-041-1 A, the CAP-041 pointer, and the G1 and G2 clause.
- `ADR-0033-render-data-and-verify-modes.md`: decision 4 accepted as option A.
- `ADR-0036-changes-stale-inbox-reads-and-adapter-rerun.md`: decision 3 accepted as option A, and three pointers (CAP-041, its F3, CAP-169).

Each owner-approved change has a Status line naming the owner's note. I checked the CAP-041 pointer's refusal order and codes against the branch code at c3ef3039.

**Words beyond the drafts, so that the text agrees with itself:**
- ADR-0026, `init` target check: "Both are read-only git calls" became "All of these", and the accepted-targets bullet now also excludes a worktree's commit. Both follow from G1.
- ADR-0033 decision 4: ADR-0002, 0015, 0017 and 0036 still say "a `BLOCK_STALE` warning" for a later `verify`. One sentence says to read `BLOCK_OUTDATED` there; I did not edit those lines.
- ADR-0036 decision 3: the "Until the owner answers" bullet now says the count takes every entry of `data.unvalued`.
- ADR-0036, CAP-169 pointer: one sentence records the owner's "no" on OQ-169-1.

## Not written, because no ADR text was drafted for it
- The corrected limit of 816fef2f (what stays undetectable after D-041-1 A). It is only in that note.
- What `init` does when `git worktree list` fails: as today, by 650d0a12 point 4. The CAP-170 plan should carry it.
- FEAT-004 line 91 and FEAT-006 lines 70, 81 and 110 still name the old warning (System Analyst or BA/PM).

## Next
Commit part 1 with batch 54. Part 2 does not depend on it and can be committed now.
