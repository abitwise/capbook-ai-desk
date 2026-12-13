---
id: 20261213T234254Z-tech-lead-decision-54a834bc
kind: decision
by: tech-lead
at: 2026-12-13T23:42:54.633Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - CAP-025
  - CAP-027
  - CAP-030
  - CAP-033
  - CAP-050
  - CAP-136
  - ADR-0008
  - ADR-0030
  - ADR-0026
  - ADR-0007
  - NFR-03
  - NFR-07
  - NFR-10
  - NFR-14
  - NFR-15
  - NFR-01
  - FR-05
  - cap026-tl
  - 20261213T233410Z-orchestrator-decision-29881d37
  - 20261213T232021Z-ba-pm-decision-4b40eea0
  - 20261213T233317Z-architect-design-decision-9f1fc5a4
  - 20261213T223130Z-orchestrator-decision-4e367a7d
  - fc850568
supersedes: 
seal: sha256:5eba482b600d660fc922950bcbff195bf72b49dc3fb7da205ea8dc07d489f3f9
---

# Tech Lead plan: CAP-026 Context pack engine (task cap026-tl)

Plan made at local main 0d40c24b. src, test, docs, vitest.config.ts and package.json there are identical to batch 46's 633230d0 (`git diff --stat 633230d0 main -- src test docs vitest.config.ts package.json` is empty). Read: the ticket, BA/PM 4b40eea0, Architect 9f1fc5a4, ADR-0030 (decisions 4 to 9, 15), ADR-0008, ADR-0026 (read order, PACK_UNDEFINED row), ADR-0007 (`show <record>` line 106, `context` output line 253), FEAT-005, `src/core/run/{manifest,commands}.ts`, `src/cli/{commands,main}.ts`, `src/core/book/writer.ts`, `src/core/model/escape.ts`, `src/core/codes.ts`, and the registry loops in test/. Nothing was run. Routing 29881d37, under owner delegation 4e367a7d.

## Result: NOT DISPATCHABLE YET (F2 = 2). Ready -> In Design (In Design 1/2).
Provisional level **senior** (`grugops-software-engineer-senior`). Provisional sum 12 (F2 = 2); 11 once the design items below are ruled. Rules fired: 2 (F2 = 2: not dispatchable), 6 (sum 8-12), 7 (F3 = 2). No SPLIT_REQUIRED: size L, about 23 files, one PR (CAP-024 was 24). An optional split is named under "Split view".

## The design gap (why F2 = 2)
The ticket's scope bullet "`capdesk show <record>` returning a section a pack omitted" has no design and no criterion. ADR-0007 line 106 names the command; ADR-0008 fill step 6 says each omitted section lists "the `capdesk show` call that fetches it"; `kit/roles/portfolio-analyst.md:29` tells the agent to run `capdesk show '<record>'`. No ADR says what `<record>` is, how `show` finds a section's bytes (an omitted section is not in the stored pack, so it must be rebuilt or read from somewhere), whether it is a read, which as-of, subject and run it uses, or how it refuses an unknown record. Criterion 2 needs the call's text in `## Omitted`, and that text depends on the answer. Inventing a CLI argument form and its refusal codes is a structural decision, so the Tech Lead does not make it.

Questions for the Architect. D-26-2 blocks dispatch. D-26-3 to D-26-5 are small, and ruling them in the same pass saves a round.
- **D-26-2 (blocks).** `show <record>`: the record form, how it resolves to a section's bytes, read or write, and its refusal codes. Also the exact `## Omitted` line: id, size and call.
- **D-26-3.** `## Omitted` past its fixed 1 KiB reserve (ADR-0008 fill step 1). The reserve is fixed, but the list grows with each skipped section, and with the record text if a record holds book data. NFR-07 and criterion 5 need "pack <= budget" by construction. Two choices: count the real Omitted size while filling, or bound each builder's worst-case list under 1024 bytes by a test.
- **D-26-4.** A second `context --run` for the same role in one run. Read literally, ADR-0008 plus `addToRun` overwrite `runs/<id>/packs/<role>.md` and append a second `roles[]` entry. The first entry's pack bytes then survive only in git history, while NFR-03 makes artifacts name their `context_pack`. Should it overwrite, keep each pack, or be a no-op when the bytes are identical (like proposals)?
- **D-26-5.** The front-matter `subject` shape (null, a string, or a list) when `--subject` is repeatable. CAP-027 needs it repeatable. This includes the CAP-034 QE G10 item "`--subject <stored artifact path>` has no ADR".

