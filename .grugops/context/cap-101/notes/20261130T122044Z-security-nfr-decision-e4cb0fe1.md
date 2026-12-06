---
id: 20261130T122044Z-security-nfr-decision-e4cb0fe1
kind: decision
by: security-nfr
at: 2026-11-30T12:20:44.479Z
verified_by: 
confidence: high
refs:
  - CAP-101
  - ADR-0002
  - NFR-01
supersedes: 
seal: sha256:503cd7c2b75a2d490b990e02ce00511f77e8a72ea3f4106d86cdf0a5cf1ee6bf
---

CAP-101 Security/NFR review (subtask cap-101-sec). Branch grugops/ticket-to-pr-CAP-101 at 5f200fe on local main 3b1fe93. Diff: eslint.config.js +17 -7 and test/lint/core-type-wrapped-keys.test.ts +255. Config: lean, asvs L1, block_on high, compliance_regime empty. NFR reviewed: NFR-01. Inputs: the ticket; the ADR-0002 gf-arch66, gf-arch60 Q2, gf-arch62, gf-arch63 and gf-arch11 lines; Architect 0a4fb45b; CAP-100 Security/NFR 70b4d4ed; TL b43712f1, engineer 9d5e03ea, QE be8d2518; the CAP-077, CAP-096 and CAP-098 Security/NFR risk lists.

Probes ran in a detached scratch worktree of 5f200fe with this checkout's node_modules: Node v26.12.1, ESLint 10.16.0, typescript-eslint 8.74.0. Every command was bounded (timeout 300, --max-old-space-size=4096). The worktree is removed. Nothing was written to the repository except this note. I made no board or ticket edit.

## Result: PASS_WITH_RISKS. CAP-101 has no required fix. It may move In Security/NFR -> Ready for UAT.
- The selector and message are verbatim from ADR-0002 gf-arch66, in the last coreSyntax entry, right after gf-arch63 entry 2. `toLocaleTimeString` follows `toLocaleDateString` in the locale array, and the message is unchanged. No other config line is edited. `git diff main...5f200fe -- src` is empty.
- My run of the branch test file gives 904 of 904.
- Type-aware `npx eslint src eslint.config.js` with the 5f200fe config exits 0 with 0 messages on five trees:
  - 5f200fe (35 files, 31 in src/core);
  - CAP-094 8333e22, CAP-097 56bcada (its current head) and CAP-099 171d76b (35 files and 31 each);
  - CAP-010 dddab88 (34 files, 30).
- It closes CAP-100 QE G1, QE G2 and Security/NFR G2b for every member-key form the ADR ratified, at any wrapper depth.
- Checklist L1: the web, auth, session, data and API items do not apply to a lint-config change. There is no new data exposure, because there is no src change. A violation fails `npm run lint` in CI with a tagged message, which is the right signal for a build-time control.
- Not re-run by me: the full gate (QE: 6142 of 6142 tests, 0 skipped; lint, typecheck and build exit 0).
- Not checked: the Node 24.11.0 floor and macOS (`UNKNOWN - verify`).
- No Compliance Officer hand-off: the change handles no personal, financial, health or payment data.

## The QE gaps rated
- **G1 LOW (confirmed).** A type-wrapped computed key in a destructuring pattern. Reproduced: 13 forms give 0 policy messages in all 7 core places on the 5f200fe config. This is not an engineer defect, because the ratified selector matches MemberExpression only.
- **G2 LOW (confirmed).** `toLocaleLowerCase` is locale-dependent.
  - Measured: `"İ".toLocaleLowerCase()` has length 1 under tr_TR and length 2 under en_US and de_DE.
  - I did not reproduce QE's `"Ì"` result. It gave U+00EC under en_US, de_DE and tr_TR alike.
  - `"i".toLocaleUpperCase()` gives `I` even under tr_TR on v26.12.1. Its stability is still not shown: ECMA-402 permits variance, and the floor is `UNKNOWN - verify`.
  - The ADR-0002 gf-arch66 Alternatives line ("does not vary") is wrong for `toLocaleLowerCase`. The Architect corrects it.
- **G3 LOW, widened.** Host time zone through local-time Date methods; see R3 below. `toString` and coercion stay INFO; see R4.
- **G4 and G5 INFO.** Double reports, and `:has` reaching into the object. Both fail closed, with 0 uses. No action.

