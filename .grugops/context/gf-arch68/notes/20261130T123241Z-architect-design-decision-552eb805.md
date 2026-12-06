---
id: 20261130T123241Z-architect-design-decision-552eb805
kind: decision
by: architect-design
at: 2026-11-30T12:32:41.189Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-101
  - NFR-01
supersedes: 
seal: sha256:93d7bdb17ef502973393560ff9e217fad61b675ddd9732d3997cf0036ba65d9c
---

ADR-0002 amendment gf-arch68 (Architect/Design): the final batched ruling on the lint residuals. Inputs: CAP-101 Security/NFR note 20261130T122044Z-security-nfr-decision-e4cb0fe1 (R1 to R6, A1-a to A1-c, stopping-rule recommendation) and QE note 20261130T121259Z-qe-e2e-decision-be8d2518 (G1 to G5). The only file edited is memory-bank/50-decisions/ADR-0002-determinism-enforcement.md. Every edited line is marked "(gf-arch68)". I made no board, ticket or git-state change.

## Ruling: within the rules (not a Fundamental: change)
- It adds three checks and two names to the locale ban list, and it relaxes nothing.
- It refuses no `src` blob on any of the 117 local branches (measured below).
- One existing test changes as a planned change, as with the gf-arch46 fixture: the CAP-101 control `"i".toLocaleUpperCase()` becomes a refused case. The owner signs it off by name once CAP-101 is merged.

## The three changes (selectors and messages verbatim in ADR-0002 rule 2, bullet "(gf-arch68) The final batch")
- **R1.** One coreSyntax entry, after the gf-arch66 entry: `ObjectPattern > Property[computed=true][key.type=/^(TSAsExpression|TSSatisfiesExpression|TSTypeAssertion|TSNonNullExpression)$/]`. Message: "No type-wrapped key in a destructuring pattern in src/core; it hides the clock, randomness, timer and locale bans (ADR-0002 rule 1, gf-arch68, NFR-01)."
- **R2.** `toLocaleLowerCase` and `toLocaleUpperCase` go into the coreProperties locale array after `toLocaleTimeString`, with the existing message. They also go into both alternations of the gf-arch66 regex, whose message is unchanged. The gf-arch66 text that said "does not vary" is corrected in both places (rule 2 and Alternatives, struck through). Measured again: `"İ".toLocaleLowerCase()` has length 1 under tr_TR and length 2 under en_US, de_DE and sv_SE (Node v26.12.1).
- **R3, part 1.** A name array, the last coreProperties entry, matching any object: getFullYear, getYear, getMonth, getDate, getDay, getHours, getMinutes, getSeconds, getTimezoneOffset, setFullYear, setYear, setMonth, setDate, setHours, setMinutes, setSeconds, toDateString, toTimeString. Message: "Host time zone; use the getUTC or setUTC methods, Date.UTC or toISOString (ADR-0002 rule 1, gf-arch68, NFR-01)."
- **R3, part 2.** The last coreSyntax entry: `NewExpression[callee.type='Identifier'][callee.name='Date']:matches([arguments.length>1], [arguments.0.type='SpreadElement'])`. Message: "new Date with date parts reads the host time zone; use new Date(Date.UTC(...)) (ADR-0002 rule 1, gf-arch68, NFR-01)."

## Finding: src/core has no legitimate need for these methods
- src/core has no Date code on any of the 117 local branches. The only two hits are the "Date" brand-row string in model/canonical.ts and a comment in model/date.ts. `isIsoDate` uses integer arithmetic, and ADR-0017 counts civil days from ISO dates.
- The local-time getters appear only in src/cli/main.ts. That is the --as-of local default, which rule 1 intends, and it sits outside every tier.
- Every later date need is calendar-date arithmetic on YYYY-MM-DD:
  - end-of-day prices only;
  - ages in days (stale_price/positions/dossier/valuation_days);
  - the daily move between dated closes;
  - drawdown from the highest stored close;
  - monthly, quarterly and annual period ends;
  - outcome reviews coming due.
- Integer arithmetic or Date.UTC with getUTC* covers all of these, and those stay allowed. None needs a time of day or a time zone. A future zoned need is a rule 1 amendment.

## Stopping rule (ADR-0002 Consequences, after the gf-arch11 tripwire bullet)
- A newly found evasion shape gets no ticket and no lint change. That means a wrapped, reflective, expression-built or aliased route to a name rule 2 already bans, in any position. It is accepted as A1-class risk: Security/NFR records it with a review grep, and the next amendment adds it to the A1 list.
- Only a new direct method, property, global, module or constructor form that reads the clock, randomness, the locale or the time zone gets a lint change. Those changes are batched, at most one ticket per Security/NFR round.
- Reason: gf-arch11 says the lint rules are a tripwire against accidental use, not a containment boundary. The rule 6 runtime matrix is the control for what lint accepts.
- Scope: NFR-01 only. NFR-08 routes (network, module loading) stay case by case.

