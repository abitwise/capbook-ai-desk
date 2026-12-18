---
id: 20261218T124817Z-tech-lead-decision-7edb241c
kind: decision
by: tech-lead
at: 2026-12-18T12:48:17.421Z
verified_by: 
confidence: medium
refs:
  - CAP-160
  - CAP-150
  - CAP-154
  - CAP-153
  - CAP-162
  - EPIC-001
  - ADR-0035
  - 2bb5366f
  - 7b04cca5
  - 5c4a54fe
  - ca2ab72e
supersedes: 
seal: sha256:86c41211ebaf695839447a5b73a961de0b5431c61541051ab4e0d70a6f15c8f2
---

Tech Lead tl-160-152: CAP-160 re-planned for criteria 12 and 13 (L-1, L-2 of code review 7b04cca5). **Sum 8, level senior, adapter `grugops-software-engineer-senior`. Not SPLIT_REQUIRED** (3 files, or 4 if OI-160-2 is signed, one PR; size M holds, at its upper end). This note supersedes the scores of 2bb5366f; its D2, D4, D5 and D6 and its E-line list stand unless changed below.

Planned from reads only, at local `main` c27f2482 (planning head 0bf5db89, same code). No suite run. One read-only probe (scratch, `timeout 300`): the committed `closure()` at HEAD still gives 3, 14, 3, 33 and 3 members (37 distinct), no fail-closed reason; TypeScript's parser finds 37 regular-expression literals in those 37 files, none after `)`, `]`, `}`, an identifier or a number (the positions where a hand lexer can misread `/`); 197 template literals; no `require` or `createRequire`; the only spaced `import (` is the comment at `src/core/codes.ts:98`. No tracked `.js` beside a `.ts` under `src/` or `test/`, no mode-120000 entry, no assume-unchanged or skip-worktree flag.

## What changed since 2bb5366f
- `scripts/gate-tier.mjs`, `test/build/gate-tier.test.ts` and the QE file `test/build/gate-tier-qe.test.ts` are on `main` and byte-identical to c0910502 / 7ea2a147. The QE file is no longer `UNKNOWN - verify` (29bfc6df, batch 50).
- `test/helpers/fixture-cache.ts` changed after d9d56161: `builderImports` reads the TypeScript syntax tree (301e7c36), the leak check also refuses the checkout path (aa4f4f52), plus 9893e513 and c8b26f43. `leakExempt` (line 336) now serves both needles, the destination and the checkout path. The determinism list is still test-side: `NONDETERMINISTIC` at `test/build/fixture-cache.test.ts:907`, `contractViolations` at 918, G1 at 949. `test/helpers/heavy-builders/` does not exist yet, so criterion 5's real-builder case is vacuous.
- Batch 52 T2: 2172 s vitest wall, 413 files (note a1eb1fcd). The 5 gated files took 541 s of it.

## Decision on L-1: comment-blanking pass, union with today's scan, fail closed (not the TypeScript tree)
Options in the ticket: (a) the TypeScript syntax tree, as `builderImports` (5c4a54fe); (b) strip comments before the scan; (c) fail closed on an import the pattern cannot finish. **I pick (b) and (c) together, as one design.** Reasons:
1. **ADR-0035 §2.4 (accepted) says the selector is "plain Node with no dependencies".** Loading `typescript` changes an accepted ADR decision. That is a structural call (not the Tech Lead's) and an owner stop (AGENTS.md "Approvals"), and it would hold dispatch on an Architect draft plus a signature.
2. **The tree buys less here than in CAP-153.** The gated files reach `dist` through child sources held in template literals (`import(${JSON.stringify(DIST("…"))})`), so the selector must read string text on purpose either way. With the tree, the regex scan over literal text stays; only the code-level part moves. `builderImports` had no such text half.
3. **The plain-Node design closes the class for comments and fails closed where it can be wrong.** Strings and templates are kept as text (as today); only comments are blanked. A desync that reads code as a string hides nothing, because string text is still scanned. A single- or double-quoted string that reaches a newline, or a template, block comment or regex literal left open at end of file, fails closed. Regex-literal detection uses the usual previous-token rule; on today's closures all 37 regex literals sit where that rule is right (probe above).
4. **A2 holds by construction.** The new scan's references are a union with today's raw scan, which stays unchanged. A closure can only grow, so no run is removed, and criterion 4's byte-identity holds unless the new scan finds an import today's misses, which 7b04cca5 checked (none over 474 files).
5. **It also settles codes.ts:98.** After blanking, a spaced `import (` in code or child-source text joins with a literal argument and fails closed otherwise; the comment is gone. The old drop ("fail closed on a spaced non-literal `import (`") is reinstated.

The TypeScript tree stays the fallback (below), not dropped silently.

## Scores (complexity rubric, F1 to F6)
- **F1 = 1.** `scripts/gate-tier.mjs`, new `test/build/gate-tier-160.test.ts`, appended `test/build/fixture-cache.test.ts`; `test/helpers/fixture-cache.ts` only if OI-160-2 is signed. 3 or 4 files.
- **F2 = 1.** Files, rules and Given/When/Then cases are named. Open: the lexer's code and the regex shapes (engineer's), and criterion 6 (owner). No design gap: the ADR text stands.
- **F3 = 2.** Test integrity: the selector decides which calibration files every T1 skips.
- **F4 = 2.** No precedent. A comment-and-string lexer for TS/JS exists nowhere in `src/`, `test/` or `scripts/` (searched); the repo's precedents parse with `typescript` (`test/helpers/fixture-cache.ts` `builderImports`, `scripts/survey-timeouts.mjs`). The rest (union, fail-closed reasons, `withRepo` temp repositories, the Q8 rows) is known.
- **F5 = 1.** Light unit tests in one layer (`test/build`), synthetic trees and temp repositories, no committed fixtures.
- **F6 = 1.** No signature or schema change: JSON keys `{base, mergeBase, head, run, exclude, reasons}`, the `closure`/`select`/`main` exports and their sync signatures stay; new reason strings only. Callers: the AGENTS.md T1 line and 2 test files; every ticket's T1 reads its output.
- **Sum 8.** Mapping rule 6 (8 to 12) gives **senior**; rule 7 (F3 = 2) holds. Sensitivity: with the TypeScript tree, F4 = 1 and the sum is 7 (mid), but only after the ADR change below.

