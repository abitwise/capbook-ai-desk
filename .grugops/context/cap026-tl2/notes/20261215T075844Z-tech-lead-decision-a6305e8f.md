---
id: 20261215T075844Z-tech-lead-decision-a6305e8f
kind: decision
by: tech-lead
at: 2026-12-15T07:58:44.057Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - CAP-030
  - CAP-145
  - CAP-136
  - CAP-027
  - CAP-034
  - ADR-0032
  - ADR-0008
  - ADR-0006
  - ADR-0007
  - ADR-0004
  - ADR-0026
  - ADR-0030
  - ADR-0035
  - FR-05
  - NFR-01
  - NFR-03
  - NFR-07
  - NFR-10
  - NFR-13
  - NFR-14
  - cap026-tl2
  - 54a834bc
  - 3d59074b
  - e0df3049
  - 576af9b5
supersedes: 
seal: sha256:21b469fca20aa1bd8ba054c717410e8e085d0c63fd2677684f4ad3094d21ae2e
---

# Tech Lead re-score and plan: CAP-026 Context pack engine (task cap026-tl2)

Built on the earlier plan 20261213T234254Z-tech-lead-decision-54a834bc (cap026-tl), which this note replaces as the dispatch plan. Inputs read: owner ruling 3d59074b (D-26-4b option K), Architect e0df3049 (ADR-0032 decision 4b, ADR-0006/0007/0008 amended in b4a83977), BA/PM 576af9b5 (criterion 4 cut, 21 changed, 23 added, DoR pass), ADR-0032 decisions 1 to 5, AGENTS.md gate text. Code read at local main 0206dfcb; grugops/planning has the same src/, test/, docs/, vitest.config.ts and package.json (`git diff --stat main HEAD -- ...` is empty). Nothing was run: only grep and read.

## Result: DISPATCHABLE. Senior, `grugops-software-engineer-senior`. Sum 11. No SPLIT_REQUIRED.
- F1 2, F2 1, F3 2, F4 2, F5 2, F6 2. Sum 11.
- Rules fired: 3 (plain sum), 6 (8 to 12 gives senior), 7 (F3 = 2, at least mid). Rule 1 did not fire: size L, about 25 files (27 if CAP-030 is not on main at the cut), one PR. CAP-030 is 28 files in one PR, so that size has a precedent. Rule 2 did not fire: F2 = 1.
- No split. `show` is the only part that could be cut away, and without it every `## Omitted` line would name a command that does not exist (criterion 2). The run half already left as CAP-145.

## Scores (rubric order, on the dev plan below)
- **F1 = 2.** About 25 files. 5 changed src files (`src/core/codes.ts`, `src/core/book/writer.ts`, `src/core/run/commands.ts`, `src/cli/commands.ts`, `src/cli/main.ts`), 4 new src files under `src/core/context/`, 2 docs, 9 new test and fixture files, and 5 existing tests (E-1 to E-5). If CAP-030 is not on main, add `src/core/model/escape.ts` and `test/core/model/md-escape.test.ts`.
- **F2 = 1.** Every file, change and Given/When/Then is named, and ADR-0032 decisions 1 to 5 settle every design question. Four engineer choices stay open, all inside the ADRs; the engineer records each one:
  - the exact builder and record-kind interface;
  - how a repeatable `--subject` reaches the spec;
  - the shape of the run-library sibling;
  - the text-mode lines of `show`.
- **F3 = 2.** Risk tags:
  - data writes: the pack file and manifest in one change set;
  - public interface: 2 new commands, 1 new code, `data.path`, and the CLI flag type;
  - security: NFR-14 (no argv text in messages); the path's role segment comes from the registry; markdown escaping; a `show` record never becomes a path;
  - data-loss rule: the writer's `IMMUTABLE` set gains packs;
  - test integrity: 5 E-lines.