## A1, the full list with review greps (ADR-0002 Consequences, "Accepted risk A1, the full list")
- **A1-a, value passing.** Greps: bare built-in in a value position, computed member of a built-in, quoted banned member name. All three give 0 hits on src/core at 3b1fe93 and dddab88.
- **A1-b, expression-built keys.** Grep: template substitution, ternary or concatenation inside []. 1 hit, an array literal in book/init.ts.
- **A1-c, reflection.** Now includes `Object.getOwnPropertyDescriptor(Date, "now")?.value()`, which gives 0 policy messages on both configs. Grep: `Reflect\.|getOwnPropertyDescriptor|Function\.prototype|\.constructor\b|\.call\.call`. 7 hits, all in canonical.ts.
- **R4, Date stringification and local-time parsing.** Grep: `\bDate\b`. 2 non-code hits.
- **Wrapped time-zone key** `d["getHours" as const]()`: 0 messages, accepted under the stopping rule. Adding the R3 names to the gf-arch66 regex would make its locale message wrong.
- **R5 and R6:** INFO.
- **New double report, R5 class:** R1 on a wrapped destructuring key of `process` gives 2 messages, with gf-arch46 in tier (a) or gf-arch14 in tiers (b)/(c). It fails closed, has 0 uses and is pinned by no test.

## Rule 6 line (ADR-0002 rule 6)
- When the first golden-file run lands, `LOCALES` in test/helpers/determinism.ts gains sv_SE.UTF-8 and tr_TR.UTF-8. Owner: the Tech Lead.
- Correction to the Security/NFR note: on main 3b1fe93, `assertDeterministic` has 15 call lines in five CLI test files besides its own test, so core output already runs through the matrix.
- Cost: 12 to 24 runs per call.
- test/determinism/helper.test.ts pins 12 runs, so it changes as a planned change in that ticket.

## Measured (Node v26.12.1, ESLint 10.16.0, typescript-eslint 8.74.0)
- **Setup.** A detached scratch worktree of CAP-101 5f200fe, on main 3b1fe93, outside the repo with this checkout's node_modules. The candidate is the 5f200fe config plus exactly R1 to R3: Prettier-clean, +41 -1 lines. The worktree is removed. Nothing was written to the repo except the ADR.
- **Type-aware lint.** `npx eslint src eslint.config.js` exits 0 with 0 messages on five trees:
  - 5f200fe (35 files, 31 in src/core);
  - CAP-094 8333e22, CAP-097 56bcada and CAP-099 171d76b (35 and 31 each);
  - CAP-010 dddab88 (34 and 30).
- **Harness over every distinct src blob.** 119 blobs (96 in src/core) on the 117 local branches, against the 5f200fe config: 0 changed policy counts, 0 new reports, 0 fatal.
- **Refused forms.** 52 forms give exactly one policy message in each of the 7 core places and 0 in src/cli:
  - R1: 15;
  - R2: 8 plain and 3 wrapped (gf-arch66);
  - R3: 22 property and 4 new-Date.
- **Red first.** On the 5f200fe config, all 52 give 0 messages in all 8 places.
- **Controls.** 27 controls give 0 messages in all 8 places on both configs.
- **Existing tests.** `vitest run test/lint test/build` with the candidate: 3305 tests, 3298 pass and 7 fail. The 7 are exactly the CAP-101 C5 control `"i".toLocaleUpperCase()` in the 7 core places.

## Ticket shape (for BA/PM; ADR-0002 Consequences, gf-arch68 ticket bullet)
- One P2 ticket. It branches from local main after CAP-101 merges.
- It touches eslint.config.js only, with the changes above. It adds a new test/lint file with the 52 refused cases (exact single-message lists, red first, plus src/cli negatives) and the 27 controls in 8 places. A1-class forms are not pinned.
- Exactly one existing-test change: in test/lint/core-type-wrapped-keys.test.ts, `'export const s = "i".toLocaleUpperCase();'` leaves `controls`, which drops its 8 C5 cases. The new file refuses it with "'toLocaleUpperCase' is restricted from being used. Locale-dependent; use byCodeUnit or explicit formatting (ADR-0002)." and keeps it as a src/cli negative. The owner signs this off by name.
- No src change.
- Deadline: before EPIC-001 closes, or before the first such form in src/core.
- Interim greps: the Security/NFR three.
- It closes CAP-101 QE G1, G2 and the toTimeString part of G3, and Security/NFR R1 to R3.

## Not checked
- The Node 24.11.0 floor and macOS (`UNKNOWN - verify`; the CI matrix covers them).
- The ESLint text of the new test file: BA/PM words it.
