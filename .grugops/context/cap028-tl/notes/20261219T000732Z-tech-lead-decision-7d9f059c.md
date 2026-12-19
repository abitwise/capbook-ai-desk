---
id: 20261219T000732Z-tech-lead-decision-7d9f059c
kind: decision
by: tech-lead
at: 2026-12-19T00:07:32.540Z
verified_by: 
confidence: medium
refs:
  - CAP-028
  - CAP-173
  - CAP-041
  - CAP-046
  - ADR-0032
  - ADR-0008
  - ADR-0026
  - FR-05
  - NFR-01
  - NFR-07
  - NFR-14
  - NFR-15
  - 242f9f68
  - 6b6c2aa7
  - 50d4e73f
supersedes: 20261219T000719Z-tech-lead-decision-e615549b
seal: sha256:06e8e7bd7f4123de2f64455f26aa3e3e47f745a11dbc275928716862ac9e7626
---

Replaces e615549b, which gave the wrong sum (9) and scored F6 as 0. Nothing else changed.

CAP-028 Tech Lead plan (task cap028-tl, 2026-12-19). Read at local `main` 83d6b336, CAP-041 at 182aa503 and CAP-046 at 6b2f7e4c. Inputs: the ticket, notes 50d4e73f and 6b6c2aa7, ADR-0006, 0008, 0026, 0028, 0030, 0032, 0036. No test was run. Scratch checks: the T1 selector's closures and the section sizes below.

## Go

**Senior. One PR, no split. Size M confirmed, at its upper end.** Start when CAP-041 and CAP-046 are both on local `main`: the plan calls code from each. CAP-172 merges before this ticket does.

- **Owner:** nothing is needed, and no criterion changes.
- **Architect:** confirm choices 1 and 2 (below) before the merge. The build does not wait.

## Level: sum 8, senior (rules 6 and 7)

8 is the lowest senior sum. F6 decides it: at 0 the ticket would be mid.

| Factor | Score | Fact |
|---|---|---|
| F1 files | 2 | 11 in `src/` and `docs/`, 12 in `test/` |
| F2 spec | 0 | Files, texts and cases are named; the lookup is designed in 6b6c2aa7 |
| F3 risk | 2 | Personal data, untrusted text (NFR-14), test integrity (a pin is edited) |
| F4 novelty | 1 | Known patterns (`render/command.ts`, the CAP-026 test builders); no real builder exists yet |
| F5 tests | 2 | Core, CLI and heavy layers, new golden files |
| F6 blast | 1 | An exported signature changes (`BUILDERS`, one importer today), and `PackReads` and the section makers are the shared base for CAP-173, CAP-027 and CAP-029. The engine and `PackBuilder` do not change |

## Two traps in the engine as built

1. **Two builders cannot share a record kind.** `kindsOf` refuses a repeated name with `INTERNAL_ERROR`, for every role at once (ADR-0032 decision 3). Desk Lead and Strategist both have a profile section, and CAP-173 has one too. So kinds are named per role: `<role>-<section>`, at most 32 characters.
2. **Criterion 9 wants a valid argument of another kind refused.** Two kinds that both take `2026-11-27-0001` or `none` would fail it. So every argument starts with its own kind's name: `desk-lead-profile:desk-lead-profile/2026-11-27-0001@<hash16>`. This adds a prefix to the argument form in 6b6c2aa7.

## Sections, in pack order

Text from the kit or the code is **required**: it is small and bounded. Text from the book is **not required**, so a long strategy is listed under `## Omitted` and never blocks setup. No required section needs a head, so neither builder is refused on a missing head.

| Role | id | Layer | Heading | Kind, then the argument after the prefix |
|---|---|---|---|---|
| both | `charter` | standing | Desk charter | required |
| desk-lead | `workflow-index` | task | Workflow index | required |
| desk-lead | `strategy-digest` | standing | Strategy digest | `desk-lead-digest`, file name or `none` |
| desk-lead | `owner-profile` | standing | Owner profile | `desk-lead-profile`, file name or `none` |
| desk-lead | `inbox` | situation | Inbox | `desk-lead-inbox`, `current` |
| desk-lead | `open-unknowns`, only over 10 unknowns | situation | Open unknowns | `desk-lead-unknowns`, `current` |
| strategist | `preset` | task | Preset passive-core | required |
| strategist | `strategy` | standing | Strategy text | `strategist-strategy`, `current` |
| strategist | `policy` | standing | Policy | `strategist-policy`, `current` |
| strategist | `owner-profile` | standing | Owner profile | `strategist-profile`, file name or `none` |

