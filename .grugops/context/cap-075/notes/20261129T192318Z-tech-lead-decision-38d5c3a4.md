---
id: 20261129T192318Z-tech-lead-decision-38d5c3a4
kind: decision
by: tech-lead
at: 2026-11-29T19:23:18.335Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - ADR-0001
supersedes: 
seal: sha256:e3e4741f48dfdf32001045d02a28de71b00fede06ab549ef3fed5c9831488e70
---

# CAP-075 Tech Lead plan (cap-075-tl)

Planned on top of: ADR-0001 rows "YAML" and "YAML aliases (gf-arch42)" (lines marked "(gf-arch42, owner-approved 2026-11-29)" and "(gf-arch43, correction)"), Architect note 20261129T191031Z-architect-design-decision-5a17f749 (context gf-arch43), Orchestrator routing 02868b88. Base: local main a5ee32c, read with `git show main:`. The approach is fully designed (F2 = 0); this plan makes no structural decision.

## Rubric (dev plan below; CAP-075-first variant)
- F1 files touched = 1. Five files: `src/core/model/yaml.ts`, `test/core/model/yaml.test.ts`, and three new test files (model, book, positions).
- F2 spec completeness = 0. ADR-0001 fixes the pass position, reason text, line rule and caller codes; the ticket gives exact G/W/T for criteria 1-6.
- F3 risk surface = 2. Tags: security (untrusted hand-made book files, NFR-14, resource use NFR-15), test integrity (one merged assertion tightened, three pinned tests unedited), public interface (the parse contract of every book file).
- F4 novelty = 0. Same shape as the CAP-072 surrogate pass (yaml.ts:114-130 at a5ee32c), and CAP-072's caller tests (`test/core/book/ledger-surrogate-qe.test.ts:124`).
- F5 test burden = 1. New unit tests in one layer (vitest, core); fixtures written at test time, no fixture files.
- F6 blast radius = 2. `parseBook` is a shared contract across modules: 3 callers on main (`src/core/book/config.ts:218`, `src/core/book/versions.ts:120`, `src/core/positions/version.ts:189`); CAP-010 adds `src/core/instruments/master.ts:92` and the two policy readers. Signature unchanged.
- Sum = 6. Level: mid (rule 5; rule 7 F3 = 2 also requires at least mid). Adapter: `grugops-software-engineer-mid`.
- CAP-010-first variant: F1 = 2 (9 files: + `src/core/policy/check.ts`, `src/core/policy/schema.ts`, `test/core/policy/schema.test.ts`, CAP-010's `test/core/model/yaml-alias.test.ts`), others unchanged, sum 7, still mid. No re-score is needed for either order.

## Ruling: the "too many aliases" catch (yaml.ts 131-136) is removed
`toJS` cannot throw without an Alias node once aliases are refused before it. Checked in yaml 2.9.1 (the lockfile version, `node_modules/yaml/dist`):
- The only `ReferenceError` sources on the value-building path are in `nodes/Alias.js` (`Unresolved alias`, `Excessive alias count`, `Alias resolution is disabled`). All need an Alias node. Today an unresolved alias (`a: *nope`) also lands in this catch, mislabelled "too many YAML aliases"; after the fix it gets the alias reason at line 1 (prototype-checked).
- Other throws in `nodes/` (`Collection.js`, `YAMLMap.js` set/add, `YAMLSeq.js`) belong to mutation APIs, not `toJSON`. Merge (`schema/yaml-1.1/merge.js`) is off (`merge: false`, `<<` refused earlier). 1.1 tags (binary, set, omap, timestamp, pairs) are not in the core schema and every explicit tag is refused earlier. `addPairToJSMap` stringifies a collection key with `simpleKeys` false, so the `stringifyPair.js` throws are unreachable.
- Stack depth: `compose/compose-node.js:32-42` catches a stack overflow while composing and reports `RESOURCE_EXHAUSTION`, which `parseBook` already returns as "the file is not valid YAML". Measured on Node 26.12.1: at the deepest composable depth of flow sequences, flow maps, block maps and mixed nesting, cold and warm JIT, `visit` and `toJS` both succeeded every time.
- So the catch is unreachable (coding rule 8). The engineer removes it and adds no generic catch-all in its place (dropped option). Residual: a stack overflow inside `toJS` in an engine state not measured would propagate as an exception, like an overflow in `visit` does today. The old catch would have mislabelled it as an alias error anyway.

## CAP-010 overlap (checked)
`git log a5ee32c..grugops/ticket-to-pr-CAP-010 -- src/core/model/yaml.ts` gives 1546343 (CAP-010 T1-T3, T5, T7). Its diff builds exactly the seam ADR-0001 says is not built: an exported `parseBookNoAliases`, a private `parse(text, refuseAliases)` mode, and `parseBook` still resolving aliases. It also runs the alias check inside the surrogate pass (first offending node in document order). That breaks the "(gf-arch43, correction)" order: tag/merge, then surrogate, then the first alias. Its test `test/core/model/yaml-alias.test.ts` pins both: "parseBook still resolves aliases" (`parseBook("a: &v [1]\nc: *v\n")` ok), and `parseBookNoAliases('a: &v 1\nb: *v\nc: "\\uD800"\n')` gives the alias at line 2, where ADR-0001 gives the surrogate at line 3. Callers: `src/core/policy/check.ts:178`, `src/core/policy/schema.ts:380`, `test/core/policy/schema.test.ts:385`. `src/core/instruments/master.ts:92` calls plain `parseBook`, so on the CAP-010 branch an `instruments.yaml` alias is still expanded until it carries CAP-075.

**Order recommendation: CAP-075 merges first.** It is XS, Ready and independent. It closes the alias route for config, state, positions and (by inheritance) instruments. With it on main, CAP-010 drops the seam instead of CAP-075 rewriting CAP-010's merged tests. That rewrite would edit merged assertions under `checkpoints.test_integrity: block`. Route a course correction to the CAP-010 engineer now (Orchestrator), whatever the order: drop `parseBookNoAliases` and the `refuseAliases` mode, and fix the order case to the ADR. Those tests are unmerged, so editing them is CAP-010's own work, not a test-integrity edit.

- **Case A, CAP-075 first (planned below):** CAP-010 rebases on main. In `yaml.ts` it takes main's version wholesale. Its policy readers call `parseBook`. It deletes `test/core/model/yaml-alias.test.ts` (criterion 1 here covers it) or keeps only cases that assert plain `parseBook` per the ADR order. Its criterion 25 passes through the global check.
- **Case B, CAP-010 first with the seam:** CAP-075 (still mid) additionally:
  - removes `parseBookNoAliases` and `parse(text, refuseAliases)`;
  - moves the alias check out of the surrogate visit into its own unconditional pass after it;
  - switches `check.ts`, `schema.ts` and `schema.test.ts` to `parseBook`;
  - in CAP-010's `yaml-alias.test.ts`, replaces `parseBookNoAliases` with `parseBook`, inverts "parseBook still resolves aliases" to the alias refusal, and changes the order case to `{reason: surrogate, line: 3}`.
  These edit merged assertions to match an owner-approved ADR. They are tightenings or corrections, never loosenings. The PR declares each one, and they need the human test-integrity ack (`checkpoints.test_integrity: block`) before merge. Criteria 2-6 are unchanged; criterion 1 holds against the unconditional path.
- Either way, no alias-resolving mode, option or second export survives. Whichever merges second resolves the `yaml.ts` text conflict.

## Scope reach
- Callers: the three on main keep their failure code and message unchanged (no edit). `docs/commands.md`: no change, no new code. Exports: unchanged (`parseBook`, `ParseBookResult`, `stringifyBook`). Config, fixtures, dependencies: none.
- Dropped options (nobody asked): an alias-resolving mode, option or second export; a `ParseBookResult` variant or code for aliases; anchor-name echo; a generic catch-all replacing the removed catch; an alias count or size limit; handling for `instruments.yaml` or the policy version (CAP-010).
- Never-cut floor: the check runs before `toJS` (nothing expanded); the reason is fixed text, with no anchor name or file text; each caller's refusal leaves the book byte-unchanged (writer step 1, `storeScopedVersion` writes nothing); the CAP-072 and tag/merge ordering stays intact.

## Dev tasks (Case A, branch `grugops/ticket-to-pr-CAP-075` from local main a5ee32c)
Red first: commit T2-T4 as failing tests (criteria 1 alias cases, 2, 3, 4), then T1.

**T1, `src/core/model/yaml.ts`.**
- Add a third `visit` pass after the surrogate block (after line 130). Its `Alias` visitor records the first alias and breaks.
- Return `{ok: false, reason: "YAML aliases (*name) are not allowed", line}`, with the line from `lineCounter.linePos(node.range[0])`. Keep the same `offset === undefined` shape as the two passes above it.
- Replace the try/catch with `return { ok: true, value: doc.toJS() };`.
- Extend the doc comment by one sentence: aliases are refused after the surrogate pass (ADR-0001 gf-arch42/gf-arch43).
- No other edit.

**T2, criteria 1 and 5c: new `test/core/model/yaml-alias-refusal.test.ts`, plus the tightening of `test/core/model/yaml.test.ts:79`.** Use a distinct name from CAP-010's `yaml-alias.test.ts`, to avoid an add/add conflict.
- G `a: &x 1\nb: *x\n`, W `parseBook`, T `toEqual({ok: false, reason: R, line: 2})`, where R = "YAML aliases (*name) are not allowed".
- G `a: &x 1\nb: 2\nc: [1, *x]\n`, T line 3.
- G `a: &x 1\nb: *x\nc: *x\n`, T line 2.
- G `a: &k x\n? *k\n: 1\n` (or `*k : 1`; the space before the colon is needed), T line 2.
- G `a: &x 1\nb: 2\n`, T `{ok: true, value: {a: 1, b: 2}}`.
- G `"a": &x "\uD800"\n"b": *x\n` as escape source text, T the surrogate reason at line 1.
- G `x: !!str &a v\ny: *a\n`, T the tag reason at line 1.
- G `b: &a {k: 1}\nc:\n  <<: *a\n`, T the merge reason at line 3.
- G `a: &secretname 1\nb: *secretname\n`, T the reason does not contain `secretname`.
- 5c: G `stringifyBook({first: s, second: s})` with one shared object, W `parseBook`, T `{ok: true, value: {first: {k: "v"}, second: {k: "v"}}}`.
- Optional, recommended: G `a: &v 1\nb: *v\nc: "\uD800"\n`, T the surrogate reason at line 3. This pins the gf-arch43 order.
- `yaml.test.ts:79`: change only the assertion on line 84 from `toMatchObject({ok: false})` to `toEqual({ok: false, reason: R, line: 2})`. The test name may stay.

**T3, criteria 2, 3, 5a and 6: new `test/core/book/alias-refusal.test.ts`.** `init` a book in a temp dir; follow the `ledger-surrogate-qe.test.ts:124` pattern.
- C2: G `config.yaml` rewritten with its valid keys plus an anchor `&ZZMARK` on one value and `*ZZMARK` on line L. W `loadConfig`. T exactly 1 error `{code: CONFIG_INVALID, file: ".capdesk/config.yaml", line: L, message: "the config file is not valid YAML: YAML aliases (*name) are not allowed"}`, with no `field`.
- C2 write stop: the same book, W a writer call that reaches the step 1 config check (`src/core/book/writer.ts:300`). T the same error, and a byte snapshot of the book is unchanged after the call. The writer takes and releases its lock before step 1; reuse the existing writer tests' snapshot helper.
- C3: G `.capdesk/state.yaml` = `policy: &ZZMARK null\npositions: *ZZMARK\n`. W `readHeads`. T `ok: false` with exactly 1 error `{code: FILE_MODIFIED, file: ".capdesk/state.yaml", message: "the heads file is not valid YAML"}`, no `field` and no `line`. Red at a5ee32c (both heads null).
- 5a: every YAML file `init` writes gives `parseBook(...).ok === true`.
- C6: `JSON.stringify(result)` does not contain `ZZMARK`, in C2 and C3.

**T4, criteria 4, 5b and 6: new `test/core/positions/alias-refusal.test.ts`.**
- C4: G a version from `serializeVersion` output with two rows sharing currency `"USD"`, rewritten as `&ZZMARK "USD"` and `*ZZMARK`. Name it `positions/0001-<id16>.yaml` from its own SHA-256, and set the positions head in `state.yaml` to its full id.
  - W `readVersion` then `parseVersion`. T exactly 1 `FILE_MODIFIED` naming `positions/0001-<id16>.yaml`, message "the stored version is not a valid position version", no `field` and no `line`.
  - W `storeScopedVersion` on that head. T the same one error, and the book bytes are unchanged.
  - Red at a5ee32c.
- 5b: a version written by `storeScopedVersion` reads back through `readVersion` and `parseVersion` with ok.
- C6: no `ZZMARK` in `JSON.stringify(result)`.

**T5, gate.**
- `npm run lint` (in a checkout with `.claude/worktrees/`: `npx eslint . --ignore-pattern '.claude/'`), `npm run typecheck`, `npm run build`, `npm test`, `node scripts/check-licences.mjs`.
- Skip count: `npx vitest run --reporter=json --outputFile=<f>`, N = numPendingTests + numTodoTests. Then `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`, with N the same as before.

## Test integrity
- Not edited and green: `test/core/model/yaml-surrogate.test.ts:64`, `test/core/model/yaml-surrogate-qe.test.ts:36`, `test/core/model/yaml.test.ts:73`.
- `yaml.test.ts:79` is only tightened (line 84's matcher).
- No skip or todo; no assertion loosened or removed. Fixtures are synthetic and written at test time.
- Re-survey on a5ee32c: no test parses an alias in a book file expecting ok (anchors only in the three pinned lines and the :79 bomb). No test, doc or src other than yaml.ts:135 holds "the file uses too many YAML aliases".
- QE checks that the diff touches no other existing test.

## Security/NFR review (required before UAT)
- NFR-14: 0 aliases expanded (C1-C4); 0 bytes of file text or anchor name in any reason or message (C1, C6).
- NFR-10: 1 refusal with the caller's existing code; book unchanged (C2, C4).
- NFR-15: no parse builds a value from an alias.
- The reviewer confirms three things: the alias pass sits before `toJS` with no path around it; no export or option resolves aliases; the removed catch leaves no reachable throw (this note's ruling).

## Observations for the Orchestrator (out of scope, no action here)
- The CAP-010 course correction above (seam plus order), whatever the merge order.
- Pre-existing: a hand-made book file with a collection-valued map key (`[a]: 1`) makes yaml's `stringifyKey` call `process.emitWarning`, printing a warning on stderr. Not touched by CAP-075; flag for a later hardening if wanted.

## Tech Lead plan
- Level: mid. Adapter: `grugops-software-engineer-mid`. Sum 6 (F1 1, F2 0, F3 2, F4 0, F5 1, F6 2); rules 5 and 7. Plan note: this note (cap-075, tech-lead decision).
- Scope: one unconditional alias pass in `parseBook` after the surrogate pass. Remove the unreachable "too many aliases" catch (ruled: `toJS` cannot throw without an alias). Tighten `yaml.test.ts:79`. Three new test files (model, book, positions) for criteria 1-6. Red first.
- Order: CAP-075 merges before CAP-010. CAP-010 currently builds the forbidden seam (`parseBookNoAliases`) and the wrong pass order (1546343). The Orchestrator routes that correction to CAP-010. If CAP-010 lands first anyway, CAP-075 removes the seam, makes the check its own unconditional pass, switches the two policy callers, and corrects CAP-010's alias tests with a human test-integrity ack (sum 7, still mid).
- Dropped: any alias-resolving mode, option or export; a new code or result variant; a catch-all in place of the removed catch; alias limits; instruments and policy readers (CAP-010).
- Floor: the check runs before `toJS`; fixed reason with no file text; book unchanged on refusal; CAP-072 and tag/merge order kept; the three pinned tests unedited; the full gate plus an unchanged skip count; Security/NFR review before UAT.
