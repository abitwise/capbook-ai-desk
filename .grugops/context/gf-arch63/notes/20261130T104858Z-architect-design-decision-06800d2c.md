---
id: 20261130T104858Z-architect-design-decision-06800d2c
kind: decision
by: architect-design
at: 2026-11-30T10:48:58.820Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-098
supersedes: 
seal: sha256:103696fa79e777f86705ed4cca36a2035efd5847d35691b733cce3d51de817e2
---

gf-arch63 (Architect/Design): ruling on the CAP-098 Security/NFR follow-up (note 20261130T103949Z-security-nfr-decision-3d4b735a, QE G2 in 20261130T103356Z-qe-e2e-decision-829cd029). ADR-0002 amended; edited lines are marked "(gf-arch63)": the Status paragraph, a rule 2 bullet right after the gf-arch62 bullet, the M2 provider "never lifts" list, Alternatives, Consequences and Rollback. Only that file was edited. No board or ticket edit.

## Ruling: ADOPT, adjusted (two entries, LOW, follow-up ticket at P2). Within the rules: it refuses nothing in src today.
- Entry 1 is the Security/NFR selector, unchanged. Entry 2 is added: a Date subclass is the same callee.name gap by another route. I found it while measuring; Security/NFR did not list it.
- Tier: coreSyntax, so every tier inherits it. Placement: entry 1 right after the gf-arch62 type-wrapper entry, then entry 2 right after it.
- Tag on both messages: `ADR-0002 rule 1, gf-arch63`.
- Not A1 (gf-arch60 Q2 definition): the name stays at the use site, as the object of .call/.apply/.bind or as the superclass.

### Entry 1, exact selector
`MemberExpression[object.type='Identifier'][object.name=/^(Date|WeakRef|FinalizationRegistry)$/]:matches([computed=false][property.name=/^(call|apply|bind)$/], [computed=true][property.value=/^(call|apply|bind)$/], [computed=true][property.quasis.length=1][property.quasis.0.value.cooked=/^(call|apply|bind)$/])`
Message: "No call, apply or bind on Date, WeakRef or FinalizationRegistry in src/core; it hides the Date() and construction bans (ADR-0002 rule 1, gf-arch63, NFR-01)."
- The template branch is kept. WeakRef and FinalizationRegistry are kept. Math and Atomics are left out, because neither is callable.

### Entry 2, exact selector
`:matches(ClassDeclaration, ClassExpression)[superClass.type='Identifier'][superClass.name='Date']`
Message: "No Date subclass in src/core; its constructor reads the clock under another name (ADR-0002 rule 1, gf-arch63, NFR-01)."
- The gf-arch60 Q5 entry is not edited.
- Measured: `class D extends Date {}; new D()` passes every policy rule, tsc and the type-aware lint, and under Node it gives the current Date.

### Still A1 (measured: 0 policy messages on both configs)
- `Reflect.apply(Date, null, [])`, `Reflect.construct(Date, [])`, `Function.prototype.call.call(Date, null)` and `Function.prototype.bind.call(Date, null)`.
- `Date[k]` with `const k = "call" as const`, as gf-arch62 rules for `Atomics[k]`.
- The alias `const D = Date; D.call(null)`.
- The constructor-property route, which answers the `Date.prototype.constructor` question. `String(Date.prototype.constructor.call(null))`, `String(Date.prototype.constructor.apply(null, []))`, `String(new Date(0).constructor.call(null))` and `(d: Date) => String(d.constructor.apply(null, []))` all pass every policy rule, tsc and the type-aware lint. Under Node they give the current date string.
  - Already refused: `.bind(null)()` and `Object.getPrototypeOf(...).constructor` by no-unsafe-call, and `new Date.prototype.constructor()` by tsc TS2351.
  - Why A1: the value comes from the constructor property of any Date object, so this is value passing. A narrower selector would leave `d.constructor` open, or the alias `C = d.constructor`.
  - Kept as a review item: grep each src/core diff for `.constructor`. There are 0 uses in src on 114 branches.