- **F4 = 2.** The budget fill, the section-document builder and resolving a record by rebuilding it and checking its hash16 have no precedent. Known patterns are reused:
  - `policy set`'s `mutates` predicate;
  - `applyChangesOrUnchanged` with `NO_CHANGE` (`src/core/book/writer.ts:466`);
  - `readOpenRun` (`src/core/run/manifest.ts:192`, CAP-145);
  - `checkedWrite` (`src/core/run/commands.ts:98`);
  - `stringifyBook`;
  - the ref-refusal shape of `resolve-ref` and CAP-062;
  - fast-check.
- **F5 = 2.** Cross-layer: pure engine units, a writer unit, CLI tests through `run()` with injected builders and kinds, and a docs test. New fixtures: test builders and kinds, a golden pack, a property generator.
- **F6 = 2.** Shared contracts:
  - the writer's `IMMUTABLE` set, used by every write;
  - `CommandArgs.flags` and the `checkFlags`/`mutates` flag type (`src/cli/commands.ts:51`, `src/cli/main.ts:176` and `:297`), used by every command spec. `--subject` is the first multi-value flag; no option on main uses `multiple`.
  - `DEFAULT_COMMANDS`, imported by 36 test files;
  - the builder and kind interface that CAP-027 to CAP-029 build on;
  - the run-library change path shared with `startRun`, `finishRun` and `addToRun`.

## Dev tasks
Branch `grugops/ticket-to-pr-CAP-026` from local main, with the worktree outside the repo. **Preferred cut: after CAP-030 merges to main** (see T3). Use Node 26.13.0 or later. See each new test red at the base first, with single-file runs in a throwaway `git worktree add` at the base, never `git stash`. No `refusalText` for either command.

**T1 Code (`src/core/codes.ts`, `docs/commands.md`).**
- Add `PACK_REQUIRED_OVER_BUDGET` (usage, exit 2).
- Add a docs row in code-unit order: before `PACK_UNDEFINED`, command `context`, ADR-0008, ADR-0032.
- Widen the command column of `REF_MALFORMED`, `REF_NOT_FOUND` and `REF_KIND_UNKNOWN` to name `show` (ADR-0032 Consequences).
- Add a `context` section and a `show <record>` section: flags, read and write forms, `data` keys, text mode.
- Keep the `](privacy.md)` link within the first 20 lines (privacy.test.ts C1b), and add no raw escape-set member (escape-source.test.ts).
- G/W/T (criterion 15): `test/core/codes.test.ts` passes after E-1, and the two lists stay equal.

**T2 Packs immutable, and the privacy line (`src/core/book/writer.ts:107-112`, `docs/privacy.md`).**
- Add `/^runs\/[^/]+\/packs\/[^/]+$/,` to `IMMUTABLE` after the proposals line. Add no other writer change.
- Add `` - `runs/<run>/packs/`: every context pack a run stored. `` directly after the `runs/<run>/proposals/` line (`docs/privacy.md:20`).
- G/W/T (`test/core/book/cap026-immutable-packs.test.ts`, criterion 4(e) second half):
  - Given a stored `runs/0001-status/packs/r-0123456789abcdef.md`, when a change set writes other bytes there, then exactly 1 `FILE_IMMUTABLE` naming it and the book is unchanged. The same change set aimed at `runs/0001-status/proposals/<f>` gives the same result.
  - Identical bytes pass.
  - A delete (`null`) is refused, as for proposals.
- G/W/T (`test/docs/cap026-privacy-packs.test.ts`, criterion 23): the line is in the "Book history is permanent" list, directly after the proposals line. `test/docs/privacy.test.ts` passes unedited.

**T3 `mdInline`/`mdFence` (criterion 10).** CAP-030 (Ready for Dev, gated at ff4d977c) already adds both to `src/core/model/escape.ts`, with `test/core/model/md-escape.test.ts`, on `grugops/ticket-to-pr-CAP-030`.
- Preferred: cut after CAP-030 is on main. T3 is then no work, and criterion 10 is met by CAP-030's test, unedited.
- If dispatch must come first: create the same signatures, `mdInline(value: string): string` and `mdFence(text: string, info: string): string`, with the criterion 10 test. Merge order then decides who resolves the add/add conflict on both files. The Orchestrator decides at dispatch.

