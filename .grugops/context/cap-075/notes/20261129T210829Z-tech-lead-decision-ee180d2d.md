---
id: 20261129T210829Z-tech-lead-decision-ee180d2d
kind: decision
by: tech-lead
at: 2026-11-29T21:08:29.775Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - ADR-0001
supersedes: 
seal: sha256:399870d342354e36706d8ead398c79e6521f7192ea95c1c227ab11b4f34eedee
---

# CAP-075 Tech Lead plan amendment (cap-075-tl3): one RangeError guard around the whole parse, and a key-anchor pass

This amends plans 38d5c3a4 and 8fa18a1b after QE note fbd8d28a (gaps 5 and 6, both HIGH). Branch `grugops/ticket-to-pr-CAP-075` at 54d18ea. yaml 2.9.1, Node 26.12.1, Linux. This amendment makes no structural decision. Gap 6 is within the existing rules. Gap 5 needs one Architect correction line (§3) but no owner decision.

## 1. Design
There are two changes, both in `src/core/model/yaml.ts`. A prototype exists in the scratchpad: `tl3-proto-yaml.ts`, with its diff in `tl3-proto-yaml.diff`. The added code is about 35 lines.

**(a) Gap 6: one RangeError guard around all of `parseBook`.**
- Move the body of `parseBook` into a module-private function, `parseBookPasses`. `parseBook` then becomes:
  `try { return parseBookPasses(text); } catch (err) { if (!(err instanceof RangeError)) throw err; return { ok: false, reason: "the file is not valid YAML" }; }`
- The existing try/catch around `doc.toJS()` goes, because the outer guard replaces it. The last line of `parseBookPasses` is `return { ok: true, value: doc.toJS() };`.
- This puts yaml's CST parser (inside `parseDocument`), the four visit passes and `toJS` under one guard. They share one reason, and no `line`: the guard does not know where the overflow happened, and it must not invent a line.
- Why around everything and not only around `parseDocument` (option a):
  - it is the same class and the same reason as the 8fa18a1b guard, with one try block instead of two;
  - it also closes the residual that 8fa18a1b and QE §4 left unmeasured, an overflow inside a visit pass.
- It catches only `RangeError` and re-throws everything else, so it is not a catch-all. RangeError means the input hit a resource limit (stack, or string or array length). If the engineer prefers to re-indent the body instead of adding the wrapper function, that is acceptable. The wrapper avoids an 80-line re-indent.

**(b) Gap 5: a fourth visit pass, after the alias pass and before `toJS`.**
- **What it refuses.** A node is refused when both hold:
  - it has an `anchor` whose name yaml's writer rejects;
  - it is a strict descendant of a pair key, that is, it sits inside a map key that is a list or a map.
- **The test.** `path.some((p, i) => isPair(p) && path[i + 1] === p.key)` on the visit path, with `isPair` imported from `"yaml"`.
- **Result.** `{ok: false, reason: "an anchor name in a map key holds whitespace or a control character", line}`. The line is the anchored node's `range[0]` through `lineCounter`, as in the other passes. The anchor name is never echoed.
- **The library's rule, quoted.** `node_modules/yaml/dist/doc/anchors.js:11-18`, `anchorIsValid`:
  `if (/[\x00-\x19\s,[\]{}]/.test(anchor)) { … throw new Error(\`Anchor must not contain whitespace or control characters: ${sa}\`) }`
  It is called from `stringify/stringify.js:85` (`stringifyProps`). That call is reached from `nodes/addPairToJSMap.js` `stringifyKey`, only when the JS key is an object, that is, a list or map key.
- **The mirror.** The repo's lint forbids control characters in a regex (`no-control-regex`; `noInlineConfig` is set). So the mirror is `/[\s,[\]{}]/.test(name) || [...name].some((c) => c < "\u001a")`. A comment quotes the library regex.
  - I checked it against the library regex on every code point from U+0000 to U+10FFFF and on all lone surrogates: 0 mismatches.
  - It mirrors the library exactly, including yaml's own bound at U+0019, so U+001A to U+001F pass, as they do in the library.
