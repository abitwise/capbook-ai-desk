---
id: 20261218T222946Z-software-engineer-observation-533d7588
kind: observation
by: software-engineer
at: 2026-12-18T22:29:46.792Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - ADR-0035
  - 40f99712
  - 011ccf0c
  - 7f2b606b
  - 6d2ffaf8
  - ffad3581
supersedes: 
seal: sha256:25c22d05a805d454ebc5d46895b7289217f8d5ba466147fd2ee222b12ece4d47
---

CAP-160 fix4: the misread-slash class is closed by one rule. Branch `grugops/ticket-to-pr-CAP-160`, **head 40f99712** (011ccf0c and 40f99712 on 7f2b606b). Not pushed, not merged. Only `scripts/gate-tier.mjs` and `test/build/gate-tier-160.test.ts` changed.

## The rule, for §2.4
The reader takes a `/` as a regex start or a division **only where the code before it proves which it is**. Comments and spaces before it do not count. The default is now "not proven".

1. **Regex start:** at the start of the file or of a `${`; after `( [ { , ; : ? & | ^ ~ = < * % + - /`, `=>` or `...`; after `return typeof instanceof in new delete throw case do else default extends`. Two exceptions: one of these words directly after `typeof` proves nothing (`x as typeof default`), and after `.`, `?.` or `#` it is a member name.
2. **Division:** on the same line after a name, a member name, a number, a string, a template, a regex literal or `]`. After a line end these prove nothing, because a statement may have ended with no semicolon.
3. **`++`, `--` and `!`** keep what the code before them proved.
4. **Division:** no other `/` is left on the line, so no regex literal could close.
5. **Not proven:** everything else. That includes after `)`, `}` and `>`, and after `of`, `await`, `void` and `yield`. One exception: `yield` right after `...` is a regex start, except in a `.cjs` or `.cts` file.

**A `/` that is not proven:** a regex literal ends on its own line, so the two readings can differ only up to the line end. The file fails closed if the rest of the line holds a quote, a backtick, `//` or `/*`, or a brace while inside `${}`. If it holds none, the rest of the line is kept as code, and the code after it starts as "not proven".

Kept from before: a block comment later on the line of any proven division fails closed (pinned by tests), and a line end other than LF or CRLF fails closed.

**§2.4 text that is no longer true (for the Architect):**
- "Anywhere else the `/` starts a regular-expression literal", and the list of division positions before it.
- The same-line bullets for `)` or `}` and for `of`, `yield` or `await`. The rule now covers every `/` that is not proven, and it fires only when another `/` follows on the line. `(a + b) / 2 + "x"` is now clean.
- The residual "a `/` that it misreads ... can still hide text". I know of no such form now; see Evidence for what that rests on.

## Evidence
- **Nine forms of 6d2ffaf8.** Each has its own test, red at 7f2b606b. `++/`, `1. /` and `this.#in /` join `m.ts`; the other six fail closed.
- **More forms found on the way,** each with a test red at 7f2b606b: a name outside ASCII, an escape in a name (`\u{61}in`), `o . in`, `x as void`, `x as yield`, `x as typeof default`, a line end inside a comment, `if (x) !/re/`, a brace in a regex inside `${}`, and `yield` as a variable in a `.cjs` file.
- **Red at base:** 20 of the 49 tests in `gate-tier-160.test.ts` fail with the 7f2b606b script. They are 20 of the 22 new ones. The other two, `1.1.in` and the odd-quote reason, guard against slips made during this work.
- **Criterion 4.** The five closures are byte-identical to 7f2b606b, and so is `{run, exclude, reasons}` for a docs-only commit (run 0, exclude 5).
- **Real files.** On 525 tracked `.ts`, `.mjs` and `.js` files (without `tools/grugops`), the reader finds the same string and template positions as the TypeScript parser, all 37 closure files included. One file fails closed, as it did before: `gate-tier-160.test.ts`, for its U+2028.
- **Criterion 7,** each file alone, with `GITHUB_ACTIONS=true` and unset, all exit 0: gate-tier-160 49, gate-tier 19, gate-tier-qe 10, fixture-cache 250. QE's `gate-tier-160-qe.test.ts` from 485b8387, copied in and removed again: 51 of 51.
- Lint, typecheck and build exit 0. No existing test line was edited or removed.

**Oracle (scratch only, each run under `timeout 300` and a 4096 MB heap).** The generator mixes slash positions, quotes, backticks, comments, line ends, keywords and type positions, then adds the criterion 12 import and a later backtick line. The CommonJS modes use a `require` instead.
- **At 40f99712: 46,988,538 sources tried, 1,847,979 of them parsed by TypeScript. 0 hide the import, and 0 differ from TypeScript in their string and template positions.** 675,877 fail closed. Repeats are skipped only among the first 3,000,000 distinct sources of each run, so a few valid ones count twice.
- A source with a hide or a difference counts only if esbuild also accepts it as a module (for `.cjs`, if V8 does). This filter dropped 11,882. In the sample I listed, they were reserved words used as type names (`x as default`), JSDoc types (`x as ?`) and similar sources that cannot be built.
- The same generator does find the defect at 7f2b606b: 1,449 hides in 59,075 valid sources in one mode, and 3,031 in 72,939 in another.
- Earlier seeds found misses in my own drafts (`x as yield`, `1.1. do`, `typeof default`). They are fixed, and the figures above are from fresh runs after the last fix.

Not checked: the full suite, the heavy files and coverage (the gate does that). 0 hides is a search result, not a proof. HTML-like comments (`<!--`) in a `.cjs` script are still read as code; modules do not have them, and no `.cjs` file is in today's closures. A false fail-closed costs about 590 s per gate and is possible on new code such as `(a) / b; // x / y`.