**T4 Builders and record kinds (`src/core/context/builders.ts`).**
- A builder declares:
  - its role;
  - the workflows it serves;
  - its budget in bytes;
  - its `prices` front-matter value;
  - its ordered sections. Each section has `id`, `layer`, heading, `required`, the heads each part needs (`policy`, `positions`) and a render function. Each non-required section also has its record kind and argument.
- A kind has:
  - a name, unique across builders;
  - an argument form check;
  - a resolver that rebuilds the section bytes at an as-of.
- `BUILDERS` and `KINDS` are empty on main. So `context <any role>` gives `PACK_UNDEFINED` with `[]`, and a well-formed record gives `REF_KIND_UNKNOWN`. Tests inject both.

**T5 The engine (`src/core/context/pack.ts`).**
- **Front matter.** Built with `stringifyBook`, keys in ADR-0008 order:
  - `subject` is a list sorted with `byCodeUnit`, exact repeats removed, `[]` with none (decision 5);
  - `kit_version` comes from `bookKitVersion()`;
  - `policy` and `positions` come from `readHeads`;
  - `prices` comes from the builder.
- **Fill.**
  - Front matter + 1024 + required sections over the budget gives `PACK_REQUIRED_OVER_BUDGET`, with `data` `{budget_bytes, required_bytes}` and no argv text (criterion 3).
  - Then the rest in builder order: a section that does not fit whole is skipped. Each skipped section gets the line ``- <id> (<bytes> bytes): `capdesk show '<kind>:<arg>@<hash16>' --as-of <as_of>` ``. With none skipped, the list is `Nothing was omitted.` (decision 2).
- **Guard (decision 3).** Each of these gives exactly 1 `INTERNAL_ERROR`, `the core built a context pack that breaks its own rules`, returned with nothing printed or written:
  - `## Omitted` text over 1024 bytes;
  - a repeated section id;
  - an id, kind or argument outside its form;
  - two builders that declare one kind.
- **Heads.** The ADR-0026 missing-head rules: a required section gives `POLICY_HEAD_NONE` before `POSITIONS_HEAD_NONE`; a non-required section gets the fixed lines, policy first.
- **Engine-only output.** Only the engine writes the markers and `## Omitted`. Outside text goes only through `mdInline`/`mdFence`. The id is `sha256:` of the bytes. No clock and no absolute path.
- G/W/T (`test/core/context/pack.test.ts`, test builders in `test/helpers/context-builders.ts`, golden `test/fixtures/context/test-role.golden.md`): criteria 1 (also under another TZ and locale in a child env), 2 (exact lines, fill order, `Nothing was omitted.`), 3, 8 (all four cases), 11, 12, 20 (library form), and 22 (the front-matter half: `b, a, b` gives `["a","b"]`, the same bytes as `a, b`, `subject: []`).
- G/W/T (`test/core/context/pack-property.test.ts`, criterion 5): generated section sizes up to several times the budget, pure and in memory. No pack is over budget and no required section is dropped. Bound `numRuns` so the file stays light; it is not on `HEAVY_TEST_FILES`.

**T6 The `--run` write (`src/core/run/commands.ts`).**
- Add one exported sibling of `addToRun`, for example `storePack(root, asOf, ctx, id, build, opts)`, on `applyChangesOrUnchanged`. Inside the callback, under the lock:
  1. `readOpenRun(root, id, "run")` (group 2);
  2. `build(manifest)` (group 5: `PACK_UNDEFINED`, heads, budget, guard);
  3. **4a:** the role's last `roles[]` entry holds the built id, so return `{ unchanged: NO_CHANGE }` (ADR-0026 gf-arch22 item 4, the same no-op as `policy set`). Exit 0 with the same `data`; criterion 21 tests pin `warnings: [NO_CHANGE]`.
  4. Otherwise append `{role, pack, pack_bytes, omitted}` and call `checkedWrite(m, opts.limits ?? MANIFEST_RESERVE)`.
  5. Add `runs/<id>/packs/<role>-<id.slice(7,23)>.md` to the change set unless an earlier `roles[]` entry of that role already holds the id (case (c)). Step 2a has already proved that ledgered file intact, so read the manifest, not the file.
