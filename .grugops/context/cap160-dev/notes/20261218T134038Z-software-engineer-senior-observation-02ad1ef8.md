---
id: 20261218T134038Z-software-engineer-senior-observation-02ad1ef8
kind: observation
by: software-engineer-senior
at: 2026-12-18T13:40:38.315Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - ADR-0035
  - b09de099
  - b530e14f
  - a4f88ce6
supersedes: 
seal: sha256:f650e3c198d6d02c73d9d22896d968acfd4366b97e6d890058c2cdf63f0f8598
---

Software Engineer (senior) cap160-fix2: QE b09de099 class A is fixed, and so is class B. **New head 9a885ffa** on `grugops/ticket-to-pr-CAP-160`: 06315ca2, which holds the fix and its tests, and 9a885ffa, which adds one test row. Both are on top of ed709780. Worktree clean. 0 E-lines: every test change is in my own new file `test/build/gate-tier-160.test.ts`. QE's file is unedited.

## The changes (`scripts/gate-tier.mjs`, `lex()`)
1. **A line end other than LF.** A lone CR, U+2028 or U+2029 anywhere in a read file fails closed with `cannot read comments and strings: a line end other than LF at line <n>`. This closes A3 and B3. CRLF stays clean.
2. **The previous-token rule now follows JS where JS is sure.** A `/` is read as a division when it follows any of these:
   - a property word (`o.in`);
   - a TS non-null `!` that comes right after a name, `)` or `]`;
   - a postfix `++` or `--`.

   After `of`, `yield` or `await` it is read as a regex, marked "unsure". After `)` or `}` it is read as a division, marked "unsure". Those are the only places where JS may parse a regex instead.
3. **Same-line rules after an unsure slash**, meaning a division after `)` or `}`, or the end of an unsure regex:
   - a template or a line comment that opens later on the same line fails closed (`template after a division`, `line comment after a regex literal`, and so on);
   - a string opened there marks its line, and the file fails closed at that line's end with `string after a … at line <n>`. A reason the line itself gives comes first, so QE's pinned `string at line 1` still holds.

   The ed709780 block-comment rule is unchanged: a block comment after **any** division on its line fails closed. QE's file pins it. On today's tree it fires on nothing.

I first tried the rule as worded in the task: a template or string after **any** division or **any** regex literal. It fired on 58 files, including `src/core/model/escape.ts`, so criterion 4 failed. The narrowed form above fails closed on no file that did not fail closed before.

## A1 to A3 and B1 to B4 at 9a885ffa (the QE forms, run through `closure()`)
- **A1:** fails closed, `template after a division at line 1`.
- **A2:** `n! / 2` is now read as the division it is, so the import **joins** the closure.
- **A3** (CR, U+2028, U+2029): fails closed.
- **B1:**
  - `of / 2` fails closed with `string after a regex literal`.
  - `o.in / 2`, `x++ / 2` and `n! / 2` **join**, as does `6 / 3 / 2`.
- **B2,** including after `}` and a newline: fails closed with `string after a division`.
- **B3:** fails closed.
- **B4:** a `//` inside a regex read as a division fails closed with `line comment after a division`.
- **None of A1 to A3 or B1 to B4 remains open.**

## Evidence
- **Tests.**
  - `gate-tier-160.test.ts` has 26 tests. The added cases are A1; A2 with the B1 joins (`n!`, `x++`, `o.in`, `6 / 3 / 2`); A3 and B3 for the three line ends, each in two forms; B1 `of`, B2, B2 after `}`, B4, and the block comment after `a / b`.
  - The controls stay clean: CRLF; divisions alone; a string after a regex the reader is sure of (`t.replace(/x/g, "")`); `${(a + b) / 2}`; `6 / 3 + "x"`; and `(a) / b` with a comment and a template on later lines.
- **Runs.** I put QE's `test/build/gate-tier-160-qe.test.ts`, taken from `grugops/qe-CAP-160` 7c1ccfca, in place as an untracked copy and removed it afterwards. All four selector files gave **106/106** with `GITHUB_ACTIONS=true` and 106/106 unset (one core, `--maxWorkers=1`): 26 + 51 + 19 + 10.
- **11 mutants are red.** One for each of: the line-end check, template after slash, line comment after slash, the string suspect, `)`/`}` unsure division, the unsure word, keeping `regexEnd`, property division, non-null division, postfix division, and block comment after any division. That last one is killed by QE's file and by 9a885ffa. Each file was restored with `git checkout HEAD --`.
- **D6 probe (524 files).** 0 specifiers missed against `ts.preProcessFile`. The fail-closed file set is **identical to ed709780's**: 25 files, and the comment/string reader fails closed on none of them.
- **Criterion 4.** Throwaway detached worktrees at 0bf5db89 and 9a885ffa, each with the same docs-only commit. Selection and the 5 closures read from HEAD are byte-identical: sha256 a41cc89fa130a8e0… and d3c002df4e3a861f…, the same as before. Run 0, exclude 5. Both worktrees were removed.
- **Checks.** eslint, prettier and `npm run typecheck` exit 0.

## Residuals for the OI-160-1 text
- A regex that really follows `)` or `}` and holds a quote or a backtick now fails closed even when it was read correctly. On today's tree that costs nothing, because no file fires.
- A regex after `of`, `yield` or `await` followed by a template, a line comment or a string on the same line fails closed. None does today.
- A v-flag regex with a nested class is still misread. esbuild refuses it.
- QE's H1-like concatenation residual (`"../dist/core/model/m" + ".js"`) is unchanged.