## Consolidated open lint residuals of ADR-0002 (NFR-01), as of 5f200fe
I measured one candidate config: the 5f200fe config plus the R1, R2 and R3 changes below, with placeholder messages. Results:
- lintText (disableTypeChecked) in the 7 core places and in src/cli. Every refused form gives exactly 1 policy message in each core place and 0 in src/cli. Every control gives 0 in all 8 places.
- Type-aware `npx eslint src eslint.config.js` exits 0 with 0 messages on the same five trees: 5f200fe, 8333e22, 56bcada, 171d76b and dddab88.
- `vitest run test/lint test/build` gives 3298 passed and 7 failed. The only failures are the CAP-101 C5 control `"i".toLocaleUpperCase()` in the 7 core places. That is expected under R2, and the follow-up moves the text to its refused cases.
- A `git grep` of src on all 117 local branches finds 0 hits for the R1 pattern, the R2 and R3 names, or a multi-argument `new Date(`. src/core uses no Date at all on any head today.

### Fix in ONE final ticket (Architect line first, then BA/PM)
- **R1. CAP-101 QE G1: a type-wrapped key in a destructuring pattern. LOW.**
  - Candidate: `ObjectPattern > Property[computed=true][key.type=/^(TSAsExpression|TSSatisfiesExpression|TSTypeAssertion|TSNonNullExpression)$/]` in coreSyntax.
  - Refused, 13 of 13:
    - the QE forms: `const { ["now" as const]: now } = Date`, `["random" satisfies "random"]` on Math, `[<const>"now"]`, `` [`now`!] ``, `["wait" as const]` on Atomics, the parameter default and assignment forms, and the localeCompare, toLocaleString and toLocaleTimeString forms;
    - the nested `[("now" as const) satisfies "now"]`;
    - two intended refusals, consistent with gf-arch66 `Math[k as "max"]`: a wrapped binding key `for (const { [k as "a"]: v } of rows)`, and a wrapped literal key on plain data, `const { ["a" as const]: a } = o`. A wrapper there adds nothing, and `{ a }` or `{ [k]: v }` stays clean.
  - Clean: `{ a } = o`, `{ [k]: v } = o`, `{ ["a"]: a } = o`, `({ a }: T) =>`, `[x] = [1 as number]`, and the gf-arch66 controls.
  - Why it is worth fixing: it closes the last syntactic position that reads a key by its literal value (member key and pattern key). After it, only reflection and value passing remain, and both are A1 by definition.
- **R2. CAP-101 QE G2 (the gf-arch66 open item): `toLocaleLowerCase` and `toLocaleUpperCase`. LOW.**
  - Candidate: add both names to the coreProperties locale array, and to the gf-arch66 regular expression (both occurrences).
  - Refused, 7 of 7:
    - plain, optional chaining and string-key calls;
    - the wrapped key (gf-arch66 message);
    - destructuring;
    - `toLocaleLowerCase("tr")` (intended: use `toLowerCase`, which is locale-free).
  - Clean: `"A".toLowerCase()` and `"a".toUpperCase()`.
  - Why: these are direct, idiomatic calls, the accidental-use class that gf-arch11 says the tripwire exists for. They are more likely to be written than any wrapped form.
  - Consequence: the CAP-101 C5 control flips to a refused case. That is one existing-test change, and the ticket must allow it.
- **R3. CAP-101 QE G3, widened: the host time zone through local-time Date methods. LOW.** It is the likeliest accidental NFR-01 break left. ADR-0002 Context names time zone as a hidden source and the NFR-01 target names it, but no rule covers it.
  - Measured under Node:
    - `new Date("2026-01-15").getDate()` gives 15 under UTC and 14 under America/St_Johns;
    - `new Date(2026, 0, 15).toISOString()` gives three different instants under UTC, St_Johns and Kiritimati;
    - `toDateString` follows the time zone, and `toTimeString` follows both the time zone and the locale (Coordinated Universal Time / Koordinierte Weltzeit / Eş Güdümlü Evrensel Zaman).
  - Candidate, part 1: a coreProperties name array (any object). The names: getFullYear, getYear, getMonth, getDate, getDay, getHours, getMinutes, getSeconds, getTimezoneOffset, setFullYear, setYear, setMonth, setDate, setHours, setMinutes, setSeconds, toDateString and toTimeString. Suggested message: "Host time zone; use the getUTC/setUTC methods or toISOString". getMilliseconds and setMilliseconds are left out, because no offset has a millisecond part.
  - Candidate, part 2: a coreSyntax entry, `NewExpression[callee.type='Identifier'][callee.name='Date']:matches([arguments.length>1], [arguments.0.type='SpreadElement'])`.
  - Refused, 13 of 13: the getters and setters, `d["getMonth"]()`, `const { getDay } = d`, `new Date(2020, 0, 1)` and `new Date(...p)`.
  - Clean: getUTC* and setUTCHours, toISOString, `Date.UTC`, `new Date(0)`, `new Date(Date.UTC(…))`, `new Date("2020-01-01")`, getTime, valueOf and getMilliseconds.
  - Cost: the name ban also hits a user method with one of these names. There are 0 in src/core; rename it.

