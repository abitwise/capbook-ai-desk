---
id: 20261130T095915Z-security-nfr-decision-c4a9f2a5
kind: decision
by: security-nfr
at: 2026-11-30T09:59:15.205Z
verified_by: 
confidence: high
refs:
  - CAP-096
  - ADR-0002
  - NFR-01
  - NFR-08
supersedes: 
seal: sha256:fe373f6869091fc0a2be52b93c704dd48f7cb89b84779a419a0680cfca3878aa
---

CAP-096 Security/NFR review (subtask cap-096-sec). Branch grugops/ticket-to-pr-CAP-096 at 399d398 (3 commits on main 3c2a883: eslint.config.js +32, test/lint/core-alias-routes.test.ts +289). Config: lean, asvs L1, block_on high, compliance_regime empty. Inputs: the ticket, ADR-0002 (gf-arch11, gf-arch26, gf-arch60 lines, accepted risk A1), Architect b6c7ae26, Tech Lead 4582326f, engineer 089fe492, QE 2bad3f9d (G1, G2, I1), CAP-077 Security/NFR 33623334. NFRs reviewed: NFR-01 (byte-identical output), NFR-08 (no network except provider and notifier). Probes ran in a detached worktree of 399d398 under the session scratchpad with this checkout's node_modules (Node v26.12.1, ESLint lintText harness with disableTypeChecked, plus type-aware eslint and Node type stripping). The worktree is removed. Nothing written to the repository except this note; no board or ticket edit.

## Result: PASS_WITH_RISKS
CAP-096 has no required fix. It only adds checks:
- `git diff 3c2a883..399d398 -- src` is empty. Only the two named files change.
- The config diff adds 32 lines and deletes or edits none. The five selectors match the ADR-0002 gf-arch60 text verbatim. Q1 and Q5 sit in coreSyntax (Q5 right after G7), and Q2 plus both Q3 entries sit in processSyntax. The tags are right (rule 2 gf-arch60, and rule 1 gf-arch60 for Q5).
- The new test file passes 205 of 205 at 399d398 (my run).
- It closes the Q1 R1-class route to `Date` (NFR-01) and `fetch` (NFR-08) in every tier. It also closes Q2, Q3 and the direct Q5 form.

G1 (INFO), G2 (LOW) and I1 (INFO) are all below block_on high. None is opened or widened by CAP-096: the G1 forms passed before as well, because the whole subclass form passed. CAP-096 may move In Security/NFR -> Ready for UAT once the Orchestrator applies the owner's delegation for LOW and INFO to the risks below. None of the three is folded in.

## Verified (evidence)
- QE's G1 and G2 reproduced on the 399d398 config: 0 policy messages in book, model and context (.ts), and none in src/cli. Forms:
  - G1: `extends (WeakRef satisfies WeakRefConstructor)<object>`, `extends (WeakRef as new (t: object) => WeakRef<object>)`, `extends WeakRef!<object>`, `extends (<WeakRefConstructor>WeakRef)`, a FinalizationRegistry class expression with `satisfies`, `new (WeakRef satisfies WeakRefConstructor)({})` and `new (FinalizationRegistry as any)(…)`.
  - G2: `(Date satisfies DateConstructor).now()`, `new (Date satisfies DateConstructor)()`, `(Date satisfies DateConstructor)()`, `(Math satisfies Math).random()`, `(Math as Math).random()`, `Math!.random()`, `(Math satisfies Math).sin(1)` (a tier (c) Math-function ban) and `(Atomics satisfies typeof Atomics).wait`.
- Run time (Node type stripping): the G1 subclass and the wrapped `new` yield real WeakRef instances, and `.deref()` returns the target. The G2 forms return a clock number, a random number and the current date.
- Not affected by G2: `(crypto satisfies Crypto).randomUUID()` and `(performance satisfies Performance).now()`. Both are still refused by no-restricted-globals and no-undef, because those rules see the identifier reference whatever wraps it. The gap is limited to rules that key on `object.name` or `callee.name` (no-restricted-properties and the no-restricted-syntax selectors) for names a tier allows: Date, Math, Atomics, WeakRef and FinalizationRegistry.
- A1 reference: `const D = Date; D.now()` and `const M = Math; M.random()` pass in book, model and context, as ADR-0002 A1 says.
- Checklist (L1): the web, auth, data and API items do not apply to a lint-config change. V1.3.2 (no-eval and no-new-func) is untouched, since no existing config line is edited.
- Not re-run by me: the full gate (QE: 4442 of 4442, 0 skipped, lint, typecheck and build exit 0 at 399d398), and the in-flight branch lint (engineer: CAP-093 aeb5641 clean). Not checked: the Node 24.11.0 floor and macOS (`UNKNOWN - verify`; lint reads syntax only).

## Ratings and recommendation per item
### G1: type-wrapped WeakRef or FinalizationRegistry as superclass or `new` target. INFO (QE's rating confirmed). A fixable selector gap, not A1. Follow-up, not folded.
- Why not A1: the ADR's own gf-arch60 Q2 text says a type wrapper "changes no value … it is not an alias". The Q5 bullet names only `Reflect.construct` and an alias as A1.
- Why INFO: the reach is garbage-collection timing (NFR-01) through a deliberate, unusual line that a diff shows. 0 uses. The same reach is already open under A1 (`const W = WeakRef; new W(o)`).
- The `new` half predates CAP-096 (the G7 entry, gf-arch46). The superclass half was open before CAP-096 too, because then the whole subclass passed.
- Fix: covered by the single G2 entry below.

