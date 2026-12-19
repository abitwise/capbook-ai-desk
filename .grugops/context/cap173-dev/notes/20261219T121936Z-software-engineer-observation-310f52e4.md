---
id: 20261219T121936Z-software-engineer-observation-310f52e4
kind: observation
by: software-engineer
at: 2026-12-19T12:19:36.934Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - 498cf99f
  - 3f34ebd0
  - 07fab84d
  - d32fe7152c5e4c4c2d4a7dea94f669a4ac4b108b
  - a5318da1a5366306ba998b3ba4818d42cb240f92
  - a9af78175c47517c6b8e00a737896c429c137126
  - FR-05
  - NFR-14
supersedes: 
seal: sha256:5bfb6831a78f0fcee873a7d5e2f3929dbea188e2cea46a295d47eb7eebfd79c2
---

CAP-173 T1 to T3 are built and committed on `grugops/ticket-to-pr-CAP-173` (worktree /tmp/capdesk-cap173, base 6acd2ce2). The related light tests pass. The ticket is not finished: T4 to T7 wait for CAP-028. Nothing is pushed.

**Needed:** the owner signs the 16 kit lines at the end of this note (E-173-1) before the merge.

## Commits

| Task | Commit | Content |
|---|---|---|
| T1 | d32fe7152c5e4c4c2d4a7dea94f669a4ac4b108b | five files in `kit/roles/`, the golden adapter file, `test/kit/context-lines.test.ts` |
| T2 | a5318da1a5366306ba998b3ba4818d42cb240f92 | `src/core/run/manifest.ts`, `src/core/run/status-report.ts` (new), `test/core/run/status-report.test.ts` |
| T3 | a9af78175c47517c6b8e00a737896c429c137126 | `src/core/render/blocks.ts`, `test/core/render/pack-bodies.test.ts` |

## Criteria

- **Criterion 11: covered** by `context-lines.test.ts`, which also checks `--json` in the three files that need the pack id.
- **Criterion 2: only the lookup.** `status-report.test.ts` covers the eight cases of 3f34ebd0 and the extra ones in the plan. The text `No earlier report.` comes with T5.
- **Criteria 4 and 5: only in part.** `pack-bodies.test.ts` puts a pipe, an LF then `## Omitted`, and U+202E in instrument and sleeve ids, and the engine's section check accepts all four texts. The cases on stored packs come with T5.
- All other criteria: not started.

## Names for T4 and T5

- `previousReport(root, run?)` gives `{ok: true, report: {run, asOf, text} | null}` or one error. With a `run` that is not a finished `status` run with a status pack, `report` is null.
- `packBodies(data, warnings, openUnknowns)` gives `{state, breaches, figures, holdings}`.
- `findStatusRun(root, names, pick)` is the shared walk. `findStatusBase` keeps its signature and results, and its test file is unchanged.

## Deviations from the plan

1. **`packBodies` has a third parameter, the number of open unknowns.** The computed state must show it, and `compute`'s data does not hold it. T4's `figures` therefore also reads the unknowns.
2. **`bookkeeper.md` also says "Use the run id and the as-of date the Desk Lead gave you."** The plan has that sentence only in the three `--json` files, but this role needs the date too.
3. **In `compliance-checker.md` the new sentences stand before the two calls,** and the line ends with "The call is:".
4. **The label before the `stale` body is "Price and position dates:",** because the table also lists closes and accounts that are not stale.

## Tests

- **Passed:** 90 light files, 2287 tests, 0 failed, on core 3: `test/core` run, render, context, packs and adapters; `test/kit`, `test/docs`, `test/build` without `package-files`; and in `test/cli` the files named render, run, context, show, cap024, cap025, cap026, cap046, cap166, positions-diff and adapter. Typecheck and eslint on the changed areas are clean.
- **First try gave no result:** one run of all 90 files hit my 590 s limit. The four smaller runs replace it.
- **Tests first:** the five T1 tests failed before the kit edit. The T2 and T3 tests were written before the code but not run until it existed. Seven deliberate faults in the code afterwards each made at least one test fail.
- **E-lines:** only E-173-1 was used. No other existing test changed.
- **Gate tier:** `gate-tier.mjs --base 6acd2ce2` finds no changed input for the five calibration files.