- **Why strict descendants only.** yaml's `stringifyKey` calls `key.toString()` on the key itself, not `stringify()`. So the key's own props are never printed, and its anchor is never checked. `? &a<NBSP>b [x]\n: 1\n` parses at a5ee32c and at head. It must keep parsing, and test E3 pins this.
- **Cost.** The pass is linear. The path walk runs only for a rejected name, then the pass breaks.

**Dropped.**
- (c) Catching yaml's error by a structural test. There is no reliable one. The throw is a plain `Error` with no `code`. The same class comes from yaml's other internal throws and from our own misuse. The only distinguishing data is the message, which is library-owned text that carries the file bytes, or the stack frames, whose paths and format depend on the engine and the bundle. Any "thrown inside yaml" test is the catch-all that 38d5c3a4 rejected.
- Refusing a rejected anchor name everywhere, not only inside collection keys. That is simpler to state, but it refuses `a: &a<NBSP>b x`, which parses on main: an owner rule change.
- Stripping anchors before `toJS` so that the file parses. That mutates the document and changes the key text of files that parse today.
- (d) K1, refusing collection keys. It would also close gap 5, because `stringifyKey` would never see a collection. But it is an owner rule change and is not assumed. If K1 or K2 is approved later, its pass goes before this one, this pass becomes unreachable, and the K ticket removes it.

## 2. Fuzz and deep scan of the design (scratch copy `tl75c` of 54d18ea plus the prototype)
**Differential fuzz** (`tl3-fuzz.mjs`). Each text runs through the prototype, the head build (54d18ea), raw yaml `toJS`, and a5ee32c.
- **Random.** 600,000 texts: the QE atom set extended with anchors holding U+000B, U+001F, U+0019 and U+2003, tags, surrogate escapes, `<<` and nested brackets. 3 seeds.
- **Targeted.** 300,000 texts from a recursive generator, 3 seeds. It mixes flow and block nodes, anchors whose names draw from 36 characters (valid ones, library-rejected ones and lexer stops), tags, aliases, keys inside keys (explicit, implicit and flow), and nested prefixes up to depth 60.
- **Result over 900,000 texts** (plus 160,000 more under `--jitless --stack-size=300`, below):
  - 0 throws of any class from the prototype;
  - 0 changes from head on any text that head did not throw on;
  - 3,352 key-anchor refusals. Head threw on each, raw yaml `toJS` threw on each (0 over-refusals), and a5ee32c refused each, so no file accepted on main is refused.

**Deep scan** (`tl3-deep.mjs`). 16 shapes at depths 50 to 5000, with texts capped at 2 MB. The shapes:
- compact sequences;
- `? -…`, `? ? …`;
- flow sequences and flow maps;
- a map as key, a key inside a key, a list as key;
- anchored sequences and anchored key nesting;
- block maps, block sequences and block explicit keys by indentation, and a block map with a sibling;
- mixed `- [{? `;
- a sequence then a map.

Each shape ran with 0, 500, 2000 and 6000 frames already used, under default, `--jitless`, `--stack-size=300`, and `--jitless --stack-size=300`, on the prototype and on head.
**Deep scan results:**

| engine setting | prototype: cases, throws | head 54d18ea: throws |
| --- | --- | --- |
| `--jitless` | 1,152, 0 | 82 |
| `--stack-size=300` | 864, 0 | 125 |
| `--jitless --stack-size=300` | 864, 0 | 140 |
| default | 1,080, 0 | not run to the end |

- Every head throw was a RangeError from four shapes: compact sequence, `? -…`, `? ? …`, and a block map with a sibling. Those are gap 6.
- In the default run, the shapes that nest keys inside keys were skipped at depths 400 to 1500 when 0, 500 or 2000 frames were already used, because of their run time (gap 7 below). With 6000 frames used, they ran at every depth.
- Under `--jitless --stack-size=300` the fuzz ran a further 160,000 texts: 0 throws, and 720 key-anchor refusals, all of them also refused at a5ee32c.

**New, not a throw: gap 7, CPU time on keys inside keys.** This is pre-existing on a5ee32c and is not caused by CAP-075. yaml's `toJS` is far worse than linear on explicit keys nested inside keys, `"? ".repeat(n) + "x\n: 1\n"`. Every level both builds and stringifies its key subtree.