### G2: a type wrapper around Date, Math, Atomics, WeakRef or FinalizationRegistry hides the clock, randomness, timer, GC and tier (c) Math bans in every tier. LOW (QE's rating confirmed). Predates CAP-096. A fixable selector gap by the ADR's Q2 definition, not A1. Follow-up, required item in it.
- Reach: NFR-01 in every tier, including tier (c). This covers the Math functions whose results the spec does not fix (`(Math satisfies Math).sin`), not only `Date.now` and `Math.random`.
- Why LOW and not higher: the reach equals the A1 alias (`const D = Date; D.now()`) in every tier. Date, Math and Atomics are names each tier allows, so unlike Q1 it reaches no name a tier bans. A deliberate line is needed, a diff shows it, and 0 uses exist. This is the same rating and reasoning as CAP-077 Q2.
- Fix (measured, not adopted; it needs an Architect ADR-0002 line and tag first): one coreSyntax entry, so every tier inherits it, the Q2 selector generalised to the allowed built-ins whose members or construction are banned:
  `:matches(TSAsExpression, TSSatisfiesExpression, TSNonNullExpression, TSTypeAssertion)[expression.type='Identifier'][expression.name=/^(Date|Math|Atomics|WeakRef|FinalizationRegistry)$/]`
  - It refused all 15 G1 and G2 forms above in book, model and context, and nothing in src/cli.
  - Controls stay clean: `{…} as const satisfies Record<…>` (the codes.ts:83 and book/adopt.ts:76 shape), `new Date(0) as Date`, `x as Date`, `WeakRef.prototype`, `Math.max(1, 2) as number` and `Date.UTC(…) satisfies number`. The entry keys on the wrapped identifier, so the legitimate `satisfies` uses are not touched and no blanket `satisfies` ban is needed.
  - Type-aware `eslint src eslint.config.js` with the entry added at 399d398: exit 0, 36 files (31 in src/core), 0 messages.
  - It also closes G1, both halves.
- Interim review grep for src/core diffs until it lands: `(Date|Math|Atomics|WeakRef|FinalizationRegistry)` followed by `as`, `satisfies` or `!`, or preceded by `<…>`.

### I1: the ADR gf-arch60 Q1 sentence on the `.cts` `import x = require("…")` form. INFO (doc accuracy). Effective control is in place. Follow-up (Architect ADR line), not folded: the ticket's Out of scope names this form.
- Confirmed: in a tier (a) `.cts` (book), `import p = require("node:process"); p.env` gives only `@typescript-eslint/no-require-imports`, not no-restricted-imports. In tiers (b) and (c), no-restricted-imports also fires.
- Correction to QE: `const p = require("process")` in a tier (a) `.cts` IS refused by a policy rule. no-restricted-globals fires on `require` ("No module loaders in src/core", gf-arch14, NFR-08), and so do no-require-imports and no-undef. Only the import-equals require form depends on no-require-imports alone.
- The gate still fails it: no-require-imports is error-level in the recommended set, and noInlineConfig stops an inline disable in src/core. The control is not a policy rule, though, and no gf-arch test pins it for this form. Turning off or loosening that rule (for example `allowAsImport`) would reopen the route silently.
- Reach: `process` under another name in tier (a). That equals the Q3 renamed-default class that gf-arch60 closed for ImportDeclaration, and it equals A1 for a tier (a) alias. The import-boundary checker reads the specifier but does not ban node:process.
- Recommendation (Architect): correct the Q1 sentence to name no-require-imports as the tier (a) control for node:process. Optionally pin it with one lint case asserting `@typescript-eslint/no-require-imports` in `src/core/book/x.cts`, or add a processSyntax twin of Q3 for `TSImportEqualsDeclaration` with an external `node:process` or `process` reference. Either can ride in the G2 follow-up.

## Fold or follow-up
One follow-up ticket (BA/PM cuts it), P2 (G2 LOW is the driver, like CAP-077 Q2), after one Architect ADR-0002 line:
- G2 entry (required in it), which also closes G1;
- the I1 ADR correction and the optional pin.

Not folded into CAP-096, for these reasons:
- none is introduced or widened by CAP-096;
- all are LOW or INFO under block_on high;
- each lint entry needs an Architect ruling and tag first (the CAP-073 R1 procedure);
- folding would reopen dev, QE and Security on a ticket that meets all 9 criteria.

Suggested deadline: before EPIC-001 closes, or before the first type-wrapped Date, Math, Atomics, WeakRef or FinalizationRegistry appears in src/core, whichever comes first.

## Risks for the owner
- G2 LOW: accepted with the follow-up.
- G1 INFO: accepted with the follow-up.
- I1 INFO: accepted. The control is effective through no-require-imports; the ADR wording is corrected in the follow-up.
- Named owner: the owner, under the delegation the Orchestrator applies to LOW and INFO (as for CAP-073 and CAP-077). Follow-up: BA/PM cuts it, and the Architect writes the ADR-0002 line.
- No Compliance Officer hand-off: compliance_regime is empty and the change handles no personal, financial, health or payment data.
- Board: the next move is In Security/NFR -> Ready for UAT. The Orchestrator makes it.
