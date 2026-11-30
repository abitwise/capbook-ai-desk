---
id: 20261130T095426Z-qe-e2e-decision-2bad3f9d
kind: decision
by: qe-e2e
at: 2026-11-30T09:54:26.371Z
verified_by: 
confidence: high
refs:
  - CAP-096
supersedes: 
seal: sha256:5832d443c2cafe0a8d97d2a123818c879b2e6a9f7e7798397058675b3e4c5415
---

CAP-096 QE/E2E (subtask cap-096-qe). Branch grugops/ticket-to-pr-CAP-096, reviewed at e00f5f6 (2 commits on main 3c2a883). New head 399d398 after one QE commit. That commit adds 102 cases to the ticket's one new test file, test/lint/core-alias-routes.test.ts, so criterion 9 still sees two files. Node v26.12.1, ESLint 10.16, typescript-eslint 8.74, Linux. Inputs read: the ticket, the ADR-0002 gf-arch60 lines, Architect b6c7ae26, Tech Lead 4582326f, engineer 089fe492, CAP-077 QE 9b01479e and Security/NFR 33623334. No push, and no board or ticket edit. Probes ran from the session scratchpad: the lintText harness with disableTypeChecked and the real config, plus temporary files under src/core for tsc and type-aware eslint. Those files were removed and the tree is clean.

## Verdict: PASS_WITH_GAPS
All 9 criteria are met. The config diff is 32 added lines with 0 deleted or edited. The five selectors are verbatim with their tags, and processSyntax appears only in the tier (a) block. `git diff main -- src` is empty and no existing test changed. There are no false positives in any tier or in src/cli, and no double report in tiers (b) or (c). One INFO selector gap stays open in the Q5 class (G1). One LOW gap sits outside this ticket and predates it (G2, the Q2 class applied to other globals). Neither is at block_on high. Security/NFR review follows, as the ticket requires.

## Break attempts, by gap class (branch config)
- Q1 import-equals: refused in every tier, including codes.ts.
  - Forms tried: `export import x = globalThis.fetch`; inside a namespace, with and without `export`; `import G = global.fetch`; `export import G = globalThis`; `import C = A.B` (a local namespace, also refused, as the ADR rules); `import F = globalThis.File.prototype`.
  - `import x = globalThis["File"]` is a parse error, so it is no route.
  - Not import-equals but checked anyway, all refused by existing rules: `export = globalThis.fetch` (.cts), `enum E { A = globalThis.Date.now() }`, and a decorator `@globalThis.x`.
- Q2 type-wrapped process, tier (a) in .ts, .mts and .cts, including the src/core root: refused.
  - Forms tried: `(process as unknown as T).env`, `((process) as any).env`, `(process! as any).pid`, `(process satisfies object as any).pid`, `<any><unknown>process`, `(process)!.pid`, `(process as any)?.pid`, `(process as any)['env']`, `{ p: process as any }`, a parameter default, an array element, a sequence, a destructuring assignment, and `delete (process as any).kill`.
  - `process?.pid` is refused by gf-arch46.
  - `process<number>` passes lint but fails tsc (TS2635), so it is no route.
  - Still passing, all ADR A1 or accepted: `({ ...process }).pid`, `Object.values(process)`, `for (k in process)` (value passing), and Q4 `process.kill = …`.
- Q3 renamed default, tier (a): refused.
  - Forms tried: `export { default as default }`, `export { "default" as p }`, `export { default as "p" }`, `export { default as p, default } from "process"` (2 reports), `import { default as process, default as p }`, type-only `import type p` and `export type { default as p }`, `import { type default as p }`, and an import with attributes. `import process from …; import p = process` is refused by Q1.
  - Already refused by gf-arch26 no-restricted-imports: `import * as p`, `import p, { env }` (Q3 plus imports, two different names), `export * from`, `export * as p from`, `export { kill } from`.
  - Still passing, as ADR A1 says: `export { process as p }` and `export default process`.
- Q5 WeakRef subclass: refused in every tier for `extends (WeakRef)<object>`, `abstract class … extends WeakRef`, and a FinalizationRegistry class declaration. `extends globalThis.WeakRef` is refused by the globalThis ban.
  - Still passing, all A1 by the ADR (alias, value passing, Reflect): `const W = WeakRef; class X extends W`, a mixin `mix(WeakRef)`, `Reflect.construct(WeakRef, …)`, `extends (c ? WeakRef : WeakRef)`, and `extends (0, WeakRef)` (tsc result not checked: UNKNOWN - verify).
  - Type-wrapped superclass: see G1.

## Gaps
- **G1 INFO (Q5 class; a selector gap, not A1).** A type wrapper around the superclass passes the Q5 entry in every tier and in src/cli.
  - Two forms pass tsc and type-aware `npx eslint` (exit 0) as a real file in src/core/book: `class X extends (WeakRef satisfies WeakRefConstructor)<object> {}` and `class X extends (WeakRef as new (t: object) => WeakRef<object>) {}`.
  - The emitted code is `class X extends WeakRef`. Run under Node, `new X({})` is an instance of WeakRef, and `.deref()` returns the object.
  - `as WeakRefConstructor`, `WeakRef!`, `<WeakRefConstructor>WeakRef` and `as unknown as WeakRefConstructor` are caught, but only by `@typescript-eslint/no-unnecessary-type-assertion` in the type-aware run. That is not a policy rule.
  - Why it is not A1: the ADR's own Q2 text says "a type wrapper changes no value … it is not an alias", and the Q5 bullet names only `Reflect.construct` and an alias as A1.
  - Why INFO: Q5 is INFO, the line is deliberate and unusual, and 0 uses were found.
  - Fix idea (not measured): match a superClass of type TSAsExpression, TSSatisfiesExpression, TSNonNullExpression or TSTypeAssertion that wraps WeakRef or FinalizationRegistry, as Q2 does for process.
  - The same wrapper also passes the G7 construction ban (`new (WeakRef satisfies WeakRefConstructor)({})` passes the full gate). That gap predates this ticket.
  - Route: Security/NFR to rate, then the Architect. Not pinned (CAP-073 G1 precedent).
