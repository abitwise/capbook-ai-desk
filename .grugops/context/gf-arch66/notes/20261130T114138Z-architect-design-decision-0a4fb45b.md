---
id: 20261130T114138Z-architect-design-decision-0a4fb45b
kind: decision
by: architect-design
at: 2026-11-30T11:41:38.703Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-100
  - NFR-01
supersedes: 
seal: sha256:6c01c72585a22de320801f9d1d7e2d1f6a070e8f4c4f64b1d7b231b7c634d5ae
---

Architect/Design ruling, subtask gf-arch66: the CAP-100 Security/NFR follow-up (context cap-100, Security/NFR note 20261130T112629Z-security-nfr-decision-70b4d4ed, QE note 20261130T111636Z-qe-e2e-decision-f5945d77). ADR-0002 is amended. The lines are marked "(gf-arch66)": the Status paragraph, the rule 2 locale list, the rule 2 bullet, the provider re-list, Alternatives, Consequences and Rollback. Inputs: the two notes, and the ADR-0002 gf-arch60 Q2, gf-arch62 and gf-arch63 lines. Only ADR-0002 was edited. No board, ticket or queue edit.

## Ruling: adopt S2, adjusted. Within the rules.
- One rule 1 entry closes QE G1, QE G2 and Security/NFR G2b. It adds one check and relaxes nothing. It refuses no `src` blob on any of the 117 local branches, and no existing test changes. So it is not a `Fundamental:` change.
- Adjustment 1: the locale branch has no depth limit. S2 read the locale name only one wrapper down. A third branch one level deeper still lets a third wrapper through. Measured: `"a"[(("localeCompare" as const) satisfies "localeCompare") satisfies "localeCompare"]("b")` passes tsc and the type-aware lint on 3b1fe93, and under Node it reads the locale. A `:has` branch closes every depth with one report.
- Adjustment 2, found in this measurement: `toLocaleTimeString` joins the locale bans. `new Date(0).toLocaleTimeString()` passes every policy rule on 3b1fe93. Under Node with TZ=UTC it gives `12:00:00 AM` under en_US and `00:00:00` under de_DE and tr_TR. It has 0 uses in src on 117 branches.
- Not added: `toLocaleUpperCase` and `toLocaleLowerCase`. Measured on Node v26.12.1, `"i".toLocaleUpperCase()` gives `I` under en-US, tr-TR and az-AZ. ECMA-402 lets the no-argument form use the default locale, and the Node 24.11.0 floor is `UNKNOWN - verify`. Open item for Security/NFR to rate.

## Exact entry
- Tier: `coreSyntax`. Every tier inherits it: tier (a) spreads coreSyntax, tier (b) takes it, and modelSyntax spreads it.
- Rule: `no-restricted-syntax`. Placement: right after gf-arch63 entry 2 (the Date subclass entry), so it is the last coreSyntax entry.
- Selector:
  `MemberExpression[computed=true][property.type=/^(TSAsExpression|TSSatisfiesExpression|TSTypeAssertion|TSNonNullExpression)$/]:matches([object.type='Identifier'][object.name=/^(Date|Math|Atomics|WeakRef|FinalizationRegistry)$/], :has(:matches(TSAsExpression, TSSatisfiesExpression, TSTypeAssertion, TSNonNullExpression):matches([expression.value=/^(localeCompare|toLocaleString|toLocaleDateString|toLocaleTimeString)$/], [expression.quasis.length=1][expression.quasis.0.value.cooked=/^(localeCompare|toLocaleString|toLocaleDateString|toLocaleTimeString)$/])))`
- Message: "No type-wrapped key on Date, Math, Atomics, WeakRef or FinalizationRegistry, and no type-wrapped locale method key, in src/core; it hides the clock, randomness, timer, call and locale bans (ADR-0002 rule 1, gf-arch66, NFR-01)."
- Tag: `ADR-0002 rule 1, gf-arch66`.
- Optional comment line above it: "A type wrapper on a literal key hides it from the key-reading bans."
- Second change: in `coreProperties`, the locale array becomes `["localeCompare", "toLocaleString", "toLocaleDateString", "toLocaleTimeString"]`. The message is unchanged. Prettier reflows the array onto separate lines.

