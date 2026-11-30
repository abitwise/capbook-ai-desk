# ADR-0002: Determinism enforcement and number handling (O-12)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). The number-handling part is scoped to M0 and is revisited before the M1 solvers (see Consequences).

Amended 2026-11-27 (subtask gf-arch3). ADR-0016 changes rule 6's CI versions to Node 24.11.0 / 24.x / 26.x on Linux and macOS (the floor job on Linux only). ADR-0018 amends rule 5: a value the core **stores** (for example the cash change of a trade) is computed exactly on decimal strings with `src/core/model/decimal.ts` (`BigInt`, no dependency, no rounding); binary64 stays for reported figures rounded once at output. ADR-0017 adds age-in-days date arithmetic, computed from ISO dates by a civil-day count, never the clock.

Amended 2026-11-27 (Architect/Design, subtask gf-arch6), on the CAP-001 implementation (context `cap-001`, note 20261127T222626Z-software-engineer-decision-0e453cbe). The edited rule 2 bullets are marked "(gf-arch6)".
- The `src/core/model` `Math` ban is stated as a class. The CAP-001 additions `Math.expm1`, `log1p`, `cbrt` and `hypot` are ratified.
- `**` on numbers is added to the ban.
- The `Math.sqrt` ban is kept, but its stated reason is corrected.
- The `tools/` lint ignore is narrowed to `tools/grugops/`.
- The other CAP-001 floor additions are ratified.

Amended 2026-11-27 (Architect/Design, subtask gf-arch7). This answers the three open items in the CAP-005 Tech Lead plan (context `cap-005`, note 20261127T223221Z-tech-lead-decision-8625e084). The edited text is marked "(gf-arch7)".
- Rule 5 now holds the normative test-vector table that CAP-005 criterion 4 cites.
- A formatter never prints a negative zero.
- `formatWeight` takes a fraction and does the ×100 scaling itself.
- The gf-arch6 `**` bullet wrongly said that CAP-005 creates `decimal.ts`. That is corrected: CAP-020 creates it. CAP-005 code follows the `**` ban, and CAP-005 lands the lint rule without the exception.

Amended 2026-11-27 (Architect/Design, subtask gf-arch9). This records owner decision 1A of the third set (context `owner-decisions`, note 20261127T230124Z-orchestrator-decision-c9fc4373): a policy breach is judged on the fraction rounded to 4 dp, the figure the 2-dp percentage display shows. The edited text is marked "(gf-arch9)".
- Rule 5 gains "Breach comparisons" and the helper `toBasisPoints`.
- The gf-arch7 consequence that left this question open is resolved.
- Unchanged: display precision, the `toFixed` rounding, the `num.ts` vector table, ADR-0018 decision 6 (half-to-even for average cost) and CAP-005's scope.

Amended 2026-11-27 (Architect/Design, subtask gf-arch11). This ratifies the two rule 2 floor additions of the CAP-001 re-plan (context `cap-001`, Tech Lead note 20261127T225939Z-tech-lead-decision-fe34970e task T5, implemented in commit 8a12023). The edited text is marked "(gf-arch11)".
- `globalThis` and `global` are banned as restricted globals in every `src/core` tier.
- The `src/core` tier globs and the type-aware block cover `.ts`, `.mts` and `.cts`.
- Lint is named as a tripwire for direct use, not a containment boundary. The known evasions go to Security/NFR as residuals. They are recorded under Consequences and not decided here.

Amended 2026-11-27 (Architect/Design, subtask gf-arch13). This answers the `Temporal` finding in the CAP-006 Tech Lead plan (context `cap-006`, note 20261127T233058Z-tech-lead-decision-f324b7dc). The edited text is marked "(gf-arch13)".
- Rule 1: `Temporal.Now` is a clock read.
- Rule 2: the `Temporal` global joins the `src/core` banned globals, landed by CAP-052.
- The CAP-052 items L1 to L4 are not ratified here; that is a separate amendment.

Amended 2026-11-28 (Architect/Design, subtask gf-arch14). Rule 2 gains the CAP-052 bans: Security/NFR items L1 to L4 from the CAP-001 review (context `cap-001`, notes 20261127T232715Z-security-nfr-observation-96aaf0e7 and 20261127T232719Z-security-nfr-decision-3a508e9c), ratified with a few Architect additions in the same classes. It also states how the M2 provider exception interacts with them. The `UNKNOWN - verify` on whether an undeclared `Temporal` is flagged is now measured. The edited text is marked "(gf-arch14)". Not decided here: the CAP-001 R1 hand-off (`src/core` TypeScript only), which waits on the owner.

Amended 2026-11-28 (Architect/Design, subtask gf-arch15). The edited text is marked "(gf-arch15)".
- Rule 4: string escaping is part of the canonical form. One enumerated **output escape set** is written as `\u` escapes in every canonical JSON string. This answers Security/NFR N1 and N2 (context `cap-006`, note 20261128T001206Z-security-nfr-observation-6fc7d2c5, Architect questions 1 and 2). The text-mode half is in ADR-0007 (gf-arch15). A new ticket lands it; CAP-005 and CAP-006 keep their confirmed plans.
- Rule 2: the `src` layout and file types, the `src/core` import boundary, and no inline lint config in `src/core`. This answers QE X1 to X5 from the CAP-001 R1 re-check (context `cap-001`, note 20261128T083435Z-qe-e2e-observation-3508f177), as Security/NFR rated them (notes 20261128T083933Z-security-nfr-observation-885b7544 and 20261128T083937Z-security-nfr-decision-cf935fbb). It writes down Architect ruling 20261128T081742Z-architect-design-decision-a3cb6569 (`src/core` holds TypeScript only), which the gf-arch14 line above points to. CAP-052 lands it.

Amended 2026-11-28 (Architect/Design, subtask gf-arch16). This answers the Tech Lead ruling on CAP-005 QE gaps 1 and 2 (context `cap-005`, note 20261128T085659Z-tech-lead-decision-c67c7f67). The edited text is marked "(gf-arch16)".
- Rule 4: a canonical-JSON object holds no built-in internal state, whatever its prototype. A fixed deny list of brands refuses the rest. It is checked with `node:util/types`, plus two receiver probes. An array hole is checked as an own property. Every value that stays accepted keeps its bytes and its hash.
- Rule 2: `src/core` may import `node:util/types` and no other part of `node:util`.
- Rule 3: how to build an object keyed by data, so that a key such as `__proto__` or `constructor` loses nothing.
- Consequences: the gf-arch15 escape ticket carries all three. CAP-005 does not change, and its QE PASS at 16a2b42 stands.

Amended 2026-11-28 (Architect/Design, subtask gf-arch18). This answers Security/NFR question 3 (context `cap-006`, note 20261128T001206Z-security-nfr-observation-6fc7d2c5), which gf-arch15 left open: the output escape set also governs the YAML and the markdown the core writes. The edited text is marked "(gf-arch18)".
- Rule 4: `stringifyBook()` writes every string, keys included, in double quotes, and writes each member of the set as a YAML `\u` or `\U` escape. Core-written markdown takes text from outside the code only through two functions in `escape.ts`: one for a value inside a line, one for a whole text embedded in a pack.
- Consequences: the YAML half lands in CAP-055. The markdown functions land with the first ticket that writes core markdown holding outside text. Each writer ticket gets one hostile-text criterion.
- Not changed: the set, the canonical JSON form, the text-mode escapes (ADR-0007), and every file the core stores byte for byte as it received it.

Amended 2026-11-28 (Architect/Design, subtask gf-arch19). This repairs the rule 4 escape vectors (context `gf-arch18`, note 20261128T180244Z-architect-design-observation-9db92491). The added sentence is marked "(gf-arch19)"; the repaired places are listed here.
- Rule 4, gf-arch15 vector table: rows 3, 4, 5 and 8 held the raw characters U+202E, U+2028, U+E0041 and U+200B where escape text was meant. Each now holds ASCII escape text in lowercase hex. The output column holds the escape `canonicalJson` writes (two surrogate escapes for U+E0041). The input column holds the JavaScript escape notation the table's lead sentence names.
- Rule 4, "The rule": the U+E0041 example held the raw character. It now holds the two surrogate escapes.
- The table's lead sentence now says that both columns are ASCII except the U+00E9 row.
- Not changed: the rule, the set, the other rows, and the gf-arch18 vectors. CAP-055 criteria 1, 2 and 6 copy or cite these vectors; BA/PM corrects them (context `gf-arch19`).

Amended 2026-11-28 (Architect/Design, subtask gf-arch23). This answers the missing input of CAP-059 and the reading CAP-052 scope B2 rests on (BA/PM, context `gf-plan15`, note 20261128T230219Z-ba-pm-decision-674bc6d5). The edited text is marked "(gf-arch23)"; the rule is in the rule 2 bullet "(gf-arch23) Lint scope: `.claude/`, and what "a subpath" means".
- Rule 2, lint scope: the lint run also ignores `.claude/` at the repository root, written as the global ignore `".claude/"`. Nothing else is added. `claude/`, and a `.claude/` folder below the root such as `src/.claude/`, stay linted.
- Rule 2, import boundary: BA/PM's reading of "a subpath of those two" is confirmed. CAP-052 scope B2 stands and does not return to the Architect.

Amended 2026-11-29 (Architect/Design, subtask gf-arch26). This answers the CAP-052 Tech Lead move (context `cap-052`, note 20261128T234840Z-tech-lead-decision-7a9a0879, "Where each gap goes"), on the QE gaps in note 20261128T234455Z-qe-e2e-observation-5b7d6970. The edited text is marked "(gf-arch26)". Each rule adds a ban and relaxes nothing, so this is not a `Fundamental:` change.
- Rule 2, gaps 1 and 3: `node:process` (tier (a)) and `node:crypto` (every tier) are governed by allow-lists of import names, not by lists of banned names. The twin list is a class, and the class keeps no list.
- Rule 2, gap 2: `node:perf_hooks` and its bare twin are banned as whole modules in every tier.
- Rule 2, gap 6: a `src/core` import or export specifier that holds `%` fails the import-boundary check. This answers the gf-arch23 `UNKNOWN - verify` on percent-encoded segments.
- Rule 2, gaps 4 and 5: rulings for a follow-up ticket, not CAP-052. They are in the bullet "(gf-arch26) For a follow-up ticket".
- Not ruled here: QE gaps 7 and 8, which stay with Security/NFR under accepted risk A1.

Amended 2026-11-29 (Architect/Design, subtask gf-arch40). This answers three CAP-063 follow-ups that were accepted in note 20261129T174343Z-orchestrator-decision-02b54f1d (context `cap-063`): QE gaps 2 and 3 (note 20261129T171722Z-qe-e2e-observation-f323385a) and Security/NFR S1 (note 20261129T174312Z-security-nfr-decision-50509169, sections 4, 5 and 7). The edited text is marked "(gf-arch40)". Each rule adds a check and relaxes nothing. None refuses a tracked file on any of the 95 local branches. So this is not a `Fundamental:` change.
- Rule 1: three host globals read the clock or make random values: `File` (the default `lastModified`), `Event` (`timeStamp`) and `URL.createObjectURL`.
- Rule 2, gap 2: every folder name under `src/` is lower-case ASCII, so each tier folder has exactly one spelling.
- Rule 2, gap 3: a data-only file imports only data-only files and the two ADR-0007 contract modules. The contract modules import only each other. "Data-only" then holds through imports, not only per file.
- Rule 2, S1: host globals in `src/core` are an allow-list of four names, enforced with `no-undef`. `File`, `Event` and `URL` also join `coreGlobals`.

Amended 2026-11-29 (Architect/Design, subtask gf-arch46). This answers two CAP-073 follow-ups that were accepted in note 20261129T204724Z-orchestrator-decision-3147a79a (context `cap-073`): Security/NFR R1 and R2 (note 20261129T204628Z-security-nfr-decision-0bf1ea80), and QE G1 and G8 (note 20261129T203947Z-qe-e2e-observation-954e1b19). It also rules three optional items for the same ticket: G6, G7 and the contract modules' `process` global. The edited text is marked "(gf-arch46)". Each rule adds a check and relaxes nothing. None refuses a tracked `src` file on any of the 101 local branches. One existing test fixture changes as a planned change, as with gf-arch27 and gf-arch40. So this is not a `Fundamental:` change.
- Rule 2, R1: no ambient declarations (`declare …`) in `src/core`. An ambient declaration binds a name in module scope with no code behind it, so every name-based global ban stops reporting while the runtime reads the host global.
- Rule 2, R2: in tier (a), the properties of `process` are an allow-list with one name, `kill`. This is the property twin of the gf-arch26 `node:process` import allow-list.
- Rule 1 and rule 2, optional: `new WeakRef`, `new FinalizationRegistry`, `Atomics.wait` and `Atomics.waitAsync`; all of `import.meta`; and the two contract modules join the tier (b) lint block.

Amended 2026-11-30 (Architect/Design, subtask gf-arch54). The escape pass may find the members of the output escape set with one regular expression built from the set, in place of a loop over each code point (CAP-009 step 2a cost, context `cap-009`; ADR-0004 and ADR-0011, gf-arch54). One bullet under rule 4, "One module", and one Consequences and one Rollback line are marked "(gf-arch54)". The set, the canonical form and every output byte are unchanged, so no golden file changes.

Amended 2026-11-30 (Architect/Design, subtask gf-arch60). This answers the CAP-077 Security/NFR follow-up (context `cap-077`, note 20261130T091539Z-security-nfr-decision-33623334, Q1 to Q5), on the QE gaps in note 20261130T091133Z-qe-e2e-decision-9b01479e. The edited text is marked "(gf-arch60)". Each rule adds a check and relaxes nothing. None refuses a `src/core` file on any of the 112 local branches, and no existing test changes. So this is not a `Fundamental:` change.
- Rule 2, Q1: no TypeScript import-equals alias with an entity name in `src/core` (`import F = globalThis.File`). It binds a host global past every name rule, in every tier.
- Rule 2, Q2: in tier (a), no type wrapper around `process` (`as`, `satisfies`, `!`, `<T>`). It is the same identifier, so it falls under the gf-arch46 `process` allow-list.
- Rule 2, Q3: in tier (a), the default `node:process` import is allowed only under the name `process`, and `src/core` does not re-export it. This takes the renamed default import out of accepted risk A1 and corrects the gf-arch26 text on `export { … } from`.
- Rule 1, Q5: no subclass of `WeakRef` or `FinalizationRegistry`. It is construction by another name.
- Not adopted: Q4 (a write to or `delete` of `process.kill`) stays a review item.

Amended 2026-11-30 (Architect/Design, subtask gf-arch62). This answers the CAP-096 Security/NFR follow-up (context `cap-096`, note 20261130T095915Z-security-nfr-decision-c4a9f2a5, G1, G2 and I1), on the QE gaps in note 20261130T095426Z-qe-e2e-decision-2bad3f9d. The edited text is marked "(gf-arch62)". It adds one check and pins one existing control, and it relaxes nothing. It refuses no `src/core` blob on any of the 111 local branches, and no existing test changes. So this is not a `Fundamental:` change.
- Rule 1, G2 and G1: no type wrapper around `Date`, `Math`, `Atomics`, `WeakRef` or `FinalizationRegistry`, in every tier. A wrapper is `as`, `satisfies`, `!`, `<T>` or a type-argument instantiation. It is the gf-arch60 Q2 rule applied to the built-ins every tier allows by name, where a rule bans a member, the call, construction or a subclass by name.
- Rule 2, I1: the gf-arch60 Q1 sentence on the `.cts` `import x = require("…")` form is corrected. The import-name allow-lists for `node:process` (tier (a)) and `node:crypto` (every tier) do not see that form. Only `@typescript-eslint/no-require-imports` refuses it. Lint cases pin that rule, and no selector is added.
- Repair: the gf-arch60 edit dropped the first words of the rule 2 sentence on the M2 price provider. They are restored.

Amended 2026-11-30 (Architect/Design, subtask gf-arch63). This answers the CAP-098 Security/NFR follow-up (context `cap-098`, note 20261130T103949Z-security-nfr-decision-3d4b735a, QE G2), on the QE gap in note 20261130T103356Z-qe-e2e-decision-829cd029. The edited text is marked "(gf-arch63)". It adds two checks and relaxes nothing. It refuses no `src` blob on any of the 114 local branches, and no existing test changes. So this is not a `Fundamental:` change.
- Rule 1, QE G2: no `.call`, `.apply` or `.bind` on `Date`, `WeakRef` or `FinalizationRegistry`, in every tier. It moves the name off the callee, past the `Date()`, `new Date()` and `new WeakRef` bans, which key on `callee.name`.
- Rule 1, found in this measurement: no `Date` subclass, in every tier. It is construction by another name, as the gf-arch60 Q5 subclass of `WeakRef` is.
- Still A1: `Reflect.apply`, `Function.prototype.call.call` and the `constructor` property route (`Date.prototype.constructor.call(null)`, `new Date(0).constructor.call(null)`).

Amended 2026-11-30 (Architect/Design, subtask gf-arch66). This answers the CAP-100 Security/NFR follow-up (context `cap-100`, note 20261130T112629Z-security-nfr-decision-70b4d4ed, QE G1, G2, G2b and G3), on the QE gaps in note 20261130T111636Z-qe-e2e-decision-f5945d77. The edited text is marked "(gf-arch66)". It adds one check and one name to an existing ban list, and it relaxes nothing. It refuses no `src` blob on any of the 117 local branches, and no existing test changes. So this is not a `Fundamental:` change.
- Rule 1, QE G1, G2 and Security/NFR G2b: no type wrapper (`as`, `satisfies`, `<T>`, `!`) on the computed key of a member of `Date`, `Math`, `Atomics`, `WeakRef` or `FinalizationRegistry`, and no type-wrapped locale method name in a computed key, in every tier. The wrapper hides the literal key from gf-arch63 entry 1 and from `no-restricted-properties`.
- Rule 1, found in this measurement: `toLocaleTimeString` joins the locale bans. It is locale-dependent (measured) and no rule banned it.
- Still A1, QE G3: a key built by an expression, such as a template with a substitution or a ternary.
- Refused on purpose: a wrapped key on an allowed member, such as `Math["max" as const]`.

## Context

Invariant 3 and NFR-01: the same book and policy version give byte-identical computed output and context packs; computation takes the "as of" date as an argument and never reads the clock. §15 relies on it for golden files and simulated-time runs. Hidden sources of variation in a Node program are: the clock, the environment, randomness, locale (`Intl`, `localeCompare`, `toLocaleString`), time zone, filesystem listing order, object key order taken from unsorted input, line endings, and floating-point functions whose results are not fixed by the spec.

## Decision

**1. One boundary.** Only `src/cli/` may read the clock, `process.env`, `process.argv`, `process.cwd()`, stdin, or produce random values. It resolves them once into explicit arguments: the as-of date (`YYYY-MM-DD`), the book root, the profile, the run id, and an injected `now` (ISO-8601 UTC) used only for audit timestamps (ledger entry `at`, manifest `started_at` / `finished_at`). `now` never reaches `src/core/model`, `src/core/context` or `src/core/artifacts`.

(gf-arch13) **`Temporal.Now` is a clock read.**
- Each of its methods reads the system clock: `instant`, `plainDateTimeISO`, `zonedDateTimeISO`, `plainDateISO` and `plainTimeISO`. `timeZoneId` reads the process time zone, which is part of the environment.
- So under this rule only `src/cli` may call them, as for `Date.now()`.
- Node 26 has `Temporal` as a global. On v26.12.1 on Linux, `typeof Temporal` is `"object"` and `Temporal.Now.instant` is a function (measured 2026-11-27, gf-arch13). Whether the Node 24.11.0 floor (ADR-0016) has it without a flag is `UNKNOWN - verify`.
- Until the floor is shown to have it, no code under `src` uses `Temporal`, `src/cli` included. `src/cli` resolves the as-of date and `now` through `Date`, as the CAP-006 plan already does. The test fake clock may patch `Temporal.Now` where it exists (CAP-006); that is test code.

(gf-arch40) **Three host globals read the clock or make random values** (CAP-063 Security/NFR S1).
- `new File(bits, name)` without a `lastModified` option sets `lastModified` to `Date.now()`.
- `Event.prototype.timeStamp` reads the monotonic clock. This holds for `Event` and for every subclass, such as `CustomEvent` and `MessageEvent`.
- `URL.createObjectURL(blob)` returns `blob:nodedata:<random UUID>`.
- Security/NFR measured all three on Node v26.12.1 (note 20261129T174312Z-security-nfr-decision-50509169, section 7). All three pass tsc and the type-aware lint in `src/core/model` at bb0d9cc.
- So under this rule only `src/cli` may use them, as for `Date.now()` and `crypto.randomUUID()`. No `src/core` file on any local branch uses them (2026-11-29).
- Rule 2 enforces this in the bullet "(gf-arch40) Host globals in `src/core`: an allow-list". Node adds host globals from release to release. A list of banned names falls behind, as the gf-arch26 and gf-arch30 reasons already say, so rule 2 lists the host globals core code may use.

**2. Lint rules (ESLint, per directory).**
- `src/core/**`: `no-restricted-globals` / `no-restricted-properties` / `no-restricted-syntax` ban `Date.now`, `new Date()` with no argument, `Date()` called bare, `performance.now`, `Math.random`, `crypto.randomUUID`, `crypto.randomBytes`, `process.env`, `process.argv`, `process.cwd`, `Intl`, `String.prototype.localeCompare`, `toLocaleString`, `toLocaleDateString`, (gf-arch66) `toLocaleTimeString`, `fetch`. `no-restricted-imports` bans `node:os`, `node:http`, `node:https`, `node:net`, `node:dns`, `node:tls`, `node:dgram`.
- `src/core/model/**`, `src/core/context/**`, `src/core/artifacts/**` additionally ban `node:fs`, `node:fs/promises`, `node:child_process` and `node:process`: they receive data, not paths. Only `src/core/book/**` touches disk and git.
- `src/core/model/**` bans `Math.exp`, `Math.log*`, `Math.pow`, `Math.sqrt`, trigonometric and hyperbolic `Math.*` (results not fixed by the spec). `Math.abs/min/max/floor/ceil/round/trunc/sign` are allowed.
- (gf-arch6) **The ban is a class.** It covers every `Math` function whose result ECMA-262 calls "implementation-approximated":
  - `exp`, `expm1`, `log`, `log1p`, `log2`, `log10`, `pow`, `cbrt`, `hypot`;
  - `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`;
  - `sinh`, `cosh`, `tanh`, `asinh`, `acosh`, `atanh`.

  This ratifies the CAP-001 additions `expm1`, `log1p`, `cbrt` and `hypot`. Each one's last step reads "Return an implementation-approximated Number value" in the ECMA-262 draft at tc39.es, read on 2026-11-27.
- (gf-arch6) **`Math.sqrt` stays banned, for a different reason.** The same draft specifies it exactly ("Return 𝔽(the square root of ℝ(n))"), so it is not in the class. The ban is kept as a conservative M0 choice: no M0 computation needs a square root. Which ECMA-262 edition the Node 24.11 floor implements for `sqrt` was not checked (`UNKNOWN - verify`). Lifting the ban needs an amendment here and a green run of the rule 6 determinism test.
- (gf-arch6) **Not banned, because they are exactly specified:** `fround`, `f16round`, `imul` and `clz32`. `sumPrecise` is also exactly specified (it returns 𝔽 of the exact sum). Whether `f16round` and `sumPrecise` exist on the Node floor was not checked (`UNKNOWN - verify`). No M0 code needs them.
- (gf-arch6) **`**` and `**=` are banned in `src/core/model/**`** with `no-restricted-syntax` (`BinaryExpression[operator='**']`, `AssignmentExpression[operator='**=']`). On numbers, `**` is `Number::exponentiate`, which ECMA-262 calls implementation-approximated, the same as `Math.pow`. The one exception is `src/core/model/decimal.ts` (ADR-0018). It needs `BigInt` `**`, which is exact, for scaling. There, review and the ADR-0018 property test guard against `**` on numbers. The built-in rule cannot tell a `BigInt` operand from a number without types, and a custom plugin is rejected below.

  Flat config replaces a rule's options when a later block sets the same rule, so the model tier's `no-restricted-syntax` must still include the `src/core/**` selectors. The CAP-001 config builds its tiers from shared arrays for this reason. ~~The rule lands with CAP-005, which creates `decimal.ts` and the first model code, or earlier as a CAP-001 review fix.~~ (gf-arch7) Who lands what:
  - **CAP-005** creates the first model code, but not `decimal.ts`: the CAP-005 ticket lists it as out of scope. CAP-005 code must follow the ban now. CAP-005 adds the two selectors to the `src/core/model/**` tier with **no** exception, because no `decimal.ts` exists yet. It also adds a lint fixture test showing that `**` fails lint in the model tier, and that the `src/core/**` syntax selectors (bare `Date()`, for example) still fire in that tier. This adds a ban and relaxes nothing, so it fits the CAP-005 plan's floor that the CAP-001 lint tiers are not weakened.
  - **The CAP-001 review** may land the same rule first. CAP-005 then gets it on rebase and adds nothing.
  - **CAP-020** creates `decimal.ts` and adds the file-level exception for that one file, in the same change.
- (gf-arch6) **Floor additions from CAP-001, ratified.** All are within rule 1:
  - the bare-name twins of the banned `node:` modules;
  - `randomUUID`, `randomBytes` and `randomInt` as named imports from `node:crypto` or `crypto`, and `crypto.randomInt` as a property;
  - `env`, `argv` and `cwd` as named imports from `node:process` in `src/core/**`.
  - (gf-arch26) The two named-import bullets above still hold. They are now cases of the allow-lists in the bullet "(gf-arch26) Named imports from `node:process` and `node:crypto`, and `node:perf_hooks`".
- (gf-arch11) **The global object is banned in `src/core/**`.** `no-restricted-globals` lists `globalThis` and `global` in the shared `coreGlobals` array, so every tier inherits them. A reference to the global object is how `globalThis.fetch`, `globalThis.Date.now()`, `globalThis["fe" + "tch"]` and an alias such as `const g = globalThis` reach a banned value past the name-based rules. No core code needs the global object, because rule 1 passes values in. Only references that resolve to the global scope are flagged, so a local binding named `global` is allowed. This is ratified as CAP-001 implements it. Enumerating `{ object: "globalThis", property }` pairs is rejected (see Alternatives).
- (gf-arch11) **Tier globs cover every TypeScript module extension.** The three `src/core` tier blocks and the type-aware block match `*.{ts,mts,cts}`, and not only `*.ts`. `tsconfig.json` includes `src/**/*.mts` and `src/**/*.cts`, so the project service finds those files. Before this, a `.mts` or `.cts` file under `src/core` matched no config block. `eslint .` skipped it silently, while `tsc` still compiled it when a `.ts` file imported it. Any later `src/core` block, including the CAP-020 `decimal.ts` exception and the M2 provider exception, uses the same extension set.
  - The type-aware block matches `**/*.{ts,mts,cts}`, but the tsconfig adds `.mts` and `.cts` only under `src/`. A `.mts` or `.cts` file elsewhere therefore fails lint with a project-service error. That failure is loud, not silent, so it is accepted. The file's ticket widens the include when it needs one.
  - `tsconfig.build.json` keeps `src/**/*.ts`. Lint coverage does not depend on it.