| file | a5ee32c | prototype |
| --- | --- | --- |
| 606 bytes (n=300) | 0.7 s | 0.8 s |
| 806 bytes (n=400) | 3.9 s | 4.2 s |
| 1006 bytes (n=500) | 11.1 s | 11.8 s |
| about 1.6 KB (n=800), default engine | — | 86 s, still accepted |

- The flow form `{? {? … x : 1} : 1}` behaves the same way: depth 700 took 90 s and depth 800 took 100 to 130 s in the deep scan.
- A map used as a key, with nested values (`? {a: {a: …}}`), stays linear: n=400 takes 0.2 s.
- No criterion of CAP-075 covers time, and no NFR in the catalog sets a CPU-time bound. NFR-15 is about memory.
- K1 closes gap 7: with collection keys refused, `stringifyKey` never runs. I recommend that the Orchestrator add gap 7 to the K1/K2 owner question as evidence, and record it on the hardening ticket that carries K2. It is not a CAP-075 blocker.

**What still escapes:** no throw found. What remains unproven:
- an engine or yaml version not run here;
- a non-RangeError throw from inside yaml on a shape no generator produced. Any such throw propagates by design: it would be a bug to report, not a refusal to hide.

## 3. Within the rules?
- **Gap 6: yes.**
  - The ADR-0001 aliases row leaves the guard to the Tech Lead.
  - Criterion 7 and NFR-10 already require a refusal for a file nested too deep.
  - The reason is `parseBook`'s existing generic text. yaml's own RESOURCE_EXHAUSTION already maps to it.
  - No caller code, message or result variant changes.
- **Gap 5: one Architect correction line is needed, and no owner decision.**
  - ADR-0001 "YAML aliases (gf-arch42)" says "An anchor with no alias is accepted", and the ticket's scope repeats it. Any closure of gap 5 refuses some anchor with no alias, so the sentence needs an exception.
  - The aliases row lists the fixed reasons, so placing a new reason is the Architect's.
  - The Tech Lead latitude in that row covers the value-building guard (what is caught), not a new refusal before `toJS`.
  - It is a correction, not an owner rule: a5ee32c refused every such file under its catch-all (QE fbd8d28a §2, and 3,352 of 3,352 in the fuzz above). So the accepted set returns to main's.
- **Proposed line for the Architect,** after "An anchor with no alias is accepted: it expands nothing, and `stringifyBook` writes none.":
  > (gf-archNN, correction) One exception: an anchor on a node inside a map key that is a list or map, whose name yaml's writer rejects (`anchorIsValid`, `/[\x00-\x19\s,[\]{}]/`), is refused with the fixed reason `an anchor name in a map key holds whitespace or a control character` and the anchored node's line. The check runs after the alias pass and before any value is built. yaml throws a plain `Error` holding the name when it turns such a key into text. Main a5ee32c refused each such file under its old catch, so no file accepted on main is refused. Each caller maps it like any other parse refusal.
- The Architect may reword the reason. If it does, only the `REASON` constant in the tests changes.
- The Architect line is not needed for gap 6. It may optionally record that a stack overflow anywhere in `parseBook` gives `the file is not valid YAML` with no line. This is housekeeping.

## 4. Dev tasks (same branch, on top of 54d18ea; mid)
**T8, red first (commit 1, failing).** Add two NEW files. Prototypes are in the scratchpad: `tl3-yaml-key-anchor.test.ts` and `tl3-yaml-parse-overflow.test.ts`; they are lint- and prettier-clean. Every existing test file stays unedited, the engineer's and the QE's included.

`test/core/model/yaml-key-anchor.test.ts` (REASON is the text in §1(b); NBSP is written as the escape `\u00a0` in source, never raw):
- **E1 (red).** Given `? [&a<NBSP>b x]\n: 1\n`, when `parseBook` reads it, then the result `toEqual`s `{ok: false, reason: REASON, line: 1}`.
- **E2 (red).**
  - Given each of U+0001, U+000B, U+3000, U+2028 and U+FEFF in the name, in each of 5 shapes, then each result `toEqual`s `{ok: false, reason: REASON, line: 1}`. The shapes: `? [&a<c>b x]`, `[&a<c>b x]: 1`, `{&a<c>b k: v}: 1`, `? - &a<c>b x`, and `{? {? [&a<c>b x] : 1} : 2}`.
  - Given a multi-line key with the anchor `&ZZMARK<NBSP>b` on line 4, then the result has line 4, and `JSON.stringify` of it does not contain `ZZMARK`.