## Red-first cases (in a new test/lint file, CAP-100 harness)
Each case gives exactly 1 policy message in book, context .mts, artifacts .cts and model, and 0 in src/cli. Measured in seven places: book, positions, the src/core root, context, artifacts, codes.ts and model. Each gives 0 on the unchanged 3b1fe93 config.
- **G1 (12).** `Date["call" as const](null)`, `Date["call" satisfies "call"](null)`, `Date[<const>"call"](null)`, ``Date[`apply` as const](null, [])``, `new (Date["bind" as const](null))()`, `(t: object) => new (WeakRef["bind" as const](null))(t)`, ``FinalizationRegistry[`bind` as const]``, `WeakRef["call" as const]`, `Date?.["call" as const](null)`, `Date[("call" as const) satisfies "call"](null)`, `Date["call"!](null)`, `Date[(("call" as const) satisfies "call") satisfies "call"](null)`.
- **G2 (10).** `Date["now" as const]()`, `Date["now" satisfies "now"]()`, `Date[<const>"now"]()`, `Math["random" as const]()`, ``Math[`random` as const]()``, `Math?.["random" as const]()`, `Atomics["wait" as const]`, `Atomics["waitAsync" satisfies "waitAsync"]`, `Math["sin" as const](1)`, `Math[("random" as const) as "random"]()`.
- **G2b (11).** `"a"["localeCompare" as const]("b")`, ``"a"[`localeCompare` as const]("b")``, `(s: string) => s?.["localeCompare" as const]("b")`, `new Date(0)["toLocaleString" as const]()`, `new Date(0)["toLocaleDateString" as const]()`, `(n: number) => n["toLocaleString" satisfies "toLocaleString"]()`, `(n: number) => n[<const>"toLocaleString"]()`, `"a"[("localeCompare" as const) satisfies "localeCompare"]("b")`, ``"a"[(`localeCompare` as const) satisfies "localeCompare"]("b")``, `"a"[(("localeCompare" as const) satisfies "localeCompare") satisfies "localeCompare"]("b")`, `"a"["localeCompare"!]("b")`.
- **Refused on purpose (4).** `Math["max" as const](1, 2)`, `Date["UTC" as const](2020, 0, 1)`, `WeakRef["prototype" as const]` and `(k: "max" | "min") => Math[k as "max"](1, 2)`.
  - A literal key already has its literal type, so the wrapper adds no type information. The unwrapped form stays allowed.
  - This applies the gf-arch62 "any position" principle.
  - Recorded in ADR-0002 as intended refusals.
- **Extra (6).** `new Date(0)["toLocaleTimeString" as const]()`, ``new Date(0)[`toLocaleTimeString` satisfies "toLocaleTimeString"]()``, `Date["toLocaleString" as const]()`, `Math[("toLocaleString" as const) satisfies "toLocaleString"]()` (1 report, so no double report between the branches), `("localeCompare" as const)[0 as number]` (`:has` also looks into the object; contrived and harmless), `(o: Record<string, () => number>) => o["localeCompare" as string]!()`.
- **`toLocaleTimeString` (3).** `new Date(0).toLocaleTimeString()`, `new Date(0)?.toLocaleTimeString()`, `new Date(0)["toLocaleTimeString"]()`. Each gives exactly 1 message: `no-restricted-properties`, with the existing locale message.

## Controls
These give 0 policy messages in all eight places, before and after the change:
- `Math["max"](1, 2)`, `Date["UTC"](2020, 0, 1)`, `const k = "max" as const; Math[k](1, 2)`;
- `o[k as keyof typeof o]`, `a[i!]`, `o["a" as const]`, `a[0 as number]`, `{ ["a" as const]: 1 }`;
- `{ a: "x" } as const satisfies Record<string, string>`, `type M = (typeof Math)["max"]`, `Math.floor(1.5)`, `new Date(0)`, `x["length" as const]`;
- `(x as Record<string, number>)[k as "a"]`, `f("localeCompare")[k as 0]`;
- `const k = "localeCompare" as const; "a"[k]("b")`, `{ m: "toLocaleString" as const }`, `s[k as "localeCompare"]("b")`;
- `new Date(0).toISOString()`, `"i".toLocaleUpperCase()`;
- the six G3 forms below.