- **G2 LOW (outside CAP-096; predates it; the Q2 class applied to other globals).** A `satisfies` wrapper hides the clock and randomness bans in every tier, tier (c) included.
  - These pass tsc and type-aware eslint (exit 0) as real files in src/core/model and src/core/book: `(Date satisfies DateConstructor).now()`, `new (Date satisfies DateConstructor)()` and `(Math satisfies Math).random()`.
  - NFR-01 is reached.
  - The `as` and `!` forms pass the lint harness and are caught type-aware only by no-unnecessary-type-assertion.
  - Why not A1: by the ADR's Q2 definition, a type wrapper is not an alias.
  - Why LOW: the reach equals the A1 alias `const D = Date; D.now()`, which passes in model and book, as for Q2.
  - src/core uses `satisfies` legitimately twice (codes.ts:83, book/adopt.ts:76: `as const satisfies Record<…>`), so a blanket `satisfies` ban would be a false positive. Any fix must target the object of a banned member or construction.
  - Route: the Architect (ADR-0002 line) and BA/PM (follow-up). Interim review grep for src/core diffs: `satisfies` next to `Date`, `Math`, `WeakRef`, `Atomics` or `FinalizationRegistry`.
- **I1 INFO (doc accuracy; out of scope by ticket).** In a tier (a) `.cts`, `import p = require("node:process")` and `require("process")` pass every policy rule.
  - no-restricted-imports allows the default, and Q1 excludes external references.
  - Only `@typescript-eslint/no-require-imports` refuses it. That rule is error-level in recommended and cannot be disabled inline in src/core (noInlineConfig), so the gate still fails it. Tiers (b) and (c) refuse it by no-restricted-imports.
  - The ADR Q1 sentence "the no-restricted-imports lists … read it" is not accurate for node:process in tier (a). This is a note for the Architect.

## False positives and double reports
- No false positives. The type-aware `npm run lint` over the whole tree exits 0, so src is clean.
- Controls that give 0 policy messages in book and model: `(proc as T).pid`, `(o.process as number)`, `export { default } from "./process.js"`, `import p from "./process.js"`, `interface I extends WeakRef<object>`, `class X extends ns.WeakRef`, `class X extends WeakRefLike`, `type W = WeakRef<object>`, `x instanceof WeakRef`, and `typeof process` in a type position. `process.kill as unknown` gives none in tier (a). src/cli gives 0 no-restricted-syntax messages for every probe.
- A local parameter named `process` and then wrapped is refused in tier (a). This matches the ADR's name-match statement, so it is not a false positive.
- No double report:
  - The Q2 and Q3 forms give exactly 1 policy message in codes.ts, result.ts, artifacts (.cts), context and model: gf-arch14 no-restricted-globals or no-restricted-imports, with no gf-arch60 message.
  - Q1 and Q5 give one gf-arch60 report per tier.
  - `import p = process` after a default import in tier (b) or (c) gives 2 messages, but for two separate violations (the module and the import-equals).

## Tests added (commit 399d398, one file, no existing test edited)
- 102 cases appended to test/lint/core-alias-routes.test.ts, for 205 in the file:
  - refused forms: Q1 2 texts x 5 paths, Q2 6 x 3 (.ts, .mts, .cts, root), Q3 6 x 3, Q5 3 x 5;
  - 17 src/cli negatives;
  - 6 single-report cases in the tier (b) contract modules and the .cts and model paths;
  - 18 near-miss controls.
- Red check: on the main 3c2a883 config, 61 of the QE cases fail (exactly the refused cases) and 41 pass.
- G1, G2 and I1 are not pinned.

## Gate (head 399d398, clean tree, load average 2.8 at start)
- `npm ci`: exit 0.
- `npm run lint` (type-aware, whole tree): exit 0.
- `npm run typecheck`: exit 0.
- `npm run build`: exit 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: exit 0. 208 files, 4442 of 4442 passed (4340 plus 102 QE), 0 skipped, 0 todo. No load timeout, so no file needed a solo re-run.
- Coverage: statements 98.4, branches 94.82, functions 99.72, lines 98.99. The mode is lean, so no threshold applies.
- `node scripts/check-licences.mjs`: ok, exit 0.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings.", exit 0.
- `npx prettier --check` on both files: clean.
- `git diff --stat main...HEAD`: eslint.config.js +32 and test/lint/core-alias-routes.test.ts +289. src diff empty.
- Not checked: the Node 24.11.0 floor and macOS (UNKNOWN - verify; lint reads syntax only), and in-flight branches (the engineer measured CAP-093; the QE commit adds tests only).

## Board
QE pass with gaps. The ticket requires Security/NFR review, so the next move is In Review -> In Security/NFR. The Orchestrator moves it. G1 and G2 go to Security/NFR to rate. G2 and I1 also go to the Architect.