- **E3 (guard, green at head).**
  - `a: &a<NBSP>b x\n` gives `{ok: true, value: {a: "x"}}`.
  - `&a<NBSP>b k: 1\n` gives `{ok: true, value: {k: 1}}`.
  - `? &a<NBSP>b [x]\n: 1\n` and `? [&a x]\n: 1\n` give `ok: true`. Assert only `ok` here, so that K1 can change these values later without editing this test.
- **E4 (guard).** A tag (line 1), a surrogate (line 1) and an alias (line 2) are each reported before the key anchor.
- **E5 (red; pins the mirror against a yaml upgrade).**
  - The characters: every code point from U+0000 to U+00FF, plus U+1680, U+2000, U+2005, U+200A, U+2028, U+2029, U+202F, U+205F, U+3000, U+FEFF, U+4E00 and U+1F600, each placed in `? [&a<c>b x]\n: 1\n`.
  - Raw `parseDocument(text, {schema: "core", version: "1.2", uniqueKeys: true, merge: false})` is the reference.
  - If the raw document has an error or a warning, `parseBook` returns `ok: false`.
  - Otherwise, (`parseBook` refuses with REASON) is equal to (raw `doc.toJS()` throws).
- **E6 (red, callers).** On a `makeBook()` book:
  - `config.yaml` = `? [&ZZMARK<NBSP>b x]\n: 1\n` makes `loadConfig` `toEqual` exactly one `CONFIG_INVALID`: `file: .capdesk/config.yaml`, `line: 1`, message `the config file is not valid YAML: ` + REASON.
  - The same text in `state.yaml` makes `readHeads` return exactly 1 `FILE_MODIFIED`, `the heads file is not valid YAML`, with no `line`. `ZZMARK` is absent from the result, and the snapshot is unchanged.

`test/core/model/yaml-parse-overflow.test.ts`:
- **F1 (red).** Given `vi.spyOn(Parser.prototype, "parse")`, with `Parser` from `"yaml"` (the same instance `parseDocument` uses), mocked as a generator that throws `new RangeError("Maximum call stack size exceeded")`. When `parseBook("a: 1\n")`, then the result `toEqual`s `{ok: false, reason: "the file is not valid YAML"}`, with no `line` key.
- **F2 (guard, green at head).** The same mock with `new TypeError("boom")`: `parseBook` throws a `TypeError`.
- **F3 (red, caller).** With the F1 mock after `makeBook()`, `readHeads` gives exactly 1 `FILE_MODIFIED` with no `line`.
- **F4 (red, real input, no mocks).**
  - A child process: `spawnSync(process.execPath, ["--stack-size=300", "--no-warnings", "--input-type=module", "-e", script])`. The script imports `dist/core/model/yaml.js`, which `test/helpers/build-dist.ts` builds.
  - It parses 3 shapes at depths 3000, 6000 and 12000: `"- ".repeat(n) + "x\n- y\n"`, `"? " + "- ".repeat(n) + "x\n: 1\n"`, and `"? ".repeat(n) + "x\n: 1\n"`.
  - Then: exit 0; no outcome is `threw:`; every outcome starts with `{"ok":false,`; and at least one equals `{"ok":false,"reason":"the file is not valid YAML"}`. Timeout 30 s.

Use `afterEach(vi.restoreAllMocks)` in both files. Verified in the scratch copy:
- at 54d18ea, E1, E2, E5, E6, F1, F3 and F4 fail (7 red), and E3, E4 and F2 pass;
- with the prototype, all 10 pass, plus the existing `yaml-tojs-overflow.test.ts` A to D.
Declare E3, E4 and F2 in the PR as guards, not red tests.

**T9, the fix (commit 2).** Apply §1(a) and §1(b) to `src/core/model/yaml.ts`:
- add the `isPair` import;
- add the wrapper `parseBook`, the private `parseBookPasses`, the mirror constant with the quoted library regex, and the fourth pass;
- remove the inner toJS try/catch;
- extend the `parseBook` doc comment with two sentences. First: an anchor whose name yaml's writer rejects, inside a map key that is a list or map, fails, naming its line, after the alias check. Second: a stack overflow anywhere in the parse is refused with `the file is not valid YAML` and no line, and any other error propagates.

