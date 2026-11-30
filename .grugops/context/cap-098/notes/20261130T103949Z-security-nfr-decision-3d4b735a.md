---
id: 20261130T103949Z-security-nfr-decision-3d4b735a
kind: decision
by: security-nfr
at: 2026-11-30T10:39:49.151Z
verified_by: 
confidence: high
refs:
  - CAP-098
  - ADR-0002
  - NFR-01
supersedes: 
seal: sha256:4594efad9c4e97b737e2b8c31548db081c1e3817ff20ad4d0abe1eae2af44fdc
---

CAP-098 Security/NFR review (subtask cap-098-sec). Branch grugops/ticket-to-pr-CAP-098 at 7f2a79b, stacked on CAP-096 399d398. The diff 399d398..7f2a79b is eslint.config.js +7 (1 comment line, 6 entry lines, 0 deleted) and test/lint/core-type-wrapped-builtins.test.ts +236. Config: lean, asvs L1, block_on high, compliance_regime empty. Inputs: the ticket, ADR-0002 (the gf-arch62 lines, the gf-arch60 Q2 "Where A1 starts" text, accepted risk A1), Architect 1bb962eb (gf-arch62), CAP-096 Security/NFR c4a9f2a5, Tech Lead 0b6919b2, engineer f47a5f12, QE 829cd029. NFRs reviewed: NFR-01 (byte-identical output). Probes ran in detached scratch worktrees of 7f2a79b and of 702e4d8/a4ffad5, with this checkout's node_modules (Node v26.12.1, ESLint 10.16.0, typescript-eslint 8.74.0). They were bounded (timeout 300, --max-old-space-size=4096), and the worktrees are removed. Nothing was written to the repository except this note. No board or ticket edit.

## Result: PASS_WITH_RISKS. CAP-098 has no required fix.
- It closes CAP-096 G2 (LOW) and G1 (INFO), and it pins I1 (INFO). QE's G1 level pin is confirmed. The one open item is QE G2 (`Date.call`, `.apply`, `.bind`), which I rate LOW. It is older than CAP-098, which neither opens nor widens it, so it goes to a follow-up and is not folded in (below).
- CAP-098 may move In Security/NFR -> Ready for UAT once the Orchestrator applies the owner's LOW/INFO delegation to the risks below. No Compliance Officer hand-off is needed: compliance_regime is empty and the change handles no personal, financial, health or payment data.

## Verified (evidence)
- Config diff: one entry in coreSyntax, right after the gf-arch60 import-equals entry. The selector matches ADR-0002 gf-arch62 verbatim and the tag is `ADR-0002 rule 1, gf-arch62`. No existing line is deleted or edited, and `@typescript-eslint/no-require-imports` is untouched. `src` diff is empty.
- My run of the branch test file at 7f2a79b: 262 of 262 pass. That is the 135 ticket cases plus QE's 127.
- **CAP-096 G2: closed.** The bare identifier is the node every wrapped form shares. All 20 ticket forms x 4 tier paths, plus 15 QE forms x 6 places, give exactly one tagged report, and src/cli gives none. A wrapped call form (`(Date as any).call(null)`) also gives only the gf-arch62 report.
- **CAP-096 G1: closed.** This covers both the superclass half and the `new` half, including the `TSInstantiationExpression` forms (`new (WeakRef<object>)({})`, `extends (WeakRef<object>)`, `new (FinalizationRegistry<string>)(...)`).
- **I1: pinned, including QE's level pin.** Measured on the three pin texts with a scratch override on the branch config:
  - branch config: `[no-require-imports, 2]` on each;
  - `"warn"`: `[no-require-imports, 1]`, so the QE level cases fail;
  - `"off"` and `["error", { allowAsImport: true }]`: 0 messages, so criterion 4 fails.
  All three ways of loosening the rule are now caught by a failing test. The corrected gf-arch60 Q1 sentence is in ADR-0002.
