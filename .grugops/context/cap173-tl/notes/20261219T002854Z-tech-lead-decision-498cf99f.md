---
id: 20261219T002854Z-tech-lead-decision-498cf99f
kind: decision
by: tech-lead
at: 2026-12-19T00:28:54.423Z
verified_by: 
confidence: medium
refs:
  - CAP-173
  - CAP-028
  - CAP-046
  - CAP-041
  - CAP-027
  - ADR-0008
  - ADR-0026
  - ADR-0032
  - FR-05
  - NFR-01
  - NFR-07
  - NFR-14
  - NFR-15
  - 797f8cc1
  - 3f34ebd0
  - 7d9f059c
  - e85d92a5
  - 33e40f32
supersedes: 
seal: sha256:1dbae7c5ad4792bd1aab014c017951b6f7948952a988b7c1e77e761c1e9005d0
---

CAP-173 Tech Lead plan (task cap173-tl, 2026-12-19). Read at local `main` 83d6b336, CAP-041 at 182aa503 and CAP-046 at 6b2f7e4c. Inputs: the ticket, 3f34ebd0 section 1, 7d9f059c with e85d92a5, 33e40f32 choice 1, ADR-0008, 0026, 0032. No test was run. Scratch checks: the Omitted list's size, the calibration closures, and the body sizes in CAP-046's golden files.

## Go

**Senior. One PR, no split. Size M confirmed, at its upper end. Merges after CAP-028.** No criterion and no ADR changes.

**Beside CAP-028: partly.**

| Tasks | Need | Start |
|---|---|---|
| T1 kit lines | nothing unmerged | now |
| T2 report lookup, T3 text bodies | CAP-046 | when CAP-046 is on `main` |
| T4 to T7 builder, docs, heavy case | CAP-028's `PackReads`, `charterSection`, `bookSection`, `reportSection`, `refuseSubjects`, `kit-copy.ts`, `texts.ts`, `packBuilders` | on CAP-028's branch once those are committed, or after its merge |

- **Recommended:** start T1 to T3 early on this ticket's branch, then stack T4 to T7 on CAP-028. The cost is one rebase, plus rework in T4 and T5 if CAP-028's review changes a name in the last row.
- **Not recommended: all of it beside CAP-028.** That builds about seven of its source files twice, with the same tests and E-line, and one copy is thrown away.

**Owner:** sign the kit edit (E-173-1) before the merge, as the ticket says. Nothing holds up the start.

## Level: sum 8, senior (rules 6 and 7)

| Factor | Score | Fact |
|---|---|---|
| F1 files | 2 | 8 in `src/` and `docs/`, 5 in `kit/`, about 12 in `test/` |
| F2 spec | 0 | Files, texts and cases are named here |
| F3 risk | 2 | Personal data, untrusted text (NFR-14), test integrity (pins and a golden edited) |
| F4 novelty | 1 | CAP-028's builders are the pattern; the computed sections are new |
| F5 tests | 2 | Core, CLI, kit and heavy layers, new golden files |
| F6 blast | 1 | `PackReads` grows and `findStatusBase` is refactored with its signature kept |

Adapter: `grugops-software-engineer-senior`.

## Three traps

1. **The Omitted list does not fit with CAP-028's naming.** A kind `portfolio-analyst-<section>`, repeated at the start of its argument, gives 1200 bytes for the 8 sections below (9-digit sizes); the limit is 1024, and over it every such pack is `INTERNAL_ERROR`. With `pa-<section>` it is 960. **So the kinds here are `pa-<section>`, and each argument starts with `pa-<section>/`.** This replaces the name in Readiness item 4; its two rules (unique kinds, argument starts with its kind) still hold.
2. **With no weight-based figure, `breaches` is an empty list.** Printing "Breaches: none" would be false, so T3 prints "not checked".
3. **A path from a run manifest is free text.** `readBookFile` throws on a path with `..`, which would end as an internal error. T2 checks the form first.

## Sections, in pack order