- **Inbox:** part 1 is `Open unknowns: <n>` and an empty line. Part 2, with `heads: ["policy", "positions"]`, is `Unvalued holdings: <n>`; the engine writes the fixed lines of criteria 4 and 5 in its place. Part 3 is an empty line and the `unknownsBody` table, for 1 to 10 unknowns. Over 10, it is the line `The open unknowns are listed in the section Open unknowns.`
- **Why 10:** a row is about 122 bytes, and a fund with no sleeve or exposures adds 4 unknowns. In one section, a book with ten such funds would lose both counts with the list.
- **Fences:** `mdFence` with `md` for the charter, strategy, digest, profile and preset strategy; `yaml` for the policy and preset policy. The preset's two files follow the lines `File strategy.md:` and `File policy.yaml:`. Digest and profile are fenced whole, front matter included.
- **Fixed lines:** `Not available: no strategy text yet.` and the four lines for digest and profile in 6b6c2aa7.
- **Front matter `prices`:** Desk Lead with both heads: `inputs.prices` of the same `compute` read. Otherwise `null`. Strategist: always `null`.
- **The workflow index** is a table in the code, the same for all three workflows (design section 8, ADR-0021):

| Workflow | Use it when | Roles, in order | Owner gate |
|---|---|---|---|
| setup | the book is not set up, or its setup was interrupted | Strategist, Bookkeeper, Compliance Checker | approves the instruments, strategy, digest, profile and policy, then the positions |
| status | the owner asks where the portfolio stands | Portfolio Analyst, Compliance Checker | none |
| update | a new export, or a trade to record | Bookkeeper, Compliance Checker | approves the new positions and resolves unknown rows |

**Sizes measured:** charter section 4817 bytes, preset 2226. The full Omitted list is 542 bytes for the Desk Lead and 407 for the Strategist, against 1024. The Desk Lead has roughly 5.2 KB left for digest, profile and inbox, and ADR-0028 plans digest plus profile at 5 to 6 KB. **So a real Desk Lead pack may omit its profile or inbox.** Record the golden sizes. The remedy is a budget move (ADR-0008), not this ticket's.

## Dev tasks

**T1 `src/core/book/texts.ts` (new).** `bookTexts(root)` gives two lookups and calls `outOfBandScan(root)` once, on first use.
- `report(kind: "strategy-digest" | "profile", name?)`: the Architect's rule. Walk the chain's entries from the end for a `write` of `reports/<kind>/<YYYY-MM-DD>-<4 to 32 digits>.md`. With `name`, the newest write of that path. Result: found (name, text), none, or chain broken.
- Compare the file's SHA-256 with the ledger's. Different, not regular or not UTF-8: one `FILE_MODIFIED`. Gone: one `FILE_MISSING`. `file` is the path, the hint is `modifiedHint(path)` or `HINT_MISSING`. Never fall back to an older file.
- `strategy()`: `strategy.md` as it is on disk, read with `INPUT_FILE_MAX_BYTES`. A pending owner edit is shown; the CLI already warns. Too large, not regular or not UTF-8: `FILE_MODIFIED` with the texts `adopt.ts` uses. Gone but in the ledger: `FILE_MISSING`. Never stored: none.
- Keep only these paths and hashes, never the entries (NFR-15). Use the shared scan and not `checkChain(bytes, null)`, which misses a ledger cut short against git HEAD.

**T2 `src/core/adapters/kit.ts`, `command.ts`.** New export `roleBudget(kit, role)`: `pack_budget_bytes` from the validated role file, or the `KitRefusal`. `readRoles` keeps its exact result, which a test pins. Export `kitInvalid`.

**T3 `src/core/context/roles/shared.ts` (new).** This folder may import only `context`, `model`, `codes` and `result`, types included.
- `PackReads`, the lookups a builder gets: `kit(path)`, `budget(role)`, `report(kind, name?)`, `strategy()`, `policy(id)`, `unknowns()` giving `{count, table}`, `unvalued(asOf)` giving `{count, prices}`. Each returns `Built<...>`.
- `charterSection(reads)`.
- `bookSection({role, name, id, layer, heading, form, build})`: returns the record kind and the listed section from one `build(arg)`, so `show` and the pack cannot differ. `reportSection(reads, role, kind)` uses it.
- `refuseSubjects(input)`: exactly one `FLAG_NOT_APPLICABLE` (existing code, exit 2), `field: subject`, `this role's pack takes no --subject`, hint `run the command again without --subject`. **This is the code CAP-027, CAP-029 and CAP-173 reuse.**

