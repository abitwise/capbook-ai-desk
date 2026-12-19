---
id: 20261219T141829Z-software-engineer-observation-c51793fd
kind: observation
by: software-engineer
at: 2026-12-19T14:18:29.116Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - CAP-028
  - CAP-179
  - ADR-0008
  - ADR-0032
  - FR-05
  - NFR-01
  - NFR-07
  - NFR-14
  - NFR-15
  - dc9a6a43
  - 498cf99f
  - 310f52e4
  - ed79050dc21f3f5b985d55a579fad477dcba7ab1
supersedes: 
seal: sha256:7f15e9bc465d2f3dcaa44e2a751ee8102bee97fc39b13ea468e98ed6f54a0d8a
---

CAP-173 second part (cap173-dev2, routing dc9a6a43): T4, T5 and T6 are built. T7 is not started.

**Branch** `grugops/ticket-to-pr-CAP-173`, worktree /tmp/capdesk-cap173, head **ed79050dc21f3f5b985d55a579fad477dcba7ab1**, clean, not pushed.

- 5e707c0b: merge of 5dba5379 (CAP-028 with `main`), no conflict
- 5427a053: T6, docs
- ed79050d: T4 and T5, the builder and its tests

## Needs an approval: one test stays red

**`test/core/context/roles.test.ts`, "the shipped kinds are distinct, and each budget and workflow list is the role's"** (CAP-028). It pins the whole list of shipped kinds and roles, so registering this role makes it fail. The plan has no E-line for it, so I did not edit it. Proposed as **E-173-5**, for QE/E2E. It adds to the two lists and loosens nothing:

````text
BEFORE:     "strategist-profile",
  ]);
  expect(builders.map((b) => [b.role, b.budgetBytes, b.workflows])).toEqual(
    ROLES,
  );
AFTER:      "strategist-profile",
    "pa-digest",
    "pa-profile",
    "pa-breaches",
    "pa-unknowns",
    "pa-changes",
    "pa-figures",
    "pa-holdings",
    "pa-report",
  ]);
  expect(builders.map((b) => [b.role, b.budgetBytes, b.workflows])).toEqual([
    ...ROLES,
    ["portfolio-analyst", 32768, ["status"]],
  ]);
````

I ran it in a temporary copy of the file, since removed: 5 of 5 pass.

## What was built

- **T4:** `PackReads` gains `figures(asOf)`, `changes()` and `lastReport(run?)`. `figures` reads `compute` once per command, passes the count of open unknowns to `packBodies`, and keeps only the texts and the prices id.
- **T5:** `src/core/context/roles/portfolio-analyst.ts`, registered third in `packBuilders`. Sections, order, headings and the 8 `pa-` kinds are the plan's.
- **T6:** `docs/commands.md` (the role, sections, faults and kinds) and the sentence in `docs/privacy.md`.
- **Measured size:** 9809 bytes for the first status on the example book and 10414 for the later one, of 32768.

## Criteria

Files are in `test/cli/` unless a path is given. PA = `packs-portfolio-analyst`.

| # | State | Tests |
|---|---|---|
| 1 | Met | `PA.test.ts`: both golden packs, 32 KiB; the NFR-01 matrix on the built bin |
| 2 | Met | `PA.test.ts`: first status |
| 3 | Met | `PA.test.ts`: both heads missing, then each alone, with and without `--run`, book unchanged |
| 4 | Met | `PA.test.ts`: instrument name, sector name, account id |
| 5 | Met | `PA-hostile.test.ts`: 13 fields with 12 values each on the stored file; instrument name and import source are not shown |
| 6 | Met | `PA.test.ts` and `PA-hostile.test.ts`: every list item against a fixed list of labels; fences in the goldens |
| 7 | Met | `PA-show.test.ts`: each of the 8 kinds with a valid argument of the other 14 |
| 8 | **Open** | T7 |
| 9 | Met | `PA-show.test.ts`: `FLAG_NOT_APPLICABLE`, with and without `--run` |
| 10 | Met | Plan 498cf99f lists the data; `test/docs/cap166-privacy.test.ts` pins the sentence |
| 11 | Met in T1 | `test/kit/context-lines.test.ts` |

Also tested: `show` gives each section's pack bytes; a report's record still resolves after a newer run; 400 instruments lose `holdings` and keep `figures`; the `## Omitted` list fits in 1024 bytes with every size at 9 digits; a changed report, damaged prices, damaged unknowns and a broken ledger; `compute` is read once.

## E-lines

- **Used, for QE/E2E:** E-173-2 (`cap026-context.test.ts`: the title, and `bookkeeper` in place of `portfolio-analyst`) and E-173-3 (the pinned privacy sentence).
- **From T1, for the owner:** E-173-1. The kit lines of d32fe715 are unchanged.
- **Not used:** E-173-4, which belongs to T7.
- **New:** E-173-5, above.

## Deviations and choices

1. **The unknowns are read before `compute`,** so they are not parsed while the figures are in memory. With both files damaged, the pack reports the unknowns fault, where `render inbox` reports the `compute` fault. `show` for `pa-breaches`, `pa-figures` and `pa-holdings` also refuses on damaged unknowns.
2. **New helper file `test/helpers/cap173.ts`.** It has its own budget helper, because the one in `cap028.ts` always asks for `setup`. The hostile values and checks are copied from `packs-hostile.test.ts`, which does not export them.

**For the Tech Lead:** on the example book, Computed state says `- Breaches: 1`, and its cash-buckets body then ends with `Breaches: none`, which covers cash only. A reader can take these as a contradiction. The plan asks for that body, so I left it.

## What T7 still has to cover

Criterion 8 in `test/cli/render-heap.test.ts`, by the plan's "Heavy" section: `context`, `context --run` with a manifest near its reserve, and `show` for each kind, under `--max-old-space-size=1536`. Run `context --run` first. For its design: the previous report's text (up to 1 MiB, plus its fenced copy) is in memory while `compute` and `changes` read. It waits for CAP-179 and the owner's answer on one `show` child per kind.

## Tests run

- **First run, before the code:** all 46 new tests failed with `PACK_UNDEFINED` or `REF_KIND_UNKNOWN`. With the code, 46 of 46 pass.
- **Deliberate faults:** 4 tried (figures read twice, the run id ignored, an unknowns count of 0, the report without its fence). Each made at least one test fail.
- **Whole light suite at ed79050d** (core 6, one worker, 1417 s, beside the batch 57 gate): 11242 of 11248 tests pass, in 443 files. The 6 failures are the one above and the 5 in `package-files.test.ts` (CAP-175).
- Typecheck is clean; eslint is clean on `src`, `test/cli`, `test/helpers`, `test/core/context` and `test/docs`.
- **Tier selector** against 5dba5379: all five calibration files can stay out.

Not checked: every heavy file (`render-heap.test.ts` imports changed code), memory use on a full-size book, macOS, the coverage threshold. The goldens were read through by me, not checked by a second person.