| id | Layer | Heading | Kind, then the argument after the prefix |
|---|---|---|---|
| `charter` | standing | Desk charter | required |
| `computed-state` | task | Computed state | required, needs both heads |
| `strategy-digest` | standing | Strategy digest | `pa-digest`, file name or `none` |
| `owner-profile` | standing | Owner profile | `pa-profile`, file name or `none` |
| `breaches` | situation | Breaches | `pa-breaches`, `current` |
| `open-unknowns` | situation | Open unknowns | `pa-unknowns`, `current` |
| `changes` | situation | Changes | `pa-changes`, `current` |
| `figures` | situation | Drift, caps and concentration | `pa-figures`, `current` |
| `holdings` | situation | Weights, coverage and prices | `pa-holdings`, `current` |
| `previous-report` | memory | Previous report | `pa-report`, run id or `none` |

- **Computed state** is small and bounded: portfolio value and currency, valued holdings, number of breaches (or `not checked`), exposure gaps per dimension, stale closes, rates and accounts, unvalued holdings, open unknowns, one line per `compute` warning, then the `cash-buckets` body. Each line is `- <Label>: <value>`.
- **The full tables are not required.** The ticket puts them in the situation layer, and a large book would otherwise be refused at every status. Two sections, so a book with many instruments loses `holdings` and keeps `figures`.
- **`changes`** is `renderChanges(root, undefined)`, so the pack and the report's `changes` block show the same difference.
- **Previous report:** lines `Run: <id>` and `As of: <date>` (the run's as-of, from the manifest), an empty line, then the file through `mdFence`. With none: `No earlier report.`
- **Front matter `prices`:** `inputs.prices` of the same `compute` read.
- **Expected size on the example book:** about 10 KB plus the digest and profile, against 32768. An estimate from the golden files; record the real one.

## Dev tasks

**T1 the kit, 5 files under `kit/roles/`.** Line numbers are those on `main`. `core_commands` gains `"show"` in sorted place in four files.

| File | Lines | Change |
|---|---|---|
| `portfolio-analyst.md` | 29, 46 | pack step; template |
| `compliance-checker.md` | 37 to 39, 72; new after 10 | pack step and both calls; template; `show` |
| `strategist.md` | 29, 31; new after 11 | pack step; the draft step; `show` |
| `bookkeeper.md` | 30; new after 12 | pack step, without `--json`; `show` |
| `desk-lead.md` | 48, 52, 59; new after 20 | `run start`; pack step, without `--json`; dispatch; `show` |

- Every `capdesk context` call gains `--as-of '<as-of>'`. The first three files' calls also gain `--json`.
- **Where the date comes from:** `run start` in text mode does not print it, and neither does `run status`. So `desk-lead.md:48` becomes `capdesk run start --workflow <w> --dispatch <spawn|role-load> --json`, with: "Keep the result's top-level `as_of`: it is the run's as-of date." Line 59 gains: "Give each role the run id and the run's as-of date."
- **Pack step, the three `--json` files:** "Use the run id and the as-of date the Desk Lead gave you. Read `data.pack`, and keep `data.id`: it is the `context_pack` of what you submit."
- **All five:** "If a section you need is listed under `## Omitted`, run the `capdesk show` call listed there as it stands, `--as-of` included."
- **Both templates:** `context_pack: "<data.id of your pack>"`.
- **`strategist.md:31`:** "Give the strategy, digest and profile drafts a front matter with `kind`, `run`, `role`, `as_of` (the run's as-of date) and `context_pack` (the `data.id` of step 1)."

**What moves with the kit.** One golden file, `test/golden/adapters/claude-code.golden.txt`: 12 lines change and 4 are added, only in its five role-file copies. No pinned hash moves: `install.json` hashes are computed when the adapter is generated. `role-files.test.ts` and `role-files-qe.test.ts` need no edit: they pin workflows, budgets, jobs and form, not these lines (this settles the ticket's UNKNOWN, by reading).

**T2 `src/core/run/manifest.ts`, `src/core/run/status-report.ts` (new).** Move the walk of `findStatusBase` into one exported helper that takes a pick function; `findStatusBase` keeps its signature and results. `previousReport(root, run?)` gives `{run, asOf, text}`, none, or one error:
- Without `run`: the rule of 3f34ebd0. With `run`: that run only; not finished, no manifest or no status pack is none, so `show` gives `REF_NOT_FOUND`.
- The path must be `reports/status-pack/<YYYY-MM-DD>-<4 to 32 digits>.md`. Otherwise one `FILE_MODIFIED` on the manifest: `the run manifest names a status pack at a path the core does not write`.
- The file: the faults of 3f34ebd0, plus not UTF-8 as `FILE_MODIFIED`. Never an older report instead.

**T3 `src/core/render/blocks.ts`.** One new export, `packBodies(data, warnings)`, returns the strings `state`, `breaches`, `figures`, `holdings`. `figures` joins the bodies of `drift`, `caps` and `concentration`, and `holdings` those of `weights`, `coverage` and `stale`, each after a label line such as `Drift:`. With `weights` null, `breaches` is `Breaches: not checked, no weight-based figure is computed.` The block bodies do not change.

**T4 `src/core/context/roles/shared.ts`, `src/core/packs/registry.ts`.** `PackReads` gains `figures(asOf)` (the T3 strings and the prices id), `changes()` and `lastReport(run?)`. **`figures` runs `computeRead` once per command and keeps only strings**, so no figures are in memory while `changes` parses two versions (NFR-15).

**T5 `src/core/context/roles/portfolio-analyst.ts` (new).** `sections()` checks in this order: `refuseSubjects`, the budget, the charter, the digest, the profile, the previous report. The engine then checks the heads, so criterion 3 needs no code here. Register it in `packBuilders`.

**T6 docs.** `docs/commands.md`: the role, its sections and faults in `context`, the 8 kinds in `show`. `docs/privacy.md`: "It can hold positions, cash amounts, account ids, computed figures, policy, strategy, strategy digest, profile, open unknowns and report text."

**T7 the heavy case,** below.

**One request to CAP-028, before it is dispatched:** `bookSection` and `reportSection` take the kind prefix as a parameter (`desk-lead`, `strategist`, `pa`) instead of building it from the role. If it is built otherwise, this ticket makes that change.

## Personal data (criterion 10)

| Stored | Where | Account ids in full? |
|---|---|---|
| Account ids, quantities, cost basis, cash amounts | `holdings`, `changes` | Yes: the analyst matches these rows with the rendered blocks, which show them in full |
| Portfolio value, weights, breaches, targets and limits | `computed-state`, `breaches`, `figures`, `holdings` | None held |
| Digest and profile text | their sections | Not needed; only if the owner wrote one there |
| Open unknowns | `open-unknowns` | Not needed; a `subject` is free text |
| The previous report | `previous-report` | Yes: it is a whole file with those blocks in it |

## Tests (Given/When/Then)

- **`test/kit/context-lines.test.ts`:** criterion 11 as written; given the three `--json` files, then each `capdesk context` span holds `--json`.
- **`test/core/run/status-report.test.ts`:** the eight cases of 3f34ebd0. Also: two status packs in one run give the last; a path `../x` is the one `FILE_MODIFIED` and nothing outside the book is opened; with `run`, an older report is still found after a newer run finishes.
- **`test/core/render/pack-bodies.test.ts`:** value 0 gives "not checked" and the warning line; the state body stays under 2048 bytes on a book with 1000 sleeves and breaches.
- **`test/cli/packs-portfolio-analyst.test.ts`:** criteria 1 to 4, 6 and 9, plus:
  - two golden packs: the first status on the example book; a later one with a changed head and a previous report;
  - one `assertDeterministic` (NFR-01);
  - one head missing gives only its own code;
  - 400 instruments: `holdings` is omitted, `figures` is in the pack, and the pack is within budget;
  - a budget that fits only the required sections lists all 8 others within 1024 bytes;
  - criterion 4 also with the pipe and LF in an account id and a sector name, because the pack does not show instrument names.
- **`test/cli/packs-portfolio-analyst-hostile.test.ts`:** criterion 5, each value and the three in Test notes, one field at a time, on the stored file. Fields: account id; sleeve id; sector, country and currency exposure names; `subject`, `field`, `reason` and `raised_in` of an unknown; digest; profile; previous report; charter (injected kit). Instrument `name` and the import `source` are not shown: one case each, the sections stay the same. **No case:** instrument ids, currencies, decimals, dates and hash ids have a fixed form.
- **`test/cli/packs-portfolio-analyst-show.test.ts`:** criterion 7 for each of the 8 kinds with every valid argument of all other kinds, CAP-028's included; `show` gives each section's pack bytes; the `pa-report` record still resolves after a newer run finishes.

## Heavy (criterion 8): a new case in `test/cli/render-heap.test.ts`

Not a new file, for the reason in 7d9f059c. On case (a)'s book as CAP-028 leaves it, add: a second full-size position version as the base (case (e)'s builder), and a finished `status` run at 16777216 bytes that names that version and a 1048576-byte status pack of U+0001. The open run stays near its reserve.
- 10 children: `context`, `context --run`, and `show` for each kind. Use text mode: the child's `--json` summary reads `data.refs`, which these commands do not have.
- **Main risk: `context --run`.** It holds the open run's manifest while `compute` and `changes` read. Run it first. An abort goes to the Architect as an NFR-15 finding.

## E-lines, for QE/E2E

- **E-173-1** `test/golden/adapters/claude-code.golden.txt`: the 16 lines of T1. The owner signs it.
- **E-173-2** `test/cli/cap026-context.test.ts`, "the shipped registry has no builder yet": ask for `bookkeeper`, title "a role with no shipped builder". CAP-029 changes it next.
- **E-173-3** `test/docs/cap166-privacy.test.ts`: the pinned paragraph, after E-028-1.
- **E-173-4** `test/cli/render-heap.test.ts`: the new case and the header. No existing assert or timeout changes.

Any other failing test is a new E-line: stop and report.

## T1 estimate

**About 2450 to 3250 s on one core, `UNKNOWN - verify`, over the 1200 s target.** It is CAP-028's 2100 to 2600 s, 60 to 120 s of light tests, and 300 to 550 s for 10 heavy children (CAP-046's run of that file took 458 s). CAP-031's share is not in it. No file this plan edits is in a calibration file's closure at 6b2f7e4c, so all five stay out. Replay the selector on the final diff.

## Choices to confirm at review

1. **A finished run that stored no status pack is passed over** (inferred in 3f34ebd0). **If wrong:** only the stop condition in T2 and one test change.
2. **The required computed state is the bounded summary.** **If wrong:** `figures` and `holdings` become required, and a book whose tables do not fit gets `PACK_REQUIRED_OVER_BUDGET` at every status.
3. **`changes` comes before the full tables.** **If wrong:** the order in T5 and the goldens change.

OQ-0030 stays with the owner and does not hold this up: either answer works with this plan.

## Dropped

Instrument names in the tables; a figure beside each breach; a subject form; account-id masking; `run status` printing the as-of; a new heavy file; any engine change.

## Floor

Book text only through `mdInline`, `mdFence` or the block bodies; no path from an argument or a manifest before its form passes; a hash check on every stored report, with no fallback; no subject value in a message; nothing written on a refusal; synthetic data only.

## Next

- **Orchestrator:** copy level, sum and this note's id into the ticket, and change Readiness item 4 to the `pa-<section>` names. Pass the `bookSection` request to the CAP-028 engineer. Dispatch `grugops-software-engineer-senior` for T1 to T3 once CAP-046 is on `main`.
- **Owner:** sign E-173-1 when the diff exists.
