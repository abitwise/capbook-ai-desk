---
id: 20261130T092416Z-architect-design-decision-b6c7ae26
kind: decision
by: architect-design
at: 2026-11-30T09:24:16.439Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-077
supersedes: 
seal: sha256:27660715fec563e192267a0f1c49f3d6a265b74d0d6f32be75fe90bb5c9cced0
---

gf-arch60 (Architect/Design): rulings on the CAP-077 Security/NFR follow-up Q1 to Q5 (Security note 20261130T091539Z-security-nfr-decision-33623334; QE note 20261130T091133Z-qe-e2e-decision-9b01479e). Written to ADR-0002, marked "(gf-arch60)": a Status amendment, a correction and an amended A1 sentence in the gf-arch26 bullet, a new rule 2 bullet after the gf-arch46 bullet, one M2 "never lifts" sub-bullet, 6 Alternatives lines, 1 Consequences ticket line and 1 Rollback line. All within the rules: each entry adds a check, relaxes nothing, refuses no src/core file on any of the 112 local branches, and changes no existing test. So it is not a `Fundamental:` change. No ticket, board or queue edit was made.

## Rulings
- Q1 (required): ADOPTED. coreSyntax, every tier, tag `ADR-0002 rule 2, gf-arch60`. Selector:
  `TSImportEqualsDeclaration[moduleReference.type!='TSExternalModuleReference']`
  It is the R1 class, not A1: it reaches names the tier bans. The `.cts` `import x = require("…")` form is not matched; no-restricted-imports, the checker and @typescript-eslint/no-require-imports cover it. M2: the provider block re-lists it with the rest of coreSyntax. A provider lint case shows that `import F = globalThis.File` is still refused there.
- Q2 (required): ADOPTED. processSyntax, tier (a) only, tag `ADR-0002 rule 2, gf-arch60`. Selector:
  `:matches(TSAsExpression, TSSatisfiesExpression, TSNonNullExpression, TSTypeAssertion)[expression.type='Identifier'][expression.name='process']`
  It refuses a type-wrapped `process` in any position (member object, initialiser, argument); `(process as any).kill(…)` too. Where A1 starts: value-passing expressions stay A1. Those are `(c ? process : process).pid`, `(x || process).pid`, `id(process).pid`, `const p = process; p.pid`, `[process][0]` and `export { process as p }`.
- Q3 (optional): CLOSED, and the gf-arch26 A1 sentence is amended (strikethrough plus a gf-arch60 sentence). There are two processSyntax entries, tier (a) only, tag `ADR-0002 rule 2, gf-arch60`:
  `ImportDeclaration[source.value=/^(node:)?process$/] > :matches(ImportDefaultSpecifier, ImportSpecifier[imported.name='default'], ImportSpecifier[imported.value='default'])[local.name!='process']`
  `ExportNamedDeclaration[source.value=/^(node:)?process$/] > ExportSpecifier:matches([local.name='default'], [local.value='default'])`
  New finding while verifying: `export { default } from "node:process"` and `export { default as p } from "node:process"` passed lint in tier (a) on main, because allowImportNames allows the name `default`. This contradicts the gf-arch26 text "So are … `export { … } from`", which is now corrected in place. The QE selector was not used, because it double-reports named imports and refuses `import { default as process }`. Still allowed: `import process from`, `import { default as process } from`, and the side-effect `import "node:process"`. Refused as well: `import type p from "node:process"` (0 uses).
- Q4 (optional): NO. It adds no host read, clock or network. A complete selector is a deny-list of write positions; the QE selector misses compound, update, destructuring and for…of targets. It stays a review item (INFO, as Security rated it). `delete (process as …).kill` is already refused by Q2; `process.kill = …` still passes.
- Q5 (optional): YES. coreSyntax, every tier, tag `ADR-0002 rule 1, gf-arch60` (like G7). Selector:
  `:matches(ClassDeclaration, ClassExpression)[superClass.type='Identifier'][superClass.name=/^(WeakRef|FinalizationRegistry)$/]`
  `WeakRef.prototype` (canonical.ts) and a local superclass are clean. `Reflect.construct(WeakRef, …)`, a WeakRef alias and `Atomics[k]` stay A1.