### Accept as A1-class risk, with review greps (no further tickets)
- **A1-a. Value passing.** Aliases (`const D = Date; D.now()`), `(c ? process : process).pid`, `export { process as p }`, binding keys (`const k = "now" as const; Date[k]()`), and wrapped binding locale keys (`s[k as "localeCompare"]`). These are existing A1.
- **A1-b. Keys built by an expression** (CAP-100 QE G3): a template with a substitution, a ternary, or `("ran" + "dom") as …` on another object. Existing A1. Measured: 0 messages on both configs.
- **A1-c. Reflection.** `Reflect.get` and `Reflect.apply`, `Function.prototype.call.call`, the `.constructor` route (gf-arch63, grep stays), and `Object.getOwnPropertyDescriptor(Date, "now")?.value()`. The last one is new to the list: it gives 0 policy messages on both configs, and its reach equals `Reflect.get`. The Architect adds it to the A1 text.
  - Review grep: `Reflect\.|getOwnPropertyDescriptor|\.constructor\b|\.call\.call`.
- **R4 INFO. Date-to-string coercion and local-time parsing.** `d.toString()`, `String(d)`, `` `${d}` `` and `new Date("2020-01-01T00:00")` (a date-time string with no offset is parsed as local time). All give 0 messages on both configs. No name ban is possible, because `toString` is universal.
  - Review grep on src/core diffs: `new Date\(|String\(|toString\(\)` near a Date.
- **R5 INFO** (QE G4, double reports) and **R6 INFO** (QE G5, `:has` into the object): fail closed, 0 uses. Accepted.
- **Unchanged, NFR-08, not NFR-01:** `node:child_process` in tier (a), and X2 (an uncommitted local file). These are existing accepted risks.

## Recommendation on further rounds: one final batched ticket (R1 + R2 + R3), then stop
- **R2 and R3 are not syntax variants.** They are plain API names that an agent writes by accident in date or case-folding code. Lint exists to catch that class (gf-arch11), so they are worth closing.
- **R1 is one measured line.** With it, every syntactic key position is covered.
- **Stopping rule for later findings, for the Architect to record:**
  - a newly found evasion shape (wrapped, reflective, expression-built or aliased) is recorded as accepted A1-class risk with its review grep, and gets no ticket;
  - only a new direct name or API that reads the clock, randomness, locale or time zone earns a lint change, and such changes are batched.
  - Reason: gf-arch11 already defines rule 2 as "a tripwire against accidental use, not a containment boundary against code written to evade it". The threat is the owner's own agents writing src/core, so evasion shapes are not the risk; accidental idioms are. Each one-shape round costs a full dev, QE and Security cycle for 0 uses.
- **Backstop (observation, LOW, owner: Tech Lead as NFR-01 owner).** Rule 6's runtime matrix is what catches every accepted A1 shape. Two gaps:
  - Its locale pair cannot see two measured variances. `test/helpers/determinism.ts` uses `LOCALES = ["en_US.UTF-8", "de_DE.UTF-8"]`. `localeCompare("ä", "z")` is -1 under both of those and 1 only under sv_SE (Architect). `"İ".toLocaleLowerCase()` differs only under tr_TR.
  - No core output runs through the matrix yet: on all 82 branches that carry the helper, it is used only by its own test.
  - Recommendation: when the first golden or determinism run lands, add sv_SE and tr_TR to the locales. Node reads LANG even when the OS lacks the locale (measured). This is the control that makes accepting A1 safe.

## Risks for the owner
- **CAP-101: none open.** It meets its ticket.
- **R1, R2 and R3: LOW.** Accepted until the final ticket lands. Owner: the desk owner, under the LOW/INFO delegation the Orchestrator applies (as for CAP-073, 077, 096, 098 and 100). Next step: the Architect writes one ADR-0002 line covering R1 to R3, the A1-c addition, the corrected `toLocaleLowerCase` text and the stopping rule; then BA/PM cuts one ticket at P2.
  - Deadline: before EPIC-001 closes, or at the first such form in src/core.
  - Interim review greps:
    - the QE pattern-key grep `` [{,]\s*\[\s*(<[A-Za-z]+>\s*)?\(*\s*["'`][^]"'`]*["'`]\s*\)*\s*(as|satisfies|!) ``;
    - `toLocale(Lower|Upper)Case`;
    - `\.(get|set)(FullYear|Year|Month|Date|Day|Hours|Minutes|Seconds)\(|getTimezoneOffset|to(Date|Time)String|new Date\([^)]*,`.
- **A1-a, A1-b and A1-c, R4, R5 and R6: accepted.** Owner: the reviewers of each src/core diff, with the greps above, and the Architect for the A1 text.
- **Rule 6 locale gap: LOW.** Owner: the Tech Lead.
- Not checked: the Node 24.11.0 floor and macOS (`UNKNOWN - verify`, CI matrix).