- Checklist L1: the web, auth, session, data and API items do not apply to a lint-config change. V1.3.2 (`no-eval`, `no-new-func`) is untouched. No new data exposure, since there is no src change. Failure signal: a lint error carrying an ADR tag fails `npm run lint` in CI. That is the right signal for a build-time control.
- Not re-run by me: the full gate (QE: 4704 of 4704 at 7f2a79b, 0 skipped, lint, typecheck and build exit 0). Not checked: the Node 24.11.0 floor and macOS (`UNKNOWN - verify`; lint reads syntax only).

## QE G2: `Date.call(null)`, `Date.apply(null, [])`, `Date.bind(null)()`. LOW (QE's rating confirmed). Older than CAP-098. A fixable selector gap, not A1. Follow-up.
- Reproduced on the 7f2a79b config with 0 policy messages in all 7 src/core places (book, positions, root, context .mts, artifacts .cts, codes.ts, model). tsc exits 0 on a real file in src/core/book. Type-aware eslint gives 0 messages on the `Date.call`, `.apply` and `.bind` lines. Under Node they return the current date string.
- **The same route reaches construction, and QE did not list it.** `new (Date.bind(null))()` gives the current Date. `new (WeakRef.bind(null))(t)` gives a real WeakRef whose `deref()` returns t, and `new (FinalizationRegistry.bind(null))(...)` works the same way. All of these pass tsc, the type-aware lint and every policy rule in every tier. They pass the `new Date()` and gf-arch46 `new WeakRef` bans, which key on `callee.name`.
- **Why it is not A1:** by gf-arch60's definition, A1 starts where the value is passed on (alias, value passing, Reflect). Here the name stays at the use site, and one selector closes it. `Reflect.apply(Date, null, [])` and `Function.prototype.call.call(Date, null)` pass Date as a value, so they stay A1 (measured: 0 messages on both configs).
- **Why LOW:** its reach equals the A1 alias `const D = Date; D()` in every tier, including tier (c). It reaches only names every tier allows. It takes a deliberate line that a diff shows, and it has 0 uses (`git grep` over src on all 114 local branches: 0 hits). This is the same rating as CAP-096 G2 and CAP-077 Q2. Under block_on high it does not block.
- **The other name-keyed bans: the call route does not apply to them** (measured, branch config):
  - Bans keyed on a property (`no-restricted-properties`: `Date.now`, `Math.random`, the tier (c) Math functions, `Atomics.wait` and `waitAsync`, the process and crypto members) keep the banned member expression intact. So `Date.now.call(null)`, `Date.now.bind(null)()`, `Math.random.call(null)`, `Math.random.apply(null, [])`, `Atomics.wait.call(...)`, `Atomics.waitAsync.bind(Atomics)` and `Math.sin.call(null, 1)` (in model) are all refused.
  - The banned globals `performance`, `crypto`, `Intl`, `Temporal` and `fetch`: `no-restricted-globals` sees the identifier, so the `.call` forms are refused.
  - Timers: `setTimeout.call`, `setInterval.apply`, `setImmediate.bind(null)()` and `queueMicrotask.call` are refused by `no-undef` at error level, through the gf-arch40 `coreHostGlobals` allow-list, in book, model and context. Inline disables are off in src/core (`noInlineConfig`), so this holds. It is not a policy rule, though.
  - The Q5 superclass ban: a bound function has no `prototype`, so `extends X.bind(...)` throws at class definition. That is reasoned from the spec, not measured.
  - So the gap is exactly the bans that key on the `callee.name` of a call or `new`: `Date()`, `new Date()`, `new WeakRef` and `new FinalizationRegistry`.
- Near routes the gate already refuses, for the record: `Date.prototype.constructor()` passes the policy rules, but the type-aware layer refuses it (`no-unsafe-call` and `no-unsafe-assignment`, errors). `new Date.prototype.constructor()` fails tsc (TS2351).

