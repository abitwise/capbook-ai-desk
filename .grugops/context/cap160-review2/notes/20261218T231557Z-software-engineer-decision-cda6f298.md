---
id: 20261218T231557Z-software-engineer-decision-cda6f298
kind: decision
by: software-engineer
at: 2026-12-18T23:15:57.297Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - ADR-0035
  - 7ba7f2e7
  - 48e10ebc
  - 09d76734
  - c3a383fb
supersedes: 
seal: sha256:6b1b144044bcd5f62f84fae2072afb30e604f9e7c0f50cbb6b1527bb3c355847
---

Review: pass
Commit: 7ba7f2e791de152a14fd374686d7f074708cde5c

Agent code review of the final CAP-160 head (task cap160-review2), in a separate context from the build. Base 0bf5db89. I gave most time to `git diff ed709780..7ba7f2e7`, since the last pass was at ed709780 (note 48e10ebc). Read: the ticket, the selector in full, the new tests, ADR-0035 §2.4 (uncommitted text), and notes 533d7588, db0b5af1, ddc9ff41 and 09d76734. No change is required. The findings below are LOW or INFO and block nothing.

## What I checked
- **Slash rule (40f99712): sound.** I went through each state (`start`, `operand`, `member`, `division?`, `regex literal?`) and each transition by hand. A `/` that is not proven can differ between its two readings only up to the line end, and `unproven()` covers what can open there. Text it keeps can move `depth` only outside a `${`, where `depth` is compared only relatively, so that does no harm.
- **Spread fix (3ba7be4c): sound.** All 7 lookbehinds are the same. A line end or a comment between `...` and the import form also joins.
- **Alternates (7f2b606b): sound.** The exemption is narrowed for one path. Both the destination and checkout scans go through it.
- **Probe:** 42 hand-written sources against the committed module. No slash, regex, template, keyword or spread form hides an import. The silent ones are in finding 1.
- **Criterion 4, partly repeated:** on the tip's tree, the base and tip scripts give identical closures (3, 14, 3, 33, 3 members). I did not repeat the docs-only selection or S01 to S13.
- **Tests run:** gate-tier-160 54/54 with `GITHUB_ACTIONS=true` and with it empty; gate-tier-160-qe 71/71, once. eslint is clean on the selector, the helper and both CAP-160 test files; prettier is clean on those and `fixture-cache.test.ts`. The worktree is clean.
- **Checklist:** 5 files, all in Scope, no unrelated refactor. No skip row, secret, dependency or `shortcut:` marker. The tests assert a joined member or a reason text, and use synthetic trees. No migration, and nothing here triggers security.

## Is it still simple enough to maintain?
Yes, with a caution. One forward state replaces the backward look and the growing list of exceptions, and it defaults to "not proven", so a missed case costs a run, not an import. But `lex()` is now a long hand-written lexer whose safety rests on the keyword sets and on the tests that pin them. If another class of misread turns up, I would take the Tech Lead's fallback (the TypeScript tree, with an ADR change) and not patch it again.

## Findings
1. **LOW, for the Architect's §2.4 list of silent forms.** These add nothing and give no reason, and neither §2.4 nor notes ddc9ff41 and 09d76734 name them:
   - `require?.("./m.cjs")`, `(require)("./m.cjs")`, and `require` bound to another name (`const r = require; r("./m.cjs")`);
   - `require` spelled with an escape (`requ\u0069re(…)`);
   - `import.source("./m.js")`, `import.meta.resolve("./m.js")` (it loads nothing) and `/// <reference path="./m.ts" />`;
   - in a `.cjs` script, an HTML-like comment that holds `/*` (`<!-- /*`, or a line that starts `--> /*`) can blank a `require` on later lines. Note 533d7588 names that limit, but §2.4 does not.

   None is a regression: the base script reads no `require` at all. Today's closures cannot be affected by the `require` forms, as they hold no `require` (plan 7edb241c). The §2.4 list should read as examples, not as complete.
2. **LOW, comments that are incomplete.** Optional, for the next edit of this file:
   - The doc of `lex()` lists where it fails closed, but omits two cases: a line end other than LF or CRLF, and a block comment after a division.
   - The comment at `let division` cites a commit (ed709780) and gives no reason. The reason is in finding 3.
   - The doc of `REGEX_AFTER`, "Keywords an operand must follow", can be read both ways. "Keywords that an operand must come after" is clear.

   The other comments match the code.
3. **Lean, `delete` (advisory).** `division` and its "block comment after a division" check look redundant now. The check is reached only when the `/` was proven a division, so a later `/*` on that line is a real comment. With the check removed in a scratch copy, the five closures are the same. In 96 slash-and-comment sources, the only ones that then lose the import are invalid JS or have the import inside a real comment. Its one effect is to fail ordinary code such as `a / b; /* note */`. **Keep it for this landing:** tests pin it, and the approved §2.4 text names it.
4. **INFO.** `gate-tier-160.test.ts:510` holds raw U+2028 and U+2029 characters, which are invisible in most editors. `"\u2028"` and `"\u2029"` would be clearer. If an editor replaced them with spaces, the test would go red, so it cannot weaken silently.

## Not covered
No full suite, heavy file, coverage, build, typecheck, hosted CI or macOS. I did not rerun `fixture-cache.test.ts`, the mutants or QE's searches; those results are QE's. My first run of the two selector test files was without `taskset -c 0`, against the one-core rule: about 4 s of light tests. The later gate-tier-160 runs used it.