## Red-first lint cases (new test/lint file, CAP-098 harness; BA/PM words them)
- **25 refused forms.** Each is linted in src/core/book/x.ts, src/core/context/x.mts, src/core/artifacts/x.cts and src/core/model/x.ts. Each must give exactly 1 policy message, the no-restricted-syntax one with the gf-arch63 tag. The same text in src/cli/x.ts gives none.
  - Entry 1 (20 forms): `Date.call(null)`, `Date.apply(null, [])`, `Date.bind(null)()`, `new (Date.bind(null))()`, `new (WeakRef.bind(null))(t)`, `new (FinalizationRegistry.bind(null))(() => {})`, `Date["call"](null)`, ``Date[`apply`](null, [])``, `Date.call.call(Date, null)`, `Date?.call(null)`, `const b = Date.bind(null); new b()`, `Date.bind`, `WeakRef.call`, `Date?.["bind"](null)()`, `FinalizationRegistry.apply`, `new (WeakRef["bind"](null))({})`, `(Date).call(null)`, `Date.call.bind(Date)(null)`, `Date.bind(null, 0)` and `[Date.apply][0]`.
  - Entry 2 (5 forms): `class D extends Date {}` with `new D()`, `export class D extends Date {}`, `export const C = class extends Date {}`, `export default class extends Date {}`, and a subclass whose constructor calls `super(0)`.
  - Red first: on the 9990a2e config, all 25 give 0 policy messages in all 8 places.
- **No double report (4 forms).** In the same 4 places, each gives exactly 1 message, with the gf-arch62 tag: `(Date as any).call(null)`, `(WeakRef as any).bind(null)`, `class D extends (Date as DateConstructor) {}` and `class D extends (Date satisfies DateConstructor) {}`.

## Controls (0 policy messages, in book and model)
- Entry 1 controls: `Date.UTC(2020, 0, 1)`, `new Date(0)`, `Date.parse("2020-01-01")`, `Math.max.apply(null, [1, 2])`, `Array.prototype.slice.call([1])`, `Date.prototype.toISOString.call(new Date(0))`, `o.Date.call()`, a local `call` binding, `o[k]()` with `k = "call"`, `Date.length`, `WeakRef.prototype`, `Number.call(null, 1)`, `Date.name`, `new Date(0).getTime.call(new Date(0))`, `String.bind(null)`, `Date.prototype.getTime.apply(new Date(0))`, `type T = typeof Date.call` and `{ call: Date.UTC }`.
- Entry 2 controls: `class E extends Error {}`, `interface I extends Date`, `implements Pick<Date, "getTime">`, `extends o.Date` and a class field `d = new Date(0)`.

## Measured 2026-11-30
Setup: ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1. A detached worktree of local main 9990a2e (it carries CAP-096 and CAP-098) under the scratchpad, with this checkout's node_modules. It is removed. Every command was bounded (timeout 300, --max-old-space-size=4096). The candidate config is the 9990a2e config plus exactly the two entries.

Results:
- The 25 forms give exactly 1 gf-arch63 message in each of 7 src/core places (book, positions, root, context .mts, artifacts .cts, codes.ts, model), and 0 in src/cli. On the base config they give 0 everywhere.
- The 4 wrapped forms give only the gf-arch62 message. All controls are clean.
- Type-aware `npx eslint src eslint.config.js` with the candidate config: exit 0 and 0 messages on all three trees.
  - 9990a2e: 36 files, 31 in src/core.
  - The src of grugops/ticket-to-pr-CAP-094 at 391c0c5: 36 files, 31 in src/core.
  - The src of grugops/ticket-to-pr-CAP-010 at dddab88: 35 files, 30 in src/core.
- `vitest run test/lint test/build` with the candidate config: 34 files, 1954 of 1954 pass, none edited.
- All 116 distinct src blobs (93 in src/core) on all 114 local branches, through the lintText harness: 0 gf-arch63 reports, 0 fatal.
- git grep of src on all 114 branches for the dot and string-key forms on the three names, `extends Date` and `.constructor`: 0 hits.
- tsc: the subclass and constructor.call/apply probe files pass, and so does the `Date.call` probe file.

## Follow-up and deadline
- BA/PM cuts one ticket at P2. It touches eslint.config.js only (two coreSyntax entries) and adds one new test/lint file. It changes no existing test and no src.
- It branches from local main at 9990a2e or later. Re-run if CAP-096 or CAP-098 is amended in UAT.
- Deadline: before EPIC-001 closes, or before the first .call, .apply or .bind on Date, WeakRef or FinalizationRegistry, or the first Date subclass, appears in src/core, whichever comes first.
- Until it merges, each src/core review greps the diff for:
  - `\b(Date|WeakRef|FinalizationRegistry)\s*\??\.\s*(call|apply|bind)\b`;
  - `` \b(Date|WeakRef|FinalizationRegistry)\s*(\?\.)?\[\s*["'`](call|apply|bind) ``;
  - `extends Date`.
  After it merges, the `.constructor` grep stays (A1).
- Security/NFR reviews the ticket.
- Risk: QE G2 and the Date subclass route are LOW and accepted until the follow-up lands. The owner is the desk owner, under the LOW/INFO delegation.