Settled here, at plan time, on the other G10 item: no CAP-026 code reads verdict `reasons`. They belong to CAP-025 (`outcome_reasons`, ADR-0030 decisions 10 to 14) and to the CAP-027 compliance builder. The engine passes `--subject` values to the builder unread. Resolving them (`proposal:<id16>`, a stored path, `PROPOSAL_NOT_IN_RUN`) is CAP-027's.

## Scores (rubric order; on the dev plan below)
- **F1 = 2.** About 23 files.
  - 8 src: `src/core/run/manifest.ts`, `src/core/run/commands.ts`, `src/core/codes.ts`, `src/core/model/escape.ts`, `src/cli/commands.ts`, and new `src/core/context/pack.ts`, `src/core/context/builders.ts` and `src/core/context/command.ts`.
  - +1 to 2 for `show` after D-26-2.
  - 1 docs: `docs/commands.md`.
  - 9 new tests and fixtures, listed per task.
  - 3 existing tests (E-1 to E-3).
- **F2 = 2.** D-26-2 is open (above). Everything else has files, changes and Given/When/Then. Becomes 1 once D-26-2 to D-26-5 are ruled; left open then: the builder interface's exact shape and the text-mode lines.
- **F3 = 2.** Tags: data writes (pack file and manifest in one change set); public interface (a new command and 2 new codes); security (NFR-14: no argv text in messages; the pack path built only from a registered role name; outside text into an agent's pack only through `mdInline`/`mdFence`); test integrity (3 E-lines).
- **F4 = 2.** The budget fill and section document builder have no precedent in the repo: no section-marker writer exists, CAP-030 is not built. The rest reuses known patterns: `policy set`'s `mutates` predicate (`src/cli/commands.ts`), `changeRun`/`checkedWrite` (`src/core/run/commands.ts`), `escapeValue`/`stringifyBook` (CAP-055), and fast-check (`test/cli/contract-qe.test.ts`).
- **F5 = 2.** Cross-layer: pure engine units, run-library tests, and CLI tests through `run()` with an injected registry. New fixtures: test builders, a golden pack, a property generator.
- **F6 = 2.** Shared contracts:
  - `checkedWrite` serves `startRun`, `addToRun`, `finishRun` and CAP-025's `run abandon`;
  - the open-run check is reused by CAP-025, CAP-033 and CAP-050;
  - the builder interface is what CAP-027, CAP-028 and CAP-029 build on;
  - `mdInline`/`mdFence` are shared with CAP-030;
  - `DEFAULT_COMMANDS` is read by 33 test files.

## Dev tasks
Branch `grugops/ticket-to-pr-CAP-026` from local main; worktree outside the repo; Node 26.13.0 or later. Each new test is seen red at the base first (single-file runs in a throwaway `git worktree add` at the base, never `git stash`).

**T1 Codes (`src/core/codes.ts`, `docs/commands.md`).** Add `RUN_NOT_OPEN` (usage, exit 2) and `PACK_REQUIRED_OVER_BUDGET` (usage, exit 2). The second is used by ADR-0008 but is in neither list today. Add one docs row each, and the `context` command section (flags, read and write forms, the ADR-0007 `--json` data `pack`, `id`, `bytes`, `omitted`).
- G/W/T (criterion 15): the registry test passes after E-1; both codes have exit 2 and one docs row each; the two lists stay equal.

**T2 The open-run check (`src/core/run/manifest.ts`).** Export one function, suggested `readOpenRun(root, id, field: "run" | "id")`. In order:
- `RUN_ID`, then `readManifest`;
- `RUN_NOT_FOUND` with the caller's `field` (`run` for a flag; `runNotFound` gains a `field` parameter defaulting to `id`, so its current callers do not change);
- the reader's single `FILE_MODIFIED`;
- `status !== "open"` gives `RUN_NOT_OPEN`, exit 2, `field`, `data.run` = id, and a fixed message with no argv text.
It returns the manifest when the run is open. `addToRun`'s own behaviour is unchanged. Adding the check to `addToRun`, `finishRun` or abandon is for CAP-025, CAP-033 and CAP-050.
- G/W/T (criterion 13, library and CLI): for `0002-status` on a book holding only `0001-status`, exactly 1 `RUN_NOT_FOUND`, `field: run`, `data.run`, the decision 5 message, no `file`, book byte-identical. For `../x`, `0001-other` and `1-status`, the same; a `node:fs` seam records 0 opens and 0 listings of any path built from the id.
- G/W/T (criterion 14): a finished run gives exactly 1 `RUN_NOT_OPEN` (`field: run`, `data.run`), the message holds no argv text, no `packs/` file, book byte-identical. The same for an unknown role: `RUN_NOT_OPEN` only. A ledgered manifest replaced by invalid YAML gives exactly 1 `FILE_MODIFIED`, `file: runs/0001-status/manifest.yaml`, message `the run manifest is not valid YAML`.

**T3 S24-1 writer self-check (`src/core/run/manifest.ts`, `src/core/run/commands.ts` `checkedWrite`).** Export from `manifest.ts` one check on the built object: the module's strict `schema` (RUN_ID, the decision 1 refine) via `safeParse`, then a walk that every string, key or value, passes `isWellFormed()`. `checkedWrite` calls it first. On a refusal it returns `{ errors: [{ code: "INTERNAL_ERROR", message: "the core built a run manifest that its own reader would refuse" }] }`, with no file, line, field, data or hint. After it come `manifestText` and `checkManifestWrite` (decision 7 stays last). No self-parse of the text. No throw.
- G/W/T (criterion 17, `test/core/run/cap026-self-check.test.ts`): on open run `0001-status`, `addToRun` is called with a `roles[]` entry carrying one extra key, then with an entry whose `role` holds U+D800. Each gives exactly 1 error equal to the object above; manifest bytes, ledger, git HEAD and `runs/0001-status/packs/` are unchanged; `capdesk run status 0001-status --json` exits 0. Through the CLI, `INTERNAL_ERROR` is exit 1 with no stack lines (`main.ts` registry kind).

**T4 `run start --harness` step 1 (`src/cli/commands.ts` `runStartCommand.checkFlags`, :836).** `given(harness) && !harness.isWellFormed()` gives `FLAG_VALUE_INVALID`, `field: harness`, and a fixed message (suggested `--harness must be well-formed Unicode text`).
- G/W/T (criterion 18, `test/cli/cap026-harness.test.ts`, through `run()`): `--harness` holding U+D800 on a configured book gives exit 2, exactly 1 `FLAG_VALUE_INVALID`, `field: harness`, no argv text in the message, nothing under `runs/`, book byte-identical. In a non-book directory: the same single error, no `NOT_A_BOOK`.

**T5 Markdown escapes (`src/core/model/escape.ts`).** Add `mdInline(value)` (ADR-0002 rule 4 value escape plus the CommonMark/GFM backslash set of criterion 10) and `mdFence(text, info)`. `mdFence` uses a fence one backtick longer than the longest backtick run in the text, at least 3, and escapes set members as `\u{...}`. Both import the set from this file (`test/core/model/escape-source.test.ts` stays green unedited). CAP-030 is in Backlog, so this ticket creates them.
- G/W/T (criterion 10, `test/core/model/md-escape.test.ts`): the 35-character vector exactly; `ETF_WORLD.X-1`, `12.50`, `2026-11-27` and a `sha256:` id come back unchanged.

**T6 The engine (`src/core/context/builders.ts`, `src/core/context/pack.ts`).**
- **The builder interface.** Each builder gives: role, the workflows it serves, its budget in bytes, its front-matter `prices` value, and ordered sections. A section has `id`, `layer`, heading, `required`, and parts. Each part declares the heads it needs (`policy`, `positions`) and renders a body. Outside text enters only through `mdInline`/`mdFence`.
- **No role is registered here.** The registry has no real roles (CAP-027 to CAP-029 add them), so `capdesk context <any role>` gives `PACK_UNDEFINED` with an empty list in this ticket. Budgets come from the builder. Reading `pack_budget_bytes` from kit front matter is for the builder tickets (CAP-034 dependency).
- **The front matter.** It is built with `stringifyBook`, with keys in ADR-0008 order: `role`, `workflow`, `subject`, `as_of`, `budget_bytes`, `core_version`, `kit_version` (from `bookKitVersion()`, so `null`), `policy`, `positions` (from `readHeads`), and `prices` (from the builder).
- **The fill.** Per ADR-0008:
  - front matter and the reserve;
  - required sections, or `PACK_REQUIRED_OVER_BUDGET` with the sizes as numbers in the message or `data` (the code's text, never argv);
  - then the builder's order. A section that does not fit whole is skipped and listed. The fill goes on with later sections.
  - the `## Omitted` text and reserve rule as D-26-3 and D-26-2 rule.
- **Missing heads.** A required section that needs a missing head refuses, with `POLICY_HEAD_NONE` before `POSITIONS_HEAD_NONE` (`byCodeUnit`). A non-required part renders the fixed line(s), policy first, and is never omitted.
- **Markers and ids.** The engine alone writes `<!-- capdesk:section id=<id> layer=<layer> -->` and `## Omitted`. The pack id is `sha256:` + `sha256(bytes)`. No clock and no absolute path.
- G/W/T (`test/core/context/pack.test.ts` with test builders in `test/helpers/context-builders.ts`, golden `test/fixtures/context/test-role.golden.md`):
  - c1: two builds give equal bytes and equal id, also under another TZ and locale (child env, as the determinism helper does);
  - c2: budget N with sections over N gives bytes <= N; each skipped section is under `## Omitted` with id, size and call; the golden matches;
  - c3: required sections over budget give exit 2 `PACK_REQUIRED_OVER_BUDGET`, book unchanged;
  - c8: all four cases as written;
  - c11: the hostile artifact sits in a 5-backtick fence; exactly one `## Omitted`; markers outside fences only from the builder; `\u{202e}`;
  - c12: the front matter is `stringifyBook` output, every string double-quoted, and parses back with the ADR-0001 options to the builder's values.
- G/W/T (criterion 5, `test/core/context/pack-property.test.ts`, fast-check): generated section sizes growing to several times the budget (pure, in memory, no book written per case) never give a pack over budget, and never drop a required section. Bound `numRuns` so the file stays light (not on `HEAVY_TEST_FILES`).

**T7 `context` (`src/core/context/command.ts`, `src/cli/commands.ts`).**
- **The spec.** A factory, suggested `contextCommand(builders, opts?: RunOptions)`, so tests inject test builders and CAP-024's smaller `limits`. `DEFAULT_COMMANDS` gets `contextCommand(BUILDERS)` after `runStatusCommand` (:914 list). `name: "context"`, `positionals: { min: 1, max: 1 }`, `requiredFlags: ["workflow"]`, options `workflow`, `subject` (shape per D-26-5) and `run`, `takesAsOf: true`, `opensBook: true`, and `mutates: (f) => given(f.run)`. There is no `checkFlags` on `--run`: its form is the group 2 check (criterion 13).
- **Read (no `--run`).** The gate's scan warnings, then config, then `PACK_UNDEFINED` (fixed message; `data` holds `role`, `workflow` and `workflows`, the role's served list, `[]` for an unknown role), then heads and budget. It prints the pack and stores nothing.
- **Write (`--run`).** Through the writer as one change set: lock, step 2a, config. Then group 2: T2 with `field: run`. Then group 5: `PACK_UNDEFINED`, heads, budget, the build. Then the manifest gets the `roles[]` entry (`role`, `pack` id, `pack_bytes`, `omitted` ids). Then `checkedWrite` (T3 then decision 7, reserve tier). The change set holds `runs/<id>/packs/<role>.md` and the manifest; the ledger entry carries `run: <id>`. Reuse `changeRun`. A sibling of `addToRun` that takes a build callback is fine, since the pack is built under the lock after group 2; never copy the manifest code. Path segment `<role>` is the registered builder's role, never argv.
- G/W/T (`test/cli/cap026-context.test.ts`):
  - c4: on an open run, the pack file exists; the manifest lists id, bytes and omitted; exactly 1 new ledger entry with `run` = id, whose files are the pack and the manifest; front-matter `kit_version: null`; `run status <id> --json` exits 0;
  - c6: a status-only role with `--workflow setup` gives `PACK_UNDEFINED` with `[status]`; an unknown role gives `[]`;
  - c7: `--profile readonly --run` gives `PROFILE_DENIED`; a hand-edited `strategy.md` with `--run` gives `OUT_OF_BAND_PENDING` (errors `OWNER_EDIT`), no pack file, manifest byte-identical; without `--run`, exit 0, the pack printed, `OWNER_EDIT` in `warnings[]`, nothing written;
  - c9: `context portfolio-analyst --json` with no `--workflow` gives exactly 1 `FLAG_MISSING`, `field: workflow`.
- G/W/T (`test/cli/cap026-context-run.test.ts`): c13 and c14 (T2 cases through the CLI). c16: the injected reserve byte limit below the built manifest gives exactly 1 `VERSION_TOO_LARGE` with the byte message and the decision 7 hint, no `packs/` file, and the manifest, ledger and HEAD unchanged.

**T8 `show <record>`.** Planned after D-26-2: the file, change and G/W/T come with the re-score.

**T9 Existing-test edits: E-1 to E-3 (below).** One commit each.

**T10 Regression, single-file light runs only.** Run `test/core/run/*.test.ts`, `test/cli/run*.test.ts` (not `run-heap`), `test/cli/cap024-qe.test.ts`, `test/core/codes.test.ts`, `test/cli/contract-qe.test.ts`, `test/cli/book.test.ts`, `test/cli/out-of-band-*.test.ts`, `test/cli/stderr-lines.test.ts`, `test/core/model/escape*.test.ts` and `test/core/model/yaml*.test.ts`.

## E-lines (existing-test edits; the owner signs "CAP-026 E-1..E-3" by name before merge)
Lines are at 0d40c24b. Re-declare any that a merge moves.
- **E-1 `test/core/codes.test.ts`:**
  - after :137, `// context packs and the open-run check (CAP-026).` and `const CAP026 = ["RUN_NOT_OPEN", "PACK_REQUIRED_OVER_BUDGET"];`;
  - :171, the title ends "... the RUN_NOT_FOUND code and the 2 CAP-026 codes";
  - :181, `79` becomes `81`;
  - after :198, `...CAP026,`.
- **E-2 `test/cli/book.test.ts`:**
  - after :124, `context: ["--run", "0001-status"],` in `FORM_FLAGS`. Without it `context` runs as a read, so the readonly loop gets `PACK_UNDEFINED` and not `PROFILE_DENIED`.
  - after :192, `["context", true, [false, false]],`;
  - after :243, `"context",`.
- **E-3 `test/cli/out-of-band-write.test.ts`:** after :560, `context: ["--run", "0001-status"],` in `FORM_FLAGS`. Without it, the step 2a writers loop runs `context` as a read.
- **Read, no edit needed:**
  - `out-of-band-read.test.ts`: READS filters out `context`, whose function `mutates` is truthy;
  - `stderr-lines.test.ts`: no `refusalText` is added;
  - `contract-qe.test.ts`: reads `CODES` length;
  - `test/core/run/additions.test.ts` and `cap024-qe.test.ts`: valid entries, `field: id` kept;
  - `write-check.test.ts` and `cap024-qe-reserve.test.ts`: valid entries; the self-check runs before the decision 7 check and passes them.
- `show` may add E-lines (the `book.test.ts` table; `out-of-band-read.test.ts` READS if it is a read with a positional). Named at the re-score.
- Any other existing test that fails is a stop and a report, not an edit.

## Local runs (case A)
- **Suite-lock runs: 3 at the candidate.**
  1. `test/cli/run-heap.test.ts` alone (heavy, lock held). T3 adds a schema `safeParse` (which copies the object) and a string walk on the near-16 MiB manifests of criterion 20 under `--max-old-space-size=1536`. That is an NFR-15 and wall-time risk, seen before the gate.
  2. The gate form.
  3. `npm test -- --maxWorkers=1`.
- After a red run, at most one more gate pair (5 in all), then stop.
- **0 at the base:** main is code-identical to 633230d0 (batch 46 gate, note de47744d). The Orchestrator re-confirms the reuse at the cut.
- No new heavy file. Every vitest run is under `taskset -c 0`.

## Overlap with in-flight branches (diffs read against main)
- **CAP-060** (`git.ts`, `writer.ts`, `versions.ts`, `doctor.ts`) and **CAP-083** (`versions.ts`, `positions/commands.ts`): no shared file. S24-1 sits in `run/commands.ts`, not `writer.ts`.
- **CAP-086** (`writer.ts`, `git.ts`, `adopt*`, `scan.ts`, `docs/commands.md`): `docs/commands.md` only, textual. It adds no code, so E-1's count holds.
- **CAP-023** (`src/cli/commands.ts` computeText around :700-820, `docs/commands.md`, `vitest.config.ts`): separate hunks of `commands.ts` (CAP-026: :836 and :914 plus a new spec). Docs are textual. CAP-026 adds no heavy file.
- **CAP-128** (`master.ts`, `docs/commands.md`): docs, textual.
- **CAP-136** (new `test/core/book/layout-names.test.ts`): a semantic overlap. CAP-026 adds the core-created name `runs/<id>/packs/<role>.md`. Whichever merges second adds a sample (for example `runs/0001-status/packs/portfolio-analyst.md`) to that test's `LISTED` copy. If that is CAP-026, it is a fourth E-line.
- **CAP-112, CAP-133:** none.
- Downstream: CAP-025 (open-run check, S24-1; S24-2 stays CAP-025's), CAP-033, CAP-050, CAP-027 to CAP-029 (builder interface), CAP-030 (`mdInline`/`mdFence`).

## Split view
**No SPLIT_REQUIRED.** Size L, about 23 files, one PR. BA/PM weighed a split and did not take it (4b40eea0).

Now that the pack half waits on design, one split has real value. The run half:
- T1's `RUN_NOT_OPEN` (codes and docs);
- T2, the open-run check, tested at library level;
- T3, S24-1;
- T4, `--harness`;
- that is criteria 15, 17 and 18, plus library forms of 13 and 14.

It needs no design. It is about S, about 8 files, with E-1 halved. It would be dispatchable tonight and would unblock CAP-025 sooner, since CAP-025 needs only that half. S24-1 still binds the first of these to merge, so a run-half ticket merged first meets fc850568. The cost is one more ticket and a merge order (pack half after run half). BA/PM decides; the Orchestrator routes. Without the split, the whole ticket waits for D-26-2.

## Dropped (named, nobody asked)
- A `checkFlags` value check on `context --workflow` or `--run`: `PACK_UNDEFINED` and group 2 cover them.
- `refusalText` for `context`: it would need a `stderr-lines.test.ts` row.
- Reading kit role files or `pack_budget_bytes` in the engine.
- Real role builders.
- The `prices` selection in the engine.
- The open-run check inside `addToRun`, `finishRun` or abandon.
- A self-parse of the manifest text.
- A new error code for S24-1.
- `RUN_OPEN` and `run abandon`.
- A pack cache or index.
- `src/index.ts` exports.

## Floor (never cut)
- Every refusal leaves the book byte-identical: manifest, ledger, HEAD, no pack file (NFR-10).
- One `context --run` is exactly 1 ledger entry carrying the run id (NFR-03).
- The core never writes a manifest its reader refuses (S24-1).
- No argv text in any message (NFR-14).
- The pack path's role segment comes from the builder registry, never from argv.
- Outside text enters a pack only through `mdInline`/`mdFence`; only the engine writes markers and `## Omitted`.
- No pack over budget, and no required section dropped (NFR-07).
- Same book, same pack bytes (NFR-01).
