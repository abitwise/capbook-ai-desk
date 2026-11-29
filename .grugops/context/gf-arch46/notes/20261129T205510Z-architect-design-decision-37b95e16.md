---
id: 20261129T205510Z-architect-design-decision-37b95e16
kind: decision
by: architect-design
at: 2026-11-29T20:55:10.765Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-073
supersedes: 
seal: sha256:4cb5dec5fe9320617218835cba1dcdb848ab9425e107ed71c5f4b831c9d3d287
---

gf-arch46 Architect ruling on the two CAP-073 follow-ups (Security/NFR 0bf1ea80 R1 and R2, QE 954e1b19 G1 and G4 to G8, Orchestrator 3147a79a). ADR-0002 is amended in place. Every edited line is marked "(gf-arch46)": the Status amendment paragraph, the rule 2 bullet "(gf-arch46) Ambient declarations and the tier (a) `process` properties", the gf-arch14 "Not closed by lint" line (struck through), the gf-arch40 "Accepted residual" line, the M2 "never lifts" list, Alternatives, Consequences and Rollback. No ticket, board, queue, code or commit was touched.

## Rulings
1. **R1 / G1, ambient declarations: within the existing rules. Architect amendment line, not an owner rule change.** One `coreSyntax` entry:
   `:matches(VariableDeclaration, TSDeclareFunction, ClassDeclaration, TSEnumDeclaration, TSModuleDeclaration)[declare=true]`
   with the tag `ADR-0002 rule 2, gf-arch46`. It enforces rule 1 and the gf-arch40 allow-list, and it closes a route around the linter, as gf-arch15 `noInlineConfig` did. It adds a ban, relaxes nothing, and refuses no tracked `src` file on any of the 101 local branches.
2. **R2 / G8, `process` properties in tier (a): within the existing rules. Architect amendment line, not an owner rule change.** It is an allow-list with `kill` only, written as two `no-restricted-syntax` selectors in a `processSyntax` list that only the tier (a) `tier()` call appends (`syntax: [...coreSyntax, ...processSyntax]`):
   - `MemberExpression[object.type='Identifier'][object.name='process']:not([computed=false][property.name='kill'])`
   - `:matches(VariableDeclarator[init.type='Identifier'][init.name='process'] > ObjectPattern.id, AssignmentExpression[right.type='Identifier'][right.name='process'] > ObjectPattern.left, AssignmentPattern[right.type='Identifier'][right.name='process'] > ObjectPattern.left)`

   It is the property twin of the gf-arch26 `node:process` import allow-list ("a named import is a twin of a property"). It enforces rule 1 (env and clock through `report.getReport()`, stdin, `cpuUsage`) and the ADR-0007 exit split. It adds a ban and relaxes nothing. It refuses no tracked `src` file: `process.kill` in `src/core/book/lock.ts` is the only `process` property used on the 101 branches.
   - **Correction to the brief.** "Refuses no current code" is true for `src`, but one existing test changes. The CAP-001 case "src/core/book: allows node:process" (`test/lint/determinism-breadth.test.ts`) has the fixture `export const a = process.exitCode;`. That line becomes `export const a = process.kill;`. This is a declared planned change, the same kind gf-arch27 and gf-arch40 made, so it is still not `Fundamental:`.
   - Not in `coreSyntax`: tiers (b) and (c) already ban the `process` name, so each form would be reported twice there.
   - The computed-key part of A1 closes for `process`. An alias and `Reflect.get(process, …)` stay accepted risk A1.
3. **Optional items: all three fit the same ticket, all are within the rules, and the Architect recommends including them.**
   - **G7:** `NewExpression:matches([callee.name='WeakRef'], [callee.name='FinalizationRegistry'])` in `coreSyntax`, plus `Atomics.wait` and `Atomics.waitAsync` in `coreProperties`, tag `rule 1, gf-arch46`. Only construction is banned, because `canonical.ts` uses `.prototype` for its brand checks. `SharedArrayBuffer` is not banned.
   - **G6:** `MetaProperty[meta.name='import']`, which bans all of `import.meta` in `coreSyntax`, not a list of property names. `new.target` is not affected.
   - **Contract modules:** `src/core/codes.ts` and `src/core/result.ts` join the tier (b) block's `files`, so they get `dataOnlyGlobals` (the `process` ban) and `dataOnlyImports`.
   - G4 and G5 need nothing: they fail closed. G3 stays a watch item for ADR-0016.

## Measured (2026-11-29; ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1; scratch copies, nothing written to the repo)
- **Lint harness** (`disableTypeChecked`, `lintText`), CAP-073 5dec026 config plus all entries:
  - All 14 ambient forms are refused in every tier and extension. Overloads, class `declare` fields, interfaces and enums are clean.
  - Every R2 form is refused, including computed and destructured forms. `process.kill` is clean.
  - All optional forms are refused. `src/cli` gives nothing for any of them.
  - Red first: every one of those forms gives no report from these rules on the unpatched config.