- Keep `addToRun`'s and `changeRun`'s behaviour and signatures. A shared refactor is fine only if every `test/core/run/*` and `test/cli/run*` file passes unedited.
- The ledger `files` order comes from the writer (`byCodeUnit`): the manifest, then the pack.

**T7 The CLI (`src/core/context/command.ts`, `src/core/context/show.ts`, `src/cli/commands.ts`, `src/cli/main.ts`).**
- **`context`.** `contextCommand(builders, opts?)`:
  - `name: "context"`, `positionals {min:1,max:1}`, `requiredFlags: ["workflow"]`, options `workflow`, `subject` (`multiple: true`) and `run`;
  - `takesAsOf`, `opensBook`, `mutates: (f) => f.run !== undefined`;
  - `checkFlags`: a `--subject` value that is not well-formed gives `FLAG_VALUE_INVALID`, `field: subject`, fixed text (criterion 22).
  - **Read form.** Prints the pack; `data.path: null`.
  - **Write form.** T6. Text mode prints the path and one LF; `data` is `{pack, id, bytes, omitted, path}`.
- **`show`.** `showCommand(kinds)`:
  - `name: "show"`, `positionals {min:1,max:1}`, no options, `takesAsOf`, `opensBook`, `mutates: false`;
  - checks: `REF_MALFORMED` (form), `REF_KIND_UNKNOWN`, `REF_MALFORMED` (the kind's argument form), the resolver's read faults, then `REF_NOT_FOUND`. Each is 1 error with `field: record`, `data.record` and fixed text, and no path is opened from the argument (decision 1).
- **Registration.** Add both to `DEFAULT_COMMANDS` (`src/cli/commands.ts:983` list) after `runStatusCommand`, context first.
- **`main.ts`.** `--subject` is the first `multiple` option. The strict parse at `src/cli/main.ts:284-297` returns a `string[]` that today's `Record<string, string | boolean | undefined>` cast hides. Either widen the flag type (`:176`, `:297`, `CommandArgs.flags` at `src/cli/commands.ts:51`, `checkFlags`, `mutates`) or add a typed list accessor. Pick the one with fewer call-site edits and record why. The empty-value and step 1 checks must see each repeated value.
- G/W/T (`test/cli/cap026-context.test.ts`, through `run()` with injected builders):
  - criteria 6, 7, 9;
  - 3 and 20 through the CLI: exit 1 with no stack lines, with and without `--run`;
  - 22, the CLI half: a lone surrogate gives exactly 1 `FLAG_VALUE_INVALID`; at a non-book, no `NOT_A_BOOK`.
- G/W/T (`test/cli/cap026-context-run.test.ts`):
  - criterion 4 (a) to (e) in sequence on one run, asserting each ledger entry's `files` exactly, and text mode;
  - 13 (with a `node:fs` seam: 0 opens and 0 listings from a malformed id);
  - 14 (finished, abandoned, unknown role, invalid YAML);
  - 16 (an injected reserve limit);
  - 21 (with `data.path` and `warnings: [NO_CHANGE]`).
- G/W/T (`test/cli/cap026-show.test.ts`, criterion 19):
  - the skipped section's record gives the exact bytes, size and id, the book unchanged, the same under `readonly`;
  - a changed book gives `REF_NOT_FOUND`;
  - `x` gives `REF_MALFORMED`;
  - `zz:a@0123456789abcdef` gives `REF_KIND_UNKNOWN`;
  - a bad kind argument gives `REF_MALFORMED`, and the seam shows no path opened.

**T8 Existing-test edits E-1 to E-5 (below), one commit each.**

**T9 Regression: single-file light runs only, under `taskset -c 0`.**
- `test/core/book/writer.test.ts`, `test/core/book/cap060-write-order.test.ts`, `test/core/book/layout-names.test.ts` and `test/core/book/layout-names-qe.test.ts`, `test/docs/privacy.test.ts`, `test/cli/cap068-removal.test.ts`;
- `test/core/run/*.test.ts`, `test/cli/run.test.ts`, `test/cli/run-cap.test.ts`, `test/cli/run-faults.test.ts`, `test/cli/run-seams.test.ts`, `test/cli/cap145-*.test.ts`, `test/cli/cap024-qe*.test.ts`;
- `test/core/codes.test.ts`, `test/cli/contract-qe.test.ts`, `test/cli/book.test.ts`, `test/cli/out-of-band-read.test.ts` and `test/cli/out-of-band-write.test.ts`, `test/cli/stderr-lines.test.ts`, `test/cli/main.test.ts`, `test/core/model/escape*.test.ts`.
- Add any CLI test that parses flags, if `main.ts` typing changes reach it.
- Any other existing test that fails is a stop and a report, not an edit.

## E-lines (edits to existing tests; the owner signs "CAP-026 E-1..E-5" by name before merge)
Lines are at main 0206dfcb. Re-declare any line that a merge moves (CAP-030 touches `book.test.ts:189`, `out-of-band-read.test.ts:207,216` and `codes.test.ts:438`, all in other hunks).
- **E-1 `test/core/codes.test.ts`** (criterion 15; without it the count pin and the set equality fail):
  - after :139, `// context packs (CAP-026): PACK_REQUIRED_OVER_BUDGET (ADR-0008, ADR-0032 decision 3).` and `const CAP026 = ["PACK_REQUIRED_OVER_BUDGET"];`;
  - :173, the title gains "and the PACK_REQUIRED_OVER_BUDGET code";
  - :183, `80` becomes `81`;
  - after :201, `...CAP026,`.
- **E-2 `test/cli/book.test.ts`:**
  - after :124, `context: ["--run", "0001-status"],` in `FORM_FLAGS`. Without it, the criterion 5 readonly loop runs `context` as a read and gets `PACK_UNDEFINED`, not `PROFILE_DENIED`.
  - after :192, `["context", true, [false, false]],` and `["show", true, false],`;
  - after :243, `"context",`.
- **E-3 `test/cli/out-of-band-write.test.ts`:** after :560, `context: ["--run", "0001-status"],` in `FORM_FLAGS`. Without it, the step 2a writers loop (:564) runs `context` as a read and gets `PACK_UNDEFINED`, not `OWNER_EDIT`.
- **E-4 `test/cli/out-of-band-read.test.ts`:** `show` is a read with 1 positional, so it joins `READS` (:49). The helper `read()` (:58-60) sends no positional, so `show` would fail `ARGUMENT_MISSING` at usage stage 3, with no scan warning.
  - :58 `read(root, name = "test read", positionals = 0)`;
  - :60 argv `[...name.split(" "), ...Array<string>(positionals).fill("x"), "--book", root, "--json"]`;
  - :196 and :211 pass `spec.positionals.min`.
  - With `x`, `show` refuses `REF_MALFORMED` after the scan, so the scan warning stays first. If CAP-030 is not merged and the loop's measured time nears its 15 000 ms bound (:207), raise that bound in this same E-line and record the measurement.
- **E-5 `test/core/book/layout-names.test.ts`:** after :55, add `"runs/0001-status/packs/portfolio-analyst-0123456789abcdef.md", // src/core/context/<file>:<line>` to `LISTED`.
  - Nothing fails without it. CAP-136's rule is that a name `src` builds inline is listed with its src line, and the QE observer (`layout-names-qe.test.ts`) cannot reach a pack name while no builder is registered. So this is the only NFR-13 check of the new name.
  - The owner may decline it. Then the gap is recorded in the PR.
- **Checked, no edit needed:**
  - **The writer `IMMUTABLE` change.**
    - `test/docs/privacy.test.ts` C3 parses the new line to the prefix `runs`, which `docs/privacy.md:20` already names.
    - `writer.test.ts`, `positions/store.test.ts` and `cap060-write-order.test.ts` use `positions/` and `policy/` paths.
    - No test writes under `runs/*/packs/`: `packs` appears in `test/` only in `package-files.test.ts`, unrelated.
  - **Criterion 23.** It adds a list line, not a heading, so C1a holds. `cap068-removal.test.ts` reads `test/helpers/privacy.ts`, not the doc.
  - **Criteria 4 and 21.** `data.path` and the new path are only in new code.
  - **Other registry readers.**
    - `stderr-lines.test.ts:156` skips specs with no `refusalText`.
    - `contract-qe.test.ts:201` reads `CODES` length.
    - `escape-source.test.ts` passes if no new src file holds a range bound.
    - `layout-names-qe.test.ts` passes, since no real builder writes a pack.
  - **The run library.** `run-heap.test.ts` runs `addToRun` from dist, and T6 leaves it unchanged.
- **Result.** Criteria 4, 21 and 23 and the `IMMUTABLE` change break no existing test. E-1 to E-4 come from the new code and the new commands; E-5 is the CAP-136 convention.

## Gate tier and local runs
- **Gate: T2.** `scripts/gate-tier.mjs` is not on main (`ls scripts/`: check-licences, check-test-totals, survey-timeouts). AGENTS.md:98 says "On a tree without scripts/gate-tier.mjs, every gate is a T2."
- CAP-026 adds no file that reads `GITHUB_ACTIONS`, so the gate5 CI-mode check (note 3d59074b item 3) has the same file set.
- **Suite-lock runs at the candidate: 1.** `test/cli/run-heap.test.ts` alone, after `npm run build`, because T6 edits `src/core/run/commands.ts`.
- Then the T2 gate, owned by the Orchestrator.
- 0 runs at the base: the Orchestrator confirms the reuse of the batch 48 T2 record at the cut.
- No new heavy file, and no `npm test` beside the gate (CAP-149).

## Overlap with in-flight branches (`git diff main...<branch>`)
- **CAP-030** (ff4d977c, Ready for Dev). It touches `escape.ts`, `src/cli/commands.ts` (`renderCommands` and the registry), `docs/commands.md`, `book.test.ts`, `out-of-band-read.test.ts`, `codes.test.ts` and `vitest.config.ts`.
  - Its `mdInline`/`mdFence` are T3: the preferred order is CAP-030 first.
  - The other hunks are separate, so the conflicts are textual at most.
- **CAP-158:** `out-of-band-write.test.ts:368` only.
- **CAP-091 and batch 49:** `docs/commands.md`, textual.
- **CAP-154:** `vitest.config.ts` only. CAP-026 does not touch it.

## Dropped (named, nobody asked)
- `refusalText` for `context` or `show`;
- a `path` key in `roles[]`;
- reading the pack file to decide case (c);
- a new warning code for 4a;
- real builders or kinds;
- kit `pack_budget_bytes` reads;
- the `prices` selection;
- `show --run` or any `show` write;
- a pack cache or index;
- `src/index.ts` exports;
- changing `addToRun`'s or `changeRun`'s callers;
- multi-value support for any other flag;
- the kit text on where the full pack id comes from (CAP-027/CAP-034).

## Floor (never cut)
- Every refusal leaves the book byte-identical: manifest, ledger, HEAD, no pack file (NFR-10).
- A storing `context --run` makes exactly 1 ledger entry carrying the run id. The no-op makes 0 (NFR-03).
- A stored pack is never overwritten or deleted (`IMMUTABLE`).
- The path's role comes from the registry, and its id16 from the bytes.
- No argv text in any message (NFR-14).
- Outside text enters a pack only through `mdInline`/`mdFence`. Only the engine writes markers and `## Omitted`.
- No pack over budget, and no required section dropped (NFR-07).
- The same book gives the same bytes (NFR-01).
- `show` writes nothing and opens no path built from its argument.