**T4 `src/core/context/roles/desk-lead.ts` and `strategist.ts` (new).** `sections()` checks in this order: subjects, the budget, the kit text, the reports. `budgetBytes` is a getter over `reads.budget(role)`, 0 on a fault; `sections()` has already returned that fault, and the engine reads the budget after it.

**T5 `src/core/packs/registry.ts`, `src/cli/commands.ts`, `src/core/render/command.ts`.**
- `BUILDERS` becomes `packBuilders(kit: () => KitRead): readonly BookBuilder[]`. The CLI passes `() => readKit(KIT_DIR)` and gives one list to `contextCommand` and `showCommand`. Read the kit at most once per command.
- `policy(id)`: `readVersion`, then `readStoredPolicy` as the check, then the stored text.
- `unvalued(asOf)`: export CAP-046's `unvaluedRead` and call it. Remember only the count and the prices id.
- A kit fault is the existing `KIT_INVALID`, exit 1.

**T6 docs.** `docs/commands.md`: in `context`, the two roles, their sections, the subject refusal and `KIT_INVALID`; in `show`, the seven kinds; both "registered yet" sentences go; the command column of `FLAG_NOT_APPLICABLE`, `KIT_INVALID`, `FILE_MISSING` and `FILE_MODIFIED`. `docs/privacy.md`, packs paragraph: "It can hold positions, account ids, policy, strategy, strategy digest, profile, open unknowns and report text."

## Personal data (criterion 12)

| Pack | Stores | Account ids |
|---|---|---|
| Desk Lead | digest and profile text; open unknowns (instrument ids, field, reason); two counts | Not needed. No field holds one. Owner text can, if the owner wrote it there |
| Strategist | strategy, profile and policy text | The same |

## Tests (Given/When/Then)

**`test/core/book/texts.test.ts`:** 6b6c2aa7's cases: a newer entry with an older as-of wins; a digest from an abandoned run counts; a changed byte is one `FILE_MODIFIED`; a missing newest file with an older one present is one `FILE_MISSING`; none stored. Also: a ledger cut short against git HEAD is "broken"; an older file is found by name; each `strategy()` outcome. **A digest whose run later got a Compliance `FAIL` is still current** (choice 1; `store` and `verdictOn` in `test/helpers/cap025.ts`).

**`test/core/context/roles.test.ts`:** given the shipped builders, then `kindsOf` is not null and each budget equals the kit file's; given each builder with a budget that fits only its required sections, then every other section is listed and the list is at most 1024 bytes; 0, 1, 10 and 11 unknowns; a kit with no charter or a bad role file is `KIT_INVALID`.

**`test/cli/packs-desk-lead.test.ts`, `packs-strategist.test.ts`:** criteria 1 to 6, 8 and 11 as written, plus:
- 1: `setup` and `update` give the `status` pack except for the front matter `workflow`.
- 2: the extra book with one `FIGURE_OUT_OF_RANGE` row counts 2.
- 11: every workflow, with and without `--run`, a path-like and a hostile value; the book is unchanged.
- A damaged prices file refuses the Desk Lead pack with `compute`'s error. A broken ledger without `--run` exits 0 with the fixed lines.
- Golden files in `test/fixtures/context/`: Desk Lead on the example book and on a fresh book, Strategist on both. One `assertDeterministic` per role (NFR-01).

**`test/cli/packs-hostile.test.ts` (criterion 7):** each value of the criterion and the three in Test notes, one field at a time, on the stored file:
- **Desk Lead:** digest; profile; `subject`, `field`, `reason` and `raised_in` of an unknown, in `inbox` and in `open-unknowns`.
- **Strategist:** `strategy.md`; profile; policy `sleeves[].id` and `sleeves[].vehicles[].instrument`; both preset files and the charter, through an injected kit.
- **Not free text, so no case:** unknown `id` (16 hex), `first_seen`, `base_currency`, report names, dates and hash ids. Each has a fixed form. One case: a hostile `kit_version` in `install.json` gives `null`.

**`test/cli/packs-show.test.ts` (criterion 9 and ADR-0032):** for each of the seven kinds, `show` gives the pack's own bytes; after a newer digest is stored, the older record still resolves; after a policy change, the old record is `REF_NOT_FOUND`. Criterion 9 for each kind with every valid argument of the other six, counting opens as `cap026-show.test.ts` does.

## Heavy (criterion 10): in `test/cli/render-heap.test.ts`, not a new file