### Measured candidate selector (not adopted; it needs an Architect ADR-0002 line and tag first)
One coreSyntax entry, so every tier inherits it:
`MemberExpression[object.type='Identifier'][object.name=/^(Date|WeakRef|FinalizationRegistry)$/]:matches([computed=false][property.name=/^(call|apply|bind)$/], [computed=true][property.value=/^(call|apply|bind)$/], [computed=true][property.quasis.length=1][property.quasis.0.value.cooked=/^(call|apply|bind)$/])`
- **Refused:** 13 forms, each with exactly 1 policy message (the new one) in all 7 src/core places, 0 on the branch config, and 0 in src/cli. The forms:
  - `Date.call(null)`, `Date.apply(null, [])`, `Date.bind(null)()`;
  - `new (Date.bind(null))()`, `new (WeakRef.bind(null))({})`, `new (FinalizationRegistry.bind(null))(...)`;
  - `Date["call"](null)`, ``Date[`apply`](null, [])``, `Date.call.call(Date, null)`, `Date?.call(null)`;
  - `const b = Date.bind(null); new b()`, `Date.bind`, `WeakRef.call`.
- **No double report:** `(Date as any).call(null)` gives only gf-arch62, and `Date.bind(null)()` gives only the new entry. That is because the outer callee is a CallExpression, not a name.
- **Clean (12 controls):** `Date.UTC(...)`, `new Date(0)`, `Date.parse(...)`, `Math.max.apply(null, [1, 2])`, `Array.prototype.slice.call(...)`, `Date.prototype.toISOString.call(new Date(0))`, `o.Date.call()`, a local `call` variable, `o[k]` with `k = 'call'`, `Date.length`, `WeakRef.prototype`, and a wrapped `Number` `.call`. Like gf-arch62, a local binding named `Date` is matched by name.
- **Type-aware `npx eslint --config <candidate> src`:** exit 0, 35 files (31 in src/core), 0 messages, on each of three heads:
  - 7f2a79b;
  - grugops/ticket-to-pr-CAP-093 702e4d8;
  - grugops/ticket-to-pr-CAP-094 a4ffad5. Its head has moved on from 702e4d8.
- **Existing tests:** with the candidate swapped in, `vitest run test/lint test/build` gives 34 files, 1954 of 1954 (1692 + 262), so no existing test breaks.
- **Choices left to the Architect:**
  - keep or drop the template-literal branch (it is cheap and measured clean);
  - keep or drop WeakRef and FinalizationRegistry (I recommend keeping them: one entry closes the bind+new route for all three);
  - whether `Math` and `Atomics` need it: they do not, because neither is callable.

### Recommendation: a follow-up, not folded into CAP-098
- It is older than CAP-098: the CAP-001 `Date()` selector and the gf-arch46 `new WeakRef` selector have both always keyed on `callee.name`. CAP-098 neither opens it nor widens it.
- It is LOW, below block_on high.
- Each lint entry needs an Architect ADR-0002 line and tag first (the CAP-073 R1 procedure).
- Folding it in would reopen dev, QE and Security on a ticket that meets all 7 criteria. This is the CAP-096 precedent.
- The follow-up: the Architect writes one rule 1 line (with the selector above, or a ruling that names it A1). BA/PM then cuts one ticket at P2, with the same deadline shape as CAP-098: before EPIC-001 closes, or before the first such form appears in src/core. It should hold red cases for the 13 forms in every tier, src/cli negatives, the controls, and a type-aware `eslint src` check on the in-flight heads.
- Interim review grep for src/core diffs (it widens QE's to the construction route and string keys): `\b(Date|WeakRef|FinalizationRegistry)\s*\??\.\s*(call|apply|bind)\b` and `` \b(Date|WeakRef|FinalizationRegistry)\s*\[\s*["'`](call|apply|bind) ``.

## Risks for the owner
- **QE G2 (call, apply and bind on Date, WeakRef and FinalizationRegistry): LOW.** Accepted until the follow-up lands. Owner: the desk owner, under the LOW/INFO delegation the Orchestrator applies (as for CAP-073, CAP-077 and CAP-096). Follow-up: the Architect writes the ADR-0002 line, then BA/PM cuts the ticket.
- **Stack order: INFO.** CAP-096 must merge first, then CAP-098 is rebased onto main. If CAP-096 is amended in UAT, T3 must be re-run. Owner: Tech Lead and engineer.
- **The local-binding name match (a wrapped local `Math` or `Date` is refused): INFO.** ADR-0002 gf-arch62 intends it. There are 0 such uses. No action.
- Unverified: the Node 24.11.0 floor and macOS (`UNKNOWN - verify`, CI matrix).
