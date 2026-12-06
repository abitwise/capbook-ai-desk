---
id: 20261201T140547Z-ba-pm-decision-cf509dfa
kind: decision
by: ba-pm
at: 2026-12-01T14:05:47.243Z
verified_by: 
confidence: high
refs:
  - CAP-119
  - ADR-0001
supersedes: 
seal: sha256:c0233c805dbf5d126feab17831d25f203f93ebf28d1319b3ec90835fdb9d039a
---

## gf-plan87: CAP-119's O-2 rewritten to the Tech Lead's cut (after shape 28 "doc-starts", the writer stays)

This BA/PM decision acts on Tech Lead note 20261201T135838Z-tech-lead-decision-a239f2ab (cap-tl-batch5), which found that gf-plan86's default cut (note 3681b979) fails criterion 8's 0.58 ratio. The ticket's own rule applies: "The Tech Lead may propose another cut ... BA/PM rewrites O-2's line ranges before the owner signs."

Only `memory-bank/plans/tickets/CAP-119.md` was edited. No suite was run, and no source, test, config, CI, NFR or ADR file was touched. Every range was re-read with `git show main:` at local main 2f28161.

### O-1: unchanged
In `vitest.config.ts`, insert `  "test/core/model/parse-work-calibration-p4b-2.test.ts",` between line 11 (`  "test/cli/positions-diff-heap.test.ts",`) and line 12 (`  "test/core/model/parse-work-calibration-p4b.test.ts",`).
- Re-confirmed: the list is at lines 8-21 with 12 entries, policy-heap is at line 10, `exclude` is at line 80, `include` at line 88, and `maxWorkers: 2` at line 91.

### O-2: rewritten
The base is `test/core/model/parse-work-calibration-p4b.test.ts`: 441 lines, 17385 bytes.

**Merged file (keeps its name):**
- removed:
  - line 39 `COLLECTION_KEY`, whose 6 uses (lines 178, 197, 201, 205, 219 and 223) are all in moved shapes;
  - lines 133-256: shapes 29-61, from `"dq-long"` to `"key-staircase-8"`, with the section comments at 149-151, 158, 182 and 189-194;
- header lines 3-6 are replaced by 5 lines. The exact text is in the ticket. They name CAP-094 QE's 9, the first 19 of gf-arch65's 26 up to `"doc-starts"`, the writer's cash builder, and the second file for the rest;
- unchanged: lines 1-2, 7-38, 40-132 and 257-441. These include the imports at 21-23, which the writer still uses, `WRITER` at 338-375 and the writer test at 398-440;
- it keeps **29 tests**.

**New file `test/core/model/parse-work-calibration-p4b-2.test.ts`, in this order:**
- base lines 1-2;
- a new 6-line header in place of lines 3-6, with the exact text in the ticket;
- lines 7-20;
- `import { spawnSync } from "node:child_process";` in place of line 21. Lines 22 and 23 are left out;
- lines 24-33;
- line 35 (`ALIASES`). Lines 34, 36 and 37 are left out;
- lines 38-45;
- lines 133-337: the shapes, `};`, `BUILD`, `CHILD`, `solve`, `runChild` with the 1536 flag at line 306, and the blank line 337;
- lines 377-396;
- line 441.

It holds **33 tests**. Left out of it: lines 338-376 and 397-440, which are the writer and its test.

**The helpers are copied, not moved into a shared module.** A shared module with the 1536 flag would fail `heavy-files-qe.test.ts` lines 98-105 (gf-arch73 rule 7).

**The totals stay the same:** 62 tests with the same titles. The test-file count goes up by 1, and N stays 0.

### Verified in scratch (`plan87-mk.mjs` on the `git show main:` text; read-only)
- **Sizes:** 317 lines and 12766 bytes, and 268 lines and 10947 bytes. The Tech Lead predicted 12730 and 10866, ±300.
- **Formatting:** both files are unchanged by Prettier with the repo config.
- **Shapes:** the shapes of the merged file, then those of the new file, equal base lines 46-256.
- **Unused names:** none in either file.
- **Header width:** every header line is 80 characters or fewer.
- **Heavy order by size:**
  - p4b-qe 15158;
  - p4b-children 12863;
  - the merged file 12766, which is only 97 bytes below p4b-children;
  - parse-work-write 11291;
  - the new file 10947;
  - positions-diff-heap 10532.

  This is the Tech Lead's modelled order. Their ±300-byte sweep gives 0.517 at worst.
- **Halves per CI leg** (`plan87-cut.mjs <log> 28`, run 46641566081; shape 1's own few seconds are excluded):

  | Leg | Merged file | New file | Merged share |
  |---|---|---|---|
  | ubuntu 24.x | 845 s | 835 s | 50.3 % |
  | ubuntu 26.x | 743 s | 748 s | 49.8 % |
  | ubuntu 24.11.0 | 654 s | 658 s | 49.9 % |
  | macOS 26.x | 439 s | 425 s | 50.8 % |
  | macOS 24.x | 817 s | 714 s | 53.4 % |

  Every leg is inside the 40-60 % band of criterion 5.

### Other ticket edits
- **Title:** the modelled saving is now 137-306 s per leg (Tech Lead model). It was QE's 239-316 s.
- **Value and "Where to cut":** rewritten with the Tech Lead's model and the table above. The default is recorded as dropped (0.585-0.609 on all 5 legs).
- **Criterion 4:** adds `test/build/heavy-files-qe.test.ts`. Line 92 and lines 98-105 must pass unedited, and all 3 of its tests must pass. `git diff <base> -- test/build` must be empty.
- **Criterion 5:**
  - `rm -rf node_modules/.vite/vitest` before every timed run (Tech Lead T4), because CI has no cache (`ci.yml:44`, no cache step);
  - also records the start order, the lanes and the file sizes;
  - the model figure is now 0.508-0.517 on CI and 0.510 locally.
- **Criterion 8:** the macOS 24.x model figure is now about 2154 s, and the start order is recorded.
- **Shared rules:** the gate kill bound of 600 is stale, and the Tech Lead's T6 uses 1200. The Orchestrator confirms which (R-TL-119-2).
- **Out of scope:** now names both guard tests.
- **Split rule:** O-2 without O-1 also fails `heavy-files-qe.test.ts` line 92.
- **Dependencies:** CAP-118 merges first, by the Tech Lead's order.
- **R-119-1:** the 97-byte margin is noted.
- **Test notes:** add the tlb5 and plan87 scripts.

### DoR
- **Result:** PASS, re-checked item by item (the ticket's "Re-check after the Tech Lead's cut" section).
- **Status:** it stays in Ready. Dispatch is at MID once the owner signs O-1 and O-2 as one set.
- **Open, but not blocking the start:**
  - the owner's sign-off;
  - the CI order and ratio (`UNKNOWN - verify` until criterion 8);
  - the gate kill bound.
- **Size and Board:** the ticket is 38.1 KB, within the 64 KB limit. One Board notes line was added, dated 2026-12-01.