A new file edits `HEAVY_TEST_FILES` in `vitest.config.ts`. That is an owner stop, and it puts all five calibration files in T1. Case (a)'s book already holds the largest policy, positions, master, prices and unknowns. The ticket's "goes on `HEAVY_TEST_FILES`" is a test note, and the criterion is met either way.
- Add to that book: `strategy.md`, a digest and a profile of 1048576 bytes of U+0001 each (the densest escape); 11000 ledger entries after them (my figure: three years at ten a day, because the ledger has no maximum); an open `0001-setup` run with its manifest near the reserve, padded as in `run-heap.test.ts`.
- Children under 1536 MiB: `context` and `context --run` for each role, then `show` for each of the seven kinds. A section that was placed, not omitted, is asked for with a wrong hash: it is built in full and exits 2.
- **Main risk: `context desk-lead --run`.** It holds the parsed manifest while `compute` reads everything. Security measured 1546 MiB maxRSS on a smaller read set (cd250c6c) and did not measure this one. Run it first. An abort goes to the Architect as an NFR-15 finding.

## E-lines, for QE/E2E

- **E-028-1** `test/docs/cap166-privacy.test.ts`: the pinned paragraph gains "strategy digest" and "open unknowns".
- **E-028-2** `test/cli/render-heap.test.ts`: the new case, the header, and case (a)'s build moved so it is built once (the same move as CAP-031's E-031-3; the first to land does it). No existing assert or timeout changes.

`cap026-context.test.ts`, "the shipped registry has no builder yet", still passes: it asks for `portfolio-analyst`. CAP-173 owns that edit. Any other failing test is a new E-line: stop and report.

## T1 estimate

**About 2100 to 2600 s on one core, `UNKNOWN - verify`, over the 1200 s target.** It is CAP-046's estimate (1750 to 1900 s), 60 to 120 s of light tests and 300 to 600 s for the 11 heavy children, from Security's 17 to 99 s per pack child. No planned file is in a calibration file's closure, so all five stay out. Replay the selector on the final diff.

## Collisions

| Ticket | Shared | Order |
|---|---|---|
| CAP-041 | `readKit`, `KIT_DIR`, `KIT_INVALID`, `kitInvalid`, `bookKitVersion(root)`, `splitFrontMatter`; `commands.ts`, `docs/commands.md` | first |
| CAP-046 | `unvaluedRead`, `unknownsBody`, heavy case (a) and `fullUnknowns` | first |
| CAP-172 | `docs/commands.md`, `context` section | merges first |
| CAP-173 | `registry.ts`, `roles/shared.ts`, both docs, `render-heap.test.ts` | after this: it uses `charterSection`, `reportSection`, `refuseSubjects` and `PackReads` |
| CAP-031 | `render-heap.test.ts`, `commands.ts`, docs | either; the second rebases |

A review change to a CAP-041 or CAP-046 item in this table changes this plan.

## Choices to confirm at review

1. **A digest that later gets a Compliance `FAIL` stays current** (inferred in 6b6c2aa7). **If wrong:** only `texts.ts` changes. It would read the manifest of the entry's run, skip a report whose latest verdict is `FAIL`, and then take the older one or a fixed line. That choice is product behaviour, so it goes to the owner. One test flips, `runs/` faults join the refusals, and CAP-173 follows with no edit of its own.
2. **Charter and preset always come from the packaged kit**, also when the book has its own copy. A fresh book has no copy, and text in the book can be edited there. The cost: after an upgrade with no new `adapter generate`, the pack's charter is the one `core_version` names, while `kit_version` names the older role files. **If wrong:** only `kit(path)` in `registry.ts` changes, plus a check of the copy against the install record.
3. The 10-unknown limit. **If wrong:** drop `open-unknowns` and its kind, and always list in `inbox`.

## Dropped

A subject form; a kit workflow reader (`kit/workflows/` does not exist); a preset list; account-id masking; a head for digest or profile in `state.yaml`; a new error code; a new heavy file; any engine change.

## Floor

Book text only through `mdInline`, `mdFence` or `unknownsBody`; no path from an argument before its kind's form passes; a hash check on every stored report, with no fallback; no subject value in a message; nothing written on a refusal; synthetic data only.

## Next

- **Orchestrator:** move the ticket to Ready for Dev and copy level, sum and this note's id into it (I was told not to edit it). Dispatch `grugops-software-engineer-senior` once CAP-041 and CAP-046 are on `main`. Send choices 1 and 2 to the Architect.
- **BA/PM, for CAP-173's kit edit:** `desk-lead.md` and `strategist.md` never mention `capdesk show`, in the text or in `core_commands`, yet both packs can omit sections.