## Left for T4 to T7

The `PackReads` additions, the builder and its registration, the docs, the heavy case, criteria 1 to 10 on real packs, and E-173-2 to E-173-4.

## For the Tech Lead

`portfolio-analyst.md` step 2 says to render "at the run's as-of date", but its `capdesk render <block>` call shows no `--as-of`. I left it: it is outside the plan, and criterion 11 covers `capdesk context` only.

Not checked: the rest of the light suite, every heavy file (`render-heap.test.ts` imports changed code), `package-files.test.ts` (CAP-175), macOS, and memory use of `packBodies` on a full-size book.

## Kit lines for the owner to sign (E-173-1)

### `kit/roles/portfolio-analyst.md`

**Line 29 before, 29 after.** The call passes the run's date and returns the full pack id, and the role runs the listed `show` call as it stands.

````text
BEFORE: 1. Build your pack: `capdesk context portfolio-analyst --workflow status --run '<id>'`, and read it. If a section you need is listed under `## Omitted`, run `capdesk show '<record>'` for the record listed there.
AFTER:  1. Build your pack: `capdesk context portfolio-analyst --workflow status --run '<id>' --as-of '<as-of>' --json`. Use the run id and the as-of date the Desk Lead gave you. Read `data.pack`, and keep `data.id`: it is the `context_pack` of what you submit. If a section you need is listed under `## Omitted`, run the `capdesk show` call listed there as it stands, `--as-of` included.
````

**Line 46 before, 46 after.** The template names the field the id comes from.

````text
BEFORE: context_pack: "<the pack id you read>"
AFTER:  context_pack: "<data.id of your pack>"
````

### `kit/roles/compliance-checker.md`

**New line 11.** The role may now run `show`, because its pack can leave sections out.

````text
BEFORE: (no line)
AFTER:    - "show"
````

**Line 37 before, 38 after.** The step says where the run id, the date and the pack id come from, and how to read an omitted section.

````text
BEFORE: 1. Build your pack:
AFTER:  1. Build your pack. Use the run id and the as-of date the Desk Lead gave you. Read `data.pack`, and keep `data.id`: it is the `context_pack` of what you submit. If a section you need is listed under `## Omitted`, run the `capdesk show` call listed there as it stands, `--as-of` included. The call is:
````

**Line 38 before, 39 after.** The call passes the run's date and returns the full pack id.

````text
BEFORE:    - before an owner gate: `capdesk context compliance-checker --workflow <w> --run '<id>' --subject 'proposal:<id16>'`, with `--subject` repeated for each proposal under review;
AFTER:     - before an owner gate: `capdesk context compliance-checker --workflow <w> --run '<id>' --as-of '<as-of>' --subject 'proposal:<id16>' --json`, with `--subject` repeated for each proposal under review;
````

**Line 39 before, 40 after.** The same, for the call after a submit.

````text
BEFORE:    - after a submit: `capdesk context compliance-checker --workflow <w> --run '<id>' --subject '<stored artifact path>'`.
AFTER:     - after a submit: `capdesk context compliance-checker --workflow <w> --run '<id>' --as-of '<as-of>' --subject '<stored artifact path>' --json`.
````

**Line 72 before, 73 after.** The template names the field the id comes from.

````text
BEFORE: context_pack: "<the pack id you read>"
AFTER:  context_pack: "<data.id of your pack>"
````

### `kit/roles/strategist.md`

**New line 12.** The role may now run `show`, because its pack can leave sections out.

````text
BEFORE: (no line)
AFTER:    - "show"
````

