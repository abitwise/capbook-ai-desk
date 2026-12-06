---
id: 20261129T180243Z-architect-design-decision-845bf213
kind: decision
by: architect-design
at: 2026-11-29T18:02:43.908Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-063
supersedes: 
seal: sha256:593feea0791cbf0c549fa036425f0fcb4f68f45a665cf3016056e05dcce980d8
---

gf-arch40, Architect ruling on three accepted CAP-063 follow-ups, 2026-11-29. Sources: Security/NFR note 20261129T174312Z-security-nfr-decision-50509169 (sections 4, 5 and 7), QE notes 20261129T171722Z-qe-e2e-observation-f323385a (gaps 2 and 3) and 20261129T173521Z-qe-e2e-observation-2fe71f8a, and Orchestrator acceptance 20261129T174343Z-orchestrator-decision-02b54f1d. Recorded in ADR-0002, with every edit marked "(gf-arch40)". Only that file was edited, nothing was committed, and no command was blocked.

## How I sorted additions from rule changes
- **Addition or correction:** the change adds a check and relaxes nothing. It also refuses no tracked file on main 58227f0 or on any of the 95 local branches, CAP-063 bb0d9cc and the waiting CAP-012, 070 and 072 branches included. This follows ADR-0002's own precedent ("adds a ban and relaxes nothing, so this is not a `Fundamental:` change", gf-arch26).
- **Rule change:** the change refuses tracked product code, relaxes a ban, or contradicts an owner decision or the plan of record.
- On that reading, none of the three rulings is a rule change, so no owner proposal is needed. If the Orchestrator reads "code that passes today" to include code nobody has written yet, the S1 allow-list is the borderline part. It changes the default for host globals that no file uses yet, such as `console`, `URL`, `structuredClone` and the timers. In that case, take that one bullet to the owner. The three named bans do not depend on it.

## 1. Gap 2 (LOW), the tier match is case-sensitive: ADDITION
- **Rule:** in a tracked path under `src/`, every folder segment matches `^[a-z0-9._-]+$`.
  - File names are not covered; the file-type rule already judges them.
  - A file that fails gets the existing `<file>: layout rule` line. The condition joins the existing layout condition with "or", so a file still gets at most one layout line.
  - It completes the gf-arch15 words "with that exact case".
- **Where:** the src-layout checker only, not ESLint. With one spelling per folder, case-sensitive matching is exact, so neither `dataOnlyTier` nor the ESLint globs change.
- **Floor:** the checker reads `git ls-files`, and CI on Linux lints those same paths.
- **Still `UNKNOWN - verify`:** whether ESLint on macOS sees the on-disk case after a case-only rename that the git index does not record. It affects that local lint run only.
- **Also closes:** lookalike folders such as `src/core/mоdel` (Cyrillic `о`).
- **Rejected:** case-insensitive matching, because flat config has no case-insensitive `files` option. Also rejected: lower-casing whole paths, because it changes three exact-line cases (`x.JS`, `x.TS`, `x.Ts`).
- ADR-0002 lines 171-187.

## 2. Gap 3 (INFO), tiers are judged per file: CORRECTION. Answer: no, a data-only tier never imports a tier (a) module
- **Rule, for a file under `src/core/{model,context,artifacts}/`:** a relative specifier must resolve into those three folders, or to an ADR-0007 contract module (`src/core/codes.ts` or `src/core/result.ts`).
- **Rule, for a contract module:** a relative specifier must resolve to the other contract module. That is ADR-0007's existing rule, now enforced. Its `node:` specifiers are held to the data-only list.
- **Unchanged:** bare specifiers (`yaml`, `zod` and their subpaths, plus the data-only `node:` list).
- **Effect:** the rule holds transitively by construction.
- **Where:** the checker only, in the relative branch of the `ok` expression, with the same failure line.
- **Why this is a correction:** the per-file check did not enforce rule 2's "receive data, not paths" or plan boundary 1, "src/core/model is pure".
- **Why not "only model, yaml, zod":** ADR-0007 says every `src/core` module returns the contract result, and context and artifacts need model.
- **Design consequence:** a command that reads or writes the book and also computes (`artifact submit`, `context --run`, the ADR-0022 resolvers in M1) is put together in tier (a). It passes data, or a lookup function, into the data-only code.
- **Measured:** 0 such imports on main and on all 95 branches (46 distinct `src/core` blobs; context and artifacts do not exist yet). This agrees with Security/NFR.
- **Two planned test-case changes:** in `test/build/src-layout.test.ts`, "accepts relative paths that leave src/core and come back" and "accepts the named subpaths, bare and relative specifiers" import tier (a) targets from `src/core/model/x.ts`. The importing file moves to a tier (a) file; the Tech Lead picks how. The other 209 `test/build` tests pass unedited.
- ADR-0002 lines 253-275.

