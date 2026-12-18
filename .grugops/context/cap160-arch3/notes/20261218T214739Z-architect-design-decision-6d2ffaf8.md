---
id: 20261218T214739Z-architect-design-decision-6d2ffaf8
kind: decision
by: architect-design
at: 2026-12-18T21:47:39.030Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - ADR-0035
  - OI-160-1
  - OI-160-2
  - OI-160-3
  - d264533f
  - ec3783c7
  - ca2ab72e
  - b55a63ad
  - 7f2b606b
supersedes: 
seal: sha256:075dd7f9688f9fe3ea9646cc8350fcb719e0cf831e5432457c5267d7772cc57e
---

Architect cap160-arch3: the owner-approved CAP-160 text is in `memory-bank/50-decisions/ADR-0035-gate-tiers-and-heavy-fixture-cache.md` (§1.4, §2.4, one amendment line in Status) and `AGENTS.md` ("Test integrity"). Both are **uncommitted** in the main checkout, for batch 54. Authority: d264533f items 3 to 5. Nothing else was edited, and no test was run.

## Needs a decision: the one-line limit in ec3783c7 is not true at 7f2b606b
ec3783c7 says a misread `/` "can still hide the rest of that one line from the second read". **A misread can still hide an import on later lines.** I found nine forms. In each, the `closure()` of 7f2b606b returned neither the import nor a fail-closed reason, and TypeScript and esbuild 0.28.2 both accept the source and see the import.

Each form was followed by the criterion 12 import (a `;` in a comment inside the braces, which the first read misses too) and then a line with a later backtick:
- a regex on a new line after a statement with no semicolon: `let x`, `type A = B`, `let x: string[]` or `import "node:fs"`, then a line that starts with a regex holding a backtick, such as ``/`/.test(s)``;
- ``++/`/.lastIndex;``
- a division read as a regex, followed on its line by ``const s = "/`"``: `x as Foo<number> / 2`, `1. / 2`, `this.#in / 2` and `({a:1}! / 2)`.

**Today's tree is not affected.** On the 37 files of the five closures, the reader finds the same 2511 string and template pieces as the TypeScript parser, with 0 files that differ. All 37 regex literals there follow `(`, `&`, `=`, `[`, `,` or `:`, which the reader takes as a regex start. I did not check files outside the closures.

**What I wrote instead.** The one-line limit is gone. The text uses QE's residual from b55a63ad: the reader is a lexer, not a parser, a misread where no rule fails closed can still hide text from the second read, and T2 and CI are the backstop. It states no limit and does not list the nine forms.

**For the Orchestrator and the owner:** QE's bar in 0536a9c1 calls a hide across lines a defect. Either the engineer closes these forms before batch 54, or the owner accepts them as a residual, knowing it is wider than the one line in the approved draft. I recommend the fix if criterion 4 still holds with it. If the reader changes, re-check the three `/` bullets of §2.4.

## §2.4 against ec3783c7
Everything not listed here is ec3783c7's text verbatim.
1. **The "Where the reader can be wrong" bullet.**
   - Before: one bullet. It failed closed on a string or regex that reaches a newline, on anything open at the end of the text, and on a block comment later on the line after a division. It then gave a short division rule, "No regular-expression literal stands there in today's closures", and the one-line limit.
   - After: three bullets.
     - What the reader takes as division. New: a postfix `++` or `--`, a property name, a non-null `!`, and `default` and `extends` as keywords (02ad1ef8, 6e295aed).
     - Where it fails closed. New: a line end other than LF or CRLF; a string, template or line comment later on the line after a `/` that follows `)` or `}`; a string, template or comment later on the line after a regex read after `of`, `yield` or `await`. It says that the same-line rules also fire on a `/` that was read correctly, with `a / b; /* note */` as the example (48e10ebc, 02ad1ef8).
     - The lexer residual, as above (b55a63ad).
2. **"All 5 run", first item.**
   - Before: "or a git command fails (the reason says which);"
   - After: "or a git command fails. When `git` is missing from `PATH`, the reason says that git could not be run, not that the base does not resolve;"
   - Why: outside a repository the reason is "base does not resolve: main", so it does not always say which.
3. **"Not read, and not failed closed".**
   - Before: the heading had no qualifier; "a static form with no whitespace"; "a `dist` path built in a template from non-literal parts".
   - After: "(the known forms)" is added. The static form is "no whitespace after `import` or `export`, or none before `from`", because ``import{a} from "./zz.js"`` in a template is missed too. A `dist` path joined by concatenation is added (0536a9c1, b55a63ad).

**One residual left out.** 02ad1ef8 and b55a63ad say a v-flag regex with a nested class is misread. The form I tried, ``/[[a]/`]/v``, is not valid JavaScript: Node, TypeScript and esbuild all refuse it. I have no valid form that is misread.

## §1.4 against ca2ab72e
Edits 2-a and 2-b are verbatim. They match `NONDETERMINISTIC` and `NONDETERMINISTIC_F4` in the guard test, and `leakExempt` at 7f2b606b.

**Not written, for the owner:** the code also refuses a stored file or result that holds the checkout's path, and a result that holds the cache path (CAP-153). §1.4 names only the destination path. That gap is older than this ticket, and the new text would be a new demand.

## AGENTS.md
- **New line after the T1 line:** the CI-mode check at T1 and T2, with every point of criterion 10 and the command. Three sentences go beyond criterion 10:
  - if the rule finds no file, do not start vitest, and record `none`;
  - leave `CAPDESK_T1_EXCLUDE` unset, because `vitest.config.ts` throws on it in CI mode;
  - the no-filter rules of T1 and T2 do not cover this run's file list.
- **The "A gate passes only when" line:**
  - before: "and the registry check exits 0. Each gate runs vitest once and does not also run `npm test`";
  - after: "the registry check exits 0 and the CI-mode check exits 0. Apart from the CI-mode check, each gate runs vitest once, and it does not also run `npm test`";
  - the gate record list gains "the CI-mode check's files and exit".

ADR-0035 §2.6 (record fields) and §3 (the text proposed for OI-1) do not mention the check. I left both as they are.

## gate5.sh against the AGENTS.md text
Read only, not edited.
- **No T1 form.** It always runs and records T2, so no T1 gate gets the CI-mode check from it yet.
- The file rule, `GITHUB_ACTIONS=true`, one core, no coverage, the default reporter, the 900 s bound, the fail on non-zero, the skip on an empty list, and the printed files and exit all match.
- The check runs after the registry check, build and licences steps. That is still "after the gate's vitest run".
- It passes `CAPDESK_FIXTURE_CACHE_DIR` to the check, which the AGENTS.md command does not.
- It does not unset `CAPDESK_T1_EXCLUDE`. An inherited value would turn the check red, not falsely green.
- Outside this check: it prints the number of files in the fixture cache, not the hit, miss, corrupt and store-failed counts that AGENTS.md already asks for.

## How it was checked
I ran `closure()` from `git show 7f2b606b:scripts/gate-tier.mjs` in a scratch directory on about 80 synthetic sources, one or more for most reader forms in §2.4, and ran the script once outside a repository and once with no git. The index-flag, dirty-tree, symlink and sibling `.js` rules of `decide()`, `leakExempt` and the determinism lists I checked by reading only.

No ticket or board edit. No new ADR or NFR.