**Line 29 before, 30 after.** The call passes the run's date and returns the full pack id, and the step says how to read an omitted section.

````text
BEFORE: 1. Build your pack: `capdesk context strategist --workflow setup --run '<id>'`, and read it. It holds the owner's strategy text (if any), the policy, the owner profile and the presets.
AFTER:  1. Build your pack: `capdesk context strategist --workflow setup --run '<id>' --as-of '<as-of>' --json`. Use the run id and the as-of date the Desk Lead gave you. Read `data.pack`, and keep `data.id`: it is the `context_pack` of what you submit. It holds the owner's strategy text (if any), the policy, the owner profile and the presets. If a section you need is listed under `## Omitted`, run the `capdesk show` call listed there as it stands, `--as-of` included.
````

**Line 31 before, 32 after.** The drafts carry the five front matter keys that ADR-0006 requires.

````text
BEFORE: 3. Draft in `.capdesk/scratch/`: the strategy, the strategy digest (a one-page summary other roles receive), the owner profile, the policy and the instrument master draft.
AFTER:  3. Draft in `.capdesk/scratch/`: the strategy, the strategy digest (a one-page summary other roles receive), the owner profile, the policy and the instrument master draft. Give the strategy, digest and profile drafts a front matter with `kind`, `run`, `role`, `as_of` (the run's as-of date) and `context_pack` (the `data.id` of step 1).
````

### `kit/roles/bookkeeper.md`

**New line 13.** The role may now run `show`, because its pack can leave sections out.

````text
BEFORE: (no line)
AFTER:    - "show"
````

**Line 30 before, 31 after.** The call passes the run's date, and the step says where it comes from and how to read an omitted section.

````text
BEFORE: `capdesk context bookkeeper --workflow <setup|update> --run '<id>'`. It holds the saved mapping for the source, the current position version, the instrument master, the unknowns queue and, once you have run one, the dry-run result.
AFTER:  `capdesk context bookkeeper --workflow <setup|update> --run '<id>' --as-of '<as-of>'`. Use the run id and the as-of date the Desk Lead gave you. It holds the saved mapping for the source, the current position version, the instrument master, the unknowns queue and, once you have run one, the dry-run result. If a section you need is listed under `## Omitted`, run the `capdesk show` call listed there as it stands, `--as-of` included.
````

### `kit/roles/desk-lead.md`

**New line 21.** The role may now run `show`, because its pack can leave sections out.

````text
BEFORE: (no line)
AFTER:    - "show"
````

**Line 48 before, 49 after.** `run start` shows the run's date only with `--json`, and the Desk Lead has to keep it.

````text
BEFORE: 1. Read the adapter's capability statement. Pass the dispatch mode it allows: `capdesk run start --workflow <w> --dispatch <spawn|role-load>`.
AFTER:  1. Read the adapter's capability statement. Pass the dispatch mode it allows: `capdesk run start --workflow <w> --dispatch <spawn|role-load> --json`. Keep the result's top-level `as_of`: it is the run's as-of date.
````

**Line 52 before, 53 after.** The call passes the run's date, and the step says how to read an omitted section.

````text
BEFORE: 5. Build your pack: `capdesk context desk-lead --workflow <w> --run '<id>'`, and read it.
AFTER:  5. Build your pack: `capdesk context desk-lead --workflow <w> --run '<id>' --as-of '<as-of>'`, and read it. If a section you need is listed under `## Omitted`, run the `capdesk show` call listed there as it stands, `--as-of` included.
````

**Line 59 before, 60 after.** The other roles need the run id and the date for their own calls.

````text
BEFORE: - Pass paths, never content. Each role returns an artifact or proposal path, with the dry-run command line for a proposal, and a one-line status.
AFTER:  - Pass paths, never content. Each role returns an artifact or proposal path, with the dry-run command line for a proposal, and a one-line status. Give each role the run id and the run's as-of date.
````
