---
id: 20261130T100903Z-architect-design-decision-1bb962eb
kind: decision
by: architect-design
at: 2026-11-30T10:09:03.781Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-096
supersedes: 
seal: sha256:0669a5018c7f879bfba407827ac1fadd935c7db8cfe585036276f109afeb6d76
---

gf-arch62 Architect/Design ruling on the CAP-096 Security/NFR follow-up (context cap-096, Security/NFR note 20261130T095915Z-security-nfr-decision-c4a9f2a5; QE note 20261130T095426Z-qe-e2e-decision-2bad3f9d). ADR-0002 is amended. The new text is marked "(gf-arch62)": a Status paragraph, a rule 2 bullet, the corrected Q1 sentence, a provider-exception line, six Alternatives lines, one corrected gf-arch60 Alternatives line, one Consequences entry and one Rollback line. Only memory-bank/50-decisions/ADR-0002-determinism-enforcement.md changes. No ticket, board or code is edited.

## Ruling: within the rules
It adds one check and pins one existing control, and it relaxes nothing. It refuses no src/core blob on any of the 111 local branches, and no existing test changes. So it is not a Fundamental: change.

## G2 (LOW) and G1 (INFO): adopted, required
One no-restricted-syntax entry in coreSyntax, right after the gf-arch60 import-equals entry. Every tier inherits it: tier (a) spreads coreSyntax before processSyntax, tier (b) takes coreSyntax, and modelSyntax spreads it. The tag is "ADR-0002 rule 1, gf-arch62", and the message cites NFR-01. The exact selector:

:matches(TSAsExpression, TSSatisfiesExpression, TSNonNullExpression, TSTypeAssertion, TSInstantiationExpression)[expression.type='Identifier'][expression.name=/^(Date|Math|Atomics|WeakRef|FinalizationRegistry)$/]

- It is the Security/NFR selector plus TSInstantiationExpression. Measured: the Security/NFR selector misses three forms, `new (WeakRef<object>)({})`, `class X extends (WeakRef<object>) {}` and `new (FinalizationRegistry<string>)(() => 0)`. They pass tsc and type-aware eslint, where not even no-unnecessary-type-assertion reports them. Run under Node, they give real WeakRef instances (`deref()` returns the target).
- `Date<never>`, `Math<number>` and `Atomics<number>` fail tsc (TS2635). So the gf-arch60 Q2 process selector stays unchanged.
- Why these five names: every tier allows them by name, and a rule bans them by name in some position. `performance` and `crypto` are banned globals, and no-restricted-globals sees them inside any wrapper. `process` has gf-arch60 Q2 in tier (a) and is banned in tiers (b) and (c). The locale bans name no object. A name that later joins a name-keyed ban on an allowed built-in joins this regex in the same amendment.
- Still A1: an alias, value passing, Reflect.construct and a computed key.

## I1 (INFO): the sentence is corrected, pinned by lint cases, no selector
- Corrected: the gf-arch60 Q1 "Not refused by it" sentence, and the gf-arch60 Q1 Alternatives reason, which said the same thing.
- What the corrected text says: no-restricted-imports reads an import-equals require as a whole-module import with no names. So it refuses a module that a tier bans outright. It does not apply an import-name allow-list.
- Measured in .cts:
  - `import p = require("node:process")` in tier (a) gives only @typescript-eslint/no-require-imports.
  - `import c = require("node:crypto"); c.randomUUID()` gives only no-require-imports in EVERY tier (book, artifacts, model). This form is new; Security/NFR did not list it. It is the same class and the same INFO rating, and the same control refuses it.
  - `import h = require("node:http")` gives no-restricted-imports in every tier.
  - In artifacts and model, node:process gives no-restricted-imports plus no-require-imports.
  - `const p = require("process")` gives no-restricted-globals (gf-arch14), no-undef and no-require-imports.
  - no-require-imports refuses every import-equals require in src/core, a local `./m.cjs` included.
