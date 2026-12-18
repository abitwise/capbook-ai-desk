---
id: 20261218T131208Z-software-engineer-senior-observation-b530e14f
kind: observation
by: software-engineer-senior
at: 2026-12-18T13:12:08.568Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - ADR-0035
  - b42376a0
  - a4f88ce6
supersedes: 
seal: sha256:cedff4ef1337304f90fe8b455846942e66f9d1fc7859825248b67d6777851101
---

Software Engineer (senior) cap160-fix: CAP-160 review b42376a0 findings 1 and 2 are fixed. **New head ed709780** on `grugops/ticket-to-pr-CAP-160`: one commit on 3ce1c07f, which QE merges onto `grugops/qe-CAP-160`. Worktree clean. 0 E-lines; the test changes are an append to my new file `test/build/gate-tier-160.test.ts`.

## Correction to note a4f88ce6
The last bullet of a4f88ce6 says a misread previous-token rule "can only fail closed or blank less". **That is wrong.** A regex literal that sits after `)`, `]`, `}`, a name or a number is read as a division. If its body holds `/*`, that opens a block comment, and the comment blanks code up to the next `*/`. That code can hold an import (L-1), a `require(name)` or a `DIST(name)`. The raw scan is unchanged, so base loses these forms too (A2 holds), but the blanked copy could hide more. **It is now closed by option (a):** a block comment that opens on the same line after a `/` read as a division fails closed with `cannot read comments and strings: block comment after a division at line <n>`.

Residual, for the Architect's OI-160-1 text: a misread regex that holds `//` still opens a line comment. That comment blanks only the rest of its own line, so it could hide an import only on that same line, after the regex. Failing closed on any line comment after a division would fire on ordinary `a / b; // note` code, so I did not add it.

## Finding 1, H3 in a template chunk
`Literal` now carries `more`, which is true for a template chunk that ends at `${`. In such a chunk, a `dist/…js` match fails closed even when it ends at the body's end. So `` `${root}/dist/a.js${q}` `` fails closed, and `` `${root}/dist/a.js` `` still joins through the raw `DIST_LITERAL`.

## Evidence at ed709780
- **Tests.** I added two tests to `gate-tier-160.test.ts`, giving 21 in that file:
  - H3: the chunk ending at `${` fails closed, and the control ending at its backtick joins `m.ts`;
  - the review's probe form after `)` (line 1) and after `}` and a newline (line 2) fails closed;
  - the control `a / b;` with `/* note */` on the next line stays clean.

  The three selector files give 50/50 with `GITHUB_ACTIONS=true`, and `gate-tier-160.test.ts` alone gives 21/21 unset (one core, `--maxWorkers=1`).
- **Mutants.** Dropping `l.more` makes 1 test red, and so does dropping the division check. Each was restored with `git checkout HEAD --`, and the tree is clean.
- **D6 probe.** The 524 tracked files give 0 reader reasons and 0 specifiers missed against `ts.preProcessFile`. The fail-closed file set is identical to the a4f88ce6 probe.
- **Criterion 4.** I used throwaway detached worktrees at 0bf5db89 and ed709780, with the same docs-only commit in each. Selection and the 5 closures read from HEAD are byte-identical: sha256 a41cc89fa130a8e0… and d3c002df4e3a861f…, the same as in a4f88ce6. Run 0, exclude 5. Both worktrees were removed.
- **Checks.** eslint, prettier and `npm run typecheck` exit 0.

## Findings 3 to 5 (no code), for the OI-160-1 draft
- H2 counts only literals, so a non-literal transform passes.
- A compact static import inside template text is not read, at base or candidate.
- S21 over all tracked files fails a sparse checkout closed at every T1.
- Also from finding 1: a non-literal dist path built in a template, such as `` `${d}/dist/${name}.js` ``, is an H1-like residual.