## 3. S1 (LOW), clock and random reads through unbanned globals: ADDITION
- **Rule 1 line (ADR-0002 lines 91-97):** `File`, with its default `lastModified`, reads the clock. So does `Event.timeStamp`, for `Event` and every subclass. `URL.createObjectURL` makes a random id. Only `src/cli` may use them.
- **Bans:** `File`, `Event` and `URL` join `coreGlobals`, with the tag `ADR-0002 rule 1, gf-arch40`. The whole `URL` global goes, not only the property.
- **Staying ahead:** host globals in `src/core` become an allow-list (ADR-0002 lines 276-309).
  - The tier (a) block sets `no-undef` to `error`, and sets `languageOptions.globals` to `Buffer`, `TextEncoder`, `TextDecoder` and `process`. The `process` ban in tiers (b) and (c) stays.
  - This works because `tsconfig` sets `lib` to es2024 with no DOM, so host globals come only from `@types/node`, which the scope analyser does not read.
  - ECMAScript built-ins stay under the named bans.
  - A new host name needs an amendment line.
  - Accepted residual: a new ECMAScript global that reads the clock, as `Temporal` does, still needs a named ban.
- **Measured** (ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1, scratch copies only):
  - The four names are the only host globals used on the 95 branches.
  - Main 58227f0 with the block: type-aware lint gives 0 errors over 29 files.
  - bb0d9cc with the block and the three entries: `npx eslint src eslint.config.js` exits 0, and 663 of 663 lint tests pass unedited.
  - Under the test harness, all 46 blobs give 0 `no-undef` reports.
  - Each of these is refused in core and passes in `src/cli`: the three S1 forms, plus `CustomEvent`, `structuredClone`, the timers, `console`, `AbortSignal.timeout`, `MessageChannel` and `BroadcastChannel`.

## Rule-change parts (owner proposals)
None. Not proposed, and outside this subtask:
- A ban on `Buffer.allocUnsafe` (uninitialised memory). It is used in `src/core/book` (`input-file.ts:95`, and `config.ts` and `read.ts` on CAP-012 and CAP-015). A ban would refuse tracked code, so it would be a rule change. I leave it to Security/NFR to rate.
- Refusing JS escapes in specifiers: QE and Security/NFR called it optional, and I do not take it up.

## Ticket (for BA/PM)
- **One follow-up ticket carries all three.** Size S. It changes no `src` file. It touches:
  - `test/build/src-layout.test.ts`: two checker conditions, the contract-module `node:` list, new cases and the two planned case changes;
  - `eslint.config.js`: one block and three entries;
  - new `test/lint/` cases.
- The ADR lists the probe cases and the lint cases.
- **Merge order:** it builds on the CAP-063 checker (`dataOnlyTier` and the `ok` expression), so it branches from local `main` after CAP-063 merges. It needs no order against CAP-012, 015, 070, 071 or 072: every branch gives 0 failures under the new rules.
- **Watch item:** a branch that adds a new host global, or a data-only to tier (a) import, before this ticket lands fails at its merge. None exists today.
- Security/NFR reviews it, and it closes gap 2, gap 3 and S1 before EPIC-001 closes.

Scratch probes, outside the repository: `arch40-scan.mjs`, `arch40-scan2.mjs`, `arch40-lint.mjs`, `arch40-lint2.mjs`, `arch40-check.mts`, and the copies `arch40-main` and `arch40-63`, all in the session scratchpad.