- Pin: lint cases that each assert exactly the rule id @typescript-eslint/no-require-imports and no policy message:
  - `import p = require("node:process");\nexport const e = p.env;` in src/core/book/x.cts;
  - `import c = require("node:crypto");\nexport const r = c.randomUUID();` in src/core/book/x.cts and src/core/model/x.cts.
  - They pass today by design: they are a pin, not red first. To red-check them, remove the rule in a scratch config copy.
- Why no selector: either option (a processSyntax twin of Q3 for TSImportEqualsDeclaration, or a coreSyntax entry for the external form) would put a second report on every such line. That is the gf-arch60 Q1 alternative's reason.

## Measurement
- Setup: ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1. A detached worktree of CAP-096 399d398 (local main 3c2a883 plus the CAP-096 config and test file, with no src diff) under the session scratchpad, with this checkout's node_modules. It is removed. Candidate config = 399d398 config + the entry above.
- Type-aware `npx eslint src eslint.config.js`: exit 0, 36 files (31 in src/core), 0 messages.
- test/lint + test/build: 33 files, 1692 of 1692 pass, unedited.
- Harness over all 90 distinct src/core blobs on the 111 local branches: 0 gf-arch62 reports, 0 fatal. So it refuses nothing in src today.
- Refused: 20 forms. Each gives exactly 1 policy message (the gf-arch62 one, so no double report) in book, positions, the src/core root, context (.mts), artifacts (.cts), codes.ts and model. src/cli gives 0. The forms:
  - the 15 Security/NFR G1 and G2 forms;
  - (Atomics as any).wait, (<any>Atomics).waitAsync and (Date as unknown as DateConstructor).now();
  - the two instantiation forms.
- Red first: on the unchanged 399d398 config, all 20 forms give 0 policy messages in all 8 places.
- Controls, 0 policy messages in all 8 places:
  - { a: 1 } as const satisfies Record<string, number> (the codes.ts:83 and book/adopt.ts:76 shape);
  - new Date(0) as Date, x as Date, Date.UTC(2020, 0, 1) satisfies number, Date.prototype as object;
  - WeakRef.prototype, Math.max(1, 2) as number, Math.max as (...) => number, Atomics.load as unknown;
  - new Date(0), Math.floor(1.5), type W = WeakRef<object>, x instanceof WeakRef;
  - [1] as number[], { Date: 1 } satisfies object;
  - the A1 alias const D = Date; D.now().

## Red-first test cases (BA/PM words them; a new file under test/lint/, with the CAP-096 harness)
- Each of the 20 refused forms in src/core/book/x.ts, src/core/context/x.mts, src/core/artifacts/x.cts and src/core/model/x.ts gives exactly one policy message, the no-restricted-syntax one with the gf-arch62 tag. The same text in src/cli/x.ts gives none.
- The controls above give no policy message in src/core/book/x.ts and src/core/model/x.ts.
- The three I1 pin cases.

## Follow-up and deadline
- One follow-up ticket. BA/PM cuts it, at P2. This ruling edits no ticket.
- Scope: it touches eslint.config.js (one coreSyntax entry) and adds a new test/lint file. No existing test and no src file changes.
- Base: it branches from local main after CAP-096 merges. If it is cut earlier, it stacks on grugops/ticket-to-pr-CAP-096 399d398.
- Deadline: before EPIC-001 closes, or before the first type-wrapped Date, Math, Atomics, WeakRef or FinalizationRegistry appears in src/core, whichever comes first.
- Interim review grep for src/core diffs: the five names followed by as, satisfies, ! or <...>), or preceded by <...>. Also check any change to @typescript-eslint/no-require-imports in eslint.config.js.
- Security/NFR reviews it. It closes CAP-096 G2, G1 and I1.

## Also repaired
The gf-arch60 edit (c782952) dropped the first five words of the rule 2 sentence "The price provider (M2) will live in src/core/prices/providers/ ...". They are restored, with a (gf-arch62) repair marker.

Not checked: the Node 24.11.0 floor and macOS (UNKNOWN - verify; lint reads syntax only). The concurrent CAP-093 yaml.ts work is not touched.