## Dev tasks (changes to 2bb5366f)
**D1, revised. `scripts/gate-tier.mjs` `references()`:**
- **D1a, the blanking pass (criterion 12).** One pass over the text gives a copy with each comment replaced by spaces (newlines kept, so offsets and line numbers hold). Strings, templates (with `${…}` nesting) and regex literals are kept. It returns a reason instead when a `'` or `"` string reaches a newline, or a string, template, `${`, block comment or regex literal is still open at end of text: `cannot read comments and strings: <state> at line <n>`.
- **D1b, union.** `references()` runs today's patterns on the raw text, unchanged, and the same patterns on the blanked copy; `specs` and `dist` are the union. Today's fail-closed reasons on the raw text stay, and a reason from either scan fails the file closed.
- **D1c, the new rules on the blanked copy** (so a comment can neither hide nor trigger them): H1 (`DIST(` with a non-literal argument outside `import(`), H2 (`constIsDist`: exactly one `const <name> =`, exactly one literal, the `dist/…js` one), H3 (a quoted `dist/<p>.js` followed by more text in the same string), G-c (compact `import{z}from"./m.js"`, `export*from"./m.js"`; spaced `import ("<lit>")` joins, spaced non-literal fails closed), G-d (`require("<lit>")`, `createRequire(…)("<lit>")` join; any other `require(`/`createRequire` fails closed).
- **D1d, an import the pattern cannot finish (criterion 12 backstop, 7b04cca5 option 2).** On the blanked copy, every `import` or `export` token in code must be `import.meta`, an `import(`/`import (` call, a bare `import "<lit>"`, a static form the pattern matched at that offset, an `export` of a declaration, or an `export { … }` with no `from`. Any other fails closed with the file and line. The exact token list is the engineer's; criterion 4 and the D6 probe show it does not fire on today's tree. Example it catches: `import { "a;b" as c } from "./m.js"`.

**D2, add L-2 (criterion 13) to `closure()`:** when a `<stem>.ts` joins the closure (by import or by the dist mapping) and HEAD's tree has `<stem>.js`, queue the `.js` too. It is read and scanned like any member. S22 (an untracked or ignored sibling) still fails closed. The rest of D2 (G-f, S21 over all tracked files, G-b, S22) is as in 2bb5366f.

**D3, add to the new `test/build/gate-tier-160.test.ts`:**
- criterion 12: the two forms of the ticket, each a synthetic closure where only `m.ts` changes; `run` holds G, `reasons` names `m.ts`. Also: the blanked-copy rule does not fire on a `//` inside a string (`"http://x"`), a regex literal with quotes (`/["']/`), or a template with `${"}"}`; an unterminated string at a newline fails closed and names the line; `import { "a;b" as c } from "./m.js"` fails closed (D1d).
- criterion 13: a temp repository where the ticket commit adds `m.js` beside closure member `m.ts`, and one where it edits a committed `m.js`; G runs and `reasons` names `m.js`.
- negative controls stay clean: the codes.ts:98 prose; `const o = { kind: "import" }`; a comment `// see "../../dist/x.js?y"` (H3 must not fire from a comment); the c12 DIST_FN and DIST_CONST forms.
- criterion 4 on the real tree as in 2bb5366f.

