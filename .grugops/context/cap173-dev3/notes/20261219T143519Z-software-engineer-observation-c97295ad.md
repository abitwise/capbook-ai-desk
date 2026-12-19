---
id: 20261219T143519Z-software-engineer-observation-c97295ad
kind: observation
by: software-engineer
at: 2026-12-19T14:35:19.361Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - CAP-047
  - CAP-175
  - ADR-0010
  - ADR-0032
  - FR-05
  - 822d6855
  - 6f9449d7
  - d758c002
  - 310f52e4
  - 8e6a346f1496c8a8ab9b3d8b7b522bcc2b8fa8ef
supersedes: 
seal: sha256:ce1c1e8e2f96f6528c44d5a04cd3b58c320376c6147a780ee1c2db1d27258b5d
---

CAP-173 third part (cap173-dev3, routing 822d6855): the three commits are on the branch. The only red tests in the light suite are the 5 of CAP-175.

**Needed:** the owner signs E-173-1, the 17 kit lines at the end of this note, before the merge.

**Branch** `grugops/ticket-to-pr-CAP-173`, worktree /tmp/capdesk-cap173, head **8e6a346f1496c8a8ab9b3d8b7b522bcc2b8fa8ef**, clean, not pushed.

| Commit | Content |
|---|---|
| 92074b98cabd2931c8ae81c25e43c85b49d06787 | `--as-of '<as-of>'` in step 2 of `kit/roles/portfolio-analyst.md`, its golden line, a new test in `test/kit/context-lines.test.ts` |
| 8f0068447b853a57f30beebce4e4a942593b664a | the line `Cash buckets:` in the pack's computed state (`src/core/render/blocks.ts`), `pack-bodies.test.ts`, both golden packs, `docs/commands.md` |
| 8e6a346f1496c8a8ab9b3d8b7b522bcc2b8fa8ef | E-173-5 in `test/core/context/roles.test.ts`, exactly the text QE approved in note d758c002 |

The render block itself is unchanged. Apart from E-173-5 and the golden adapter line of E-173-1, no test that existed before this ticket changed. T7 is not started, so criterion 8 stays open.

## Tests

- **Tests first:** the new kit test failed on `capdesk render <block>` before the kit edit. The new label test and the changed state test failed before the code edit. All pass now.
- **Whole light suite at 8e6a346f** (core 1, one worker, 713 s): 11245 of 11250 tests pass, 0 skipped, in 443 files. The 5 failures are all in `test/build/package-files.test.ts` (CAP-175, npm 12). `roles.test.ts` is green.
- Typecheck is clean (run before the third commit, which vitest then ran). Eslint is clean on the changed code and test files.
- **Tier selector** against 5dba5379: all five calibration files can stay out.

## Choice

The label test keeps only the `drift_abs` breach of its book: the fixture raises three breaches, and the plan's case needs `- Breaches: 1`.

Not checked: every heavy file (`render-heap.test.ts` imports changed code), macOS, the coverage threshold.

## E-173-1: the kit lines for the owner to sign

13 changed and 4 added lines, in five files under `kit/roles/`. A script compared every text and line number below with `git diff d32fe715~1..HEAD -- kit/roles`: all 17 match, and the diff holds no other line. `test/golden/adapters/claude-code.golden.txt` changes by the same number of lines. "Before" line numbers are those before d32fe715; "after" are those at 8e6a346f.

### `kit/roles/portfolio-analyst.md`

**Line 29 before, 29 after.** The call passes the run's date and returns the full pack id, and the role runs the listed `show` call as it stands.

````text
BEFORE: 1. Build your pack: `capdesk context portfolio-analyst --workflow status --run '<id>'`, and read it. If a section you need is listed under `## Omitted`, run `capdesk show '<record>'` for the record listed there.
AFTER:  1. Build your pack: `capdesk context portfolio-analyst --workflow status --run '<id>' --as-of '<as-of>' --json`. Use the run id and the as-of date the Desk Lead gave you. Read `data.pack`, and keep `data.id`: it is the `context_pack` of what you submit. If a section you need is listed under `## Omitted`, run the `capdesk show` call listed there as it stands, `--as-of` included.
````

**Line 30 before, 30 after (new since note 310f52e4).** The blocks carry the run's date, not today's.

````text
BEFORE: 2. Render each required block at the run's as-of date: `capdesk render <block>` for `changes`, `weights`, `drift`, `caps`, `cash-buckets`, `concentration`, `coverage`, `inbox` and `stale`.
AFTER:  2. Render each required block at the run's as-of date: `capdesk render <block> --as-of '<as-of>'` for `changes`, `weights`, `drift`, `caps`, `cash-buckets`, `concentration`, `coverage`, `inbox` and `stale`.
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