- (gf-arch6) **Lint scope.** The lint run ignores `tools/grugops/`, the grugops kit tooling the factory installer copies into this repository. That code carries its own licence file, is not capdesk code, and fails `@eslint/js` recommended. CAP-001 ignored all of `tools/`. That is narrowed to `tools/grugops/`, so that any capdesk script later placed under `tools/` is linted. The one-line correction in `eslint.config.js` belongs to the CAP-001 review. No other path is ignored beyond `dist/`, `coverage/` and `test/fixtures/`. (gf-arch23) Nor beyond `.claude/`, which the next bullet adds.
- (gf-arch23) **Lint scope: `.claude/`, and what "a subpath" means.** Dated 2026-11-28.
  - **The ignore.** The global `ignores` entry in `eslint.config.js` gains exactly one pattern, `".claude/"`, next to `"dist/"`, `"coverage/"`, `"test/fixtures/"` and `"tools/grugops/"`. CAP-059 lands it. `package.json` keeps `"lint": "eslint ."`.
  - **Why.** `.claude/` is the agent harness folder. Its tracked files are agent definitions and settings (28 `.md` files and one `.json` file, `git ls-files .claude` on 2026-11-28). `.claude/worktrees/` holds agent worktrees, each a full copy of the repository. No capdesk code lives in `.claude/`, so this is the same case as `tools/grugops/`. ESLint does not read ignore files. The worktrees are not even in `.gitignore`: `git check-ignore -v` names `.git/info/exclude`, a local file. The AGENTS.md scribe measured `npm run lint` at exit 134, heap out of memory, with 49 worktrees (context `gf-agentsmd3`, note 20261128T224007Z-agents-md-scribe-decision-cd828c83). A clean clone has no `.claude/worktrees/`, so CI does not change.
  - **The pattern is anchored.** ESLint resolves a global ignore against the folder of the config file, so `".claude/"` matches only the folder at the repository root. These paths stay linted: `claude/x.ts`, `src/.claude/x.ts`, `test/.claude/x.ts`, `x/.claude/y.js`, `.claude-x/y.js` and `.claudex.js`. A `.claude` folder inside `src` would still fail the gf-arch15 layout check. Do not write `"**/.claude/"`, which would hide such a folder from lint.
  - **Measured 2026-11-28** with ESLint 10.16.0 on Node v26.12.1, at 63927c3, with nothing written to the repository. The method was `new ESLint({ cwd: root, overrideConfig: { ignores: [pattern] } }).isPathIgnored(path)`. For both `".claude/"` and `".claude/**"`: `true` for `.claude/worktrees/agent-x/src/core/model/a.ts`, `.claude/x.js`, `.claude/skills/s/run.mjs` and `tools/grugops/note.js`. `false` for the six paths above, and for `src/core/model/x.ts`, `src/cli/x.ts`, `test/lint/scope.test.ts`, `tools/capdesk-probe/x.js` and `eslint.config.js`. With no override, every `.claude/` path gave `false`. `lintFiles(["."])` with the `".claude/"` override, with 51 entries under `.claude/worktrees/`: 56 files, 0 errors, 0 results under `/.claude/`, 2.3 s. The two patterns behave the same here. `".claude/"` is chosen because it has the form of the other four entries.
  - **What "a subpath" means (CAP-052 B2).** In the import-boundary mechanism above (gf-arch15), "a subpath of those two" is `yaml/` or `zod/` followed by one or more segments separated by `/`. Every segment is non-empty and is neither `.` nor `..`. This confirms BA/PM's reading in CAP-052 scope B2. The checker therefore refuses `yaml/../x`, `zod/../../src/cli/main.js`, `zod/./v4`, `zod/`, `yaml/` and `zod//v4`. It accepts `yaml`, `zod`, `zod/v4` and `zod/v4/core`.
    - The reason: a subpath names a module inside the package. A `.` or `..` segment, or an empty one, makes the specifier name a path relative to the package folder, which can lead out of it. The rule is a fixed property of the specifier text. It does not depend on the installed exports maps (yaml 2.9.1, zod 4.6.7), which change when a package is upgraded.
    - The checker does not check that the subpath is one the package exports. Typecheck and the run fail on one it does not export.
    - A backslash anywhere in a specifier, bare ones included, is CAP-052 scope B1.
    - ~~Not covered: percent-encoded segments such as `%2e%2e`, and dot segments in `node:` specifiers (CAP-052 out of scope). No route through them was shown. Whether tsc would resolve a percent-encoded form is `UNKNOWN - verify`, and it does not block B2.~~ (gf-arch26) Percent-encoded specifiers are now covered by the bullet "(gf-arch26) No `%` in a `src/core` specifier", because QE measured a run-time route through them. Dot segments in `node:` specifiers stay out of scope.
- (gf-arch13) **`Temporal` is a banned global in `src/core/**`.** It is added to the shared `coreGlobals` array, so every tier inherits it. The whole object is banned, not only `Temporal.Now`:
  - no M0 core code needs it, because ADR-0017 counts civil days from ISO date strings;
  - its zoned and calendar parts read the time-zone and calendar data of the Node build, which can differ between Node versions;
  - a name ban on the global also catches an alias such as `const N = Temporal.Now`.

  This adds a ban and relaxes nothing. It lands with **CAP-052**, next to its L3 clock reads. It does not land in CAP-006 or in the CAP-001 re-fix. CAP-052 adds lint cases: `Temporal.Now.instant()` and `Temporal.PlainDate.from("2026-01-01")` linted as `src/core/book/x.ts` and as `src/core/model/x.ts` each give a `no-restricted-globals` error, and the same text as `src/cli/x.ts` gives none from this ban. ~~Whether `no-restricted-globals` flags `Temporal` when the lint config does not declare it as a known global is `UNKNOWN - verify`, and those cases prove it.~~ (gf-arch14) Measured: `no-restricted-globals` does flag an undeclared `Temporal` (the probe in the next bullet). The CAP-052 cases stay as the regression proof.
- (gf-arch14) **Routes to a module, the `process` global, more clock reads, and code built at run time (CAP-052).** These rulings cover Security/NFR items L1 to L4. Each adds a ban and relaxes nothing. Tiers are as in `eslint.config.js`: (a) all of `src/core`, (b) `src/core/{model,context,artifacts}`, (c) `src/core/model`. "Architect addition" marks a ban that Security/NFR did not list but that is in the same class. Security/NFR confirms those in the CAP-052 review.
  - **L1, routes to a module, tier (a), inherited by every tier:**
    - `no-restricted-imports`: `node:module`. Architect addition: `node:http2` and `node:inspector` (both reach the network), and `node:vm` and `node:worker_threads` (both run code built at run time, like `eval`). Each comes with its bare twin. The tier (b) and (c) import lists are built from the shared base list, so they inherit these.
    - `no-restricted-syntax`: an `ImportExpression` selector in `coreSyntax`, so `modelSyntax` inherits it.
    - `no-restricted-globals`: `require` in `coreGlobals`. Architect addition: `module`, which reaches `module.require` in a `.cts` file.
    - `no-restricted-properties`: `process.getBuiltinModule` in `coreProperties`. Architect addition: `process.binding` and `process.dlopen` (raw bindings and native add-ons).
  - **L2:** `no-restricted-globals` also lists `process` in tiers (b) and (c), matching their `node:process` import ban. Tier (a) keeps the `process` global for `src/core/book`, with its named property bans.
    - Mechanism: `tier()` gains a globals parameter that defaults to `coreGlobals`. Tiers (b) and (c) pass `[...coreGlobals, process]`. Flat config replaces a rule's options, so that list must hold all of `coreGlobals`, as `modelSyntax` does for the syntax selectors.
  - **L3, clock and randomness reads under rule 1:**
    - `performance` in `coreGlobals`. This covers `performance.now()` and `performance.timeOrigin`. The existing `performance.now` property ban stays.
    - `process.hrtime` and `process.uptime` in `coreProperties`. The `process.hrtime` entry also catches `process.hrtime.bigint()` (measured below).
    - Architect addition: `crypto.getRandomValues` in `coreProperties`, the Web Crypto twin of the banned `crypto.randomBytes`.
    - `Temporal` stays as ruled above (gf-arch13).
  - **L4:** the core ESLint rules `no-eval` and `no-new-func` at `error` for `src/**`, `src/cli` included (ASVS V1.3.2). `@typescript-eslint/no-implied-eval` stays as it is in the type-aware run.
  - **Measured on 2026-11-28 (gf-arch14).** The probe used ESLint 10.16.0 and typescript-eslint 8.74.0. It loaded the CAP-005 `eslint.config.js` at 0224a22 plus one probe block, with `disableTypeChecked` as the lint tests run, linted text as `src/core/book/x.ts`, and wrote nothing:
    - `no-restricted-globals` flags `Temporal.Now.instant()`, `const r = require`, `module.require(…)`, `performance.timeOrigin`, `process.exitCode = 1` and `fetch(…)`. None of these names is declared as a global for `.ts` files in that config.
    - `no-restricted-properties` flags `process.getBuiltinModule(…)`, `process.hrtime.bigint()`, `process.uptime()` and `process.binding(…)`.
    - `no-restricted-syntax` flags `await import("node:net")`.
    - `no-restricted-imports` flags a static import from `node:module` or `node:http2`.
    - `no-eval` flags `eval("1")`, and `no-new-func` flags `new Function("return 1")`.
    - On Node v26.12.1, `process.getBuiltinModule`, `process.binding` and `process.dlopen` are functions. Whether the Node 24.11.0 floor has each one is `UNKNOWN - verify`. A ban on a property the floor lacks costs nothing.
    - A grep of `src/core` at 0224a22 (CAP-005), 0d5541a (CAP-016) and a412cf8 (CAP-006) finds none of the banned names, so the clean tree stays green.
  - **Not closed by lint, and left to review and the rule 6 test:**
    - accepted risk A1 (aliases, `Reflect`, the constructor cast);
    - `node:child_process` in tier (a), because `src/core/book` runs git, and a child process can reach the network;
    - ~~other `process` reads in tier (a), such as `process.pid` or `process.cpuUsage()`.~~ (gf-arch46) Closed by the tier (a) `process` property allow-list in the bullet "(gf-arch46) Ambient declarations and the tier (a) `process` properties". An alias of `process` stays under A1.