- **Type-aware `npx eslint src`** exits 0 on main 8b499be, CAP-073 5dec026, CAP-008 eab746e, CAP-010 dddab88 and CAP-075 54d18ea.
- **`test/lint` plus `test/build`** (git-initialised copies):
  - R1 and the optional entries alone: every test passes (1106 on 5dec026, 874 on main).
  - With R2 added: exactly the one CAP-001 case fails, on every tree. With the planned fixture change, 1106 of 1106 pass.

## For BA/PM: ticket criteria wording (one ticket, P2)
- Title: "src/core lint: no ambient declarations; tier (a) process properties allow-list (ADR-0002 rule 2, gf-arch46)".
- **Depends on CAP-073.** It must merge after CAP-073, and it branches from local `main` after CAP-073 merges, because it edits the CAP-073 `tier()` call and relies on its `no-undef` block.
- **Deadline:** before EPIC-001 closes, before the M2 provider exception lands, or before the first `declare` in `src/core`, whichever comes first. Until it merges, every `src/core` review greps the diff for `declare`, for `process.` other than `.kill`, and for `import.meta`.
- **Criteria:**
  1. `eslint.config.js` `coreSyntax` holds the R1 selector, with a message carrying `ADR-0002 rule 2, gf-arch46`.
  2. Each of the 14 ambient forms (`declare const`, `let`, `var`, `function`, `class`, `abstract class`, `enum`, `const enum`, `module "node:http"`, `global`, `namespace`, and `export declare const`, `function` and `class`) gives a `no-restricted-syntax` report with that tag. The cases cover `src/core/book/x.ts`, `src/core/model/x.ts`, `src/core/context/x.mts`, `src/core/artifacts/x.cts` and `src/core/x.ts`. The same text as `src/cli/x.ts` gives none from this rule.
  3. Overload signatures, a class `declare x: number` field, an interface, an enum and a `const` enum give no `no-restricted-syntax` report in `src/core/model/x.ts`.
  4. The tier (a) `tier()` call passes `syntax: [...coreSyntax, ...processSyntax]`, holding the two R2 selectors with the gf-arch46 tag. `coreSyntax` and `modelSyntax` do not include them.
  5. In `src/core/book/x.ts` and `src/core/positions/x.ts`, each of these gives a `no-restricted-syntax` report with the tag: `process.report.getReport()`, `process.stdin`, `process.cpuUsage()`, `process.resourceUsage()`, `process.execve(…)`, `process.loadEnvFile()`, `process.chdir(…)`, `process.exit(1)`, `process.pid`, `process.nextTick(…)`, `process.exitCode = 1`, `process?.pid`, `process["pid"]`, `process["kill"](…)`, `process[k]`, `const { pid } = process`, `const { kill } = process`, `({ pid } = process)`, and `process.pid` after `import process from "node:process"`. The same text as `src/cli/x.ts` gives none.
  6. `process.kill(1, 0)` and `const k = process.kill` give no report from `no-restricted-syntax`, `no-restricted-globals` or `no-undef` in `src/core/book/x.ts` or `src/core/x.ts`.
  7. Planned change, the only edit to an existing test: in `test/lint/determinism-breadth.test.ts`, the `node:process` row of `dataOnly` changes `process.exitCode` to `process.kill`. The import line stays, and both cases that use the row still pass.
  8. Optional, if BA/PM includes them:
     - (a) `new WeakRef({})`, `new FinalizationRegistry(…)`, `Atomics.wait(…)` and `Atomics.waitAsync(…)` are refused in book and model with the tag `rule 1, gf-arch46`, and `Reflect.get(WeakRef.prototype, "deref")` is clean.
     - (b) `import.meta.dirname`, `filename`, `url` and `resolve` are refused in book and model, and `new.target` is clean.
     - (c) In `src/core/codes.ts` and `src/core/result.ts`, `process.platform` gives `no-restricted-globals` and `import fs from "node:fs"` gives `no-restricted-imports`. `import { … } from "./codes.js"` in `result.ts` stays clean.
     - Each has a `src/cli` control that gives nothing.
  9. **Red first:** each new case is committed and shown failing on the pre-change `eslint.config.js` before the config commit. The commit order is visible in the branch.
  10. **Test integrity:** apart from the criterion 7 fixture, no existing test under `test/` is edited or removed. The skip count stays 0, and `skip-integrity` reports "No findings". `git diff <base> HEAD -- src` is empty.
  11. **Gate:** `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `node scripts/check-licences.mjs` exit 0. Type-aware `npx eslint src` exits 0 on each in-flight branch's `src` with the new config.

## Open, and pre-existing items flagged (not fixed)
- The ADR-0002 Consequences section has a pre-existing duplicate of the gf-arch26 "CAP-052 carries the gf-arch26 rules" line. It is flagged, not removed.
- Whether the Node 24.11.0 floor has `process.loadEnvFile`, `process.execve` or `import.meta.dirname` is `UNKNOWN - verify`. The allow-list does not depend on it.