## Measurement (2026-11-30)
- ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1. Detached worktree of local main ca872fe (contains b7bf9a8; eslint.config.js identical, only src/core/model/yaml.ts differs) under the session scratchpad, with this checkout's node_modules; removed afterwards. Candidate config = main plus exactly the five entries above.
- Type-aware `npx eslint src eslint.config.js`: exit 0, 35 files (31 in src/core), 0 messages. The baseline config also exits 0.
- `npx vitest run test/lint test/build`: 29 files, 1428 of 1428 pass, none edited.
- Harness (disableTypeChecked plus lintText) over all 89 distinct src/core blobs on the 112 local branches: 0 gf-arch60 reports, 0 fatal. git grep of src/core on every branch for the forms: 0 hits. So the additions refuse nothing in src today.
- Probes, each giving 0 policy reports on the unchanged config (red first) and the gf-arch60 tag on the candidate:
  - Q1 and Q5: in book, positions, the src/core root, context (.mts), artifacts (.cts), codes.ts and model.
  - Q2 and Q3: in book, positions and the root. In tiers (b) and (c) these give only the existing gf-arch14 no-restricted-globals or the no-restricted-imports report, so no double report.
  - src/cli: none.

## Red-first test list for the BA/PM ticket (new file under test/lint/, each asserts the rule id plus the gf-arch60 tag, plus the same text as src/cli/x.ts giving none)
Q1, no-restricted-syntax, in src/core/book/x.ts, src/core/context/x.mts, src/core/artifacts/x.cts and src/core/model/x.ts:
1. `import F = globalThis.File;\nexport const t = new F([], "a").lastModified;`
2. `import ff = globalThis.fetch;\nexport const g = ff;`
3. `export import G = globalThis.fetch;`
4. `import D = globalThis.Date;\nexport const n = D.now();`
5. `import p = globalThis.process;\nexport const e = p.env;`
Q2, no-restricted-syntax, in src/core/book/x.ts and src/core/positions/x.ts:
6. `export const a = (process as { pid: number }).pid;`
7. `export const a = (process as any).env;`
8. `export const a = (process satisfies object).cwd();`
9. `export const a = (<any>process).pid;`
10. `export const a = process!.pid;`
11. `type T = { pid: number };\nexport const a = (process as unknown as T).pid;`
12. `const { env } = process as { env: unknown };\nexport const a = env;`
13. `(process as any).kill(1, 0);`
14. `const p = process as { pid: number };\nexport const a = p.pid;`
Q3, no-restricted-syntax, in src/core/book/x.ts and src/core/positions/x.ts:
15. `import p from "node:process";\nexport const e = p.pid;`
16. `import { default as p } from "node:process";\nexport const e = p.pid;`
17. `import { "default" as p } from "node:process";\nexport const e = p.pid;`
18. `import p from "process";\nexport const e = p.pid;`
19. `import process, { default as p } from "node:process";\nexport const e = [process.kill, p.pid];`
20. `export { default as p } from "node:process";`
21. `export { default } from "node:process";`
22. `export { default as process } from "process";`
Q5, no-restricted-syntax (rule 1 tag), in the four Q1 paths:
23. `class R extends WeakRef<object> {}\nexport const r = new R({});`
24. `export const C = class extends FinalizationRegistry<string> {};`
25. `export class S extends WeakRef<object> {}`
No double report: cases 6 and 15 in src/core/model/x.ts and src/core/context/x.mts give exactly one report each (gf-arch14 no-restricted-globals; no-restricted-imports), with no gf-arch60 message.
Allowed controls giving no report in src/core/book/x.ts (green on both configs):
- `process.kill(1, 0);`
- `export const k = process.kill;`
- `import process from "node:process";\nexport const k = process.kill;`
- `import { default as process } from "node:process";\nexport const k = process.kill;`
- `import "node:process";`
- `export const b = WeakRef.prototype;` (also in src/core/model/x.ts)
- `class A {}\nexport class B extends A {}`
Each case first asserts no fatal message (CAP-077 harness pattern). A1 forms (alias, ternary, `export { process as p }`) and Q4 are not pinned, per the CAP-073 G1 precedent.

## Ticket shape and deadline
- One follow-up ticket, P2, BA/PM cuts and numbers it. It touches eslint.config.js only (two coreSyntax plus three processSyntax entries) and one new test file. No src change, no existing test change. It branches from local main (b7bf9a8 or later). Security/NFR reviews it.
- Deadline: before EPIC-001 closes, before the M2 provider exception lands (Q1 reaches fetch), or before the first import-equals or type-wrapped `process` in src/core, whichever is first.
- Interim review grep until it merges: `import <name> =`, `process as`, `process satisfies`, `process!`, `<…>process`, a node:process or process default import under another name, `export { default` from node:process, and `extends WeakRef` or `FinalizationRegistry`.

## Not checked
- The Node 24.11.0 floor and macOS: `UNKNOWN - verify`. Lint reads syntax only.
- In-flight ticket branches were covered only by the blob scan (harness, not type-aware).
- The full vitest suite was not run; only test/lint and test/build.