- (gf-arch15) **The `src` layout, file types and the `src/core` import boundary (CAP-052).** Each rule adds a check and relaxes nothing.
  - **Layout.** The tracked files under `src/` are exactly `src/index.ts` and the files under `src/cli/` and `src/core/`, with that exact case. A new top-level folder under `src/` needs an amendment here, because it would sit outside every rule 2 tier.
  - (gf-arch40) **Folder names are lower-case ASCII (CAP-063 QE gap 2).** Dated 2026-11-29.
    - **The rule.** In a tracked path under `src/`, every folder segment matches `^[a-z0-9._-]+$`. A folder segment is any segment before the file name.
    - **The failure line.** A file that fails gets the existing line `<file>: layout rule`. The condition joins the existing layout condition with "or", so a file still gets at most one layout line.
    - **File names are not covered.** The file-type rule already judges names such as `x.TS` and `x.JS`.
    - **Why.** The checker (`dataOnlyTier`) and the ESLint tier globs both match folder names case-sensitively. Flat config has no option for a case-insensitive `files` glob.
      - So `src/core/Model/x.ts` is tier (a) for both, and `node:fs` passes there (QE measured). On a case-insensitive file system, the macOS default, that folder is `src/core/model` at run time.
      - A lookalike such as `src/core/mоdel` (with a Cyrillic `о`) is a different folder on every system, but in review it reads as `model`.
      - With one spelling per folder, case-sensitive matching is exact. So neither the checker's tier regex nor the ESLint globs change.
      - This carries the gf-arch15 words "with that exact case" down to every folder below `src/cli` and `src/core`.
    - **Checker only, not lint.** The checker reads `git ls-files`, which are the paths CI checks out, so CI on Linux is the floor.
      - One local case remains. A case-only rename on a case-insensitive disk that the git index does not record could let ESLint on that machine see the on-disk case. It affects that local lint run only, not CI.
      - Whether ESLint on macOS reports the on-disk case stays `UNKNOWN - verify`.
    - **Measured 2026-11-29**, nothing written to the repository. The condition was added to a scratch copy of the bb0d9cc checker.
      - The tracked `src` of all 95 local branches gives 0 failures.
      - Every existing case in `test/build/` passes unedited, except the two named in the gap 3 bullet "(gf-arch40) Data-only holds through imports".
      - Each of these gives exactly one layout line: `src/core/Model/x.ts`, `src/core/MODEL/x.ts`, `src/core/mоdel/x.ts`, `src/core/model/Sub/x.ts` and `src/core/model/x y/a.ts`.
      - `src/Core/x.ts` still gives exactly one line. `src/core/model/x.TS` still gives only the file-type line.
  - **File types.** Every file name under `src/` ends in `.ts`, `.mts` or `.cts` (`.d.ts` included). This writes down Architect ruling 20261128T081742Z-architect-design-decision-a3cb6569 (`src/core` holds TypeScript only, from the ADR-0001 Language row). It also extends the rule to every name ESLint does not enumerate: an extensionless file, `x.JS`, `x.jsx`, `x.es6`. The CAP-001 lint block stays the close for `.js`, `.mjs` and `.cjs` under `src/core`.
  - **Import boundary.** A `src/core` module imports only these:
    - other `src/core` modules;
    - Node built-ins, written with the `node:` prefix (which ones a tier may use is the lint rules' job);
    - the ADR-0001 runtime dependencies `yaml` and `zod`.

    It never imports `src/cli` or `src/index.ts`. `src/cli` may read the clock, the environment and argv (rule 1), so a core import of a CLI helper is a rule 1 route that lint does not follow. The rule also matches ADR-0007: `src/cli` only parses, injects and prints.
  - **Mechanism: one test over the tracked files** (`git ls-files src`). It checks two things:
    1. the layout and file-type allow-list;
    2. for each `src/core` file, every import and export specifier, listed with `ts.preProcessFile` from the existing `typescript` dev dependency. A relative specifier must resolve inside `src/core`. A bare specifier must be `node:…`, `yaml`, `zod` or a subpath of those two (gf-arch23 defines a subpath).

    It walks tracked files, not the working tree, so OS litter such as `.DS_Store` does not fail it on a dev machine. It needs no new dependency. A failure names the file and the rule.
  - **No inline lint config in `src/core`.** A config block for `src/core/**` sets `linterOptions: { noInlineConfig: true }`. Exceptions to rule 2 live in `eslint.config.js`, where review sees them (the CAP-020 `decimal.ts` exception, the M2 provider exception). So an inline directive has no legitimate use in `src/core`. A grep of `src` on the CAP-001, CAP-005, CAP-006 and CAP-016 branches finds no inline ESLint directive. `src/cli` keeps inline config.
  - **Measured on 2026-11-28 (gf-arch15).** ESLint 10.16.0 with the CAP-001 `eslint.config.js` at 8b99e6a, plus that block and `disableTypeChecked`, used through `lintText` with nothing written:
    - `/* eslint-disable no-restricted-syntax */` at the top of `src/core/model/dis.js` no longer hides the "src/core is TypeScript only" error;
    - `// eslint-disable-next-line no-restricted-globals` before `fetch` in `src/core/model/x.ts` no longer hides the `fetch` error;
    - `/* eslint-disable */` before `Date.now()` in `src/core/book/x.ts` no longer hides the `Date.now` error;
    - each ignored directive gets a warning that it has no effect;
    - an inline directive in `src/cli/x.ts` still works.
  - **What this closes** (QE X1 to X5, Security/NFR ratings in note 20261128T083937Z-security-nfr-decision-cf935fbb, all low):
    - X1 (extensionless JS) and X3 (other extensions): closed by the file-type check.
    - X5 (a case-varied folder such as `src/Core`, and any other folder outside `src/core`): closed by the layout check. A helper folder that `src/core` reaches by import is closed by the import boundary.
    - X2 (`src/core/node_modules/x.js`): closed once committed, because a force-added file is tracked and fails the file-type check. An uncommitted local file stays an accepted risk (Security/NFR).
    - X4 (an inline `eslint-disable`): closed in `src/core` by `noInlineConfig`. This also closes the directive part of accepted risk A1 for TypeScript files. The alias and `Reflect` part of A1 stays with review.
- (gf-arch16) **`node:util` in `src/core`: only `node:util/types`.** `node:util` and its bare twin `util` join the tier (a) banned modules (`coreImportsBase`), so every tier inherits them. `node:util/types` stays allowed. Rule 4 (gf-arch16) needs it for its brand checks.
  - **Why.** Two parts of `node:util` read the environment past the `process.env` ban, which is a rule 1 route:
    - `util.debuglog` reads `NODE_DEBUG`. Measured on Node v26.12.1 on 2026-11-28 (gf-arch16): with `NODE_DEBUG=capx`, `debuglog("capx")` writes to stderr.
    - `util.styleText` reads `NO_COLOR`, `NODE_DISABLE_COLORS` and `FORCE_COLOR` (Node v24 API docs, read 2026-11-28).
  - **The ban does not catch the subpath.** `no-restricted-imports` `paths` entries match the whole specifier. Measured with ESLint 10.16.0 `Linter.verify`, nothing written: a `paths` ban on `node:util` and `util` flags `import { debuglog } from "node:util"` and `import { types } from "util"`. It does not flag a named or a namespace import from `node:util/types`. A bare `util/types` already fails the gf-arch15 import-boundary test, because it is neither `node:…` nor `yaml` or `zod`.
  - **Nothing breaks.** No `src/core` file imports `node:util` today. A `git grep` at 16a2b42 (CAP-005) and on the CAP-001, CAP-006 and CAP-016 branches finds it only in `src/cli`, which keeps `parseArgs`.
  - **Lands with the gf-arch15 escape ticket**, which adds the first `node:util/types` import (Consequences, gf-arch16).
- (gf-arch26) **Named imports from `node:process` and `node:crypto`, and `node:perf_hooks` (CAP-052).** Dated 2026-11-29. Each rule adds a ban and relaxes nothing. Every new lint message carries the tag `ADR-0002 rule 2, gf-arch26`.
  - **Why a class.** A named import is a twin of a property: `import { hrtime } from "node:process"` reaches what `process.hrtime` reaches. `no-restricted-properties` matches only the object name as written, so it never sees the import. A list of banned import names must repeat every property ban and every export Node adds, and it already fell behind twice: the five `node:process` names of QE gap 1, and `randomUUIDv7`, which `node:crypto` exports on Node v26.12.1 and the gf-arch6 list does not name. So for these two modules rule 2 lists the names `src/core` **may** import, with `no-restricted-imports` `allowImportNames`.
  - **`node:process` and its bare twin `process`, tier (a): only the default import.** The entry is `allowImportNames: ["default"]`, and it replaces the `env`/`argv`/`cwd` `importNames` entry. Every named import is refused: `env`, `argv`, `cwd`, `hrtime`, `uptime`, `getBuiltinModule`, `binding`, `dlopen`, and any name added later. So are a namespace import and `export *` or `export { … } from`. (gf-arch60) Correction, measured on main ca872fe: `export { default } from "node:process"` and `export { default as p } from "node:process"` pass `allowImportNames`, because the name is `default`. The gf-arch60 re-export selector refuses them (bullet "(gf-arch60) Import-equals aliases, type-wrapped `process`, the renamed `node:process` default, and `WeakRef` subclasses").
    - The default import stays allowed. The CAP-001 test "src/core/book: allows node:process" pins `import process from "node:process"` in `src/core/book`. Under the name `process`, the property bans apply to it as to the global. ~~Under another name it is an alias, accepted risk A1, as before.~~ (gf-arch60) Under another name it is refused in tier (a), and so is `{ default as p }`. The rename shows at the declaration, so this part of A1 closes. `import { default as process }` stays allowed, because it binds the same name.
    - Tiers (b) and (c) keep their whole-module ban on `node:process`, unchanged.
  - **`node:crypto` and its bare twin `crypto`, every tier: only `createHash`.** The entry is `allowImportNames: ["createHash"]` in `coreImportsBase`, and it replaces the `randomUUID`/`randomBytes`/`randomInt` `importNames` entry. ADR-0001 uses `node:crypto` for SHA-256 hashing only, and `createHash` is the only name any `src/core` file imports, on every local branch on 2026-11-29.
    - Refused, among others: `getRandomValues` and `webcrypto` (QE gap 3), `randomUUIDv7`, `randomFill`, `randomFillSync`, `generateKey`, `generateKeyPair`, `generatePrime` and their `Sync` forms, `subtle`, the Diffie-Hellman and ECDH constructors, a default import, a namespace import, and a type import such as `Hash`.
    - A new name needs an amendment here, as `node:util` does (gf-arch16).
    - **No `crypto.webcrypto` property ban.** With the default and namespace imports refused, the only `crypto` binding left in `src/core` is the Web Crypto global, and it has no `webcrypto` property (`undefined` on Node v26.12.1). An alias stays accepted risk A1.
  - **`node:perf_hooks` and its bare twin `perf_hooks`, every tier: the whole module.** Both join `coreImportsBase`. On Node v26.12.1 its exports are `performance`, `Performance`, `PerformanceEntry`, `PerformanceMark`, `PerformanceMeasure`, `PerformanceObserver`, `PerformanceObserverEntryList`, `PerformanceResourceTiming`, `monitorEventLoopDelay`, `eventLoopUtilization`, `timerify`, `createHistogram`, `createSlidingWindowHistogram`, `importHistogram` and `constants`. They are timers or timing data, and no core code needs one. A whole-module ban also catches an alias (`performance as p`), a namespace, a default and a type import. It is an L3 clock read, so the M2 provider exception never lifts it.
  - **Measured on 2026-11-29 (gf-arch26).** ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1. The CAP-052 branch at 0baa688 was extracted to a scratch folder outside the repository, with `eslint.config.js` changed to the three entries above:
    - `Linter.verify` on `src/core/book/x.ts`: `allowImportNames` refuses each named, namespace, default and type import listed above, and `export *` and `export { … } from`. It allows `import { createHash } from "node:crypto"` and `import process from "node:process"`. A side-effect import (`import "node:crypto"`) binds nothing and is not flagged.
    - `ESLint.lintText` with `disableTypeChecked`: QE gaps 1 to 3 give `no-restricted-imports` in `src/core/book`, `src/core/positions`, `src/core/context` and `src/core/model`, and nothing in `src/cli`.
    - The branch's existing lint tests: 11 files, 335 tests, all pass, none edited.
    - The type-aware `npx eslint src` exits 0 on the branch's `src`, and on the CAP-007 `src` at ff1d081.
  - **Lint cases (CAP-052; BA/PM words the criteria).** Each asserts `no-restricted-imports` and the gf-arch26 tag, and the same text as `src/cli/x.ts` gives none:
    - in `src/core/book/x.ts`: each of the five `node:process` names of gap 1, and `import * as p from "node:process"`;
    - in `src/core/book/x.ts` and `src/core/model/x.ts`: `getRandomValues`, `webcrypto` with `webcrypto.getRandomValues(…)`, `randomUUIDv7`, and a default import of `node:crypto`; and `createHash` gives none;
    - in `src/core/book/x.ts`, `src/core/context/x.ts` and `src/core/model/x.ts`: `performance` and `performance as p` from `node:perf_hooks`, and a namespace import of `perf_hooks`.
- (gf-arch26) **No `%` in a `src/core` specifier (CAP-052 B3).** The import-boundary check (gf-arch15) refuses every import or export specifier of a `src/core` file that holds the character `%`, whether relative, bare or `node:`. The failure has the same form as the B1 backslash check.
  - **Why.** QE measured a run-time route (note 20261128T234455Z-qe-e2e-observation-5b7d6970, gap 6). A `src/core/model` file holding `export * from "../%2e%2e/cli/zzpe_target.js"` under a `@ts-expect-error` passed typecheck, the type-aware lint, the checker and the build. The built file, run by Node, read `%2e%2e` as `..` and reached `src/cli`. The bare forms (`zod/%2e%2e/…`, `%2E%2E`, `.%2e`, `%2f`, `%5c`) were unresolved by tsc and refused by Node. This answers the gf-arch23 `UNKNOWN - verify`.
  - **Refuse, not decode.** Decoding first would make the checker a second copy of Node's resolver: Node decodes `%2e` but refuses an encoded `/` or `\`. No module name in `src/core` needs a `%`; no tracked `src` file name or specifier on any local branch holds one (2026-11-29). Like the gf-arch23 subpath rule, refusal is a fixed property of the specifier text.
  - **Cases** (BA/PM words them): `../%2e%2e/cli/x.js`, `%2E%2E`, `.%2e`, `%2f` and `%5c` in a relative specifier, and the bare `zod/%2e%2e/x`, each fail with the file and the specifier. The accepted cases and the real run stay at 0 failures.
  - (gf-arch30) **A `src/core` specifier uses only plain characters (CAP-063; CAP-052 QE N1).** Dated 2026-11-29. The import-boundary check refuses every import or export specifier of a `src/core` file, relative, bare or `node:`, unless the whole specifier matches `^(?:node:)?[A-Za-z0-9._/-]+$`: ASCII letters, digits, `.`, `_`, `-` and `/`, plus the colon of one leading `node:`. Refuse, never decode. Why: the checker reads a specifier as a posix path, and Node reads it as a WHATWG URL. Node ends the path at `?` or `#`, drops TAB, LF and CR anywhere, and decodes `%2e`. So `../../cli/x.js?/../../core/model/d.js` and `../.<TAB>./cli/x.js` pass the checker and load `src/cli`, and the `?` form reaches any relative file, `node_modules` included, past the gf-arch23 subpath rule (QE note 20261129T110109Z-qe-e2e-observation-abe16bd3; Security/NFR note 20261129T110902Z-security-nfr-decision-022d9228 rates it MEDIUM; accepted in 20261129T110952Z-orchestrator-decision-942ced6e, deadline EPIC-001 close and before the M2 provider exception). An allow-list, not the deny list `[\\%?#]` plus C0 controls, space and DEL: the URL parser treats more characters specially than a list names, and a list falls behind, as the gf-arch26 lists did. With the allow-list the two readings agree by construction. A scoped package or any other character needs an amendment here. **One condition.** It replaces the B1 backslash test and the B3 `%` test as the first branch of the `ok` expression. Both characters are outside the class, so B1 and B3 stay as named cases of this rule, with their comments and cases. Each specifier still gives at most one failure line, in the unchanged form `<file>: import-boundary rule: <specifier>`, because the B1 and B3 cases assert it exactly. So the CAP-052 criterion 22 `node:fs%2fpromises` case and every CAP-063 case still see exactly one line. The CAP-063 `node:` tier list runs after it in the same expression and adds no second line. It adds a ban and relaxes nothing. **Measured 2026-11-29**, Node v26.12.1, nothing written to the repository: all 30 distinct specifiers in the 33 `src/core` blobs on the 87 local branches pass it (`ts.preProcessFile` over `git ls-tree` of each branch). The old and the new condition agree on all 114 specifier checks drawn from the 65 import texts in `test/build/src-layout.test.ts` at f7fd48a, so every existing case passes unedited. The new one refuses the `?`, `#`, TAB, LF, CR and `node_modules` `?` forms, `node:crypto?x` and `./a b.js`, and accepts `..`, `zod/v4`, `yaml/.hidden` and `../model/hash.js`. **Checker only, not lint.** The checker is the one place that reads specifier text, and it runs at every gate (`npm test`). These characters come only from deliberate construction, so an editor message helps no honest author, and a `no-restricted-imports` regex would be a second copy that every tier block must re-list (flat config replaces options). **Ships in CAP-063, after CAP-052 merges.** The `ok` line changes as above, with a comment citing gf-arch30. New cases each expect exactly one line: the `?` and `#` forms, `../.\t./cli/x.js`, the `\n` and `\r` forms (escapes in the virtual source), and the `node_modules` `?` form; `../model/hash.js` is the accepted control, and the real run stays at 0 failures. Security/NFR's interim grep in each `src/core` review ends when CAP-063 merges. BA/PM adds this to CAP-063's scope; this ADR edits no ticket. To undo, restore `/[\\%]/` as the first branch and drop the gf-arch30 cases.
- (gf-arch26) **For a follow-up ticket, not CAP-052 (QE gaps 4 and 5).** BA/PM cuts the ticket. Security/NFR rates it in the CAP-052 review, which sets its priority. No `src/core` code uses any of these names.
  - **Globals.** Three names join `coreGlobals`, so every tier inherits them:
    - `WebSocket` (gap 4): a network client, the same class as `fetch` (NFR-08). It is a function on Node v26.12.1. `EventSource` is `undefined` there without a flag, so it is not listed.
    - Architect addition: `navigator`. `navigator.language` follows the locale environment: `de-DE` with `LC_ALL=de_DE.UTF-8` and `en-US` with `LC_ALL=C`, measured on Node v26.12.1. `navigator.platform` and `navigator.hardwareConcurrency` read the host. It is the same class as `Intl` and `process.env`.
    - Architect addition: `crypto`, the Web Crypto global. `crypto.subtle.generateKey` makes random keys past the two `crypto` property bans. Core code hashes through the `createHash` import and needs no global. The property bans stay.
  - **Node built-ins (gap 5): an allow-list per tier, in the import-boundary check.** A `node:` specifier in a `src/core` file must be on its tier's list, matched as the whole specifier:
    - `src/core` outside the data-only tiers: `node:fs`, `node:path`, `node:child_process`, `node:crypto`, `node:process` and `node:util/types`;
    - `src/core/{model,context,artifacts}`: `node:crypto` and `node:util/types`.
    These are the only `node:` specifiers in `src/core` on every local branch on 2026-11-29, plus `node:process`, which the CAP-001 test allows in `src/core/book`. The list closes `node:sqlite` in the data-only tiers and `node:repl`, `node:cluster`, `node:wasi`, `node:diagnostics_channel` and `node:trace_events` everywhere, and every module a later Node adds. A new built-in needs an amendment line here. The lint lists stay, because they give the message in the editor. The gf-arch15 sentence "which ones a tier may use is the lint rules' job" then reads "the lint rules and this list".
    - (gf-arch27) **`node:fs/promises` joins the tier (a) list, and the data-only list stays as it is** (CAP-063, BA/PM question in context `gf-plan21`). Reasons: on Node v26.12.1, `node:fs` exports `promises`, and it is the same object as `node:fs/promises` (measured 2026-11-29). So leaving it out closes no route while `node:fs` is allowed. Async fs reads the same disk as sync fs and reads no clock, locale or randomness. Its one extra risk, the write order of concurrent promises, is open through `node:fs` too, so a specifier list cannot close it, and review of `src/core/book` owns it. No `src/core` file on any local branch imports `node:fs/promises` (2026-11-29). The lint tiers already split it this way: `src/core/book` allows it and `dataOnlyImports` bans it, as pinned in `test/lint/determinism-breadth.test.ts`. No bare twin goes on either list, because the checker already refuses every bare built-in (only `yaml` and `zod` pass), and the lint lists keep both twins. Existing cases: the CAP-056 case on main passes unedited, because its `node:fs/promises` line is in `src/core/book/x.ts` and the three model files read `export {};`. The CAP-052 criterion 18 case at 0baa688 imports `node:fs/promises` in `src/core/model/x.ts`, where lint already refuses it. That case is a planned change in CAP-063: it changes so it still tests the specifier shape, and the Tech Lead picks how (for example, that line moves to a `src/core/book` file). CAP-063 criterion 7's "unedited" excludes that one case. Rejected: adding the module to the data-only list, because it would allow disk access that rule 2 bans in those tiers.
- (gf-arch40) **Data-only holds through imports (CAP-063 QE gap 3).** Dated 2026-11-29. A data-only file never imports a tier (a) module.
  - **Why.** Rule 2 says the data-only tiers "receive data, not paths". The plan of record says `src/core/model` is pure (greenfield plan §4, module boundary 1). The checks are made file by file, so a model file could import `../book/y.js`, which imports `node:fs`. Then neither statement held.
  - **The rule, for a file under `src/core/{model,context,artifacts}/`.** In the import-boundary check (gf-arch15), a relative specifier must resolve to one of two places:
    - into one of those three folders, at any depth;
    - to one of the two ADR-0007 contract modules, `src/core/codes.ts` and `src/core/result.ts`. Under nodenext they are written `codes.js` and `result.js`.
  - **The rule, for a contract module.** A relative specifier must resolve to the other contract module. ADR-0007 already says "they import nothing from `src/core` except each other". A contract module's `node:` specifiers are also held to the data-only list.
  - **Bare specifiers do not change:** `yaml`, `zod` and their subpaths, plus the data-only `node:` list.
  - **The rule holds transitively by construction.** Every file a data-only file can reach is either data-only or a contract module, and each of those follows the same rule.
  - **Why the contract modules are allowed.** ADR-0007 makes them the shared result contract that "every `src/core` module returns". They import only each other, and they hold only data and types.
  - **The three data-only folders may import each other in any direction.** The rule is about reach (disk, git and the process), not about layers inside the three.
  - **Where.** In the checker only, in the relative branch of the `ok` expression. The failure line is the same, `<file>: import-boundary rule: <specifier>`, at most once per specifier. Lint cannot follow relative paths, which is why gf-arch15 rejected `no-restricted-imports` regex patterns.
  - **What it means for design.** Some commands read or write the book and also compute: `artifact submit`, `context --run`, and from M1 the ADR-0022 reference resolvers. Such a command is put together in tier (a). The tier (a) code reads through `src/core/book` and passes data, or a lookup function, into the data-only code. This is greenfield module boundary 2: every write goes through `src/core/book`.
  - **Measured 2026-11-29**, nothing written to the repository.
    - The 95 local branches hold 46 distinct `src/core` blobs. No file in model, context or artifacts imports outside those folders. Context and artifacts do not exist yet. So nothing is refused.
    - `result.ts` imports only `./codes.js`, and `codes.ts` imports nothing.
    - The condition was added to a scratch copy of the bb0d9cc checker. With it, the 95 branches give 0 failures.
    - Refused: `../book/y.js`, `../positions/y.js`, `../x.js` and `..` from a model file; `./model/y.js` from `result.ts`; and `./book/y.js` and `node:fs` from `codes.ts`.
    - Accepted: model, context and artifacts targets, and `../codes.js` and `../result.js`, from a data-only file at any depth.
  - **Two existing cases change.** This is a planned change, as with the gf-arch27 case.
    - Both are in `test/build/src-layout.test.ts` at bb0d9cc: "accepts relative paths that leave src/core and come back" and "accepts the named subpaths, bare and relative specifiers".
    - They import `../../cli/../core/y.js`, `..` and `../../../src/core/y.js` from `src/core/model/x.ts`. Each of those targets is tier (a), so the new rule refuses them.
    - The importing file becomes a tier (a) file, and the specifiers stay, so the cases still test the path shape. The Tech Lead picks how; for example, `src/core/model/x.ts` becomes `src/core/positions/x.ts`.
    - The other 209 tests in `test/build/` pass unedited.
- (gf-arch40) **Host globals in `src/core`: an allow-list (CAP-063 Security/NFR S1).** Dated 2026-11-29. A free name in `src/core` is one of two kinds:
  - an ECMAScript built-in;
  - a host global, which Node or `@types/node` adds to the global scope.
  - **ECMAScript built-ins** stay governed by the named bans above: `Date.now`, `new Date()`, `Math.random`, `Intl`, `Temporal`, the locale methods and the rest.
  - **Host globals are refused unless listed.** The list is the same for every tier: `Buffer`, `TextEncoder`, `TextDecoder` and `process`.
    - Tiers (b) and (c) keep their `process` ban (gf-arch14), so `process` stays refused there.
    - These four are the only host globals any `src/core` file uses on the 95 local branches on 2026-11-29.
    - A new name needs an amendment line here, as a new `node:` built-in does (gf-arch26).
  - **Mechanism.** The tier (a) block (`src/core/**/*.{ts,mts,cts}`) sets `no-undef` to `error`, and sets `languageOptions.globals` to the four names as `readonly`.
    - Every tier inherits both. No later block sets `no-undef`, and flat config merges `globals`.
    - `tseslint` turns `no-undef` off for TypeScript files. This block turns it back on, for `src/core` only.
    - It works because `tsconfig.json` sets `lib: ["es2024"]` with no DOM. So host globals come only from `@types/node`, which the ESLint scope analyser does not read. ESLint knows the ECMAScript globals from `ecmaVersion`.
  - **Named entries.** `File`, `Event` and `URL` join `coreGlobals` with the tag `ADR-0002 rule 1, gf-arch40`. Then the editor message names rule 1 for the three S1 reads; `no-undef` reports them as well.
    - The whole `URL` global is banned, not only `createObjectURL`. Core code needs no URL, and a ban on the name also catches an alias.
  - **What else it refuses.** None of these is used in `src/core` today:
    - `console` and `structuredClone`;
    - the timers `setTimeout`, `setInterval`, `setImmediate` and `queueMicrotask`;
    - `AbortSignal`, because `AbortSignal.timeout` is a timer;
    - `Blob`, `CustomEvent`, `MessageChannel` and `BroadcastChannel`;
    - every host global a later Node adds.
    - Type references to `@types/node` global types, such as `NodeJS.*` and `BufferEncoding`, also fail. None is used in `src/core`.
  - **Accepted residual.** The list does not catch a new ECMAScript built-in that reads the clock, the locale or randomness, as `Temporal` does. That needs a named ban. ECMAScript adds globals rarely and through TC39, and they reach the lint only through an ESLint upgrade, which review reads. (gf-arch46) `WeakRef`, `FinalizationRegistry` and `Atomics` are such built-ins. Their named bans are the optional G7 item in the bullet "(gf-arch46) Ambient declarations and the tier (a) `process` properties".
  - (gf-arch46) **An ambient declaration silences the allow-list.** `declare const File: …` binds `File` in module scope, so `no-undef` does not fire. The gf-arch46 ambient-declaration ban closes this.
  - **M2.** The price-provider exception block lifts the deny entry it needs (gf-arch14). It also adds the host names it needs, for example `fetch`, to its own `languageOptions.globals`.
  - **Measured 2026-11-29**, with ESLint 10.16.0, typescript-eslint 8.74.0 and Node v26.12.1, in scratch copies outside the repository.
    - Main 58227f0, with the bb0d9cc `eslint.config.js` plus the block: type-aware lint of `src` gives 29 files and 0 errors.
    - bb0d9cc with the block and the three named entries: `npx eslint src eslint.config.js` exits 0. The 17 lint test files (663 tests) pass unedited.
    - Under the lint-test harness (`disableTypeChecked` with `lintText`), all 46 distinct `src/core` blobs on the 95 local branches give 0 `no-undef` reports.
    - Type-aware, in `src/core/book` and `src/core/model`: each of `new File([], "x").lastModified`, `new Event("x").timeStamp`, `new CustomEvent("x")`, `URL.createObjectURL(new Blob(["a"]))`, `new URL(…)`, `structuredClone`, `setTimeout`, `queueMicrotask`, `console.log`, `AbortSignal.timeout`, `MessageChannel` and `BroadcastChannel` gives `no-undef`. The same text gives nothing in `src/cli`.
    - Under the harness, the `File`, `Event` and `URL` forms give `no-undef` in `src/core/model` (`.ts`), `src/core/context` (`.mts`) and `src/core/book` (`.cts`), and nothing in `src/cli`.
    - These give no report: `TextEncoder`, `TextDecoder`, `Buffer.from`, `WeakRef`, `BigInt`, `Infinity`, `undefined` and `Record<…>`. Neither does a local binding named `File`.
  - **Lint cases (BA/PM words them).** Each case lints the text as `src/core/book/x.ts`, `src/core/context/x.mts` and `src/core/model/x.ts`, and runs the same text as `src/cli/x.ts`.
    - The three S1 forms give `no-restricted-globals` with the gf-arch40 tag in each core file, and nothing in `src/cli`.
    - `structuredClone({})`, `setTimeout(…)` and `console.log(…)` give `no-undef` in each core file, and nothing in `src/cli`.
    - `TextEncoder`, `TextDecoder` and `Buffer.from` give nothing in `src/core/book/x.ts`.
- (gf-arch46) **Ambient declarations and the tier (a) `process` properties (CAP-073 Security/NFR R1 and R2).** Dated 2026-11-29. Each rule adds a check and relaxes nothing. The two required entries carry the tag `ADR-0002 rule 2, gf-arch46` in their lint messages. The optional named bans carry `ADR-0002 rule 1, gf-arch46`, as the gf-arch40 named entries do.
  - **No ambient declarations in `src/core` (R1, QE G1).**
    - **Why.** `declare const`, `let`, `var`, `function`, `class`, `enum`, `module` and `global`, and `export declare …`, bind a name in module scope and emit no code. The ESLint scope analyser then resolves the name to that binding. So `no-undef` (gf-arch40) and every `no-restricted-globals` entry stop reporting, tsc emits nothing, and at run time the name reads the host global. QE ran `declare const File` in `src/core/model`, and `File.lastModified` equalled `Date.now()` (note 954e1b19). This is a route around the linter, the same class as the inline directive that gf-arch15 closed. It defeats rule 1 and the gf-arch40 allow-list.
    - **The entry.** One `no-restricted-syntax` selector in `coreSyntax`, so every tier inherits it (`modelSyntax` spreads `coreSyntax`): `:matches(VariableDeclaration, TSDeclareFunction, ClassDeclaration, TSEnumDeclaration, TSModuleDeclaration)[declare=true]`.
    - **Not refused:** function overload signatures (a `TSDeclareFunction` with `declare` false), class `declare x: T` fields (a `PropertyDefinition`, which is not in the list), interfaces, type aliases, and plain and `const` enums. `declare namespace` is refused here too, and `@typescript-eslint/no-namespace` also reports it.
    - **No core code needs one.** Host values reach core as arguments (rule 1), and types come from imports. A later need, for example a module augmentation for a dependency, needs an amendment line here.
  - **Tier (a) `process` properties: an allow-list, `kill` only (R2, QE G8).**
    - **Why.** In tier (a), the `process` global (gf-arch40) and the default `node:process` import (gf-arch26) are fenced by banned property names: `env`, `argv`, `cwd`, `hrtime`, `uptime`, `getBuiltinModule`, `binding` and `dlopen`. That list already fell behind. All of these pass lint on CAP-073 (Security/NFR note 0bf1ea80, R2):
      - `process.report.getReport()`, which returns `environmentVariables` and a timestamp: an env read and a clock read;
      - `process.stdin`, though rule 1 says only `src/cli` reads stdin;
      - `process.cpuUsage()` and `process.resourceUsage()`, clock-like reads like the banned `hrtime`;
      - `loadEnvFile`, `execve`, `chdir`, `exit`, `pid`, `nextTick`, and the write `process.exitCode = 1`.
    - gf-arch26 made the named imports of `node:process` an allow-list because "a named import is a twin of a property". This is the property side of that twin. `exit` and `exitCode` also break the ADR-0007 split: the core returns results, and `src/cli` decides the exit. The gf-arch40 `readonly` blocks only rebinding the name, so property writes were open until now.
    - **Allowed:** `process.kill`, non-computed. It is the only `process` property that any `src/core` file uses on the 101 local branches: `process.kill(pid, 0)` in `src/core/book/lock.ts` (2026-11-29). A new property needs an amendment line here.
    - **The entries.** There are two `no-restricted-syntax` selectors in a list for tier (a) only. The tier (a) `tier()` call passes `syntax: [...coreSyntax, ...processSyntax]`:
      - `MemberExpression[object.type='Identifier'][object.name='process']:not([computed=false][property.name='kill'])` refuses every member of `process` except `.kill`. That includes `process?.x`, writes, nested reads such as `process.report.getReport()`, and computed keys: `process["pid"]`, `process[k]`, and also `process["kill"]`.
      - `:matches(VariableDeclarator[init.type='Identifier'][init.name='process'] > ObjectPattern.id, AssignmentExpression[right.type='Identifier'][right.name='process'] > ObjectPattern.left, AssignmentPattern[right.type='Identifier'][right.name='process'] > ObjectPattern.left)` refuses destructuring of `process`, `{ kill }` included.
    - **Tier (a) only, not `coreSyntax`.** Tiers (b) and (c) already refuse the name `process` (gf-arch14). In `coreSyntax`, every `process` form there would be reported twice. The later tier (b) and (c) blocks replace `no-restricted-syntax` with `coreSyntax` and `modelSyntax`, so they do not inherit `processSyntax`.
    - The named `process` entries in `coreProperties` stay, because of their messages. `process.env` then gives both reports in tier (a).
    - The computed-key part of A1 closes for `process`. An alias (`const p = process; p.pid`) and `Reflect.get(process, …)` stay accepted risk A1. The selectors match by name, so a local binding named `process` is refused as well. No `src/core` file has one.
  - **Optional, in the same ticket (Security/NFR G6 and G7, and the contract-module gap).** Each is within the rules: it adds a check, relaxes nothing and refuses no tracked `src` file. BA/PM decides whether to include them. The Architect recommends all three: each costs one or two entries, and the ticket already adds lint cases.
    - **G7.** `no-restricted-syntax` `NewExpression:matches([callee.name='WeakRef'], [callee.name='FinalizationRegistry'])` in `coreSyntax`, and two `coreProperties` entries, `Atomics.wait` and `Atomics.waitAsync`.
      - Why: WeakRef and FinalizationRegistry make garbage-collection timing observable. Both Atomics calls take a timeout, so they are timers, like the `setTimeout` that gf-arch40 refuses.
      - Only construction is banned, not the names. `src/core/model/canonical.ts` reads `WeakRef.prototype` and `FinalizationRegistry.prototype` for its rule 4 brand checks.
      - `SharedArrayBuffer` is not banned. With `node:worker_threads` banned (gf-arch14), there is no second thread.
    - **G6.** `no-restricted-syntax` `MetaProperty[meta.name='import']` in `coreSyntax`, which bans all of `import.meta`.
      - Why: `import.meta.dirname`, `filename` and `url` read the install location. That is an environment value like `process.cwd()`, and rule 1 passes the book root in.
      - It bans the whole object, not a list of properties. Node adds properties, for example `import.meta.main`, so a list would fall behind. `import.meta.resolve` goes with it. `new.target` is also a `MetaProperty` and is not refused.
      - A `.cts` file has no `import.meta`. Its `__dirname` and `__filename` already give `no-undef`.
    - **Contract modules.** `src/core/codes.ts` and `src/core/result.ts` join the `files` of the tier (b) block (`src/core/{context,artifacts}/**`).
      - They then get `dataOnlyGlobals`, which bans `process`, and `dataOnlyImports`. The checker already holds their `node:` specifiers to the data-only list (gf-arch40). So "data-only holds through imports" also covers the `process` global.
      - Neither file uses `process` or imports a tier (a) module on any branch.
  - **Measured 2026-11-29 (gf-arch46).** ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1. Trees were extracted to scratch folders outside the repository, with the `node_modules` of this checkout and the CAP-073 `eslint.config.js` at 5dec026 plus every entry above. Nothing was written to the repository.
    - **Lint-test harness** (`disableTypeChecked`, `lintText`):
      - Refused with the gf-arch46 tag: 14 ambient forms (`declare const`, `let`, `var`, `function`, `class`, `abstract class`, `enum`, `const enum`, `module "node:http"`, `global`, `namespace`, and `export declare const`, `function` and `class`). They were refused in `book`, `model`, `context` (`.mts`), `artifacts` (`.cts`), the `src/core` root and a deep tier (a) path. In `src/cli`, nothing.
      - Clean: overload signatures, a class `declare` field, an interface, an enum and a `const` enum.
      - Refused with the gf-arch46 tag in `src/core/book` and `src/core/positions`: every R2 form above, plus `process?.pid`, `process["pid"]`, `process["kill"](…)`, `process[k]`, `const { pid } = process`, `const { kill } = process`, `({ pid } = process)`, a parameter default `{ pid } = process`, nested destructuring, and `process.pid` through the default `node:process` import.
      - Clean: `process.kill(1, 0)` and `const k = process.kill` in `src/core/book` and at the `src/core` root. `const p = process; p.pid` gives no report (A1). In `src/cli`, nothing.
      - Optional: `new WeakRef`, `new FinalizationRegistry`, `Atomics.wait`, `Atomics.waitAsync`, `import.meta.dirname`, `filename`, `url` and `resolve`, and `const m = import.meta`, are each refused in `book` and `model`. `Reflect.get(WeakRef.prototype, …)` and `new.target` are clean. In `codes.ts` and `result.ts`, `process.platform` gives `no-restricted-globals` and `node:fs` gives `no-restricted-imports`, while `import … from "./codes.js"` in `result.ts` is clean.
      - Red first: on the 5dec026 config without these entries, every refused form above gives no report from these rules.
    - **Type-aware `npx eslint src`** exits 0 on main 8b499be (which holds CAP-074), CAP-073 5dec026, CAP-008 eab746e, CAP-010 dddab88 and CAP-075 54d18ea, each with that config.
    - **`test/lint` and `test/build`** were run on each tree, in git-initialised copies. With the R1 and optional entries only, all pass: 1106 tests on 5dec026 and 874 on main. With the R2 entries as well, exactly one case fails on every tree. With the planned change below, 5dec026 passes 1106 of 1106.
  - **One planned test change.** The failing case is the CAP-001 case "src/core/book: allows node:process" in `test/lint/determinism-breadth.test.ts`. Its fixture is `import process from "node:process";\nexport const a = process.exitCode;`, and the allow-list refuses the read. The same `dataOnly` row also drives "src/core/artifacts: flags node:process", which checks only the import. The fixture's second line becomes `export const a = process.kill;`. The import stays, so both cases still test what gf-arch26 cites them for. No other existing test changes.
- (gf-arch60) **Import-equals aliases, type-wrapped `process`, the renamed `node:process` default, and `WeakRef` subclasses (CAP-077 Security/NFR Q1 to Q5).** Dated 2026-11-30. Each rule adds a check and relaxes nothing. Every new lint message carries the tag `ADR-0002 rule 2, gf-arch60`, except the Q5 entry, which carries `ADR-0002 rule 1, gf-arch60`, as the G7 entry does.
  - **No import-equals alias with an entity name in `src/core` (Q1, required).**
    - **Why.** `import F = globalThis.File;` is a TypeScript import-equals declaration. It emits `var F = globalThis.File;`. ESLint's scope analyser makes no reference for `globalThis` inside its entity name, so `no-restricted-globals` (gf-arch11) never sees it, and `no-undef` has nothing to report. So it reaches `fetch` (NFR-08) and `Date` (`D.now()`, past the `Date.now` property ban) in every tier, and `process` in tiers (b) and (c). It is not A1. An A1 alias starts from a name the tier allows. This line reaches names the tier bans, as the ambient declaration did (gf-arch46 R1), so it is the same class as R1.
    - **The entry.** One `no-restricted-syntax` selector in `coreSyntax`, so every tier inherits it (`modelSyntax` spreads `coreSyntax`): `TSImportEqualsDeclaration[moduleReference.type!='TSExternalModuleReference']`. It also matches `export import G = globalThis.fetch`, because the declaration sits inside the export.
    - **Not refused by it:** the `.cts` form `import x = require("…")`, which has an external module reference. ~~Each specifier is a static import, so the `no-restricted-imports` lists and the import-boundary checker read it. `@typescript-eslint/no-require-imports` reports it too.~~ (gf-arch62) Correction, measured on CAP-096 399d398. The import-boundary checker reads the specifier. `no-restricted-imports` reads it as a whole-module import with no names. So it refuses a module a tier bans outright, such as `node:http` in every tier, or `node:process` and `node:fs` in tiers (b) and (c). An import-name allow-list does not see it, because the form binds the whole module: `import p = require("node:process")` in tier (a), and `import c = require("node:crypto"); c.randomUUID()` in every tier, give no policy message. The only rule that refuses them is `@typescript-eslint/no-require-imports`. It is error-level in the recommended set, `noInlineConfig` stops an inline disable, and it refuses every import-equals `require` in `src/core`, a local `./m.cjs` included. The gf-arch62 bullet below pins it with lint cases. `const p = require("process")` is a different form: the gf-arch14 `require` global ban refuses it. `import type T = globalThis.File` is a parse error, so it is no route. `import p = process` fails tsc (TS2503).
    - No core code needs one. A namespace alias would also need `@typescript-eslint/no-namespace` lifted, which needs an amendment.
  - **Tier (a): no type wrapper around `process` (Q2, required).**
    - **Why.** `(process as { pid: number }).pid`, `(process satisfies object).cwd()`, `(<any>process).pid`, `process!.pid` and `const { env } = process as …` pass both gf-arch46 selectors and the named `env` and `cwd` entries, because the member object is no longer the identifier. A type wrapper changes no value: it is the same identifier, a syntax variant like the computed key that gf-arch46 closed. It is not an alias.
    - **The entry.** One selector in `processSyntax`, tier (a) only, for the gf-arch46 reason (tiers (b) and (c) ban the name, and their blocks replace `no-restricted-syntax`): `:matches(TSAsExpression, TSSatisfiesExpression, TSNonNullExpression, TSTypeAssertion)[expression.type='Identifier'][expression.name='process']`. It refuses a wrapped `process` in any position, not only as a member object: `const p = process as T` and `f(process as unknown)` too. Nested wrappers are caught at the inner one. `(process as any).kill(…)` is refused as well. Only `process.kill`, written plainly, stays allowed.
    - **Where A1 starts.** A1 starts where an expression passes the value on rather than restating its type: `(c ? process : process).pid`, `(x || process).pid`, `id(process).pid`, `const p = process; p.pid`, `[process][0]` and `export { process as p }`. These stay accepted risk A1 and review reads them. `(0, process).pid` fails tsc (TS2695).
  - **Tier (a): the `node:process` default only under the name `process`, and no re-export (Q3, closed).**
    - **Why close it.** gf-arch26 left the renamed default import (`import p from "node:process"`) under A1. Unlike an alias, the rename is visible at the declaration, so one selector closes it. It refuses nothing in `src` (measured below). QE and Security/NFR measured 0 false positives too. The re-export is the same route, one file away: `export { default as p } from "node:process"` hands `process` to an importer, which can pick any name. It passed lint, against the gf-arch26 text (corrected there).
    - **The entries.** Two selectors in `processSyntax`, tier (a) only. Tiers (b) and (c) already ban the module, so no form is reported twice:
      - `ImportDeclaration[source.value=/^(node:)?process$/] > :matches(ImportDefaultSpecifier, ImportSpecifier[imported.name='default'], ImportSpecifier[imported.value='default'])[local.name!='process']` refuses `import p from`, `import { default as p }` and `import { "default" as p }` from `node:process` or `process`, and the `p` in `import process, { default as p }`. Other named imports are not matched, because `no-restricted-imports` already refuses them.
      - `ExportNamedDeclaration[source.value=/^(node:)?process$/] > ExportSpecifier:matches([local.name='default'], [local.value='default'])` refuses every re-export of the default, `export { default as process } from` included.
    - **Still allowed:** `import process from "node:process"`, `import { default as process } from "node:process"`, and the side-effect `import "node:process"`, which binds nothing. A type-only `import type p from "node:process"` is refused. No file uses one, and it has no reason to be renamed.
    - **Still A1:** an alias after the import, including `export { process as p }` and `export default process` from a file that imports `process` under its own name.
  - **No subclass of `WeakRef` or `FinalizationRegistry` (Q5, adopted).** One selector in `coreSyntax`, next to the G7 entry: `:matches(ClassDeclaration, ClassExpression)[superClass.type='Identifier'][superClass.name=/^(WeakRef|FinalizationRegistry)$/]`. `class R extends WeakRef<object> {}; new R(…)` constructs a WeakRef under another name. It is cheap and refuses no `src/core` file. `WeakRef.prototype`, which `src/core/model/canonical.ts` reads, and a subclass of a local class are not matched. `Reflect.construct(WeakRef, …)` and an alias of `WeakRef` stay A1. `Atomics[k]` stays A1, as in the Security/NFR note.
  - **Not adopted: writes to and `delete` of `process.kill` (Q4).** It adds no host read, no clock and no network, so neither NFR-01 nor NFR-08 is reached. A complete selector would have to list every write position: plain and compound assignment, update, `delete`, and destructuring and `for…of` targets. That is a deny-list of positions, the pattern this rule avoids. The read `const k = process.kill` stays allowed by gf-arch46. A write to a global is a review item. Measured: `delete (process as …).kill` is already refused by the Q2 entry. `process.kill = …` passes, as Security/NFR rated (INFO).
  - **Measured 2026-11-30 (gf-arch60).** ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1. A detached worktree of local main ca872fe was used, outside the repository and removed afterwards, with this checkout's `node_modules`. Its `eslint.config.js` equals the b7bf9a8 one (CAP-077); between them only `src/core/model/yaml.ts` differs. The candidate config adds exactly the five entries above. Nothing was written to the repository.
    - Type-aware `npx eslint src eslint.config.js` exits 0: 35 files, 31 of them in `src/core`, 0 messages.
    - `test/lint` and `test/build`: 29 files, 1428 tests, all pass unedited.
    - Lint-test harness (`disableTypeChecked`, `lintText`), over all 89 distinct `src/core` blobs on the 112 local branches: 0 gf-arch60 reports, 0 fatal. A `git grep` of `src/core` on every branch for import-equals, `process as`, `process satisfies`, `process!`, `<…>process`, `extends WeakRef` or `FinalizationRegistry`, and any `from "node:process"` or `"process"` finds nothing.
    - Harness probes, refused with the gf-arch60 tag. Q1: the `File`, `fetch`, `export import`, `Date` and `process` forms, in `book`, `positions`, the `src/core` root, `context` (`.mts`), `artifacts` (`.cts`), `codes.ts` and `model`. Q5: the class declaration, the class expression and the exported class, in the same seven places. Q2 and Q3: every form above, in `book`, `positions` and the `src/core` root. In tiers (b) and (c), the Q2 forms give only the gf-arch14 `no-restricted-globals` report and the Q3 forms only `no-restricted-imports`, so there is no double report. In `src/cli`, nothing.
    - Clean: `process.kill(1, 0)`, `const k = process.kill`, `import process from "node:process"`, `import { default as process } from "node:process"`, `import "node:process"`, `WeakRef.prototype`, `class B extends A`, and the A1 forms `const p = process; p.pid` and `(Math.max(1) > 0 ? process : process).pid`.
    - Red first: on the unchanged config, every refused form above gives no report from these rules.
  - **Lint cases (BA/PM words them).** Each asserts the rule id and the gf-arch60 tag, and the same text as `src/cli/x.ts` gives none:
    - Q1 and Q5 forms in `src/core/book/x.ts`, `src/core/context/x.mts`, `src/core/artifacts/x.cts` and `src/core/model/x.ts`;
    - Q2 and Q3 forms in `src/core/book/x.ts` and `src/core/positions/x.ts`, with one tier (b) and one tier (c) case each showing exactly one report, from the gf-arch14 rule;
    - the allowed controls above, giving no report in `src/core/book/x.ts`.
- (gf-arch62) **Type-wrapped `Date`, `Math`, `Atomics`, `WeakRef` and `FinalizationRegistry` (CAP-096 Security/NFR G2 and G1), and the import-equals `require` pin (I1).** Dated 2026-11-30. It adds one check and pins one existing control. It relaxes nothing. The new lint message carries the tag `ADR-0002 rule 1, gf-arch62`, as the G7 and Q5 entries carry rule 1.
  - **No type wrapper around the five built-ins (G2 LOW and G1 INFO, required).**
    - **Why.** These forms pass every policy rule in every tier:
      - `(Date satisfies DateConstructor).now()` and `new (Date satisfies DateConstructor)()`;
      - `(Math as Math).random()` and `Math!.random()`;
      - `(Math satisfies Math).sin(1)`, in tier (c);
      - `(Atomics as any).wait`;
      - `class X extends (WeakRef satisfies WeakRefConstructor)<object> {}`;
      - `new (FinalizationRegistry as any)(…)` and `new (WeakRef<object>)({})`.
    - The bans that should refuse them key on a name. `no-restricted-properties` keys on `object.name`. The `Date`, `new WeakRef` and Q5 selectors key on `callee.name` or `superClass.name`. A wrapper moves the identifier one node down.
    - A wrapper changes no value. tsc erases it. At run time the forms give a clock number, a random number, the current date and real WeakRef instances (Security/NFR, and this measurement). By the gf-arch60 Q2 definition, a wrapper is a syntax variant, not an alias, so it is not A1.
    - The reach equals the A1 alias `const D = Date; D.now()`. That is why Security/NFR rated it LOW. Unlike an alias, one selector closes it.
    - **The entry.** One `no-restricted-syntax` selector in `coreSyntax`, right after the gf-arch60 import-equals entry. Every tier inherits it: tier (a) spreads `coreSyntax` before `processSyntax`, tier (b) takes `coreSyntax`, and `modelSyntax` spreads it. The selector:
      `:matches(TSAsExpression, TSSatisfiesExpression, TSNonNullExpression, TSTypeAssertion, TSInstantiationExpression)[expression.type='Identifier'][expression.name=/^(Date|Math|Atomics|WeakRef|FinalizationRegistry)$/]`
      - It is the Security/NFR selector plus `TSInstantiationExpression`. Measured: the Security/NFR selector misses three forms, `new (WeakRef<object>)({})`, `class X extends (WeakRef<object>) {}` and `new (FinalizationRegistry<string>)(…)`. They also pass tsc and the type-aware `eslint`, where not even `no-unnecessary-type-assertion` reports them. Run under Node, they give real WeakRef instances.
      - `Date<never>`, `Math<number>` and `Atomics<number>` fail tsc (TS2635), as `process<number>` does. So the gf-arch60 Q2 selector does not need the extra node type.
      - It refuses the wrapped identifier in any position, not only as a member object, a superclass or a `new` target. So `const D = Date as DateConstructor` is refused too. A nested wrapper is caught at the inner one.
      - Suggested message: "No type-wrapped Date, Math, Atomics, WeakRef or FinalizationRegistry in src/core; it hides the clock, randomness, timer and GC bans (ADR-0002 rule 1, gf-arch62, NFR-01)."
    - **Why these five names.** These are the names that every tier allows and that a rule bans by name in some position. The other name-keyed bans need no entry:
      - `performance` and `crypto` are banned globals, and `no-restricted-globals` sees the identifier inside any wrapper;
      - `process` has the gf-arch60 Q2 entry in tier (a) and is a banned global in tiers (b) and (c);
      - the locale bans (`localeCompare` and the rest) name no object.
      - If a name later joins a name-keyed ban on an allowed built-in, the same amendment adds it to this regular expression.
    - **No double report.** None of the five is in `coreGlobals` or `dataOnlyGlobals`, and no other rule matches the wrapped form. So each refused form gives exactly one policy message in every tier.
    - **Not refused by it:** a wrapper around anything but the bare identifier. Examples: `x as Date`, `new Date(0) as Date`, `Date.UTC(…) satisfies number`, `Date.prototype as object`, `Math.max as (…) => number`, and the `{ … } as const satisfies Record<…>` shape of `src/core/codes.ts:83` and `src/core/book/adopt.ts:76`. A wrapped local binding named `Math` or `Date` is refused, by the same name match as the Q2 local `process`. That is not a false positive.
    - **Still A1, as before:**
      - an alias (`const D = Date; D.now()`);
      - value passing (`(c ? Math : Math).random()`, `id(Date).now()`);
      - `Reflect.construct(WeakRef, …)`;
      - a computed key (`Atomics[k]`).
  - **I1: pin `@typescript-eslint/no-require-imports` for the import-equals `require` form (INFO, required in the same ticket).** The rule 2 Q1 sentence is corrected above (gf-arch62).
    - **Why.** The control works today, but it is not a policy rule and no test names it. Turning it off, or setting `allowAsImport`, would silently reopen two routes: `node:process` under another name in tier (a), and the whole `node:crypto` namespace in every tier.
    - **The cases.** The ticket adds lint cases. Each asserts the rule id `@typescript-eslint/no-require-imports` and no policy message:
      - `import p = require("node:process");\nexport const e = p.env;` in `src/core/book/x.cts`;
      - `import c = require("node:crypto");\nexport const r = c.randomUUID();` in `src/core/book/x.cts` and `src/core/model/x.cts`.
    - These cases pass on today's config by design. They are a pin, not red first. To red-check them, remove the rule in a scratch copy of the config: each case then fails.
    - **No selector.** Measured: `no-require-imports` already refuses every import-equals `require` in `src/core`, a local `./m.cjs` included. Two selectors were possible: a `processSyntax` twin of Q3 for `TSImportEqualsDeclaration`, or a `coreSyntax` entry for the external form. Either would add a second report to every such line. That is the reason the gf-arch60 Q1 alternative gives.
  - **Measured 2026-11-30 (gf-arch62).** ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1.
    - Setup: a detached worktree of CAP-096 399d398, outside the repository and removed afterwards, with this checkout's `node_modules`. 399d398 is local main 3c2a883 plus the CAP-096 config and test file, with no `src` diff. The candidate config is the 399d398 config plus exactly the entry above. Nothing was written to the repository.
    - Type-aware `npx eslint src eslint.config.js` exits 0: 36 files, 31 of them in `src/core`, 0 messages.
    - `test/lint` and `test/build`: 33 files, 1692 tests, all pass unedited.
    - Lint-test harness (`disableTypeChecked`, `lintText`), over all 90 distinct `src/core` blobs on the 111 local branches: 0 gf-arch62 reports, 0 fatal. So the entry refuses nothing in `src` today.
    - **Refused.** Each of 20 forms gives exactly one policy message, the gf-arch62 one, in eight places. Seven are `src/core` places: `book`, `positions`, the `src/core` root, `context` (`.mts`), `artifacts` (`.cts`), `codes.ts` and `model`. In the eighth, `src/cli`, nothing is reported. The 20 forms:
      - the 7 Security/NFR G1 forms: the superclass wrapped by `satisfies`, `as`, `!` and `<T>`; the `FinalizationRegistry` class expression with `satisfies`; `new (WeakRef satisfies WeakRefConstructor)({})`; and `new (FinalizationRegistry as any)(…)`;
      - the 8 Security/NFR G2 forms: `(Date satisfies DateConstructor).now()`, `new (Date satisfies DateConstructor)()`, `(Date satisfies DateConstructor)()`, `(Math satisfies Math).random()`, `(Math as Math).random()`, `Math!.random()`, `(Math satisfies Math).sin(1)` and `(Atomics satisfies typeof Atomics).wait`;
      - 5 more: `(Atomics as any).wait`, `(<any>Atomics).waitAsync`, `(Date as unknown as DateConstructor).now()`, `new (WeakRef<object>)({})` and `class X extends (WeakRef<object>) {}`.
    - **Clean** in the same eight places:
      - `{ a: 1 } as const satisfies Record<string, number>`, `[1] as number[]` and `{ Date: 1 } satisfies object`;
      - `new Date(0) as Date`, `x as Date`, `Date.UTC(2020, 0, 1) satisfies number` and `Date.prototype as object`;
      - `Math.max(1, 2) as number`, `Math.max as (a: number, b: number) => number` and `Atomics.load as unknown`;
      - `new Date(0)`, `Math.floor(1.5)`, `WeakRef.prototype`, `type W = WeakRef<object>` and `x instanceof WeakRef`;
      - the A1 alias `const D = Date; D.now()`.
    - **Red first.** On the unchanged 399d398 config, none of the 20 refused forms gives a policy message in any of the eight places.
    - **I1, per tier, in `.cts`** (`book`, `artifacts`, `model`):
      - `node:process` import-equals: only `no-require-imports` in `book`; `no-restricted-imports` and `no-require-imports` in `artifacts` and `model`;
      - `node:crypto` import-equals: only `no-require-imports` in all three;
      - `import h = require("node:http")`: `no-restricted-imports` in all three;
      - `const p = require("process")`: `no-restricted-globals`, `no-undef` and `no-require-imports` in all three.
  - **Lint cases (BA/PM words them).** In a new file under `test/lint/`, with the CAP-096 harness:
    - each of the 20 refused forms in `src/core/book/x.ts`, `src/core/context/x.mts`, `src/core/artifacts/x.cts` and `src/core/model/x.ts`. Each gives exactly one policy message, the `no-restricted-syntax` one with the gf-arch62 tag. The same text in `src/cli/x.ts` gives none;
    - the clean controls above in `src/core/book/x.ts` and `src/core/model/x.ts`, giving no policy message;
    - the three I1 pin cases above.
- (gf-arch63) **`.call`, `.apply` and `.bind` on `Date`, `WeakRef` and `FinalizationRegistry`, and `Date` subclasses (CAP-098 Security/NFR, QE G2).** Dated 2026-11-30. It adds two checks and relaxes nothing. Both lint messages carry the tag `ADR-0002 rule 1, gf-arch63`, as the gf-arch62 entry carries rule 1. Rated LOW by QE and Security/NFR, older than CAP-098, required in the follow-up ticket.
  - **Why.** These forms pass every policy rule in every tier, tsc and the type-aware lint, and under Node they read the clock or make a real WeakRef:
    - `Date.call(null)`, `Date.apply(null, [])` and `Date.bind(null)()` give the current date string;
    - `new (Date.bind(null))()` gives the current Date;
    - `new (WeakRef.bind(null))(t)` and `new (FinalizationRegistry.bind(null))(…)` give real instances;
    - `class D extends Date {}; new D()` gives the current Date (gf-arch63 measurement, not in the Security/NFR note).
  - The bans that should refuse them key on a name in one position: `CallExpression[callee.name='Date']`, `NewExpression[callee.name='Date'][arguments.length=0]` and the gf-arch46 `new WeakRef` entry key on `callee.name`. With `.call`, `.apply` or `.bind`, the callee is a member expression, or a call of one. A subclass constructs through `super()` under another name.
  - **Not A1.** By the gf-arch60 Q2 definition, A1 starts where an expression passes the value on. Here the name `Date`, `WeakRef` or `FinalizationRegistry` stays at the use site: as the object of `.call`, `.apply` or `.bind`, or as the superclass. One selector each closes them. The reach equals the A1 alias `const D = Date; D()`, which is why both reviews rated it LOW.
  - **Entry 1 (`.call`, `.apply`, `.bind`).** One `no-restricted-syntax` selector in `coreSyntax`, right after the gf-arch62 type-wrapper entry. Every tier inherits it, as gf-arch62 states. The selector is the Security/NFR candidate, unchanged:
    `MemberExpression[object.type='Identifier'][object.name=/^(Date|WeakRef|FinalizationRegistry)$/]:matches([computed=false][property.name=/^(call|apply|bind)$/], [computed=true][property.value=/^(call|apply|bind)$/], [computed=true][property.quasis.length=1][property.quasis.0.value.cooked=/^(call|apply|bind)$/])`
    - Message: "No call, apply or bind on Date, WeakRef or FinalizationRegistry in src/core; it hides the Date() and construction bans (ADR-0002 rule 1, gf-arch63, NFR-01)."
    - It refuses the member expression in any position, not only as a callee. So `const b = Date.bind(null); new b()`, a bare `Date.bind` and `[Date.apply][0]` are refused too. So is `Date.bind(null, 0)`, which is deterministic. No core code needs it, so that is not a false positive.
    - The computed string and one-quasi template keys are kept. They are cheap, measured clean, and they close the same syntax variant gf-arch46 closed for `process["pid"]`.
    - `Math` and `Atomics` are left out: neither is callable. The property bans already refuse `Date.now.call(…)`, `Math.random.call(…)` and `Atomics.wait.call(…)`, because the banned member stays intact (Security/NFR measured).
  - **Entry 2 (`Date` subclass).** One `no-restricted-syntax` selector in `coreSyntax`, right after entry 1:
    `:matches(ClassDeclaration, ClassExpression)[superClass.type='Identifier'][superClass.name='Date']`
    - Message: "No Date subclass in src/core; its constructor reads the clock under another name (ADR-0002 rule 1, gf-arch63, NFR-01)."
    - It is the gf-arch60 Q5 selector for the name `Date`. Q5 is left as it is: its message names garbage-collection timing, and its names stay `WeakRef` and `FinalizationRegistry`. A subclass whose constructor passes an argument (`super(0)`) is refused too. No core code needs a `Date` subclass.
  - **No double report.** None of the three names is in `coreGlobals` or `dataOnlyGlobals`. A wrapped object (`(Date as any).call(null)`) or a wrapped superclass (`class D extends (Date as DateConstructor) {}`) gives only the gf-arch62 report, because the member object or superclass is the wrapper, not the identifier. `Date.bind(null)()` gives only entry 1, because the outer callee is a call, not a name.
  - **Not refused by them:** a member of anything but the bare identifier (`o.Date.call()`, `Date.prototype.toISOString.call(d)`, `new Date(0).getTime.call(d)`), any other member of the three names (`Date.UTC`, `Date.parse`, `Date.length`, `Date.name`, `WeakRef.prototype`), `.call`, `.apply` and `.bind` on other built-ins (`Math.max.apply`, `Number.call`, `String.bind`), `extends Error`, `interface I extends Date` and `implements Pick<Date, …>`. A local binding named `Date` is matched by name, as in gf-arch62.
  - **Still A1** (measured: 0 policy messages, as on 9990a2e):
    - `Reflect.apply(Date, null, [])`, `Reflect.construct(Date, [])`, `Function.prototype.call.call(Date, null)` and `Function.prototype.bind.call(Date, null)`: `Date` is passed as a value;
    - a computed key from a binding (`const k = "call" as const; Date[k](null)`), as `Atomics[k]` in gf-arch62;
    - the alias `const D = Date; D.call(null)`;
    - **the `constructor` property route.** `String(Date.prototype.constructor.call(null))`, `String(Date.prototype.constructor.apply(null, []))`, `String(new Date(0).constructor.call(null))` and `(d: Date) => String(d.constructor.apply(null, []))` pass every policy rule, tsc and the type-aware lint, and under Node they give the current date string. `.bind(null)()` on it and `Object.getPrototypeOf(…).constructor` are refused by `no-unsafe-call`, and `new Date.prototype.constructor()` fails tsc (TS2351, Security/NFR). The value comes from the `constructor` property of any Date object, an instance or a parameter, so it is value passing. A selector for `Date.prototype.constructor` would leave `d.constructor` open, and a ban on `.constructor.call` would leave `const C = d.constructor; C.call(null)` open. Review reads it: each `src/core` diff is grepped for `.constructor`. There are 0 uses in `src` on the 114 local branches.
  - **Measured 2026-11-30 (gf-arch63).** ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1.
    - Setup: a detached worktree of local main 9990a2e (it carries CAP-096 and CAP-098), outside the repository and removed afterwards, with this checkout's `node_modules`. The candidate config is the 9990a2e config plus exactly the two entries above. Nothing was written to the repository.
    - Type-aware `npx eslint src eslint.config.js` with the candidate config exits 0 with 0 messages on three trees: 9990a2e (36 files, 31 in `src/core`), the `src` of `grugops/ticket-to-pr-CAP-094` at 391c0c5 (36 files, 31 in `src/core`), and the `src` of `grugops/ticket-to-pr-CAP-010` at dddab88 (35 files, 30 in `src/core`).
    - `test/lint` and `test/build` with the candidate config: 34 files, 1954 tests, all pass unedited.
    - Lint-test harness (`disableTypeChecked`, `lintText`), over all 116 distinct `src` blobs (93 in `src/core`) on the 114 local branches: 0 gf-arch63 reports, 0 fatal. A `git grep` of `src` on every branch for `.call`, `.apply` or `.bind` on the three names (dot and string-key forms), `extends Date` and `.constructor` finds nothing. So the entries refuse nothing in `src` today.
    - **Refused.** Each of 25 forms gives exactly one policy message, the gf-arch63 one, in seven `src/core` places: `book`, `positions`, the `src/core` root, `context` (`.mts`), `artifacts` (`.cts`), `codes.ts` and `model`. In `src/cli`, nothing is reported. The 25 forms:
      - entry 1 (20): `Date.call(null)`, `Date.apply(null, [])`, `Date.bind(null)()`, `new (Date.bind(null))()`, `new (WeakRef.bind(null))(t)`, `new (FinalizationRegistry.bind(null))(() => {})`, `Date["call"](null)`, ``Date[`apply`](null, [])``, `Date.call.call(Date, null)`, `Date?.call(null)`, `const b = Date.bind(null); new b()`, `Date.bind`, `WeakRef.call`, `Date?.["bind"](null)()`, `FinalizationRegistry.apply`, `new (WeakRef["bind"](null))({})`, `(Date).call(null)`, `Date.call.bind(Date)(null)`, `Date.bind(null, 0)` and `[Date.apply][0]`;
      - entry 2 (5): `class D extends Date {}` with `new D()`, `export class D extends Date {}`, `export const C = class extends Date {}`, `export default class extends Date {}`, and a subclass whose constructor calls `super(0)`.
    - **Red first.** On the unchanged 9990a2e config, none of the 25 forms gives a policy message in any of the eight places.
    - **Only gf-arch62**, in the seven places: `(Date as any).call(null)`, `(WeakRef as any).bind(null)`, `class D extends (Date as DateConstructor) {}` and `class D extends (Date satisfies DateConstructor) {}`.
    - **Clean** (0 policy messages) in `book`, `model` and `context`: `Date.UTC(2020, 0, 1)`, `new Date(0)`, `Date.parse("2020-01-01")`, `Math.max.apply(null, [1, 2])`, `Array.prototype.slice.call([1])`, `Date.prototype.toISOString.call(new Date(0))`, `o.Date.call()`, a local `call` binding, `o[k]()` with `k = "call"`, `Date.length`, `WeakRef.prototype`, `Number.call(null, 1)`, `Date.name`, `new Date(0).getTime.call(new Date(0))`, `String.bind(null)`, `Date.prototype.getTime.apply(new Date(0))`, `type T = typeof Date.call` and `{ call: Date.UTC }`. Clean in all eight places: `class E extends Error {}`, `interface I extends Date`, `implements Pick<Date, "getTime">`, `extends o.Date` and a class field `d = new Date(0)`.
  - **Lint cases (BA/PM words them).** In a new file under `test/lint/`, with the CAP-098 harness:
    - each of the 25 refused forms in `src/core/book/x.ts`, `src/core/context/x.mts`, `src/core/artifacts/x.cts` and `src/core/model/x.ts`. Each gives exactly one policy message, the `no-restricted-syntax` one with the gf-arch63 tag. The same text in `src/cli/x.ts` gives none. These are red first;
    - the four wrapped forms above in the same four places, each giving exactly one policy message, with the gf-arch62 tag;
    - the clean controls above in `src/core/book/x.ts` and `src/core/model/x.ts`, giving no policy message.
- (gf-arch66) **Type-wrapped computed keys on `Date`, `Math`, `Atomics`, `WeakRef` and `FinalizationRegistry`, type-wrapped locale method keys, and `toLocaleTimeString` (CAP-100 Security/NFR, QE G1, G2, G2b and G3).** Dated 2026-11-30. It adds one check and one name to the locale ban list, and it relaxes nothing. The new lint message carries the tag `ADR-0002 rule 1, gf-arch66`, as the gf-arch62 and gf-arch63 entries carry rule 1. QE and Security/NFR rated G1, G2 and G2b LOW, and G3 INFO. G2 and G2b are older than CAP-100. The entry is required in the follow-up ticket.
  - **Why.** A type wrapper on a literal key hides the key from every ban that reads a key by its literal value. These forms pass every policy rule in every tier, tsc and the type-aware lint (Security/NFR and QE measured):
    - gf-arch63 entry 1: `Date["call" as const](null)`, `Date["call" satisfies "call"](null)`, `Date[<const>"call"](null)`, ``Date[`apply` as const](null, [])``, `new (Date["bind" as const](null))()` and `new (WeakRef["bind" as const](null))(t)`. Entry 1 reads only `property.value` and `property.quasis`.
    - `no-restricted-properties`: `Date["now" as const]()`, `Math["random" as const]()`, `Atomics["wait" as const]`, and `Math["sin" as const](1)` in `model`. The rule reads only a literal key or a template key with no expressions. It has worked this way since the CAP-001 property bans.
    - The locale bans, through the same rule: `"a"["localeCompare" as const]("b")`, `new Date(0)["toLocaleString" as const]()` and `(n: number) => n["toLocaleString" satisfies "toLocaleString"]()`.
    - Under Node, these give a date string, a clock number, a random number and locale-dependent text. Measured: `1234.5` formatted through the wrapped `toLocaleString` gives `1,234.5` under en_US, `1.234,5` under de_DE and `1 234,5` under sv_SE. `"ä"` compared with `"z"` through the wrapped `localeCompare` gives -1 under en_US and de_DE, and 1 under sv_SE. That breaks NFR-01 directly.
  - **Not A1.** The name and the literal key both stay at the use site, and the wrapper changes no value. By the gf-arch60 Q2 definition, this is the gf-arch62 syntax variant, moved from the object to the key. The reach equals the A1 alias `const D = Date; D.call(null)` and the A1 binding key `const k = "localeCompare"; s[k](t)`, which is why both reviews rated it LOW.
  - **The entry.** One `no-restricted-syntax` selector in `coreSyntax`, right after gf-arch63 entry 2, so it is the last `coreSyntax` entry. Every tier inherits it, as gf-arch62 states. The selector:
    `MemberExpression[computed=true][property.type=/^(TSAsExpression|TSSatisfiesExpression|TSTypeAssertion|TSNonNullExpression)$/]:matches([object.type='Identifier'][object.name=/^(Date|Math|Atomics|WeakRef|FinalizationRegistry)$/], :has(:matches(TSAsExpression, TSSatisfiesExpression, TSTypeAssertion, TSNonNullExpression):matches([expression.value=/^(localeCompare|toLocaleString|toLocaleDateString|toLocaleTimeString)$/], [expression.quasis.length=1][expression.quasis.0.value.cooked=/^(localeCompare|toLocaleString|toLocaleDateString|toLocaleTimeString)$/])))`
    - Message: "No type-wrapped key on Date, Math, Atomics, WeakRef or FinalizationRegistry, and no type-wrapped locale method key, in src/core; it hides the clock, randomness, timer, call and locale bans (ADR-0002 rule 1, gf-arch66, NFR-01)."
    - Optional comment line above it: "A type wrapper on a literal key hides it from the key-reading bans."
    - It is the Security/NFR candidate S2, adjusted in the locale branch. The five-name branch is S2's. It refuses any wrapped key on the five names, at any depth of nesting, because it reads only the outer node type of the key.
    - **The locale branch is depth-free.** S2 read the locale name only one wrapper down, so `"a"[("localeCompare" as const) satisfies "localeCompare"]("b")` passed it (Security/NFR measured). A second branch one level deeper would still let a third wrapper through. Measured: `"a"[(("localeCompare" as const) satisfies "localeCompare") satisfies "localeCompare"]("b")` and its `toLocaleString` twin pass tsc and the type-aware lint on 3b1fe93, and under Node they give the locale-dependent results above. The `:has` branch matches the innermost wrapper around the locale name at any depth. It reports once, on the member expression, so there is no double report with the five-name branch (measured on `Math[("toLocaleString" as const) satisfies "toLocaleString"]()`).
    - The template branch is kept for the locale names, as gf-arch63 keeps it. ``"a"[`localeCompare` as const]("b")`` passes S2's literal branch without it.
    - Nested `as` wrappers are also refused by the type-aware `no-unnecessary-type-assertion`. That rule does not see `satisfies` or `<const>`, and the harness tests run without type information, so the entry does not rely on it.
  - **`toLocaleTimeString` joins the locale bans (rule 1, found in this measurement).** `new Date(0).toLocaleTimeString()` passes every policy rule on 3b1fe93. Under Node with `TZ=UTC`, it gives `12:00:00 AM` under en_US and `00:00:00` under de_DE and tr_TR (measured). The name is added to the `no-restricted-properties` locale array in `coreProperties`, after `toLocaleDateString`, with the existing message unchanged. It is also in the entry's regular expression. There are 0 uses in `src` on the 117 local branches. Not added: `toLocaleUpperCase` and `toLocaleLowerCase`. ECMA-402 lets their no-argument form use the default locale. But on Node v26.12.1, `"i".toLocaleUpperCase()` gives `I` under en-US, tr-TR and az-AZ (measured), and with an explicit locale argument the result is fixed. Their behaviour on the Node 24.11.0 floor is `UNKNOWN - verify`, so Security/NFR rates them.
  - **Refused on purpose** (each gives exactly 1 gf-arch66 message):
    - a wrapped key on an allowed member: `Math["max" as const](1, 2)`, `Date["UTC" as const](2020, 0, 1)` and `WeakRef["prototype" as const]`. A literal key already has its literal type, so the wrapper adds no type information, and the unwrapped `Math["max"](1, 2)` stays allowed. This is the gf-arch62 "any position" principle, as for `const D = Date as DateConstructor` and the deterministic `Date.bind(null, 0)`;
    - a wrapped binding key on the five names: `(k: "max" | "min") => Math[k as "max"](1, 2)`. Without the wrapper, `Math[k]` stays allowed and A1, so this does not reopen the rejected gf-arch63 alternative "refuse every non-literal key";
    - a wrapped locale name key on any object, a plain record included: `(o: Record<string, () => number>) => o["localeCompare" as string]!()`;
    - a wrapped locale name in the object of a member with a wrapped key: `("localeCompare" as const)[0 as number]`. That follows from `:has`, which also looks into the object. It is contrived, harmless and has 0 uses.
    None of these appears in `src` on the 117 local branches. Core code needs none of them.
  - **Not refused by it:** an unwrapped literal key (`Math["max"](1, 2)`, `Date["UTC"](…)`), a binding key (`const k = "max" as const; Math[k](1, 2)`), a wrapped key on any other object unless it holds a locale name (`o["a" as const]`, `a[0 as number]`, `o[k as keyof typeof o]`, `a[i!]`, `x["length" as const]`, `(x as Record<string, number>)[k as "a"]`), a wrapped computed key in an object literal (`{ ["a" as const]: 1 }`), a type-level index (`type M = (typeof Math)["max"]`), the `as const satisfies Record<…>` shape of `src/core/codes.ts` and `src/core/book/adopt.ts`, a wrapped locale name outside a member key (`const k = "localeCompare" as const`, `{ m: "toLocaleString" as const }`), and a wrapped binding key holding a locale name (`(s: string, k: "localeCompare") => s[k as "localeCompare"]("b")`). The last three are binding routes, A1 as before.
  - **Still A1 (QE G3).** A key built by an expression: a template with a substitution (``Date[`ca${"ll"}`](null)``, ``Date[`n${"ow"}`]()``, ``Math[`rand${"om"}`]()``, ``"a"[`locale${"Compare"}`]("b")``) or a ternary (`(c: boolean) => Date[c ? "call" : "call"](null)`, `(c: boolean) => "a"[c ? "localeCompare" : "localeCompare"]("b")`). tsc types such a template as the literal, so these pass tsc and the type-aware lint, and under Node they read the clock (QE measured). An expression passes the key on, as `(c ? process : process).pid` passes the object on (gf-arch60 Q2). Closing it would take a deny-list of expression shapes, the list that falls behind. Measured: 0 policy messages before and after the entry. Review reads such keys. Nothing is pinned.
  - **Measured 2026-11-30 (gf-arch66).** ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1.
    - Setup: a detached worktree of local main 3b1fe93 (it carries CAP-100), outside the repository and removed afterwards, with this checkout's `node_modules`. The candidate config is the 3b1fe93 config plus exactly the entry above and the one added locale name, formatted by Prettier. Nothing was written to the repository.
    - Type-aware `npx eslint src eslint.config.js` with the candidate config exits 0 with 0 messages on five trees: 3b1fe93 (35 files, 31 in `src/core`), and the `src` of `grugops/ticket-to-pr-CAP-094` at 8333e22, `grugops/ticket-to-pr-CAP-097` at ab23d00 and `grugops/ticket-to-pr-CAP-099` at 171d76b (35 files, 31 in `src/core`, each), and `grugops/ticket-to-pr-CAP-010` at dddab88 (34 files, 30 in `src/core`).
    - `test/lint` and `test/build` with the candidate config: 35 files, 2401 tests, all pass unedited.
    - Lint-test harness (`disableTypeChecked`, `lintText`), over all 119 distinct `src` blobs (96 in `src/core`) on the 117 local branches, against the 3b1fe93 config: 0 gf-arch66 reports, 0 changes in any blob's policy-message count, 0 fatal. A `git grep` of `src` on every branch for a quoted key followed by `as`, `satisfies` or `!` (nested parentheses allowed) finds nothing, and the only locale name in `src` is a comment in `src/core/model/order.ts`. So the change refuses nothing in `src` today.
    - **Refused.** Each of these 37 forms gives exactly one policy message, the gf-arch66 one, in seven `src/core` places: `book`, `positions`, the `src/core` root, `context` (`.mts`), `artifacts` (`.cts`), `codes.ts` and `model`. In `src/cli`, nothing is reported. The forms:
      - G1 (12): `Date["call" as const](null)`, `Date["call" satisfies "call"](null)`, `Date[<const>"call"](null)`, ``Date[`apply` as const](null, [])``, `new (Date["bind" as const](null))()`, `(t: object) => new (WeakRef["bind" as const](null))(t)`, ``FinalizationRegistry[`bind` as const]``, `WeakRef["call" as const]`, `Date?.["call" as const](null)`, `Date[("call" as const) satisfies "call"](null)`, `Date["call"!](null)` and `Date[(("call" as const) satisfies "call") satisfies "call"](null)`;
      - G2 (10): `Date["now" as const]()`, `Date["now" satisfies "now"]()`, `Date[<const>"now"]()`, `Math["random" as const]()`, ``Math[`random` as const]()``, `Math?.["random" as const]()`, `Atomics["wait" as const]`, `Atomics["waitAsync" satisfies "waitAsync"]`, `Math["sin" as const](1)` and `Math[("random" as const) as "random"]()`;
      - G2b (11): `"a"["localeCompare" as const]("b")`, ``"a"[`localeCompare` as const]("b")``, `(s: string) => s?.["localeCompare" as const]("b")`, `new Date(0)["toLocaleString" as const]()`, `new Date(0)["toLocaleDateString" as const]()`, `(n: number) => n["toLocaleString" satisfies "toLocaleString"]()`, `(n: number) => n[<const>"toLocaleString"]()`, `"a"[("localeCompare" as const) satisfies "localeCompare"]("b")`, ``"a"[(`localeCompare` as const) satisfies "localeCompare"]("b")``, `"a"[(("localeCompare" as const) satisfies "localeCompare") satisfies "localeCompare"]("b")` and `"a"["localeCompare"!]("b")`;
      - refused on purpose (4): `Math["max" as const](1, 2)`, `Date["UTC" as const](2020, 0, 1)`, `WeakRef["prototype" as const]` and `(k: "max" | "min") => Math[k as "max"](1, 2)`.
      - Also exactly one gf-arch66 message in the same eight-place pattern: `new Date(0)["toLocaleTimeString" as const]()`, ``new Date(0)[`toLocaleTimeString` satisfies "toLocaleTimeString"]()``, `Date["toLocaleString" as const]()`, `Math[("toLocaleString" as const) satisfies "toLocaleString"]()`, `("localeCompare" as const)[0 as number]` and `(o: Record<string, () => number>) => o["localeCompare" as string]!()`.
    - **`toLocaleTimeString`.** `new Date(0).toLocaleTimeString()`, `new Date(0)?.toLocaleTimeString()` and `new Date(0)["toLocaleTimeString"]()` each give exactly one `no-restricted-properties` message, the existing locale one, in the seven places, and nothing in `src/cli`.
    - **Red first.** On the unchanged 3b1fe93 config, none of the 37 forms, the six extra forms or the three `toLocaleTimeString` forms gives a policy message in any of the eight places.
    - **Clean** (0 policy messages in all eight places): `Math["max"](1, 2)`, `Date["UTC"](2020, 0, 1)`, `const k = "max" as const; Math[k](1, 2)`, `o[k as keyof typeof o]`, `a[i!]`, `o["a" as const]`, `a[0 as number]`, `{ ["a" as const]: 1 }`, `{ a: "x" } as const satisfies Record<string, string>`, `type M = (typeof Math)["max"]`, `Math.floor(1.5)`, `new Date(0)`, `x["length" as const]`, `(x as Record<string, number>)[k as "a"]`, `f("localeCompare")[k as 0]`, `const k = "localeCompare" as const; "a"[k]("b")`, `{ m: "toLocaleString" as const }`, `s[k as "localeCompare"]("b")`, `new Date(0).toISOString()`, `"i".toLocaleUpperCase()`, and the six G3 forms above.
  - **Lint cases (BA/PM words them).** In a new file under `test/lint/`, with the CAP-100 harness:
    - each of the 37 refused forms, the six extra forms and the three `toLocaleTimeString` forms in `src/core/book/x.ts`, `src/core/context/x.mts`, `src/core/artifacts/x.cts` and `src/core/model/x.ts`. Each gives exactly one policy message: the `no-restricted-syntax` one with the gf-arch66 tag, or for the three plain `toLocaleTimeString` forms the `no-restricted-properties` locale message. The same text in `src/cli/x.ts` gives none. These are red first;
    - the clean controls above, the G3 forms included, in `src/core/book/x.ts` and `src/core/model/x.ts`, giving no policy message.
- The price provider (M2) will live in `src/core/prices/providers/` with its own lint exception for network imports, recorded in that milestone's ADR. (gf-arch62) Repair: the gf-arch60 edit dropped the first five words of this sentence, and they are restored. The wording is otherwise unchanged.
  - (gf-arch14) **How it interacts with the CAP-052 bans.**
    - The exception covers that directory only, with the `{ts,mts,cts}` set (gf-arch11). It lifts only the network bans the provider needs: named network modules and/or `fetch`.
    - It never lifts:
      - the L1 module routes: `node:module`, `require`, `module`, `process.getBuiltinModule`, `process.binding`, `process.dlopen`, `node:vm`, `node:worker_threads`;
      - the L3 clock reads;
      - L4;
      - (gf-arch26) the `node:process` and `node:crypto` allow-lists and the `node:perf_hooks` ban;
      - (gf-arch46) the ambient-declaration ban, the tier (a) `process` property allow-list, and the optional G6 and G7 entries if they land. The provider directory is tier (a). So if its block sets `no-restricted-syntax`, for example to lift `ImportExpression`, it re-lists all of `coreSyntax` except that entry, plus `processSyntax`. The CAP-020 `decimal.ts` block builds its list from `coreSyntax`, so it inherits the gf-arch46 selectors.
      - (gf-arch60) the import-equals and `WeakRef` subclass entries in `coreSyntax`, and the three gf-arch60 entries in `processSyntax`. A provider block that sets `no-restricted-syntax` re-lists them with the rest of `coreSyntax` and `processSyntax`. The import-equals entry matters most there. It reaches any host global, so without it a provider block that lifts only `fetch` would also reach `Date`, `File` and `process`. Its lint test shows that `import F = globalThis.File` is still refused in the provider directory.
      - (gf-arch62) the type-wrapper entry in `coreSyntax`, re-listed with the rest; and `@typescript-eslint/no-require-imports`, which the provider block leaves at the recommended error level.
      - (gf-arch63) the `.call`/`.apply`/`.bind` entry and the `Date` subclass entry in `coreSyntax`, re-listed with the rest.
      - (gf-arch66) the type-wrapped key entry in `coreSyntax`, re-listed with the rest, and the `toLocaleTimeString` entry in `coreProperties`, if the provider block sets `no-restricted-properties`.
    - If the provider needs a dynamic `import()`, the M2 ADR states why and lifts the `ImportExpression` selector for that directory only.
    - Flat config replaces a rule's options. So the exception block re-lists every other entry of each rule it touches: all of `coreGlobals` except `fetch`, and every other banned module. This is the same pattern as the CAP-020 `decimal.ts` exception. A lint test proves that the other entries still fire in that directory.
    - CAP-052 lands before the M2 exception (Security/NFR), so the exception is drawn against the full list.

**3. Ordering.** Every list that reaches output is sorted by a key with one comparator, `byCodeUnit(a, b)` (`a < b ? -1 : a > b ? 1 : 0`). Directory listings are always sorted before use. Objects built from data (exposure maps, per-currency totals) are emitted with keys sorted by `byCodeUnit`. Objects with a schema (policy, position version, manifest) are emitted in schema field order, fixed in code.

(gf-arch16) **Building an object keyed by data.** A data-keyed object is one whose keys come from data: an exposure map by sector or country, per-currency totals, or anything keyed by an instrument id, a sleeve name or other owner-written or CSV text. Build it so that no key can reach an inherited member. Collect entries in a `Map` with `get` and `set` and convert once with `Object.fromEntries`, or build on `Object.create(null)`, where plain assignment creates an own property even for `"__proto__"`. Never assign `obj[key] = v` on an object whose prototype is `Object.prototype` (an `{}` literal), and never `Object.assign` data into one: `o["__proto__"] = 5` is a silent no-op, so `{"b":1}` comes out. Never read or test a data key on such an object with `obj[key]`, `??`, truthiness or `in`: `constructor`, `toString` and `__proto__` are inherited, so `t[k] = (t[k] ?? 0) + 2` with `k = "constructor"` stores `"function Object() { [native code] }2"`. Test membership with `Map.prototype.has` or `Object.hasOwn`. Never write `m[key] = v` on a `Map`: `m["__proto__"] = null` nulls the Map's prototype (Tech Lead, measured), which rule 4 refuses once the gf-arch16 checks land and which serialises as `"{}"` before. Object spread, a computed key in a literal (`{ [k]: v }`), `Object.fromEntries` and `JSON.parse` create own properties and are safe. `canonicalJson` cannot catch any of this, because the data is gone before it is called. Measured on Node v26.12.1 on 2026-11-28 (gf-arch16). Every consumer that builds such an object follows this; CAP-023 (concentration and coverage) is the first known one. Each consumer's Tech Lead plan says how it builds its maps, and the CAP-007 Security/NFR review checks the rule.

**4. Serialisation.** Output is UTF-8, LF line endings, one trailing newline. JSON output and anything that is hashed uses one canonical form: object keys sorted by `byCodeUnit`, no insignificant whitespace, only strings, integers, booleans, null, arrays and objects. Non-integer numbers are serialised as decimal strings (rule 5), so hashed JSON never depends on float printing. YAML the core writes goes through one `stringifyBook()` with fixed options (indent 2, no line folding, block style).

(gf-arch15) **String escaping is part of the canonical form.** Before this, it was whatever ECMA-262 `JSON.stringify` writes, by implication.
- **The rule.** Every string in canonical JSON, object keys included, is first written as `JSON.stringify` writes it. That is ECMA-262 QuoteJSONString: `\"` and `\\`; the short escapes `\b`, `\f`, `\n`, `\r` and `\t`; any other C0 control as a lowercase `\u00xx`; a lone surrogate as a lowercase `\udxxx`. Then every code point in the **output escape set** below is written as a lowercase `\uxxxx` escape. A code point above U+FFFF becomes its two surrogate escapes, so U+E0041 is written `\udb40\udc41`. Every other code point is written raw as UTF-8.
- **The output escape set** (195 code points, enumerated):
  - U+007F to U+009F: DEL and the C1 controls;
  - U+00AD (soft hyphen), U+061C (Arabic letter mark), U+180E (Mongolian vowel separator);
  - U+200B to U+200F: zero-width space, zero-width non-joiner, zero-width joiner, and the left-to-right and right-to-left marks;
  - U+2028 to U+202E: the line and paragraph separators, and the bidi embeddings and overrides;
  - U+2060 to U+2064: the word joiner and the invisible operators;
  - U+2066 to U+206F: the bidi isolates and the deprecated format characters;
  - U+FEFF (zero-width no-break space, the BOM), and U+FFF9 to U+FFFB (the interlinear annotation characters);
  - U+E0000 to U+E007F: the tag characters.

  U+0000 to U+001F are not in the set, because `JSON.stringify` already escapes them.
- **Enumerated, never a Unicode property class.** The set is a fixed list of code-point ranges in code. It is never written as `\p{Cf}`, `\p{C}` or any other property class. Those tables follow the Unicode version of the Node build, which differs across the ADR-0016 matrix, and these bytes must not differ (NFR-01). Changing the set needs an amendment here, and then the golden files are regenerated.
- **One module.** `src/core/model/escape.ts` exports the set and the two text-mode escapes (ADR-0007, gf-arch15). `canonicalJson` and `src/cli` both import it. There is no second copy of the set.
  - (gf-arch54) **How the pass finds members.** `replaceEscapeSet` may use one regular expression that `escape.ts` builds once, at module load, from `ESCAPE_SET`: a character class of the set's ranges, each bound written as `\u{…}`, with the `g` and `u` flags. The `u` flag matches whole code points, so a member above U+FFFF reaches `write` as its two code units, as the loop gave it. A lone surrogate is never a member, as before. No property escape and no `i` flag is used, because both follow the Node build's Unicode tables. So this is still a fixed list of code-point ranges, and not a second copy of the set: the class is built from `ESCAPE_SET` and holds no bound of its own. The output is byte-identical to the loop's on every string. Measured on a 20,000-entry ledger: one `canonicalJson` call per line took 2.41 s in all before and 0.11 s after. The ledger check makes two such calls per line (ADR-0004 rules c and d).
  - (gf-arch28) **The path fold set is a separate set, not a copy.** `ignorable()` in `src/core/book/paths.ts` lists the code points git's `is_hfs_dotgit` ignores: U+200C to U+200F, U+202A to U+202E, U+206A to U+206F and U+FEFF (ADR-0004 rule e, the CAP-007 Security R2 ruling). It is a subset of the output escape set today, but it follows git, not this rule. paths.ts is its only home. paths.ts does not import `escape.ts`, and `escape.ts` exports no second set. A change to the output escape set never changes the fold, and the fold changes only through an ADR-0004 rule e amendment that Security/NFR rules on. The CAP-055 guard "no other file under src holds the set's distinctive range bounds" in `test/core/model/escape-source.test.ts` changes once, as a declared change in CAP-007's main catch-up. The holders it accepts become exactly `src/core/book/paths.ts` and `src/core/model/escape.ts`, and every bound paths.ts matches must be `0x206f`, the one bound the two sets share. paths.ts and the R2 tests in `test/core/book/paths.test.ts` and `writer.test.ts` stay unedited. Rejected: importing `inEscapeSet` into paths.ts (couples a display policy to git compatibility, and shrinking either set would weaken the other); a second export from `escape.ts` (wrong owner); spelling paths.ts's bounds so they dodge the regex, or dropping `206f` from it (both game or weaken the guard).
- **Values do not change; bytes do.** The output stays valid RFC 8259 JSON. `JSON.parse` returns the same strings as before. Only the bytes change, and with them the hashes.
- **Scope.** Everything this rule covers: `--json` output, the ledger (ADR-0004), manifests and any other hashed JSON. There is one canonical form, so there is no CLI-only post-escape (see Alternatives).
- **Implementation note.** No member of the set is a JSON structural character. DEL is the only ASCII member, and it is never part of an escape. So one pass over each `JSON.stringify` result, replacing members of the set, is exact. Measured on Node v26.12.1 on Linux on 2026-11-28 (gf-arch15), with a scratch script outside the repository: a string holding ESC, DEL, U+009B, U+00AD, U+061C, U+202E, U+2028, U+200B, U+FEFF, U+E0041, a backslash, a quote, `é`, an emoji and a lone surrogate parses back to the same string, and the output holds no member of the set raw.
- **Why.** These are Security/NFR N1 and N2 (context `cap-006`, note 20261128T001206Z-security-nfr-observation-6fc7d2c5).
  - Raw C1 inside UTF-8 acts as a terminal control in some terminals, and U+009D can reach OSC 52 (the clipboard). The xterm family is the known case. Which other terminals act on it is `UNKNOWN - verify`.
  - Bidi, zero-width and tag characters reorder or hide text that the owner copies or an agent reads. That covers Trojan Source copy-paste of the exact commands, and hidden text as a prompt-injection carrier (NFR-14).
  - U+2028 and U+2029 break readers that split lines.
  - Today only argv is echoed. CAP-007 first echoes other text (`INIT_TARGET_NOT_EMPTY` entry names), and CAP-017 echoes broker CSV cells.
- **Why now.** CAP-007 starts storing canonical JSON in the hash-chained ledger. Before the first real book, a change to string escaping costs golden files only. After it, the change is a migration.
- **Vectors (normative).** The escape ticket's test holds these rows verbatim. Inputs are in JavaScript escape notation. Outputs are the exact characters written. (gf-arch19) Every backslash in both columns is a literal ASCII backslash: in the input column it starts a JavaScript escape, and in the output column it is a character `canonicalJson` writes, so a `u` and 4 lowercase hex digits after it are ASCII text. Both columns are ASCII except the `é` row.

| Input | `canonicalJson` output |
|---|---|
| `"a\u009b31m"` | `"a\u009b31m"`, six ASCII characters for the escape, not the bytes `c2 9b` |
| `"\u007f"` | `"\u007f"` |
| `"x\u202ey"` | `"x\u202ey"` |
| `"\u2028"` | `"\u2028"` |
| `"\u{e0041}"` | `"\udb40\udc41"` |
| `"\u001b"` | `"\u001b"`, unchanged from `JSON.stringify` |
| `"é"` | `"é"`, raw bytes `c3 a9` |
| `{"\u200b": 1}` | `{"\u200b":1}`, keys too. Keys are still sorted by `byCodeUnit` on the unescaped key |

- ~~**Not covered here.** Markdown and YAML that the core writes (render blocks, packs, `stringifyBook`) are not covered. Security/NFR question 3 in the same note stays open (Consequences).~~ (gf-arch18) Now covered, in the next paragraph.

(gf-arch18) **YAML and markdown the core writes.** This answers Security/NFR question 3 (context `cap-006`, note 20261128T001206Z-security-nfr-observation-6fc7d2c5). The same output escape set governs both. "Text from outside the code" below means any string the code did not write as a literal: a CSV cell, a broker identifier, a name or sleeve id the owner or an agent wrote, an account id, a reason, a file name, an argv value, or text from a submitted artifact or proposal.
- **What is not escaped.** A file the core stores byte for byte as it received it: `imports/<id16>.<ext>`, a submitted artifact under `reports/`, `strategy.md`, and a stored proposal of a submitted artifact kind. Its id is the hash of the bytes received, so escaping would change the evidence. Every output that shows such a file escapes it there: JSON by this rule, text mode by ADR-0007, a pack by `mdFence` below.
- **YAML: one writer, every string in double quotes.**
  - `stringifyBook()` stays the only YAML writer in the core. Its fixed options gain `defaultStringType: "QUOTE_DOUBLE"` and `defaultKeyType: null`. So every string scalar, keys included, is written in double quotes. Numbers, booleans and null stay plain. No block scalar (`|` or `>`) is written: a string holding LF is written on one line with `\n`.
  - Then one pass over the output writes each member of the output escape set as a YAML escape: `\u` and 4 lowercase hex digits up to U+FFFF, and `\U` and 8 lowercase hex digits above it. Every other code point stays as the library wrote it. The set comes from `src/core/model/escape.ts`. There is no second copy.
  - The pass is exact for the same reason as in JSON. Every string sits inside double quotes, no member of the set is YAML syntax, and the library writes a backslash in content as `\\`. A YAML parser returns the same strings.
  - The library already escapes C0 controls inside double quotes (`\0`, `\a`, `\e`, `\t`, `\n`, `\r`, `\x1f` and so on). It writes the members of the set raw, even inside double quotes, which is why the pass exists.
  - **Why double quotes everywhere.** A plain scalar cannot hold an escape, so a member of the set could not be escaped in one. Double quotes also stop any reader from taking a string for another type. `NO`, `yes`, `on`, `2026-11-27` and `1:20` are strings under YAML 1.2, which ADR-0001 parses. But a YAML 1.1 reader (an editor plug-in, another tool) reads them, when plain, as false, true, true, a date and a number. ADR-0001 says book files are readable by any parser; this makes that hold. YAML 1.1 also treats U+0085, U+2028 and U+2029 as line breaks; escaped, they are not.
  - **Measured** on Node v26.12.1 on Linux on 2026-11-28 (gf-arch18), with yaml 2.9.1 (the lockfile version), in a scratch script outside the repository:
    - with today's options, U+202E, U+200B, U+FEFF, U+00AD, U+2028 and U+E0041 are written raw in plain scalars. U+009B, DEL and U+0085 are written raw inside double quotes. `NO`, `yes`, `on`, `2026-11-27` and `1:20` are written plain. A string holding LF is written as a `|-` block;
    - parsed with `version: "1.1"`, plain `NO` gives false and plain `on` gives true;
    - with the two options and the pass, 5000 generated objects parse back deep-equal, both under the ADR-0001 parse options and under `version: "1.1"`. Their strings and keys were drawn from the whole set, C0 controls, lone surrogates, astral code points, YAML indicator characters and the words above. No output holds a raw member of the set, or a C0 control other than the structural LF.
  - **Values do not change; bytes do.** No real book exists. CAP-005's `stringifyBook` has no caller yet: read on the CAP-005, CAP-006 and CAP-016 branches on 2026-11-28.
  - **Vectors (normative).** Each input is a JavaScript string, in JavaScript escape notation. Each output is the exact line `stringifyBook({ v: input })` writes, before its LF. In the output column every backslash is a literal backslash character, and every character is ASCII except in the last row.

| Input | `stringifyBook` output line |
|---|---|
| `"x\u202ey"` | `"v": "x\u202ey"` |
| `"\u{e0041}"` | `"v": "\U000e0041"` |
| `"a\u009b31m"` | `"v": "a\u009b31m"` |
| `"line\ncapdesk: x"` | `"v": "line\ncapdesk: x"`, one line |
| `"NO"` | `"v": "NO"` |
| `"a\\\u202e"` (a, a backslash, U+202E) | `"v": "a\\\u202e"` |
| key `"x\u200by"` with the number `1` | `"x\u200by": 1` |
| `"é"` | `"v": "é"`, raw bytes `c3 a9` |

- **Markdown: two functions, and no value starts a line.** The core writes markdown in render block bodies (ADR-0003), in packs (ADR-0008), and in any later core-written report. Text from outside the code enters it only through two functions in `src/core/model/escape.ts`:
  1. **`mdInline(value)`, for a value inside a line**: a table cell, a list item, the value after a label. First a backslash is put before each of six ASCII characters: `\`, `` ` ``, `&`, `<`, `[` and `|`. Then the ADR-0007 value escape runs: C0 and C1 controls, tab, LF and CR included, become `\xNN`, and the other members of the set become `\u{…}`.
     - After the value escape the value holds no line break, so it cannot start or end a line.
     - `|` cannot split a table cell. Each original backslash is doubled, so every `|` written follows an odd run of backslashes. It stays escaped whether a renderer looks only at the one backslash before it or counts the run.
     - `<` cannot open HTML, a comment or an autolink. `[` cannot open a link or an image, whose URL a viewer would fetch when it renders the file. `&` cannot write a character reference such as `&#x202e;`, which would put a member of the set back into the rendered text. `` ` `` cannot open a code span that swallows text the code wrote.
     - Instrument ids (`[A-Z0-9][A-Z0-9._-]*`), decimal strings, dates and hashes hold none of the six, so they are written unchanged, and an agent can copy them. Emphasis characters (`*`, `_`, `~`) are not escaped. At worst they change emphasis, and `_` occurs in ids.
  2. **`mdFence(text, info)`, for a whole text embedded in a pack**: an artifact, a proposal, the strategy, the digest, the profile, or a YAML file. First the ADR-0007 document pass runs: the members of the set and the C0 controls other than LF and tab are escaped, CR as `\x0d`. Then the text is wrapped in a backtick fence one longer than the longest run of backticks anywhere in it, and at least 3 long. `info` is a fixed word the builder writes (for example `markdown` or `yaml`). Inside a fence nothing is markup. So no line of the embedded text can become a pack heading, an ADR-0008 section marker, `## Omitted` or an ADR-0003 block marker. Design §11 says such content is data.
  - **The line rule.** A value never begins a line. Every line that holds a value starts with text the code wrote: `| `, a list marker, a label. With the two functions, no value can make a heading, a list item, a block quote, a fence, a front-matter fence, an HTML block or a marker. A pack's front matter is written with `stringifyBook()`.
  - **Display only.** Both functions are display escapes, and nothing parses a value back out of markdown. The values live in the book's YAML and in `--json`.
  - **Deterministic.** Both functions are pure and use only the enumerated set (NFR-01). A block body is rendered through them, so `verify` re-renders the same bytes (ADR-0003 step 4).
  - Whether every renderer follows the CommonMark and GFM rules relied on here (backslash escapes of ASCII punctuation, the table pipe escape) is `UNKNOWN - verify`. No markdown parser was run for this ruling. The line rule and the fence hold by construction, whatever the renderer.

(gf-arch16) **The object domain: no built-in internal state, whatever the prototype.** This answers the Tech Lead ruling on CAP-005 QE gaps 1 and 2 (context `cap-005`, note 20261128T085659Z-tech-lead-decision-c67c7f67).
- **The rule.** A canonical-JSON object is an ordinary object whose whole value is its own enumerable string-keyed properties. Its prototype is `Object.prototype` or `null`, as before. It carries no built-in internal state.
  - A built-in object keeps its data in internal slots, not in properties: a Map's entries, a Date's time value, a boxed primitive's value, a buffer's bytes, a promise's result.
  - Swapping its prototype to `null` or to `Object.prototype` does not make it a plain object. `canonicalJson` refuses it with a `CanonicalJsonError` at its path. It never writes it as `{}`, and never as its index properties.
- **Why.** Measured on Node v26.12.1 on Linux on 2026-11-28 (gf-arch16), on a scratch copy of `src/core/model/canonical.ts` at 16a2b42 outside the repository. The Tech Lead measured the same list.
  - With the prototype set to `null` or to `Object.prototype`, each of these serialises as `"{}"`: Map, Set, WeakMap, WeakSet, WeakRef, FinalizationRegistry, `Date(5)`, boxed Number, Boolean, Symbol and BigInt, Promise, ArrayBuffer, SharedArrayBuffer, DataView, sync and async generator objects, and Map and Set iterators. So `sha256Canonical` of a Map equals `sha256Canonical({})`.
  - A swapped `Uint8Array([1, 2])` gives `{"0":1,"1":2}`, and a `Float16Array` the same way.
  - With its own prototype, each is refused as "not a plain object".
- **Arrays.** An array is an Array exotic object (`Array.isArray`), whatever its prototype, as before. Its value is its elements `0` to `length − 1`, and each must be an **own** property. The hole check is `Object.hasOwn(value, i)`, not `i in value`. With `in`, an inherited value fills a hole silently: with `Array.prototype[1] = "P"`, `[1,,3]` gives `[1,"P",3]`, and `Object.prototype[1]` does the same (measured gf-arch16). This is Tech Lead gap 2.
- **Detection: a fixed deny list.** JavaScript has no general test for "has internal slots". `canonical.ts` holds one check per row:

| Brand (named in the error) | Check |
|---|---|
| Map | `isMap` |
| Set | `isSet` |
| WeakMap | `isWeakMap` |
| WeakSet | `isWeakSet` |
| Date | `isDate` |
| boxed primitive (Number, String, Boolean, Symbol, BigInt) | `isBoxedPrimitive` |
| Promise | `isPromise` |
| ArrayBuffer | `isArrayBuffer` |
| SharedArrayBuffer | `isSharedArrayBuffer` |
| ArrayBuffer view (DataView and every typed array) | `isArrayBufferView` |
| generator object (sync and async) | `isGeneratorObject` |
| Map iterator | `isMapIterator` |
| Set iterator | `isSetIterator` |
| WeakRef | probe: `WeakRef.prototype.deref` called on the value |
| FinalizationRegistry | probe: `FinalizationRegistry.prototype.unregister` called on the value with a fresh `{}` token |

  The `is…` checks are imported from `node:util/types`. The two probe methods are read once, at module load. A probe that returns without throwing means the brand. Each measured row matched its brand, and no row matched a legitimate object (below).
- **Where it runs.** In the object branch of the walk, in this order:
  1. the prototype check, unchanged, with its unchanged "not a plain object" reason, so a Map with its own prototype fails exactly as at 16a2b42;
  2. the `node:util/types` rows;
  3. the own-key check (`checkOwnKeys`);
  4. the two probe rows, only when the object has no own keys at all.

  The reason names the brand, for example "built-in Map is not a plain object". Tests assert the error class and the path, not the wording.
- **Why `node:util/types`.** It is the runtime's own brand check. It has no side effects, throws nothing, and sees through a swapped prototype.
  - ADR-0001 makes capdesk a Node-only library, so a `node:` built-in costs no portability. The gf-arch15 import boundary allows `node:` built-ins, and rule 2 (gf-arch16) allows this one subpath in `src/core`.
  - The Node v24 API docs (read 2026-11-28) give `util.types` as added in v10.0.0 and `require('util/types')` as exposed in v15.3.0. Every predicate in the table is v10.x or older. A run on the 24.11.0 floor is `UNKNOWN - verify`; the ADR-0016 CI matrix proves it.
- **Why two probes.** `node:util/types` on Node v26.12.1 has no WeakRef or FinalizationRegistry predicate (measured gf-arch16).
  - The first step of `deref` and of `unregister` is ECMA-262 RequireInternalSlot. So each throws a TypeError exactly when the value lacks that brand's slot.
  - Neither changes the state of the value. `unregister` with an unregistered token returns false. `deref` only keeps its target alive until the end of the current job.
  - A probe throws on every object that is not its brand. Measured gf-arch16 over 10^6 plain objects: the 13 `node:util/types` rows took 113 ms, against 50 ms for `Object.keys` plus sort, but the two probes took 3.1 s (about 1.5 µs per throw). So the probes run only on an object with no own keys, which data rarely holds. The walk stays linear, at a constant cost per object.
- **Every value that stays accepted keeps its bytes and its hash.**
  - The new refusals hit only objects that carry a listed brand, which pass the prototype check only after a caller swapped their prototype, and arrays whose hole an inherited value filled.
  - Two of these gave output other than `{}` before and are refused now: the swapped typed array (`{"0":1,"1":2}`) and the filled hole (`[1,"P",3]`). No parser and no M0 code builds either, and no real book exists.
  - Measured gf-arch16: an object literal, `Object.create(null)` with properties, `JSON.parse('{"__proto__":1,"b":2}')`, an `Object.groupBy` result, a RegExp `groups` object and a frozen object match no row and no probe, and keep their bytes.
  - Not rows, because the own-key check already refuses them with a swapped prototype (measured gf-arch16): RegExp (`lastIndex`), Error (`stack`), the arguments object (`length`), and a module namespace object (its symbol key). A boxed String was refused for its `length`, and is now caught first by `isBoxedPrimitive`.
- **Residual: the list is hand-kept.** Owner: architect-design. With a swapped prototype, these still serialise as `"{}"` (measured gf-arch16), and no row catches them:
  - built-ins with no `node:util/types` predicate and no side-effect-free probe: Array, String and RegExp-string iterators and iterator helpers (their only probe, `next`, advances them), `DisposableStack`, and `Temporal` and `Intl` objects (both banned globals in `src/core`, so `canonical.ts` cannot name them);
  - an object whose state sits in private class fields (`#x`), from a user class or a Node class such as `URL`. JavaScript cannot see a private field from outside its class;
  - a Proxy. `node:util/types` reads the brand of the Proxy, not of its target, so `isMap` of a Proxy over a swapped Map is false. Proxies stay out of scope (CAP-005 re-plan 20261127T230047Z-tech-lead-decision-73d5457d), with the Tech Lead's gap 3 residuals;
  - a WeakRef or FinalizationRegistry that also carries own properties (the probe gate). Neither holds data with a deterministic JSON form: a WeakRef's target can vanish at any time;
  - a V8 external value, which has a null prototype from birth. Only native add-ons create one, and rule 2 bans `process.dlopen` and `process.binding`.

  Each of these needs a caller that swaps a prototype on purpose, or a native add-on. A new built-in that keeps data in internal slots needs a new row, by amendment here. The CAP-007 Security/NFR review rates this residual together with the gap 3 residuals.
- **Not the `__proto__` trap.** A data-keyed object built with `obj[key] = v` loses data before `canonicalJson` sees it. Rule 3 (gf-arch16) states how to build one.

**5. Numbers (M0).** Amounts, quantities, prices, FX rates and weights in core-written data files are stored as decimal strings matching `^-?(0|[1-9][0-9]*)(\.[0-9]+)?$`. Owner-authored configuration (policy, instruments, presets) may use plain YAML numbers, validated finite and in range. Computation uses IEEE-754 binary64 with `+ − × ÷`, comparisons and the allowed `Math` functions only; these are exactly specified, so results are identical on every platform and Node version. Rounding happens once, at output, in one module `src/core/model/num.ts` (`formatAmount`, `formatWeight`, …) using `Number.prototype.toFixed` semantics, which the spec fixes exactly. Display precision: amounts 2 dp, weights and percentages 2 dp, quantities up to 6 dp with trailing zeros removed.

(gf-arch7) **The `num.ts` contract.**
- **Units.** `formatAmount(x)` and `formatQuantity(x)` take the value as it is. `formatWeight(x)` takes a **fraction** (0.1234 means 12.34%). It returns percentage points with 2 decimals, `(x * 100).toFixed(2)`, with no `%` sign.
  - Computation in `src/core/model` stays in fractions throughout. That matches the policy's `target`, `limits.*` and `cash.floor` (ADR-0006) and CAP-022's "weights sum to 1".
  - The ×100 for display happens **only** inside `formatWeight`. No caller scales before formatting.
  - Every percentage the core displays goes through `formatWeight`: a weight, an absolute drift (`formatWeight(w − t)`, read as pp), a relative drift (`formatWeight((w − t) / t)`), a cap or concentration share, and a coverage share (`formatWeight(3 / 4)` is `"75.00"`, matching CAP-022 and CAP-030 "75.00%").
  - The renderer appends `%` or `pp`. Any JSON field that carries `formatWeight` output names its percent unit.
- **Range.** Each formatter throws a `RangeError` that names the value when the value is not finite or its magnitude is 1e21 or more. For `formatWeight`, this is checked on the **scaled** value, so `formatWeight(1e19)` throws (the product is 1e21) and an overflow to Infinity throws too. "NaN", "Infinity" and exponent notation never reach output.
- **Negative zero.** A formatter never returns a negative zero. When the `toFixed` result, or the stripped quantity string, matches `^-0(\.0+)?$`, the leading `-` is dropped. So `formatAmount(-0.001)` is `"0.00"`, `formatQuantity(-1e-7)` is `"0"`, and `formatWeight(0.3 - (0.1 + 0.2))` is `"0.00"`.
  - The check is on the string, after rounding. Any value that rounds to a non-zero digit keeps its sign: `formatAmount(-0.005)` is `"-0.01"`.
  - `-0` itself already prints `"0.00"`.
  - The rule 5 pattern for **input** decimal strings is unchanged and still accepts `"-0"`.
- **Test vectors (normative).** This table is the source that CAP-005 criterion 4 cites. `test/core/model/num.test.ts` must hold every row verbatim, as a table-driven test. It may hold more rows, but none that contradicts this table. A change to a row needs an amendment here first.
  - Outputs were measured on Node v26.12.1 on Linux on 2026-11-27 (subtask gf-arch7). `toFixed` and binary64 `×` are exactly specified, so the rows are expected to hold on every ADR-0016 Node version. The Node 24.11.0 floor was not run here (`UNKNOWN - verify`); the CI matrix proves it.
  - The "binary64 note" column shows why a row that looks like a tie rounds the way it does.

| Function | Input | Output | binary64 note |
|---|---|---|---|
| formatAmount | `1.005` | `"1.00"` | stored just below 1.005 |
| formatAmount | `1.015` | `"1.01"` | |
| formatAmount | `2.675` | `"2.67"` | |
| formatAmount | `10.235` | `"10.23"` | |
| formatAmount | `0.125` | `"0.13"` | exact tie, toFixed rounds up in magnitude |
| formatAmount | `-0.125` | `"-0.13"` | |
| formatAmount | `0.375` | `"0.38"` | |
| formatAmount | `0.005` | `"0.01"` | |
| formatAmount | `123.456` | `"123.46"` | |
| formatAmount | `1234567.891` | `"1234567.89"` | |
| formatAmount | `0` and `-0` | `"0.00"` | |
| formatAmount | `-0.001` | `"0.00"` | toFixed gives `"-0.00"`, normalised |
| formatAmount | `-0.005` | `"-0.01"` | sign kept |
| formatWeight | `0.1234` | `"12.34"` | |
| formatWeight | `0.12345` | `"12.35"` | product is 12.345 |
| formatWeight | `0.01005` | `"1.00"` | product is 1.005 |
| formatWeight | `0.10005` | `"10.01"` | product is 10.005 |
| formatWeight | `0.145` | `"14.50"` | product 14.499999999999998 |
| formatWeight | `0.29` | `"29.00"` | product 28.999999999999996 |
| formatWeight | `0.6` | `"60.00"` | |
| formatWeight | `1` | `"100.00"` | |
| formatWeight | `3 / 4` | `"75.00"` | |
| formatWeight | `2 / 3` | `"66.67"` | |
| formatWeight | `0.00005` | `"0.01"` | |
| formatWeight | `0.000049` | `"0.00"` | |
| formatWeight | `-0.00001` | `"0.00"` | toFixed gives `"-0.00"`, normalised |
| formatWeight | `-0.00005` | `"-0.01"` | sign kept |
| formatWeight | `0.3 - (0.1 + 0.2)` | `"0.00"` | −5.55e-17, normalised |
| formatQuantity | `1.5` | `"1.5"` | |
| formatQuantity | `2` | `"2"` | |
| formatQuantity | `100` | `"100"` | integer zeros kept |
| formatQuantity | `12.34` | `"12.34"` | |
| formatQuantity | `0.1234567` | `"0.123457"` | |
| formatQuantity | `0.1 + 0.2` | `"0.3"` | |
| formatQuantity | `0.000001` | `"0.000001"` | |
| formatQuantity | `5e-7` | `"0"` | |
| formatQuantity | `-1e-7` | `"0"` | stripped `"-0"`, normalised |
| formatQuantity | `-0.0000015` | `"-0.000002"` | sign kept |
| all three | `NaN`, `Infinity`, `-Infinity`, `1e21`, `-1e21` | throws `RangeError` | |
| formatWeight | `1e19` | throws `RangeError` | scaled value is 1e21 |

A property test sits beside the table. For any finite double `x` with |x| < 1e21 (for `formatWeight`, |x × 100| < 1e21), each formatter's output passes `isDecimalString` and does not match `^-0(\.0+)?$`.

(gf-arch9) **Breach comparisons use the displayed figure.** A policy breach is judged on the figure the owner sees: the fraction rounded to 4 dp, which is the 2-dp percentage that `formatWeight` prints (0.1234 is 12.34%). This replaces the gf-arch7 reading, under which breach tests compared unrounded fractions.
- **Helper.** `toBasisPoints(x: number): number` in `src/core/model/num.ts`. It returns `Number(formatWeight(x).replace(".", ""))`, which is `formatWeight`'s output with the decimal point removed, read as an integer. So `"12.34"` gives 1234, `"-5.01"` gives −501 and `"0.00"` gives 0. One basis point (bp) is 0.0001 as a fraction, or 0.01%.
  - **It matches the display by construction.** It calls `formatWeight`, so it inherits the ×100, the `toFixed(2)` rounding, the negative-zero rule and the `RangeError`. There is no second rounding routine that could drift from the display.
  - **It stays within rule 2.** It uses `toFixed`, a string replace, `Number()` of a decimal-integer string and `Number.isSafeInteger`. It uses no `**` and no `Math` function.
  - **Safe-integer check.** It throws a `RangeError` that names the value when the result is not a safe integer (|x| above about 9.007e11). No M0 share comes near that.
  - **Owner.** CAP-022 adds the helper and its vector rows, because CAP-022 has the first breach test. CAP-023 uses it. CAP-005's scope is unchanged.
- **What is rounded.** Both sides of every breach test. Each side goes through `toBasisPoints` once, from its unrounded binary64 value.

| Test | Value side | Limit side | Breach when |
|---|---|---|---|
| absolute drift band (per sleeve) | `toBasisPoints(w − t)` | `toBasisPoints(drift_band.abs_pp / 100)` | `Math.abs(value) > limit` |
| relative drift band (sleeve with target > 0) | `toBasisPoints((w − t) / t)` | `toBasisPoints(drift_band.rel_pct / 100)` | `Math.abs(value) > limit` |
| position cap at market | `toBasisPoints(position weight)` | `toBasisPoints(limits.position_max_at_market)` | `value > limit` |
| concentration: sector, country, non-base currency share | `toBasisPoints(share)` | `toBasisPoints` of `limits.sector_max`, `country_max` or `non_base_currency_max` | `value > limit` |

  - `w` and `t` are the unrounded sleeve weight and target. The relative drift is divided first and rounded after, and it is never computed from rounded parts.
  - A rounded value feeds only its comparison and never any further arithmetic. So "rounding happens once" still holds for each figure.
  - Each value side is the same expression that `formatWeight` displays for that figure (the gf-arch7 list above). So the breach flag and the printed number cannot disagree.
- **Policy limits are read at 4 dp too,** for the comparison only. The stored policy is unchanged, and `policy validate` gains no rule. For example, a limit of 0.123456 is judged as 1235 bp, the 12.35% the display shows for it. If only the value side were rounded, a value below its limit could breach: the value 0.12345 rounds to 0.1235, and 0.1235 is greater than a 0.123452 limit.
- **Boundary: a value equal to its limit after rounding is not a breach.** A breach means strictly greater after rounding (strictly less for a floor). A sleeve 5.00 pp from its target, with a 5 pp band, is inside the band. A fund at 65.00% under a 65% cap is within the cap. This matches the plain-language wording "more than" in the ADR-0027 preset sentences, and ADR-0017's strictly-greater stale rule.
- **Effect.** Binary64 `×` by a positive constant and `toFixed` are both monotone, and `toFixed` is symmetric in sign. So any breach after rounding is also a breach before rounding. The rule never adds a breach. It removes only the breaches whose value and limit print the same 2-dp figure.
- **Not rounded.**
  - **Coverage.** Valuation coverage (ADR-0017 decision 4) and exposure coverage (CAP-023) have no policy limit in M0. "Below 100%", the exclusion line and every gap listing are decided on the counts and the gap list, never on the rounded share. So 199999 valued of 200000 prints "100.00%" and still carries the exclusion line.
  - **Tolerances.** Validation and test tolerances are unchanged: targets summing to 1 within 1e-9 (ADR-0006), and CAP-022's "weights sum to 1 within 1e-9".
  - **Amounts and costs.** The unlabelled-excess breach applies in M0 only when `excess_must_be_labelled: true` is set explicitly. It is a test on an amount, not on a share, so it is unchanged, and the M1 cash-labels ADR owns it. ADR-0018 decision 6 is unchanged.
  - **Cash floor.** In M0 the cash floor only sizes the permanent bucket, and no breach test uses it. A later floor breach would use this rule, with "breach when value < limit".
  - **Ages.** Ages are whole days and are not rounded.
- **Worked examples (normative).** CAP-022 and CAP-023 hold these rows as tests. The values were measured on Node v26.12.1 on Linux on 2026-11-27 (gf-arch9). The policy values come from the proposed ADR-0027 preset, except row 7.

| # | Test | Value (binary64) | Displays | Value bp | Limit bp | Breach unrounded | Breach (this rule) |
|---|---|---|---|---|---|---|---|
| 1 | equity-global abs drift: w 0.65, t 0.60, band 5 pp | `0.050000000000000044` | 5.00 pp | 500 | 500 | yes | **no** |
| 2 | cash relative drift: w 0.0375, t 0.05, band 25% | `-0.25000000000000006` | −25.00% | −2500 | 2500 | yes | **no** |
| 3 | bonds abs drift: w 0.20, t 0.25, band 5 pp | `-0.04999999999999999` | −5.00 pp | −500 | 500 | no | no |
| 4 | bonds abs drift: w 0.1999, t 0.25, band 5 pp | `-0.050100000000000006` | −5.01 pp | −501 | 500 | yes | yes |
| 5 | position at market 0.650049, cap 0.65 | `0.650049` | 65.00% | 6500 | 6500 | yes | **no** |
| 6 | sector share 0.300051, `sector_max` 0.30 | `0.300051` | 30.01% | 3001 | 3000 | yes | yes |
| 7 | position 0.12352, cap 0.123456 (a limit with 6 dp) | `0.12352` | 12.35% | 1235 | 1235 | yes | **no** |
| 8 | equity-em relative drift: w 0.12502, t 0.10, band 25% | `0.25019999999999987` | 25.02% | 2502 | 2500 | yes | yes |

Rows 1 and 3 show why the rule is needed. Under the unrounded test, binary64 noise made an exact 5 pp drift breach when the sleeve was above its target, but not when it was below.

- **`toBasisPoints` vectors (normative).** `test/core/model/num.test.ts` holds these rows, under the same rule as the `num.ts` table above. The third column shows where `Math.round(x * 10000)` would disagree with the display, which is why the helper does not use it.

| Input | Output | `Math.round(x * 10000)` |
|---|---|---|
| `0.1234` | `1234` | |
| `0.12345` | `1235` | |
| `0.01005` | `100` | 101 |
| `-0.12345` | `-1235` | −1234 |
| `-0.00005` | `-1` | 0 |
| `0.000049` | `0` | |
| `-0.00001` | `0` (positive zero) | |
| `0.3 - (0.1 + 0.2)` | `0` (positive zero) | |
| `1` | `10000` | |
| `2 / 3` | `6667` | |
| `5 / 100` | `500` | |
| `25 / 100` | `2500` | |
| `199999 / 200000` | `10000` | |
| `1e12` | throws `RangeError` (not a safe integer) | |
| `1e19`, `NaN`, `Infinity` | throws `RangeError` (from `formatWeight`) | |

**6. Tests that prove it.**
- Golden files: `compute`, `render` and `context` on the example book compared byte for byte with committed outputs.
- A determinism test runs the same commands in child processes with different `TZ` (UTC, Pacific/Kiritimati, America/St_Johns), `LANG`/`LC_ALL`, and faked system time two years apart, and asserts identical bytes.
- CI runs the golden suite on ~~Node 22.x, 24.x and 26.x~~ the ADR-0016 matrix (Node 24.11.0, 24.x, 26.x), on Linux and macOS (ADR-0001, ADR-0016).
- A property test: shuffling the input order of positions, prices and instruments does not change output bytes.

## Alternatives

- Integer minor units for money: does not cover fractional quantities, prices with more than 2 decimals or FX rates; a second representation is still needed. Deferred to the M1 rounding decision.
- A decimal library (`decimal.js`, `big.js`, both MIT): exact decimal arithmetic, but a third runtime dependency before any M0 computation needs it. Deferred to M1.
- Convention only, no lint rules: the risk the plan names ("hidden clock reads") is exactly what review misses.
- A custom ESLint plugin: more code than the built-in `no-restricted-*` rules need.
- (gf-arch6) Trim the CAP-001 `Math` additions back to the original list. Rejected: `expm1`, `log1p`, `cbrt` and `hypot` are in exactly the class the rule names, and leaving them allowed would be an accidental hole.
- (gf-arch6) Lift the `Math.sqrt` ban now, because the current draft specifies it exactly. Deferred: nothing in M0 needs it, and the floor's edition was not checked.
- (gf-arch6) Ban `**` everywhere in `src/core/model`, `decimal.ts` included. Rejected: `decimal.ts` needs exact `BigInt` powers of ten for scaling.
- (gf-arch6) Keep ignoring all of `tools/`. Rejected: any capdesk code placed there later would skip lint silently.
- (gf-arch7) Name `test/core/model/num.test.ts` as the vector source instead of a table here. Rejected. The test would define its own contract, so a wrong expected value could never be caught as wrong. Consumers (golden files, CAP-022, CAP-030) also need the contract on the planning branch, before CAP-005 merges. The cost is a duplicated table. It is bounded by the rule that every row here appears verbatim in the test, which review checks.
- (gf-arch7) Keep the literal `toFixed` negative zero (`"-0.00"`, `"-0"`). Rejected. It is deterministic, but it shows the owner a sign with no magnitude. A drift of "-0.00 pp" reads as a direction that is not there. Whether a zero difference prints with a `-` would depend on operand order (`0.3 - (0.1 + 0.2)` is negative, while `(0.1 + 0.2) - 0.3` is positive), so a reordering refactor could change golden files with no change in meaning.
- (gf-arch7) Normalise by comparing the number before rounding (`x > -0.005`) instead of the string after. Rejected. The threshold differs per formatter and is itself a binary64 boundary. The string check is exact and one line.
- (gf-arch7) `formatWeight` takes percentage points and the caller scales. Rejected. The ×100 would repeat in every caller (weights, drift, caps, concentration, coverage). A missed ×100 prints `"0.12"` for 12% with no type error, because both units are plain numbers. Scaling inside the single rounding point keeps rule 5's "rounding happens once, in one module".
- (gf-arch7) Compute in percentage points throughout. Rejected. The policy stores fractions (ADR-0006), so every comparison would need a conversion instead of every display.
- (gf-arch9) Keep comparing unrounded fractions. Rejected by the owner (decision 1A). The printed figure and the breach flag can disagree, and the result depends on the sign of the binary64 noise (worked rows 1 and 3).
- (gf-arch9) Round the value side only. Rejected. A limit with more than 4 dp could then make a value below the limit breach.
- (gf-arch9) Compare with an epsilon tolerance (for example `v > L + 1e-12`). Rejected. The display is not judged by any epsilon, so flag and figure could still disagree, and an epsilon is one more magic number.
- (gf-arch9) Use `Math.round(x * 10000)`. Rejected. It disagrees with `formatWeight` on ties and on negative values (the `toBasisPoints` vectors).
- (gf-arch9) Compare the `formatWeight` strings directly. Rejected. Comparing decimal strings numerically takes more code than reading them as integers.
- (gf-arch11) Ban `globalThis.<name>` pairs with `no-restricted-properties` (QE's suggestion), instead of the global object itself. Rejected. It misses computed keys built at run time and aliases (`const g = globalThis; g.fetch`). The list would also have to repeat every banned global.
- (gf-arch11) Forbid `.mts` and `.cts` files under `src/core`, instead of linting them. Rejected for now. That needs a separate file-name check, and it is a module-format rule, not a determinism rule. Linting them costs four glob edits. Security/NFR may still choose it to close the `.cts` part of the residuals below.
- (gf-arch15) Escape only in the CLI, after `canonicalJson`, and leave hashed JSON as `JSON.stringify` writes it. Rejected. That gives two JSON forms, which rule 4 forbids. The ledger also holds `command` strings and `files[]` paths, which `capdesk show`, `doctor` and the packs echo later.
- (gf-arch15) Write the set as `\p{Cf}` plus `\p{Zl}`, `\p{Zp}` and `\p{Cc}`. Rejected. The tables follow each Node build's Unicode version (NFR-01).
- (gf-arch15) Escape every non-ASCII code point (`\uxxxx` for all of them). Rejected. Owner-written names such as `é` and CJK text would become unreadable in `--json` and in book files, and the risk lies in the set, not in non-ASCII text as a whole.
- (gf-arch15) Refuse input that holds a member of the set, instead of escaping it on output. Rejected. ADR-0026 keeps cells exactly as written (NFR-14), and a broker export may carry U+FEFF or U+00AD in a name. Refusing it would block an honest import.
- (gf-arch15) Walk the working tree for the layout check, instead of `git ls-files`. Rejected. It also catches an uncommitted X2 file, but it fails on OS litter on a dev machine, and an uncommitted file never ships.
- (gf-arch15) `eslint-plugin-import` `no-restricted-paths` for the import boundary. Rejected. It adds a dev dependency, and the test already lists every specifier.
- (gf-arch15) `no-restricted-imports` regex patterns for the import boundary. Rejected. They match a relative specifier as text, so `../cli/x.js` from `src/core/model` (which is `src/core/cli`) and from `src/core` (which is `src/cli`) look the same.
- (gf-arch15) Apply the file-type allow-list to `src/core` only, as ruling a3cb6569 scoped the lint block. Rejected. X5 shows that a folder outside `src/core` escapes every tier, so the layout must be fixed for all of `src`. The ADR-0001 Language row already covers all package code.
- (gf-arch16) Detect built-ins by their `Object.prototype.toString` tag. Rejected. Measured: with a null prototype it catches only the legacy brands (Date, boxed Number, Boolean and String, RegExp, Error, arguments). A Map, Set, buffer, typed array, Promise or Weak* gives `[object Object]`.
- (gf-arch16) A pure-JS receiver probe for every brand (`Map.prototype.has.call` and so on), so that `src/core` needs no `node:util` import. Rejected. Every non-matching object throws, which measured about 1.5 µs per probe, so 13 more probes would add seconds per million objects. Some probes have side effects: `Promise.prototype.then` registers a reaction and marks the promise handled, and an iterator's `next` advances it. The DataView `byteLength` getter throws on a detached buffer, which would read as "not a DataView". Probes are kept only for the two brands `node:util/types` lacks, and gated.
- (gf-arch16) `structuredClone` the root and compare each node's kind with its clone. Rejected. It copies the whole tree, a `DataCloneError` loses the path, it runs getters, and it rests on V8 serializer behaviour, not a documented brand check. It still misses private fields.
- (gf-arch16) Refuse every Proxy with `isProxy`. Rejected. Proxies are out of scope (CAP-005 re-plan), and it would refuse a Proxy over a plain object, which is accepted today.
- (gf-arch16) Run the brand rows before the prototype check. Rejected. It would change the reason for every built-in that keeps its own prototype, for no gain.
- (gf-arch16) State the domain by contract only ("callers never swap a prototype") and add no check. Rejected. The Tech Lead floor is that `canonicalJson` never silently drops a value, and the check costs a constant per object.
- (gf-arch16) Allow all of `node:util` in `src/core`. Rejected. `debuglog` and `styleText` read the environment (rule 2, gf-arch16).
- (gf-arch18) Leave YAML quoting to the library's defaults. Rejected. Measured: it writes the members of the set raw, and it writes `NO` and `on` plain, which a YAML 1.1 reader takes for booleans.
- (gf-arch18) Double-quote only the strings that hold a member of the set or need quotes, and keep the rest plain. Rejected. The pass would have to know which scalars are quoted. A plain scalar holding a member would be left raw, or broken by the pass. Plain `NO` would stay a YAML 1.1 trap.
- (gf-arch18) Plain schema keys and quoted data keys, through a node visitor with an allow-list of key names. Not chosen. It is more code for looks, and a key the visitor misses would be left raw. It can come later by amendment: a YAML style change alters only newly written files, and stored files still parse.
- (gf-arch18) Refuse outside text that holds a member of the set. Rejected, as for JSON: NFR-14 keeps cells as written, and a broker name may carry U+00AD.
- (gf-arch18) Escape every non-ASCII code point in YAML. Rejected, as for JSON: owner names in `é` or CJK would become unreadable in the files the owner opens.
- (gf-arch18) Backslash-escape all ASCII punctuation in markdown values. Rejected. Ids hold `_`, `.` and `-`, and an agent that copies `ETF\_WORLD` from a raw pack gets a wrong id.
- (gf-arch18) HTML character references (`&#124;`) instead of backslash escapes. Rejected. They are harder to read in raw markdown, which is how agents read packs.
- (gf-arch18) Escape only in the CLI output. Rejected. The owner opens book files in an editor, and an agent reads a stored pack from disk.
- (gf-arch23) Make ESLint read `.gitignore` (`includeIgnoreFile`). Rejected. It does not fix the fault: the worktrees are listed in `.git/info/exclude`, not in `.gitignore`. It would also tie lint scope to a file that changes for other reasons, which this rule keeps as an explicit list.
- (gf-arch23) Ignore only `.claude/worktrees/`. Not chosen. It fixes the fault too, but the rest of `.claude/` is harness configuration, not capdesk code. If a harness file in a lintable type is added there later, the narrower ignore would lint it under capdesk's rules.
- (gf-arch23) `"**/.claude/"`. Rejected. It would also hide a `.claude` folder under `src/` or `test/` from lint.
- (gf-arch23) Name the lint paths in the script (`eslint src test …`). Rejected. It changes `package.json`, and a new top-level folder of capdesk code would skip lint silently, as the gf-arch6 `tools/` alternative shows.
- (gf-arch23) Keep the AGENTS.md workaround (`--ignore-pattern '.claude/'`). Rejected. The documented gate command would still fail in the checkout where the work happens.
- (gf-arch23) Read "a subpath" as any text after `yaml/` or `zod/`, and leave the rest to the exports maps. Rejected. The boundary would then depend on the installed package versions, and `zod/../../src/cli/main.js` would pass the checker.
- (gf-arch26) Add the missing names to the `importNames` lists (the Tech Lead's expected delta). Rejected. The lists are hand-kept and miss names Node already exports (`randomUUIDv7`), as they missed the five `node:process` names.
- (gf-arch26) Ban `node:process` as a whole module in tier (a) too. Rejected. It would refuse the default import that the CAP-001 test allows in `src/core/book`, so an existing test changes, for no gain over the allow-list: the default import under the name `process` is already covered by the property bans.
- (gf-arch26) Ban only the `performance` export of `node:perf_hooks`. Rejected. The other exports are timers too, and no core code needs the module.
- (gf-arch26) Ban `crypto.webcrypto` as a property. Not needed: the allow-list refuses every import that could bind it (gf-arch26 bullet).
- (gf-arch26) Decode a percent-encoded specifier, then resolve it. Rejected: the checker would have to copy Node's decoding rules, and no legitimate specifier holds `%`.
- (gf-arch26) For gap 5, add the six modules to the deny lists. Rejected for the follow-up. `node:sqlite` is a recent built-in that the deny lists missed, and a deny list misses the next module the same way.
- (gf-arch40) For gap 2, match tier folders case-insensitively. Rejected. The checker could take an `i` flag, but ESLint flat config has no case-insensitive `files` option. Every tier glob would need `[mM][oO][dD][eE][lL]` forms. And on Linux, `Model` and `model` would still be two folders.
- (gf-arch40) For gap 2, require every `src` path to be lower-case, file names included. Rejected. It reaches past the tier problem, which is about folders. It would also change three existing exact-line cases (`x.JS`, `x.TS` and `x.Ts`, which expect the file-type line only).
- (gf-arch40) For gap 2, refuse only a segment that case-folds to a tier name but differs from it (the Security/NFR candidate). Rejected. It leaves lookalike folders open, and it is a second list of tier names to keep in step.
- (gf-arch40) For gap 3, let model import only model, `yaml` and `zod`. Rejected. ADR-0007 says every `src/core` module returns the contract modules' result. Context and artifacts also need model.
- (gf-arch40) For gap 3, walk the import graph from each data-only file. Rejected. A rule on each import already gives the same result transitively, with less code.
- (gf-arch40) For S1, ban only `File`, `Event` and `URL`. Rejected as the whole answer. It is the deny-list pattern that fell behind for `node:` modules and for import names (gf-arch26). The three named entries stay, for their message.
- (gf-arch40) For S1, generate a deny list from the globals that `@types/node` declares. Rejected. It is a copy that drifts with `@types/node`, and `@types/node` is on 24 while the runtime is 26.
- (gf-arch40) For S1, walk each `src/core` file with the TypeScript type checker in the checker. Rejected. It needs a `Program` in the test, which is more code for the same result as `no-undef`.
- (gf-arch46) For R1, list only the `declare` forms QE tried (`VariableDeclaration`, `TSDeclareFunction` and `ClassDeclaration`, the QE candidate). Rejected. `declare enum`, `declare module` and `declare global` would stay open. The `[declare=true]` attribute on the five node types covers all 14 measured forms.
- (gf-arch46) For R1, tag the entry gf-arch40. Rejected. The gf-arch40 text does not name ambient declarations, so the tag would cite a ruling for something it did not say (Security/NFR R1).
- (gf-arch46) For R2, add the extra properties to the `process` deny list in `coreProperties`. Rejected. It is the deny-list pattern that fell behind for `node:` modules, import names and host globals (gf-arch26, gf-arch40). Node adds `process` properties from release to release, as `loadEnvFile` and `execve` show.
- (gf-arch46) For R2, ban the `process` global in tier (a) too, and have `src/cli` pass a `kill` function in. Rejected. It refuses tracked code (`src/core/book/lock.ts`) and changes code for no gain: the allow-list leaves only `kill` reachable already.
- (gf-arch46) For R2, put the selectors in `coreSyntax`. Rejected. Tiers (b) and (c) already ban the name, so each form would be reported twice there.
- (gf-arch46) For G7, ban the names `WeakRef` and `FinalizationRegistry` in `coreGlobals`. Rejected. That refuses the `.prototype` brand checks in `src/core/model/canonical.ts`.
- (gf-arch46) For G6, ban only `import.meta.dirname`, `filename` and `url`. Rejected. That is a list of property names, and it falls behind as Node adds more.
- (gf-arch60) For Q1, refuse every `TSImportEqualsDeclaration`, the `.cts` `require` form included. Not chosen. The external form is a static specifier that `no-restricted-imports` and the checker already read, so this would only add a second report there. (gf-arch62) Correction: the allow-list part of that reason does not hold. For `node:process` in tier (a) and `node:crypto` in every tier, the rule that refuses the form is `@typescript-eslint/no-require-imports` (rule 2, Q1, corrected). The choice stands: that rule refuses every such line, so a selector still only adds a second report.
- (gf-arch60) For Q1, ban only `import x = globalThis.…`. Rejected. Any entity name that tsc resolves to a host value is the same route. No core code needs an import-equals, so the whole entity-name form goes.
- (gf-arch60) For Q2, also refuse value-passing wrappers such as `(c ? process : process)`, or every reference to `process` except `.kill` (the QE whole-identifier option). Rejected. A selector for each expression that yields a value is a list that falls behind. The whole-identifier form depends on AST positions, so a new position can be a false positive. Both stay A1.
- (gf-arch60) For Q3, the QE selector `> :matches(ImportDefaultSpecifier[local.name!='process'], ImportSpecifier)`. Rejected. It matches every named import of `node:process`, which `no-restricted-imports` already refuses, so each would be reported twice. It also refuses `import { default as process }`, which binds the allowed name.
- (gf-arch60) For Q3, ban `node:process` as a whole module in tier (a). Rejected for the gf-arch26 reason: it refuses the CAP-001 pinned default import and changes an existing test.
- (gf-arch60) For Q4, add the QE write selector (`AssignmentExpression > MemberExpression.left` and `delete`). Rejected. It misses compound, update, destructuring and `for…of` targets, so it would look complete without being complete. The write reaches no host read.
- (gf-arch62) For G2, ban `satisfies`, or every type assertion, in `src/core`. Rejected. `src/core/codes.ts:83` and `src/core/book/adopt.ts:76` need `as const satisfies Record<…>`, and core code uses type assertions widely.
- (gf-arch62) For G1 and G2, one selector for each name-keyed position: the wrapped member object, the wrapped `new` callee, and the wrapped superclass (the QE G1 idea). Rejected. That is three entries or more for one route, and each new name-keyed position would need one more. The wrapped identifier is the node the forms share.
- (gf-arch62) For G2, add the five names to `coreGlobals`. Rejected. Core code uses `new Date(0)`, `Math.floor` and `WeakRef.prototype`.
- (gf-arch62) Adopt the Security/NFR selector as measured, without `TSInstantiationExpression`. Rejected. `new (WeakRef<object>)({})` and `class X extends (WeakRef<object>) {}` pass it, tsc and the type-aware lint (measured in rule 2).
- (gf-arch62) For I1, add a `processSyntax` twin of Q3 for `TSImportEqualsDeclaration`, or a `coreSyntax` entry for the external form. Rejected. `no-require-imports` already refuses every such line, so the selector would report each line a second time. The pinned cases guard the one real risk, that the rule is loosened.
- (gf-arch62) For I1, set `@typescript-eslint/no-require-imports` explicitly in the `src/core` tier blocks. Not chosen. It already applies at error level through the recommended set. An explicit line guards nothing more than the pinned cases do.
- (gf-arch63) Adopt the Security/NFR selector alone, without the `Date` subclass entry. Rejected. `class D extends Date {}; new D()` passes every policy rule, tsc and the type-aware lint, and reads the clock (measured in rule 2). It is the same `callee.name` gap by another route.
- (gf-arch63) Add `Date` to the gf-arch60 Q5 subclass selector. Rejected. That edits an existing entry and its message, which names garbage-collection timing. The `Date` reason is the clock.
- (gf-arch63) Name the `.call`, `.apply` and `.bind` forms A1, as `Reflect` is. Rejected. The name stays at the use site, so it is a syntax variant by the gf-arch60 Q2 definition, and one selector closes it.
- (gf-arch63) Also refuse the `constructor` route: `Date.prototype.constructor`, or `.call`, `.apply` and `.bind` after any `.constructor`. Rejected. The first leaves `new Date(0).constructor.call(null)` and `d.constructor` open. The second is a deny-list of property positions, and `const C = d.constructor; C.call(null)` passes it. It is value passing, so it stays A1, with a review grep.
- (gf-arch63) Refuse every computed member of the three names with a non-literal key (`Date[k]`). Rejected for the gf-arch62 reason: a key from a binding is value passing, as `Atomics[k]` is.
- (gf-arch63) Drop the template-literal branch of entry 1. Not chosen. It is cheap and measured clean, and without it ``Date[`call`]`` would pass.
- (gf-arch63) Add `Math` and `Atomics` to entry 1. Rejected. Neither is callable, and the property bans already refuse `.call` on their banned members.
- (gf-arch66) Adopt the Security/NFR candidate S2 as measured. Rejected. Its locale branches read the name one wrapper down, so a locale key under two wrappers passes it, tsc and the type-aware lint (Security/NFR measured `satisfies` over `as const`).
- (gf-arch66) S2 plus a third branch one wrapper deeper (`[property.expression.expression.value=…]`). Rejected. Measured: a third wrapper passes it, tsc and the type-aware lint, and reads the locale under Node. The `:has` branch has no depth limit and is no longer.
- (gf-arch66) Match a type-wrapped locale name in any position, not only inside a member's key. Rejected. Measured: it reports `Math["toLocaleString" as const]()` twice, once from each branch. It also refuses `const k = "localeCompare" as const`, a binding route that stays A1.
- (gf-arch66) S1 alone, with the wrapped locale key named A1. Rejected. The name and the key stay at the use site, so it is a syntax variant, and the output is locale-dependent (measured). One branch closes it.
- (gf-arch66) S3, any object with a wrapped literal key. Rejected, as Security/NFR measured. It refuses `o["a" as const]` and `a[0 as number]` on plain data, which determinism does not need.
- (gf-arch66) Add the wrapper node types to `no-restricted-properties`. Not possible: the core rule reads only a literal or an expression-free template key and has no option for it. A custom rule would be new code to own for one shape that a selector already covers.
- (gf-arch66) Refuse keys built by an expression (QE G3). Rejected for the gf-arch60 Q2 reason: it needs a deny-list of expression shapes, and that list falls behind. They stay A1.
- (gf-arch66) Leave `toLocaleTimeString` for a separate ruling. Not chosen. It is the same class as the three names in the ban list, it was found in this measurement, it has 0 uses, and leaving it out of the entry's regular expression would leave its wrapped form open once it is banned.
- (gf-arch66) Also ban `toLocaleUpperCase` and `toLocaleLowerCase` now. Not chosen. Measured on Node v26.12.1, their no-argument form does not vary with the host locale. Security/NFR rates them, with the Node 24.11.0 floor `UNKNOWN - verify`.

## Consequences

- Adding a clock, env or network read to core code fails lint, not review.
- The M1 solvers (trade amounts that must sum to the contribution, minimum trade size, "documented rounding" in §10.2) need an explicit rounding rule. Before M1 starts, Architect/Design decides whether binary64 plus a remainder-allocation rule suffices or a decimal library is added; recorded as a new ADR.
- `toFixed` rounds the binary value (`(1.005).toFixed(2)` is `"1.00"`). That is deterministic and documented, not "banker's" or "half-up" decimal rounding. Users see it only in the last displayed digit.
- `--as-of` defaults to the local calendar date in the CLI; every command echoes the resolved as-of so the default is visible.
- (gf-arch7) CAP-005 is in development (branch `grugops/ticket-to-pr-CAP-005`, commit 88a5da1). Its `num.ts` pins the plan's provisional reading: no scaling and literal negative zero. Follow-ups on that branch:
  - `formatWeight` scales ×100 and range-checks the scaled value;
  - all three formatters normalise negative zero;
  - `num.test.ts` holds the table above, replacing the provisional `"-0.00"` / `"-0"` rows;
  - the property test gains the no-negative-zero check;
  - the `**` lint rule and its fixture test land per rule 2 (gf-arch7).
  The model code at 88a5da1 already has no `**` operator: a grep of `src/core/model` finds `**` only in JSDoc comments. Read 2026-11-27, gf-arch7.
- (gf-arch7) Scaling for comparisons (CAP-022, CAP-023). Compute converts the policy's `drift_band.abs_pp` and `drift_band.rel_pct` to fractions (÷ 100) once, where it reads the policy. ~~Every breach test (drift bands, caps, cash floor) then compares binary64 fraction with fraction, unrounded. As a result, a drift that displays as `"5.00"` pp can still breach a 5 pp band (`0.65 − 0.60` is 0.050000000000000044). Whether a breach should instead be judged on the displayed, rounded figure is **open, not decided here** (`UNKNOWN - verify`). It goes to BA/PM with the CAP-022 Tech Lead plan, and is in scope of the M1 rounding ADR owed above.~~ (gf-arch9) The owner decided this question (decision 1A, third set). Rule 5 "Breach comparisons" now judges every breach on `toBasisPoints` of both sides. That drift is 500 bp against a 500 bp band, so it is not a breach. The ÷ 100 conversion of `abs_pp` and `rel_pct` at policy read still stands.
- (gf-arch9) Golden files need a boundary case per breach type: a value equal to its limit after rounding is not a breach (rows 1, 2 and 5 of the worked examples), and 1 bp more is a breach.
- (gf-arch11) **Lint scope of the first consequence.** Rule 2 catches **direct** use: the banned name, property, syntax or static import written in a `src/core` file. It is a tripwire against accidental use. It is not a containment boundary against code written to evade it. Rule 6 tests and review cover the rest.
- (gf-arch11) **Residuals for Security/NFR, not decided here.** The owner of NFR-08 rates these.
  - Probe: on 2026-11-27, against the CAP-001 config at 4b3a2c0 with the type-aware layer off (`disableTypeChecked`, as the lint tests run), each snippet below was linted as a file under `src/core/model/`.
  - Not flagged:
    - dynamic `import("node:http")`. `no-restricted-imports` checks only static imports.
    - `createRequire` from `node:module`, followed by a call to the function it returns.
    - direct `eval("…")`.
    - an alias such as `const D = Date; D.now()`.
    - `Reflect.get(Date, "now")`.
  - Flagged: `require("node:http")` in a `.cts` file, by `@typescript-eslint/no-require-imports`. That rule comes from typescript-eslint's recommended set, not from rule 2.
  - Not checked: `new Function("…")` under the full type-aware run, where `@typescript-eslint/no-implied-eval` may flag it (`UNKNOWN - verify`).
  - **Recommendation (Architect, for Security/NFR to accept or reject):** close only the two network-reaching module vectors, because NFR-08 is a stated owner-held target. Leave the alias, `eval` and `Reflect` class to review.
    - The cheap close is three rule 2 additions in `src/core/**`:
      - `node:module` and `module` added to the banned modules;
      - a `no-restricted-syntax` selector `ImportExpression`, added to `coreSyntax` so every tier inherits it, the CAP-005 `modelSyntax` included;
      - `require` added to `coreGlobals`.
    - No M0 core code loads modules dynamically. A grep of `src/` on the CAP-001 and CAP-005 branches finds no `import(`, `require(` or `createRequire`.
    - Adding these needs an amendment to this rule (one line each), cut as a ticket by BA/PM or carried by CAP-006 under that amendment. The M2 provider exception (above) would then also have to lift the `ImportExpression` selector, if the provider needs it.
    - No ADR-0001 change is needed.
    - (gf-arch14) Ruled. Security/NFR asked for more than this recommendation (L1 to L4). Rule 2 now holds those bans, landed by CAP-052.
  - **The esbuild install script.** esbuild 0.28.2 is a dev-only package (`"dev": true` in the lockfile; vite pulls it in). Its `hasInstallScript` is not approved by npm, so `npm ci` warns, and lint, typecheck, tests and build all pass without it. This is a toolchain supply-chain question, so it belongs to ADR-0001, not to this ADR.
    - Recommendation: keep it unapproved, and make that an explicit ADR-0001 rule instead of a standing warning. No dependency install script runs; approving one needs an ADR-0001 amendment that names the package and the version. CI keeps the same posture through CAP-004.
    - That is a short ADR-0001 amendment, written after Security/NFR rates it. It is not made here.
- (gf-arch11) **CAP-005 rebase onto the CAP-001 fix.** Measured on 2026-11-27 with a three-way `git merge-tree` of base 73fc22e, CAP-001 at 4b3a2c0 and CAP-005 at 0a5715c, with no ref written.
  - `eslint.config.js` merges cleanly.
  - The result must keep all of the following:
    - CAP-005's `tier({ …, syntax = coreSyntax })` parameter, and its `modelSyntax` built as `[...coreSyntax, …]`;
    - `coreGlobals` used unchanged by every tier, so `globalThis` and `global` reach the model tier;
    - the `{ts,mts,cts}` glob on all four blocks, the model tier call included (it carries `syntax: modelSyntax`);
    - the `tools/grugops/` ignore.
  - `test/lint/determinism.test.ts` conflicts, because both branches add `it` cases at the same place. Keep both sets: CAP-001's `globalThis`, `global`, `.mts` and `.cts` cases, and CAP-005's `**`/`**=` and bare-`Date()` cases. Neither side's case is edited or dropped.
  - CAP-005's check that `pow-operator.ts` gives no findings under `src/core/book` holds only while that fixture does not use the global object.

- (gf-arch14) CAP-052 carries every rule 2 ban added by gf-arch14, with one lint case per ban, each asserting the rule id. The Architect additions are `node:http2`, `node:inspector`, `node:vm`, `node:worker_threads`, `module`, `process.binding`, `process.dlopen` and `crypto.getRandomValues`. Each gets a case in a `src/core` tier, plus one case showing it does not fire in `src/cli`. L4 is the exception, because it covers `src/**`. A `process` case in a tier (b) or (c) file and in a `src/core/book` file shows the L2 split. CAP-052's `UNKNOWN - verify` test note about `Temporal` can go, because the probe settled it. Until CAP-052 lands, these routes fail no lint rule, and review catches them.
- (gf-arch13) Until CAP-052 lands, `Temporal` in `src/core` fails no lint rule. Measured in the CAP-006 plan: `coreGlobals` in `eslint.config.js` at 685848f lists `Intl`, `fetch`, `globalThis` and `global`. Review catches it meanwhile. No `src` code uses `Temporal`: on 2026-11-27 a `git grep` of `src` at 685848f and on the CAP-006 branch at a3308a4 found only a comment in `src/cli/main.ts` saying it is not used.
- (gf-arch15) **The output escape set lands in a new ticket**, which BA/PM cuts and numbers. It is not CAP-005, CAP-006 or CAP-007. The confirmed CAP-005 and CAP-006 plans do not change.
  - **Scope:**
    - `src/core/model/escape.ts`, holding the set and the two text-mode escapes (ADR-0007, gf-arch15);
    - `canonicalJson` applies the rule above;
    - CAP-006's `clean()` in `src/cli/main.ts` is replaced by the two text-mode escapes;
    - `docs/commands.md` states both output forms.
  - **Tests:**
    - the vector table above, verbatim;
    - a property test that `JSON.parse(canonicalJson(v))` deep-equals `v` for strings drawn from the whole set, astral code points and lone surrogates included;
    - a property test that no member of the set appears raw in the output;
    - the ADR-0007 text-mode cases.
  - **Size:** S.
  - **Depends on** CAP-005 and CAP-006 (it edits their files after they merge).
  - **Must merge before CAP-017.** CAP-017 gains it as a dependency. It must also merge before M0 exit.
  - **Not a dependency of CAP-007.** The ruling exists now, so CAP-007 builds against it. CAP-007 writes JSON only through `canonicalJson` and text only through the CLI renderer, so the escape ticket changes one place. A golden file or hash fixture that holds a member of the set is regenerated by whichever of the two tickets merges second. No real book exists yet.
  - (gf-arch16) **Also in scope: the rule 4 object domain and the `node:util` ban.** This is Tech Lead note 20261128T085659Z-tech-lead-decision-c67c7f67, gaps 1 and 2 (context `cap-005`). These items change no canonical bytes, so no golden file or hash fixture moves for them. The ticket's order is unchanged: it depends on CAP-005 and CAP-006, and merges before CAP-017 and before M0 exit. Size stays S.
    - **Scope additions:**
      - the rule 4 brand rows and their order in `canonicalJson` (gap 1);
      - the hole check `Object.hasOwn(value, i)` in place of `i in value` (gap 2);
      - `node:util` and `util` in `coreImportsBase` in `eslint.config.js` (rule 2, gf-arch16).
    - **Criteria, which BA/PM words:**
      - Given each rule 4 row's built-in with its prototype set to `null`, and again to `Object.prototype`, `canonicalJson` throws `CanonicalJsonError` with the value's path: `$` at the top level, `$.v` when nested as `{ v }`. `sha256Canonical` throws, so it never returns `sha256Canonical({})`. The cases cover at least `Uint8Array`, `DataView`, `Float16Array` where the build has it, the five boxed primitives, one sync and one async generator, and WeakRef and FinalizationRegistry with no own keys.
      - Given a Map with its own prototype, `canonicalJson` still throws "not a plain object" at the same path.
      - Given `Array.prototype[1]` set, and deleted again in `finally`, `canonicalJson([1,,3])` throws at `$[1]`. The same holds with `Object.prototype[1]`. No current test tells `in` from `Object.hasOwn`, so this test is the point of the change.
      - Given the accepted objects that rule 4 lists (a literal, `Object.create(null)` with properties, `JSON.parse('{"__proto__":1,"b":2}')`, an `Object.groupBy` result, a RegExp `groups` object, a frozen object), the bytes are unchanged. The CAP-005 vectors and tests pass unedited.
      - Lint: `import { debuglog } from "node:util"` in `src/core/book/x.ts` and in `src/core/model/x.ts` gives `no-restricted-imports`. `import { isMap } from "node:util/types"` in `src/core/model/x.ts` gives no finding. `import { parseArgs } from "node:util"` in `src/cli/x.ts` gives no finding.
    - **Backstop.** The CAP-007 Security/NFR review of the canonicalisation and collision class (condition (c) of CAP-005 re-plan 20261127T230047Z-tech-lead-decision-73d5457d) checks that these items have landed or are in this ticket's scope. If neither holds, that review raises it. The same review rates the rule 4 deny-list residual and checks the rule 3 data-keyed object rule.
    - **CAP-005 does not change.** Its QE PASS at 16a2b42 stands.
- ~~(gf-arch15) **Still open, owner architect-design:** Security/NFR question 3, on escaping CSV-sourced names in the markdown and YAML the core writes (render blocks, packs, `stringifyBook`). It must be ruled before the first ticket that writes CSV-sourced text into a book file or a pack. CAP-011 (the instrument master writer) is the first candidate. This amendment does not decide it.~~ (gf-arch18) Ruled in rule 4, "YAML and markdown the core writes".
- (gf-arch18) **Tickets for rule 4's YAML and markdown escaping.** BA/PM words the criteria; this ADR edits no ticket.
  - **CAP-055 gains the YAML half:** the two `stringifyBook` options, the pass, the vector table above verbatim, and a property test. CAP-005's `test/core/model/yaml.test.ts` expectations change with it: plain strings become quoted, and the `|-` block becomes one line with `\n`. CAP-055's order is unchanged: it depends on CAP-005 and CAP-006, and merges before CAP-017 and before M0 exit. It now also merges before CAP-011. Size is BA/PM's call. It adds two options, one pass over the existing set, and tests.
  - **CAP-011 gains CAP-055 as a dependency.** It is the first writer of text an agent copied from a refused import (`instrument_draft`, ADR-0007).
  - **CAP-007** (in Ready for Dev) writes `.capdesk/config.yaml` and `.capdesk/state.yaml` through `stringifyBook`. It builds against this rule now. Whichever of CAP-007 and CAP-055 merges second regenerates the golden YAML. The same holds for every other YAML writer that merges before CAP-055.
  - **Every ticket that writes text from outside the code into a YAML file** gets one hostile-text criterion: the written file parses back, under the ADR-0001 options, to exactly the input text, and holds no raw member of the set. In M0: CAP-010 (sleeve ids), CAP-011 (instrument names and identifiers, exposure keys), CAP-015 (the version writer), CAP-017 (account ids in a position version), CAP-018 (mapping values from CSV cells), CAP-020 (batch values), CAP-024 and CAP-025 (manifest text from argv and outcomes), CAP-033 (verdict reasons copied into the manifest) and CAP-045 (the correction reason). The criterion needs CAP-055 merged.
  - **The markdown functions** land in `escape.ts` with the first ticket that writes core markdown holding outside text: CAP-030 (render) or CAP-026 (the pack engine), whichever starts first. CAP-027, CAP-028, CAP-029 and CAP-046 use them. Each gets a hostile-text criterion.
  - ADR-0003, ADR-0006 and ADR-0008 are not edited. ADR-0006's examples show plain scalars. They illustrate the fields; the bytes follow rule 4.
- (gf-arch15) **CAP-052 carries the layout, file-type, import-boundary and `noInlineConfig` rules of rule 2.** Proposed criteria, which BA/PM words:
  - Given a tracked file under `src/` that is extensionless, or is named `x.JS`, `x.jsx` or `x.es6`, when `npm test` runs, then a test fails and names the file.
  - Given a tracked file `src/Core/x.ts`, or `src/util/x.ts`, the same holds.
  - Given `src/core/model/x.ts` importing `../../cli/main.js`, or `../../index.js`, or the bare specifier `fs`, the same holds.
  - Given the clean tree, the test passes.
  - Given `/* eslint-disable no-restricted-syntax */` at the top of a `src/core` JS file, and `// eslint-disable-next-line no-restricted-globals` before `fetch` in a `src/core` TS file, when linted, then the original error is still reported. The same directive in `src/cli` still works.

  Security/NFR recommended the X1 test before CAP-007 brings real code into `src/core`. BA/PM may split these rules out of CAP-052 to get that order. They need no Security/NFR ban decision.
- (gf-arch23) CAP-059's missing input is recorded. Its criteria 1 and 2 match the measured cases above, and the Tech Lead no longer picks the form: it is `".claude/"`. Once it lands, the AGENTS.md scribe drops the `--ignore-pattern '.claude/'` workaround. CAP-052 scope B2 and criteria 16 to 18 stand as written. This ADR edits no ticket.

- (gf-arch26) **CAP-052 carries the gf-arch26 rules for gaps 1, 2, 3 and 6.** It stays on `grugops/ticket-to-pr-CAP-052` at 0baa688, and the engineer's and QE's commits are kept. The re-plan touches `eslint.config.js` (the two `allowImportNames` entries and the `node:perf_hooks` entry), the lint tests (new cases only), and `test/build/src-layout.test.ts` (the `%` condition and its cases). BA/PM re-aligns the criteria first; gaps 7 and 8 go to Out of scope under A1. Security/NFR confirms the gf-arch14 and gf-arch26 Architect additions in the CAP-052 review. No other ticket changes. CAP-007 lints clean under the new entries (measured above).
- (gf-arch40) **One follow-up ticket carries gap 2, gap 3 and S1.** BA/PM cuts and numbers it. This ADR edits no ticket.
  - It touches `test/build/src-layout.test.ts`: the folder-case condition, the relative-branch condition, the data-only `node:` list for the contract modules, new cases, and the two planned case changes.
  - It touches `eslint.config.js`: one `no-undef` and `globals` block, and three `coreGlobals` entries.
  - It adds new cases under `test/lint/`.
  - No `src` file changes.
  - Its rules build on the CAP-063 checker (`dataOnlyTier` and the `ok` expression), so it branches from local `main` after CAP-063 merges.
  - It needs no order against the other waiting branches. With the rules applied, every local branch gives 0 checker failures and 0 `no-undef` reports (measured above).
  - Security/NFR reviews it. It closes CAP-063 gap 2, gap 3 and S1.
- (gf-arch46) **One follow-up ticket carries R1 and R2, and BA/PM decides on the optional G6, G7 and contract-module items.** BA/PM cuts and numbers it. This ADR edits no ticket.
  - It touches `eslint.config.js`: one `coreSyntax` entry (R1), a `processSyntax` list passed by the tier (a) `tier()` call (R2), and, if included, the G7 and G6 entries and two `files` entries in the tier (b) block.
  - It adds new lint cases under `test/lint/`, and it makes the one planned fixture change in `test/lint/determinism-breadth.test.ts`. No other existing test changes, and no `src` file changes.
  - It builds on the CAP-073 config (the tier (a) `no-undef` block, `coreHostGlobals` and the `tier()` call it edits), so it branches from local `main` after CAP-073 merges.
  - Deadline: before EPIC-001 closes, before the M2 provider exception lands, or before the first `declare` in `src/core`, whichever comes first. Until it merges, each `src/core` review greps the diff for `declare`, for `process.` other than `process.kill`, and for `import.meta`.
  - Security/NFR reviews it. It closes CAP-073 R1 and R2 (QE G1 and G8), and G6 and G7 if they are included.
- (gf-arch60) **One follow-up ticket carries Q1, Q2, Q3 and Q5 (CAP-077 Security/NFR).** BA/PM cuts and numbers it, at P2. This ADR edits no ticket. Q1 and Q2 are required. Q3 and Q5 are ruled in by this amendment, and Q4 is out.
  - It touches `eslint.config.js` only: two `coreSyntax` entries (Q1, Q5) and three `processSyntax` entries (Q2, Q3).
  - It adds a new test file under `test/lint/` with the cases in the gf-arch60 bullet of rule 2, red first. No existing test changes, and no `src` file changes.
  - It builds on the CAP-077 config, so it branches from local `main` (b7bf9a8 or later).
  - Deadline: before EPIC-001 closes, before the M2 provider exception lands (Q1 reaches `fetch`), or before the first import-equals or type-wrapped `process` in `src/core`, whichever comes first.
  - Until it merges, each `src/core` review greps the diff for `import <name> =`, `process as`, `process satisfies`, `process!`, `<…>process`, a `node:process` or `process` default import under another name, `export { default` from `node:process`, and `extends WeakRef` or `FinalizationRegistry`. The gf-arch46 grep for `process.` misses `(process as any).env`.
  - Security/NFR reviews it. It closes CAP-077 Q1, Q2, Q3 and the Q5 subclass. Q4 and Q6 stay accepted, as Security/NFR rated them.
- (gf-arch62) **One follow-up ticket carries G2, G1 and the I1 pin (CAP-096 Security/NFR).** BA/PM cuts and numbers it, at P2 (G2 LOW drives it, as CAP-077 Q2 did). This ADR edits no ticket.
  - It touches `eslint.config.js` only: one `coreSyntax` entry, right after the gf-arch60 import-equals entry.
  - It adds a new test file under `test/lint/` with the gf-arch62 cases of rule 2. The entry's cases are red first. The I1 cases are a pin, red-checked by removing the rule in a scratch copy. No existing test changes, and no `src` file changes.
  - It builds on the CAP-096 config. So it branches from local `main` after CAP-096 merges. If it is cut earlier, it stacks on `grugops/ticket-to-pr-CAP-096` (399d398).
  - Deadline: before EPIC-001 closes, or before the first type-wrapped `Date`, `Math`, `Atomics`, `WeakRef` or `FinalizationRegistry` appears in `src/core`, whichever comes first.
  - Until it merges, each `src/core` review greps the diff for these five names next to a wrapper: followed by `as`, `satisfies`, `!` or `<…>)`, or preceded by `<…>`. It also checks any change to `@typescript-eslint/no-require-imports` in `eslint.config.js`.
  - Security/NFR reviews it. It closes CAP-096 G2, G1 and I1.
- (gf-arch63) **One follow-up ticket carries the two gf-arch63 entries (CAP-098 Security/NFR, QE G2).** BA/PM cuts and numbers it, at P2 (LOW, as CAP-096 G2 and CAP-077 Q2 were). This ADR edits no ticket.
  - It touches `eslint.config.js` only: two `coreSyntax` entries, right after the gf-arch62 type-wrapper entry, in the order of rule 2.
  - It adds a new test file under `test/lint/` with the gf-arch63 cases of rule 2, red first. No existing test changes, and no `src` file changes.
  - It builds on the CAP-098 config. So it branches from local `main` at 9990a2e or later, which carries CAP-096 and CAP-098. If CAP-096 or CAP-098 is amended in UAT, the lint run and the cases are re-run.
  - Deadline: before EPIC-001 closes, or before the first `.call`, `.apply` or `.bind` on `Date`, `WeakRef` or `FinalizationRegistry`, or the first `Date` subclass, appears in `src/core`, whichever comes first.
  - Until it merges, each `src/core` review greps the diff for `\b(Date|WeakRef|FinalizationRegistry)\s*\??\.\s*(call|apply|bind)\b`, for `` \b(Date|WeakRef|FinalizationRegistry)\s*(\?\.)?\[\s*["'`](call|apply|bind) ``, and for `extends Date`. After it merges, the review grep for `.constructor` stays, because that route is A1.
  - Security/NFR reviews it. It closes CAP-098 QE G2 and the `Date` subclass route.
- (gf-arch66) **One follow-up ticket carries the gf-arch66 entry and `toLocaleTimeString` (CAP-100 Security/NFR, QE G1, G2 and G2b).** BA/PM cuts and numbers it, at P2 (LOW, as CAP-098 G2 and CAP-096 G2 were). This ADR edits no ticket.
  - It touches `eslint.config.js` only: one `coreSyntax` entry, right after gf-arch63 entry 2, and `toLocaleTimeString` added to the `coreProperties` locale array after `toLocaleDateString`.
  - It adds a new test file under `test/lint/` with the gf-arch66 cases of rule 2, red first. No existing test changes, and no `src` file changes.
  - It builds on the CAP-100 config. So it branches from local `main` at 3b1fe93 or later, which carries CAP-100. If CAP-100 is amended in UAT, the lint run and the cases are re-run, and so is the type-aware `npx eslint src eslint.config.js` on the in-flight heads.
  - Deadline: before EPIC-001 closes, or before the first type-wrapped computed key, or the first `toLocaleTimeString`, appears in `src/core`, whichever comes first.
  - Until it merges, each `src/core` review greps the diff for `` \[\s*(<[A-Za-z]+>\s*)?\(*\s*["'`][^]"'`]*["'`]\s*\)*\s*(as|satisfies|!) `` (a quoted key followed by a wrapper, nested parentheses allowed) and for `toLocaleTimeString`. After it merges, review still reads keys built by an expression (G3, A1), and the `.constructor` grep stays (gf-arch63).
  - Security/NFR reviews it. It closes CAP-100 QE G1, G2 and Security/NFR G2b. G3 stays A1.
- (gf-arch54) Both callers of the escape pass get faster: `canonicalJson` and `stringifyBook`. Their output does not change. The text-mode escapes (`escapeValue`, `escapeDocument`) keep their own loop; they are not on the ledger path. CAP-009 makes the change with a test that compares the new pass with the old loop (ADR-0011, gf-arch54).

## Rollback

Lint rules can be relaxed by editing the ESLint config. Switching number representation means one migration of core-written data files (decimal strings stay valid input for any decimal library) and regenerating golden files. Supersede this ADR.

(gf-arch7) To undo the `num.ts` contract (the negative-zero rule, or the `formatWeight` unit), amend the table here, change `num.ts` and its test together, and regenerate the golden files. Until CAP-022 and CAP-030 commit golden files, nothing else depends on it.
- (gf-arch9) To go back to unrounded breach tests, replace `toBasisPoints` on both sides with the plain fractions in the CAP-022 and CAP-023 comparisons, and regenerate the golden files that hold boundary cases. No book record holds a breach flag, so no data migrates. Rendered blocks in stored artifacts do show breaches: a later `verify` of an older artifact then reports `BLOCK_STALE` as a warning (ADR-0003 step 4), as for the gf-arch7 rollback above.
- (gf-arch14) To undo a CAP-052 ban, remove its entry from the shared array in `eslint.config.js` (or the `no-eval` / `no-new-func` line), together with its lint case, and amend rule 2. No code or data depends on the bans.
- (gf-arch15) To undo the escape set, remove the post-pass from `canonicalJson`, and make the text escapes keep LF and tab again. Then regenerate the golden files. Before the first real book, nothing else moves. After it, every stored canonical JSON file and every ledger hash would differ from a fresh serialisation, so a ledger migration ADR would be needed first. Rolling back the set is therefore cheap only before M0 exit.
- (gf-arch15) To undo the layout, import-boundary or `noInlineConfig` rules, remove the test or the config block, and amend rule 2. No code or data depends on them.
- (gf-arch18) To undo the YAML escaping, remove the two options and the pass from `stringifyBook`, and regenerate the golden files. To undo the markdown escaping, remove `mdInline` and `mdFence` from their callers, and regenerate the golden files. Before the first real book nothing else moves. After it, stored YAML files keep their bytes and still parse, so no migration is needed; only new files differ in style. A rendered block in a stored artifact would report `BLOCK_STALE` as a warning on a later `verify` (ADR-0003 step 4).
- (gf-arch19) The repair changes no rule, so no code, golden file or ledger moves. To undo it, revert the commit that carries it. That puts the raw characters back, and they contradict the rule above the table. CAP-055 is in Backlog and no `src/core/model/escape.ts` exists on any branch (read 2026-11-28), so no test holds the rows yet.
- (gf-arch16) To undo the object-domain checks, remove the brand rows from `canonicalJson`, or put the hole check back to `in`, and amend rule 4. To undo the `node:util` ban, remove its entry and its lint cases, and amend rule 2. No accepted value's bytes change either way, so no golden file or ledger moves, at any time.
- (gf-arch23) To undo the `.claude/` ignore, remove the entry and its scope-test cases, and amend rule 2. To undo the subpath rule, remove the segment check from the CAP-056 checker with its cases, and amend rule 2. No code or data depends on either.
- (gf-arch26) To undo an allow-list, put the `importNames` entry back, together with its lint cases, and amend rule 2. To undo the `node:perf_hooks` ban or the `%` check, remove the entry or the condition with its cases, and amend rule 2. No code or data depends on them.
- (gf-arch40) To undo the folder-case rule or the data-only import rule, remove its checker condition and its cases, and amend rule 2. To undo the host-global allow-list, remove the `no-undef` and `globals` block and its cases, and amend rules 1 and 2. The three named entries can stay or go on their own. No code or data depends on any of them.
- (gf-arch46) To undo the ambient-declaration ban, the `process` allow-list, or an optional entry, remove the selector, the `processSyntax` list, the property entries or the two `files` entries, together with their cases, and amend rule 2. The planned fixture can stay as `process.kill`. No code or data depends on them.
- (gf-arch60) To undo an entry, remove its selector from `coreSyntax` or `processSyntax` with its cases, and amend rule 2. To undo Q3, also restore the gf-arch26 A1 sentence. No code or data depends on them.
- (gf-arch62) To undo the type-wrapper entry, remove its selector from `coreSyntax` with its cases, and amend rule 2. To undo the I1 pin, remove its cases. The corrected Q1 sentence stays, because it states measured behaviour. No code or data depends on them.
- (gf-arch63) To undo either entry, remove its selector from `coreSyntax` with its cases, and amend rule 2. The two entries can stay or go on their own. No code or data depends on them.
- (gf-arch66) To undo the type-wrapped key entry, remove its selector from `coreSyntax` with its cases, and amend rule 2. To undo the `toLocaleTimeString` ban, remove the name from the locale array and from the entry's regular expression, with its cases. The two can go on their own. No code or data depends on them.
- (gf-arch11) To undo the global-object ban or the wider globs, edit `coreGlobals` or the four `files` values in `eslint.config.js`, and the `tsconfig.json` include, then amend rule 2. No code or data depends on them.
- Book records are unaffected: values the core stores are computed by `decimal.ts` (ADR-0018), not by the formatters.
- Rendered blocks in stored artifacts do carry formatter output. After a change, a later `verify` of an older artifact reports `BLOCK_STALE` as a warning (ADR-0003 step 4, "core upgrade"). It does not fail.
- (gf-arch54) To undo the regular expression, put the loop back in `replaceEscapeSet`. No byte changes, because both give the same output.