No caller and no other `src` file changes.

**T10, the gate.** `npm run lint`, `npm run typecheck`, `npm run build`, `npx vitest run --coverage`, `node scripts/check-licences.mjs`, and the skip-count capture. Then `skip-integrity.js --skip-count 0`, with the count unchanged at 0.
- My full-suite run of the prototype in the scratch copy gave 2506 of 2508 passing. The 2 failures are `test/build/invisible-chars.test.ts` and `test/build/src-layout.test.ts`. Both run `git ls-files`, and the scratch copy is not a git repository, so they are not caused by the change.

**Order.** The Orchestrator routes the §3 Architect line first. It is one sentence and needs no owner. The engineer runs T8, T9 and T10 after it, or in parallel if the Orchestrator accepts that a reworded reason changes only the test constant. QE and the Security/NFR review check against the line.

## 5. Criteria changes for BA/PM (through the Orchestrator)
- **Criterion 7, widened.**
  - "…whether the stack overflows in yaml's parser, while composing, in a visit pass, or while building values."
  - "An overflow outside compose gives exactly `{ok: false, reason: "the file is not valid YAML"}` with no `line`."
  - Replace "Only a `RangeError` from building values is caught" with "Only a `RangeError` is caught, anywhere in `parseBook`; any other error propagates."
  - Tests: add `yaml-parse-overflow.test.ts` F1 to F4. F1, F3 and F4 are red first; F2 is a guard.
- **New criterion 8, the anchor in a collection key.**
  - Given a file with no alias in which a node inside a map key that is a list or map has an anchor whose name yaml's writer rejects (whitespace, a character below U+001A, or `,[]{}`), when `parseBook` reads it, then it returns `{ok: false, reason: "an anchor name in a map key holds whitespace or a control character", line}` with the anchored node's line, and does not throw.
  - A tag, surrogate or alias refusal comes first.
  - An anchor anywhere else, and one on the key node itself, is still accepted.
  - The reason holds no anchor text.
  - Callers: `CONFIG_INVALID` with the line; exactly 1 `FILE_MODIFIED` for `state.yaml`; exactly 1 `FILE_MODIFIED` for a stored version.
  - Tests: `yaml-key-anchor.test.ts` E1 to E6. E1, E2, E5 and E6 are red first; E3 and E4 are guards.
- **Scope bullet.** "An anchor with no alias is accepted", "except as criterion 8 says (ADR-0001, the Architect's correction line)".
- **NFR-10.** "A file nested too deep, or with a rejected anchor name in a collection key, gives exactly 1 refusal, not an exception."
- **NFR-14.** "0 bytes of anchor text in the criterion 8 reason."
- Do not write "never throws on any text input" as a criterion. The guard deliberately lets non-RangeError bugs propagate.

## 6. Re-score (the whole ticket, with T8 to T10)
- **F1 = 2.** 8 files: `yaml.ts`, `yaml.test.ts`, the 3 dev test files from 38d5c3a4, `yaml-tojs-overflow.test.ts`, and the 2 new test files. This round touches 3.
- **F2 = 0.** The exact code, reasons, line rule and G/W/T are given, with prototypes. The Architect line records the design and does not open it.
- **F3 = 2.** Security (NFR-10, NFR-14), test integrity, and the shared parse contract.
- **F4 = 0.** Every pattern has a precedent. The spy on a yaml prototype and the child process are in `yaml-tojs-overflow.test.ts`; the visit passes are in `yaml.ts`.
- **F5 = 1.** New unit tests in one layer, with caller calls as in case C.
- **F6 = 2.** The shared `parseBook` contract. Every book reader calls it.
- **Sum 7. Level: mid** (rules 5 and 7), unchanged. Adapter: `grugops-software-engineer-mid`.

## Security/NFR review addendum
The reviewer confirms these points:
- the one guard catches only `RangeError`, and F2 and B pin the propagation;
- the anchor reason is fixed text, and `ZZMARK` is absent in E2 and E6;
- the mirror equals the library regex, and E5 fails if a yaml upgrade moves it;
- no file accepted at a5ee32c is refused.