## G3: Still A1 (ADR-0002 line added)
- A key built by an expression is A1: a template with a substitution or a ternary.
  - Template forms: ``Date[`ca${"ll"}`](null)``, ``Date[`n${"ow"}`]()``, ``Math[`rand${"om"}`]()``, ``"a"[`locale${"Compare"}`]("b")``.
  - Ternary forms: `(c: boolean) => Date[c ? "call" : "call"](null)`, `(c: boolean) => "a"[c ? "localeCompare" : "localeCompare"]("b")`.
- Why: an expression passes the key on, as in gf-arch60 Q2. Closing it would need a deny-list of expression shapes.
- Nothing is pinned. Review reads such keys.

## Measured 2026-11-30
ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1. Every command ran under `timeout 300` and `--max-old-space-size=4096`. The scratch worktree was a detached worktree of local main 3b1fe93 using this checkout's node_modules. It is removed.
- **Type-aware `npx eslint src eslint.config.js`** with the candidate config: exit 0 and 0 messages on five trees.
  - 3b1fe93: 35 files, 31 in src/core.
  - The src of grugops/ticket-to-pr-CAP-094 at 8333e22, CAP-097 at ab23d00 and CAP-099 at 171d76b: 35 files and 31 in src/core each. The CAP-099 head moved from 625bc44.
  - The src of CAP-010 at dddab88: 34 files, 30 in src/core.
- **`vitest run test/lint test/build`** with the candidate config: 35 files, 2401 of 2401 pass, with nothing edited.
- **Harness sweep** (disableTypeChecked lintText) of all 119 distinct src blobs (96 in src/core) on the 117 local branches against the 3b1fe93 config: 0 gf-arch66 reports, 0 changes in any blob's policy-message count, 0 fatal.
- **`git grep` of src on every branch:**
  - For a quoted key followed by `as`, `satisfies` or `!` (nested parentheses allowed): 0 hits.
  - For locale method names: only the comment in src/core/model/order.ts.
- **Runtime under Node, depth-3 wrapped forms:**
  - `toLocaleString` gives `1,234.5` under en_US, `1.234,5` under de_DE and `1 234,5` under sv_SE.
  - `localeCompare("ä", "z")` gives -1 under en_US and de_DE, and 1 under sv_SE.
- **Rejected candidates (measured):**
  - S2 as is: misses the two-wrapper `satisfies` locale key.
  - S2 plus one deeper branch: misses three wrappers.
  - Wrapped locale literal in any position: reports `Math["toLocaleString" as const]()` twice, and refuses the A1 binding `const k = "localeCompare" as const`.
- **Not checked:** the Node 24.11.0 floor and macOS (`UNKNOWN - verify`; the lint reads syntax only).

## Follow-up and deadline
- BA/PM cuts one ticket at P2 (LOW).
  - Scope: eslint.config.js only (the entry and the one array name), plus a new test file with the cases above, red first.
  - No src change and no existing test change.
  - It branches from local main 3b1fe93 or later.
- Deadline: before EPIC-001 closes, or before the first type-wrapped computed key or the first `toLocaleTimeString` appears in src/core, whichever comes first.
- Interim review grep for each src/core diff: `` \[\s*(<[A-Za-z]+>\s*)?\(*\s*["'`][^]"'`]*["'`]\s*\)*\s*(as|satisfies|!) `` and `toLocaleTimeString`. The `.constructor` grep stays.
- Security/NFR reviews it. It closes CAP-100 QE G1, G2 and G2b. G3 stays A1.
- Open item for Security/NFR: rate `toLocaleUpperCase` and `toLocaleLowerCase` (above).
