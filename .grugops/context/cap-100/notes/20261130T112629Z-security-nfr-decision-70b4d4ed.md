---
id: 20261130T112629Z-security-nfr-decision-70b4d4ed
kind: decision
by: security-nfr
at: 2026-11-30T11:26:29.674Z
verified_by: 
confidence: high
refs:
  - CAP-100
  - ADR-0002
  - NFR-01
supersedes: 
seal: sha256:908bd0dddb64e3b09e7f06fba7e960981e4ce8bcc7d277f4590f12337dfc1a42
---

CAP-100 Security/NFR review (subtask cap-100-sec). Branch grugops/ticket-to-pr-CAP-100 at bbd6322, on local main 9990a2e. The diff main...bbd6322 has two files: eslint.config.js +13 (1 comment line, 2 entries, 0 deleted or edited) and test/lint/core-call-apply-bind.test.ts +241. Config: lean, asvs L1, block_on high, compliance_regime empty. Inputs: the ticket, the ADR-0002 lines marked gf-arch63 and gf-arch62, the gf-arch60 Q2 "Where A1 starts" text, Architect 06800d2c (gf-arch63), CAP-098 Security/NFR 3d4b735a, Tech Lead 5d4a5850, engineer 87321422, QE f5945d77. NFR reviewed: NFR-01 (byte-identical output). Probes ran in one detached scratch worktree of bbd6322 with this checkout's node_modules (Node v26.12.1, ESLint 10.16.0, typescript-eslint 8.74.0). Every command was bounded (timeout 300, --max-old-space-size=4096). The worktree is removed. Nothing was written to the repository except this note. No board or ticket edit.

## Result: PASS_WITH_RISKS. CAP-100 has no required fix.
- It closes CAP-098 G2 (call, apply and bind on Date, WeakRef and FinalizationRegistry, including bind followed by new) and the Date subclass route, for every form the ADR ratified. That covers the dot, string-literal and one-quasi template keys, optional chaining, parentheses and every class form.
- QE G1 and G2 are confirmed LOW. I widen G2 to the locale property bans (G2b below), also LOW. QE G3 is INFO and reads as A1. None reaches block_on high.
- None needs a change in CAP-100. One coreSyntax entry closes G1, G2 and G2b together. It goes to a follow-up, after an Architect ADR-0002 line (below).
- CAP-100 may move In Security/NFR -> Ready for UAT once the Orchestrator applies the owner's LOW/INFO delegation to the risks below. No Compliance Officer hand-off is needed: compliance_regime is empty, and the change handles no personal, financial, health or payment data.