**D4 (F4) and D5 (F5, only if OI-160-2 is signed, last commit):** as 2bb5366f, re-anchored to `main`: `NONDETERMINISTIC` is at line 907, G1 at 949, `leakExempt` at `test/helpers/fixture-cache.ts:336`. D5 narrows the shared exemption, so `.git/objects/info/alternates` is scanned for the checkout path too; criterion 6 needs only the destination rows.

**D6, add to the probes:** run the new `references()` over every tracked `.ts`, `.mts`, `.mjs` and `.js` file under `src/`, `test/` and `scripts/` and record (a) no blanking-pass fail-closed reason on any of them, or each named; (b) the specifiers it finds include every one `ts.preProcessFile` finds (TypeScript used in the probe only, never in the script). Then the criterion 4 `cmp` of 2bb5366f. Bound each with `timeout 300` and `--max-old-space-size=4096`.

## Expected E-lines
**0.** Every test change is a new file or an append. These stay unedited: c14's `base does not resolve: no-such-ref`, G8, c12's prose case, L7 and the fix-3 `.git` row (line 2191), `NONDETERMINISTIC`, `contractViolations` and G1, every existing import line, and every line of `gate-tier-qe.test.ts`. An edit to any of them stops for an owner E-line (28e33095).

## Gate (T1) estimate
`scripts/gate-tier.mjs` is a fixed trigger, so this ticket's T1 excludes nothing and runs the T2 file count: about **2200 s** on one core (batch 52 T2 2172 s, plus a few seconds of new light tests), inside the 5400 s kill bound. It does **not** meet the 1200 s per-ticket target; no T1 that touches the selector can. One run, under the suite lock. Criterion 7 adds 4 light files run alone twice each (about 5 min, no lock).

## Owner items and timing
- **OI-160-1** (ADR-0035 §2.4 text): before Done, not before dispatch or merge. The Architect's draft ca2ab72e must be revised before the owner signs: add L-1 (comments are not read; a comment/string reading error and an import the pattern cannot finish fail closed), L-2 (a tracked `.js` beside a closure `.ts` joins), and change "spaced non-literal `import (` ignored" to "fails closed in code; comments are not read". Can run in parallel with the build.
- **OI-160-2** (§1.4, F4 and F5): criterion 6 (D5) waits on it. Ask now, so D5 can land in the same branch. If it is unanswered when the rest is green, the Orchestrator merges without D5 and criterion 6 stays open (not struck) until the owner answers.
- **OI-160-3** (CI-mode check in the AGENTS.md gate form): before Done; no code depends on it.
- **The build can start before any of them is answered.**

## Fallback
If D1a cannot keep criterion 4 (a real closure file fails closed and cannot be fixed by the previous-token rule), the engineer stops and returns the ticket here. The next move is the TypeScript tree, which first needs the Architect's draft and the owner's signature to change ADR-0035 §2.4 "plain Node with no dependencies".

## Dropped
The TypeScript tree in the selector (ADR-0035 §2.4); blanking comments inside template text (child-source comments stay as today; their relative specifiers do not resolve from the file anyway, and `dist` paths are found by the separate dist patterns); a committed oracle test against `typescript` (probe only); `.mjs`/`.cts` siblings; resolving symlinks; a `--debug` flag; `new Worker` and `#` imports; CAP-153 F3; every out-of-scope file. Reinstated from 2bb5366f's drops: a tracked `.js` sibling (criterion 13) and failing closed on a spaced non-literal `import (` (now safe after blanking).

## Floor
Every new rule only adds runs (union, A2); no selection change on today's tree (criterion 4); exit 0 with named reasons on every fail-closed path; HEAD-only reads and `GIT_*` stripping kept; plain Node, no new import; tests never edit the real tree and never use `git stash`; a leak is refused before any cache write and a cache error never fails a test; 0 E-lines, no skip, green in CI mode.

## Overlap
- **CAP-162** (Backlog) edits `test/helpers/fixture-cache.ts` and appends to `test/build/fixture-cache.test.ts`; it keeps the `.git/objects/` exemption unchanged. Conflicts are textual (append at file end; `leakExempt` one line). Order free; whichever lands second re-anchors.
- **CAP-155 to CAP-157** append to `fixture-cache.test.ts` and add builders; criterion 5's real-builder case covers whichever have landed.
- **The suite lock:** this ticket's T1 is a full-count run; it cannot overlap CAP-152's measurement or T1, or CAP-085's heap search.