## Verified (evidence)
- Config diff: both selectors and both messages match ADR-0002 gf-arch63 verbatim. They sit right after the gf-arch62 entry, entry 1 first, and carry the tag `ADR-0002 rule 1, gf-arch63`. No existing line changed. `git diff main -- src` is empty.
- My run of the branch test file at bbd6322: 447 of 447 pass (the 187 ticket cases plus QE's 260).
- Type-aware `npx eslint src eslint.config.js` with the bbd6322 config: exit 0 with 0 messages on the src of bbd6322 (35 files, 31 in src/core), of grugops/ticket-to-pr-CAP-094 at 8333e22, of CAP-097 at ab23d00 and of CAP-099 at 625bc44 (35 files, 31 in src/core, each).
- Checklist L1: the web, auth, session, data and API items do not apply to a lint-config change. There is no new data exposure, because there is no src change. Failure signal: a lint error tagged with the ADR fails `npm run lint` in CI. That is the right signal for a build-time control.
- Not re-run by me: the full gate (QE: 5238 of 5238 at bbd6322, 0 skipped; lint, typecheck and build exit 0). Not checked: the Node 24.11.0 floor and macOS (`UNKNOWN - verify`; lint reads syntax only).

## QE G1: a type-wrapped literal key on entry 1's names. LOW (QE's rating confirmed). A fixable selector gap, not A1.
- Reproduced on the bbd6322 config. Each of these gives 0 policy messages in all 7 src/core places (book, positions, the src/core root, context .mts, artifacts .cts, codes.ts, model):
  - `Date["call" as const](null)`, `Date["call" satisfies "call"](null)`, `Date[<const>"call"](null)`, ``Date[`apply` as const](null, [])``;
  - `new (Date["bind" as const](null))()`, `new (WeakRef["bind" as const](null))(t)`, ``FinalizationRegistry[`bind` as const]``, `WeakRef["call" as const]`;
  - `Date?.["call" as const](null)`, the nested `Date[("call" as const) satisfies "call"](null)`, and `Date["call"!](null)`. The last one is refused by the type-aware no-unnecessary-type-assertion (QE).
- In a real src/core/book file, tsc exits 0 and the type-aware lint gives 0 messages on `Date["call" as const](null)`, `new (Date["bind" as const](null))()` and the nested satisfies form. Under Node, `Date["call" as const](null)` returns the current date string.
- **Why it is not A1:** both the name and the literal key stay at the use site, and the wrapper changes no value. This is the gf-arch62 syntax variant, moved from the object to the key. The gf-arch60 Q2 test ("an expression passes the value on") does not apply.
- **Why LOW:** its reach equals the A1 alias `const D = Date; D.call(null)`. It takes a deliberate line that shows in a diff. It has 0 uses: a git grep of src on all 119 local branches finds 0 type-wrapped literal bracket keys. The engineer is not at fault: the selector is the ratified text.

## QE G2: a type-wrapped literal key on the property bans. LOW (QE's rating confirmed). Older than CAP-100. A fixable selector gap, not A1.
- Reproduced with 0 policy messages in all 7 places: `Date["now" as const]()`, `Date["now" satisfies "now"]()`, `Date[<const>"now"]()`, `Math["random" as const]()`, ``Math[`random` as const]()``, `Math?.["random" as const]()`, `Atomics["wait" as const]`, `Atomics["waitAsync" satisfies "waitAsync"]`, and `Math["sin" as const](1)` in model.
- The cause: no-restricted-properties reads only a literal key or a template key with no expressions. It has been like this since the CAP-001 property bans.
- tsc exits 0 and the type-aware lint gives 0 messages on `Date["now" as const]()` and `Math["random" as const]()` (real file in a scratch src/core/book). The nested `Math[("random" as const) as "random"]()` is refused by type-aware no-unnecessary-type-assertion. Under Node they give a clock number and a random number.
- **G2b (Security/NFR widening, not in the QE note): the locale bans have the same gap.**
  - These give 0 policy messages in all 7 places on the bbd6322 config: `"a"["localeCompare" as const]("b")`, ``"a"[`localeCompare` as const]("b")``, `(s: string) => s?.["localeCompare" as const]("b")`, `new Date(0)["toLocaleString" as const]()`, `new Date(0)["toLocaleDateString" as const]()` and `(n: number) => n["toLocaleString" satisfies "toLocaleString"]()`.
  - In a real file, tsc and the type-aware lint pass them.
  - Under Node the output depends on the host locale (measured): `(1234.5)["toLocaleString" satisfies "toLocaleString"]()` gives `1,234.5` under en_US and `1.234,5` under de_DE. `"ä".localeCompare("z")` gives -1 under en_US and de_DE, and 1 under sv_SE. That breaks NFR-01 directly.
  - The nested `as` form (`"a"[("localeCompare" as const) as "localeCompare"]`) is already refused by no-unnecessary-type-assertion.
- Why LOW: its reach equals the A1 forms (`const k = "localeCompare"; s[k](t)`, an alias of the method). It reaches no name that a tier allows only through this route. It has 0 uses: 0 type-wrapped literal keys and 0 string-literal locale keys in src on 119 branches.
- Unaffected, measured or by rule: `process`, because processSyntax refuses every computed member in tier (a) and tiers (b) and (c) ban the global; `performance`, `crypto`, `Intl` and `Temporal`, because they are banned globals. The gap is exactly the bans that read a key by literal value: no-restricted-properties (`Date.now`, `Math.random`, the tier (c) Math functions, `Atomics.wait` and `waitAsync`, and the locale methods), plus gf-arch63 entry 1.

## QE G3: a key built by an expression. INFO. A1 by the gf-arch60 Q2 definition.
- ``Date[`ca${"ll"}`](null)``, ``Date[`n${"ow"}`]()``, ``Math[`rand${"om"}`]()`` and `(c: boolean) => Date[c ? "call" : "call"](null)` give 0 messages on every config here, the candidates included.
- Here an expression produces the key. That is the gf-arch60 Q2 shape `(c ? process : process).pid` applied to the key, and the gf-arch63 Alternatives already reject refusing every non-literal key. Closing it would need a deny-list of expression shapes, the list that falls behind (gf-arch60 Q2 Alternatives).
- Recommendation: the Architect adds one "Still A1" line naming expression-built keys. Nothing to pin. Review reads them.

## Measured candidates (none adopted; each needs an Architect ADR-0002 line and tag first)
Each candidate is the bbd6322 config plus one coreSyntax entry after gf-arch63 entry 2, with a placeholder tag. lintText ran with disableTypeChecked in the 7 src/core places and in src/cli.
- **S1, the QE candidate:**
  `MemberExpression[computed=true][object.type='Identifier'][object.name=/^(Date|Math|Atomics|WeakRef|FinalizationRegistry)$/][property.type=/^(TSAsExpression|TSSatisfiesExpression|TSTypeAssertion|TSNonNullExpression)$/]`
  - Refused: all 12 G1 forms and all 10 G2 forms, nested wrappers included. Each gives exactly 1 policy message (the candidate) in all 7 places, 0 on the bbd6322 config, and 0 in src/cli. There is no double report with entry 1 or no-restricted-properties.
  - Not closed: G2b (the 7 locale forms give 0) and G3.
- **S2, recommended (S1 plus the locale names):**
  `MemberExpression[computed=true][property.type=/^(TSAsExpression|TSSatisfiesExpression|TSTypeAssertion|TSNonNullExpression)$/]:matches([object.type='Identifier'][object.name=/^(Date|Math|Atomics|WeakRef|FinalizationRegistry)$/], [property.expression.value=/^(localeCompare|toLocaleString|toLocaleDateString)$/], [property.expression.quasis.length=1][property.expression.quasis.0.value.cooked=/^(localeCompare|toLocaleString|toLocaleDateString)$/])`
  - Refused: the same 22 G1 and G2 forms, plus 6 of the 7 G2b forms. Each gives exactly 1 policy message in all 7 places, 0 on the bbd6322 config, and 0 in src/cli.
  - Residual, INFO: a locale key with two wrappers. The `as` version is already refused by type-aware no-unnecessary-type-assertion. A `satisfies`-nested locale key, `"a"[("localeCompare" as const) satisfies "localeCompare"]("b")`, passes S2, tsc and the type-aware lint (measured). It is contrived. A third branch, `[property.expression.expression.value=…]`, would close it if the Architect wants that. The review grep below covers it.
- **Rejected S3, any object with a wrapped literal key:** `MemberExpression[computed=true][property.type=/^(TS…)$/][property.expression.type=/^(Literal|TemplateLiteral)$/]`. It refuses `o["a" as const]` and `a[0 as number]` on plain data, which is beyond what determinism needs. It also misses nested wrappers on the five names.
- **Controls, S1 and S2 alike:**
  - 0 policy messages on `Math["max"](1, 2)`, `Date["UTC"](…)`, `const k = "max" as const; Math[k](1, 2)`, `o[k as keyof typeof o]`, `a[i!]`, `o["a" as const]`, `a[0 as number]`, `{ ["a" as const]: 1 }`, the `as const satisfies Record<…>` shape, the type `(typeof Math)["max"]`, `Math.floor(1.5)` and `new Date(0)`.
  - Refused: `Math["max" as const](1, 2)`, `Date["UTC" as const](…)`, `WeakRef["prototype" as const]` and `(k: "max" | "min") => Math[k as "max"](1, 2)`.
  - **Acceptable.** A literal key already has its literal type, so the wrapper adds no type information, and the unwrapped form stays allowed. None of the four forms appears in src on the 119 branches. This is the gf-arch62 "any position" principle, applied as it was to `const D = Date as DateConstructor` and to the deterministic `Date.bind(null, 0)`.
  - The wrapped-binding form `Math[k as "max"]` goes past the A1 line, but refusing it is harmless. The plain `Math[k]` stays clean, so this does not reopen the rejected gf-arch63 alternative "refuse every non-literal key".
- **Type-aware `npx eslint src eslint.config.js`:** run with each config copied over eslint.config.js in the scratch tree. Exit 0 and 0 messages for the bbd6322 config, S1 and S2, on each of 4 trees (35 src files, 31 in src/core, each): bbd6322; grugops/ticket-to-pr-CAP-094 at 8333e22 (3 src files changed against 9990a2e); grugops/ticket-to-pr-CAP-097 at ab23d00 (3 src files changed; its head moved from 1645faa during my run, and ab23d00 is what was linted); grugops/ticket-to-pr-CAP-099 at 625bc44 (no src change). So neither candidate refuses anything in src on main or an in-flight head, and no ticket would have to adapt.
- **Existing tests:** with S1 and with S2 copied over eslint.config.js at bbd6322, `vitest run test/lint test/build` gives 35 files, 2401 of 2401 pass (1954 existing plus the 447 in the CAP-100 file), with nothing edited. Neither candidate breaks a CAP-100 control.

## Recommendation: a follow-up, not folded into CAP-100
- CAP-100 meets all 7 criteria with the ratified text. G1 is LOW, below block_on high.
- The fix needs an Architect ADR-0002 line and tag first (the CAP-073 R1 procedure).
- The entry that closes G1 also closes G2 and G2b on Math, Atomics and the locale methods. CAP-100's Out of scope explicitly leaves Math and Atomics out. Folding it in would widen the scope and reopen dev, QE and Security on a passing ticket (the CAP-096 and CAP-098 precedent).
- Follow-up: the Architect writes one rule 1 line (S2 recommended, or S1 with the locale route named A1), plus the G3 "Still A1" line. BA/PM cuts one ticket at P2 with the same deadline shape: before EPIC-001 closes, or before the first type-wrapped literal key appears in src/core.
  - The ticket holds red cases for the G1, G2 and G2b forms in every tier, src/cli negatives, the controls above, and a type-aware `eslint src` check on the in-flight heads.
  - It must also cover `Math["max" as const]` as a refused form, so that case is pinned on purpose rather than surprising anyone later.
- Interim review grep for each src/core diff until it merges. It is one pattern for all three gaps, and it gives 0 hits on src on all 119 branches:
  `` \[\s*(<[A-Za-z]+>\s*)?\(?\s*["'`][^]"'`]*["'`]\s*\)?\s*(as|satisfies|!) ``
  The `.constructor` grep stays (A1, gf-arch63).

## Risks for the owner
- **QE G1 (type-wrapped literal key on entry 1): LOW.** Accepted until the follow-up lands. Owner: the desk owner, under the LOW/INFO delegation the Orchestrator applies (as for CAP-073, CAP-077, CAP-096 and CAP-098). Next step: an Architect ADR-0002 line, then a BA/PM ticket.
- **QE G2 and G2b (type-wrapped literal key on the property and locale bans): LOW, older than CAP-100.** Same owner, delegation and follow-up as G1, in one entry.
- **QE G3 (keys built by an expression): INFO, A1.** Owner: the Architect (one "Still A1" line). Review reads these keys.
- **S1 or S2 refuses wrapped keys on allowed members (`Math["max" as const]`): INFO, by design.** 0 uses. Owner: the Architect, who records it in the rule line.
- **The `.constructor` route: stays A1** (gf-arch63), with its review grep. Owner: the reviewers of each src/core diff.
- Unverified: the Node 24.11.0 floor and macOS (`UNKNOWN - verify`, CI matrix).
