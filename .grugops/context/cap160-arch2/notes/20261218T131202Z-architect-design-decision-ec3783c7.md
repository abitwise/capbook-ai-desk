---
id: 20261218T131202Z-architect-design-decision-ec3783c7
kind: decision
by: architect-design
at: 2026-12-18T13:12:02.533Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - OI-160-1
  - OI-160-2
  - ADR-0035
  - ca2ab72e
  - a4f88ce6
  - b42376a0
  - 7edb241c
  - 11399b9d
supersedes: 20261215T075959Z-architect-design-decision-ca2ab72e
seal: sha256:6144f286773a4e972e9ee8dd5fa115edeb95dbfe50b2a25408d163cc4603eae5
---

Architect cap160-arch2: **revised owner draft for OI-160-1** (ADR-0035 §2.4), checked sentence by sentence against what CAP-160 built at **3ce1c07f** (`grugops/ticket-to-pr-CAP-160`, `scripts/gate-tier.mjs`, 632 lines), and a **re-check of the OI-160-2 draft** (§1.4, F4 and F5). Drafts only: ADR-0035 and AGENTS.md are not edited, nothing is committed, and the scribe applies only what the owner signs. This note replaces edits 1-a, 1-b and 1-c of my note `20261215T075959Z-architect-design-decision-ca2ab72e` (context `cap160-oi`), which had replaced 11399b9d (a) and (b). Its OI-160-2 part stands, with the updates below. The supersession is recorded on this note; the store folds per context, so ca2ab72e still shows as current in `cap160-oi`. Read it together with this note.

**The two review fixes.** The text also matches the two LOW fixes that code review b42376a0 (`cap160-review`) asked for:
- H3 now fails closed on a template chunk that ends at `${`;
- a block comment that opens on the same line after a `/` read as division now fails closed.

When I wrote this, both were uncommitted edits in the worktree on top of 3ce1c07f (`git diff -- scripts/gate-tier.mjs`: a `more` flag on template chunks, and a `division` offset checked before a block comment is blanked). I read that diff and did not probe it. Whether the final commit matches is `UNKNOWN - verify`, and the scribe checks it against the merged file.

Read for this note: code review b42376a0; engineer a4f88ce6 (`cap160-dev`); Tech Lead 7edb241c (`tl-160-152`); ca2ab72e; ADR-0035 §1.4 and §2.4 on local `main`; `scripts/gate-tier.mjs` at 3ce1c07f in full; `git diff main` at 3ce1c07f for `test/build/fixture-cache.test.ts`; `leakExempt` in `test/helpers/fixture-cache.ts` at 3ce1c07f.

**Probe (scratch only, nothing in the repo touched).** I imported `closure()` from the 3ce1c07f file under Node v26.14.0 and ran it on 23 synthetic one-file trees. Every sentence of the NEW text below that names a 3ce1c07f behaviour matches the result (the two review fixes come from the diff, as said above):
- these join: a spaced `import ("./m.js")`; `require("./m.js")`; `createRequire(import.meta.url)("./m.js")`; `import { "a;b" as c } from "./m.js"`; a committed `y.js` beside `y.ts` (closure `[e.ts, y.js, y.ts, z.ts]`, with `y.js`'s own import followed);
- these stay clean: `// positions import (CAP-017)`; `{ import: 1 }` and `{ export?: string; import?: number }`; `require.resolve("./m.js")`; a compact `import{a}from"./zz.js"` inside template text; `DIST ("core/nope.js")` with a space;
- these fail closed, with these reasons: a spaced `import (name)`, and `"foo import (bar)"` inside a string (`spaced import ( with a non-literal argument`); `createRequire(…).resolve(…)`, `const req = createRequire(import.meta.url)` and `createRequire(fileURLToPath(import.meta.url))("./m.js")` (`createRequire in an unrecognised form`); `"require(x)"` in a string; `"DIST(x)"` in a string; `import x = require("./m.js")` and `export = foo` (`… this reader cannot finish`); `if (a) {}` then `/'/.test(s)` on the next line (`cannot read comments and strings: string at line 2`); `// DIST("core/nope.js")` in a comment (`dist/core/nope.js has no src/core/nope.ts`, the raw scan still reads comments).

No test was run, no worktree file was edited.

## OI-160-1: the NEW §2.4, verbatim

It replaces all of §2.4 on local `main`: lines 220 to 240, from `**2.4 The selector.**` to the end of the `**Node with no diff.**` bullet. The head line ("plain Node with no dependencies"), the Output bullet, trigger-set items 1 and 3, the sentence after them, "Why the HEAD closure is enough" and "Node with no diff" are copied unchanged. The script imports only `node:child_process`, `node:fs` and `node:path`, so "plain Node with no dependencies" still holds.

```
**2.4 The selector.** It is `scripts/gate-tier.mjs`, committed, plain Node with no dependencies.
- **Input.** `node scripts/gate-tier.mjs --base <ref>` (the ticket's target branch, local `main`). The script reads `git diff --no-renames --name-only <base>...HEAD`, so a deletion or rename lists both paths, `git status --porcelain --untracked-files=no`, the index flags from `git ls-files -v`, and the file modes of the tree at HEAD. It also looks in the working tree for a `.js` file beside each closure `.ts` file. Its selection depends only on the commits (the merge base and HEAD) and the tree at HEAD. The status, the index flags and the working-tree check can only make it fail closed; they never exclude a file.
- **Output.**
  - stdout gets one JSON object: `{ base, mergeBase, head, run: [...], exclude: [...], reasons: { <gated file>: [<matched paths>] | "<fail-closed reason>" } }`.
  - `--exclude-list` prints only the comma-joined `exclude`, for `CAPDESK_T1_EXCLUDE`.
  - It exits 0 when it decided, and non-zero only on a usage error.
- **The trigger set of a gated file** is the union of:
  1. the file itself;
  2. its static import closure at HEAD over `src/**` and `test/**`, read as the next bullet says. That covers `import … from` and `export … from`, with or without whitespace around the braces, the `*` and `from`, and with a quoted name such as `import { "a;b" as c } from "<literal>"`; a side-effect `import "<literal>"`; `import("<literal>")`, also with whitespace before the parenthesis; `require("<literal>")`; and `createRequire(<argument>)("<literal>")`, where the argument holds no parenthesis. Any `DIST("<literal>")` call, and any string or template text that ends in `dist/<path>.js`, in a closure file maps to `src/<path>.ts`. When `<stem>.ts` is in the closure and the tree at HEAD has `<stem>.js`, that `.js` file joins the closure too and is read like any other member. Today's closures are in Context 4;
  3. fixed paths: `package.json` (which holds `engines.node` and the dependency ranges), `package-lock.json` (yaml, vitest and typescript versions), `tsconfig.json`, `tsconfig.build.json`, `vitest.config.ts`, `test/helpers/build-dist.ts`, `scripts/gate-tier.mjs` and `test/build/gate-tier.test.ts`.

  A gated file is excluded only when no changed path is in its trigger set. Each file joins on its own triggers: a change to `src/core/positions/version.ts` brings in p4b and p4b-children, not p4b-2.
- **How a closure file is read.** Each file is read twice. Its references are the union of both reads, so a closure only grows, and a reason from either read fails the file closed.
  - The first read is the CAP-154 scan of the raw text, unchanged. It reads comments too, so comment text can still add a member or fail the file closed.
  - The second read works on a copy with every comment blanked out. Strings, template text and regular-expression literals are kept in that copy, and the `DIST(`, `require(`, `createRequire(`, spaced `import (` and `const` rules below are scanned there. Every `import` and `export` word outside comments, strings, template text and regular expressions must be a form the reader can finish: `import.meta`, `import(` or `import (`; a property key such as `import:` or `export?:`; an `export` of a declaration, such as `export const` or `export type <name>`; an `export [type] { … }` with no `from`; a side-effect `import "<literal>"`; or a static form read to its `from "<literal>"`. That check reads a copy with the bodies of strings blanked too, so a `;` or a `from` inside a string can neither cut a statement short nor fake one. A comment can neither hide a reference from the second read nor fire one of its rules.
  - Where the reader can be wrong, the file fails closed: a `'` or `"` string or a regular-expression literal that reaches a newline; a string, template, `${`, block comment or regular-expression literal still open at the end of the text; and a block comment that opens later on the same line as a `/` the reader took as division. The reader takes a `/` directly after `)`, `]`, `}`, a quote, a number or an identifier other than a keyword such as `return` as division, so a regular-expression literal there is misread. No regular-expression literal stands there in today's closures. Such a misread can still hide the rest of that one line from the second read; the first read is not affected.
- **Why the HEAD closure is enough.** If a change moves a file out of a closure, then some import link on the old path changed. The first changed link is a file that is still reachable at HEAD and is in the diff, so the trigger fires.
- **Fail closed, and record the reason.** Failing closed only adds runs; it never removes one.
  - *All 5 run* when:
    - the base does not resolve, git cannot be run, or a git command fails (the reason says which);
    - tracked files are dirty;
    - any tracked file is marked assume-unchanged or skip-worktree (`git ls-files -v`), in a closure or not; the reason names the first such path and its flag. So a sparse checkout, which marks every file outside its cone skip-worktree, runs all 5 at every T1;
    - an untracked or ignored `.js` file, one the tree at HEAD does not hold, sits beside a closure `.ts` file with the same stem; the reason names the path.
  - *That gated file runs* when the gated file is not at HEAD, or when its closure holds any of these; the reason names the closure file and the form:
    - an `import(` argument in no recognised form. The recognised forms are a string literal, `${JSON.stringify(DIST("<literal>"))}`, and `${JSON.stringify(<name>)}` where the file has exactly one `const <name> =` outside comments, and its initializer (its text up to the first `;` outside a string, template text or regular expression) holds exactly one literal, a string or one piece of template text, which is a `dist/…js` literal. Any other initializer is not a recognised form. Only literals are counted, so code around the one literal that adds no other literal is accepted, such as `pathToFileURL(path.resolve(…))`, `"../dist/a.js".replace(/a/, b)` or `c ? "../dist/a.js" : other`, and the name maps to that literal's `src` file;
    - a spaced `import (` whose argument is not one quoted string literal;
    - a `DIST(` whose argument is not one quoted string literal. A member call `.DIST(` is not this form;
    - a string or template text that holds `dist/<path>.js` followed by more text before its end, or template text that holds it and continues with a `${`;
    - a `require(` whose argument is not one quoted string literal; and any `createRequire(` not called at once with one, including `createRequire(…).resolve(…)` and a `createRequire(…)` bound to a name;
    - an `import` or `export` the reader cannot finish, such as `import x = require(…)` or `export =`;
    - comments and strings the reader cannot read, as above;
    - a member that the tree at HEAD stores as a symlink (mode 120000). The link is not followed;
    - a `DIST` or `dist/` reference that maps to no existing `src` file;
    - a relative import that does not resolve.
  - The spaced `import (`, `DIST(`, `require(` and `createRequire(` rules read the text of strings and templates as well as code, so the same text inside a string also fails the file closed. Comments are blanked first: the comment `// positions import (CAP-017)` in `src/core/codes.ts`, which is in the p4b and p4b-children closures, adds nothing and fails nothing.
  - *Not read, and not failed closed:* a static form with no whitespace (`import{a}from"<literal>"`) inside template text; a `dist` path built in a template from non-literal parts, such as `` `${d}/dist/${name}.js` ``; a `DIST (` with whitespace before the parenthesis; and `require.resolve(…)`, which resolves a path and loads nothing. Adding one of these edits a closure file, which fires that file's own trigger at that gate, and the batch's T2 covers the rest ("Loss, stated plainly").
- **Node with no diff.** A host Node upgrade changes no file. Rule: when `node -v` differs from the Node named in the last T2 record, the next gate runs as T2. That T2, and CI on its `26.x` latest, carry the ADR-0001 gf-arch50 "a yaml or Node upgrade must re-run the P4 calibration" rule. A yaml upgrade always changes `package-lock.json`, so it always fires.
```

**Side note, unchanged from ca2ab72e:** §2.5 item 4 ("each fail-closed form gives 'exclude nothing'") reads per gated file. No edit is proposed, because it describes single-file synthetic cases.

## What changed from ca2ab72e, and where the earlier draft and the code differ

1. **Spaced `import (` with a non-literal argument.** ca2ab72e said it was *ignored* because of the comment at `src/core/codes.ts:98` (R-160-1, about +590 s per T1). The code now **fails it closed**. The comment is blanked before that rule runs, so codes.ts:98 costs nothing; the probe and a4f88ce6's negative control both confirm it. The "Ignored" bullet is removed. The rule also reads string text: `test/cli/positions-import-heap.test.ts:463` (a test title) would fail closed if it ever joined a closure. It is in none today (a4f88ce6 D6).
2. **L-1 added** (the "How a closure file is read" bullet). It covers the two reads, their union, the comment blanking, and failing closed where the reader can be wrong. **Correction to Tech Lead 7edb241c's wording "comments are not read":** the raw scan still reads comments, so comment text can still add a member or fail a file closed (probe: `// DIST("core/nope.js")` fails closed). The new rules do not see comments. The draft says exactly that.
3. **L-2 added** to trigger-set item 2: a committed `<stem>.js` beside a closure `.ts` joins and is read. The untracked or ignored case stays all-5 (S22).
4. **The three forms from a4f88ce6:**
   - the quoted-name static import joins (item 2);
   - the property-key exemption `import:` / `export?:` is in the list of forms the reader can finish;
   - `createRequire(…).resolve(…)` fails closed (fail-closed list).
   
   a4f88ce6 also names `export [type] { … }` with no `from`, which is in the same list.
5. **`createRequire(…)("<literal>")` was too loose in ca2ab72e.** The code joins it only when the argument holds no parenthesis (`[^()]*`). `createRequire(fileURLToPath(import.meta.url))("…")` and a `createRequire(…)` bound to a name both fail closed (probe). The text now says so.
6. **H1 was wrong in ca2ab72e** ("anywhere in the file"). It is read outside comments, string text included, and a `.DIST(` member call is not the form (a4f88ce6 deviation 3).
7. **H2 refined, and review point 3 added.**
   - The `const <name> =` count is outside comments.
   - The initializer ends at the first `;` outside a string, template text or regex.
   - The one literal may be a string or one piece of template text (the code counts template chunks).
   
   - Only literals are counted, as in 11399b9d's H2. So `pathToFileURL(path.resolve(…))` (the real p4b-qe initializer), `"../dist/a.js".replace(/a/, b)` and `c ? "../dist/a.js" : other` are all accepted, and they map to the literal's `src` file. The text now says this.
   
   The raw scan's older const check still applies too, as part of "a reason from either read".
8. **H3: "quoted string" became "string or template text",** because the code checks template chunks as well. Per the review fix (b42376a0 point 1), template text that holds `dist/<path>.js` and continues with `${` fails closed. In the uncommitted fix this holds for any `dist/…js` in such a chunk, not only one at its end.
9. **Fail-closed forms added that ca2ab72e did not list:**
   - an `import`/`export` the reader cannot finish (D1d);
   - comments and strings the reader cannot read (D1a);
   - the gated file not at HEAD. This is CAP-154 behaviour that was never written down.
10. **Input:** the dirty-status check is also a non-HEAD input. "Can only make it fail closed" now names it with the index flags and the working-tree check.
11. **Reader limits, review point 2.** A block comment that opens after a `/` read as division, on the same line, now fails closed. That closes the one misread that escaped the line (a regex body holding `/*`).
    - The engineer's a4f88ce6 claim that a misread "can only fail closed or blank less" was wrong. It could blank more, through `/*`.
    - After the fix, a misread can at most hide the rest of its own line from the second read, through a `//` or a quote. The text says that.
12. **S21, review point 5.** The check covers every tracked file, so a sparse checkout runs all 5 at every T1 (fails closed). The text says so.
13. **A new "Not read, and not failed closed" bullet** names four forms the code neither reads nor fails (the first three from my probe, the fourth from review b42376a0):
    - a compact static form inside template text (a4f88ce6 deviation 2);
    - `DIST (` with a space;
    - `require.resolve`;
    - a `dist` path built in a template from non-literal parts, `` `${d}/dist/${name}.js` `` (review point 1, related). I chose to **name it rather than fail it closed**. It is an H1-like residual at base and at the candidate. Child sources in today's tree use `import(${JSON.stringify(DIST(…))})`, which is read. Adding the form edits a closure file, which fires its own trigger, and T2 bounds the rest.
    
    Review point 4 (compact form in template text) is the first item of that bullet.
14. **Unchanged and re-confirmed:**
    - the S21 and S22 all-5 rules (S21 reports the first flagged path; S22 is checked only for closures that are lists);
    - G-b closure-level;
    - G-f: only the first `rev-parse` can say "git could not be run", and later failures say `git error: …`, which "a git command fails" covers;
    - JSON shape and exit codes;
    - "plain Node with no dependencies".
15. **The edit format changed.** ca2ab72e gave three OLD/NEW edits. This draft gives one whole-section replacement, because the new reading bullet sits between existing bullets. The OLD is lines 220 to 240 of the ADR on local `main` as they stand. ca2ab72e's OLD strings are still verbatim there.

**Code effect of signing or declining OI-160-1: none.** The code at 3ce1c07f reads a superset of what the accepted text names, and every new rule only adds runs. So it meets the accepted §2.4 either way. Signing records what the selector does. The scribe applies the text after CAP-160 merges, re-checking it against the merged file.

**Suggested owner sign phrase:** "I sign OI-160-1: replace ADR-0035 §2.4 with the NEW text in Architect note cap160-arch2 after CAP-160 merges; it supersedes edits 1-a to 1-c of ca2ab72e and 11399b9d (a) and (b)."

## OI-160-2: re-confirmed, with three factual updates

Edits 2-a (F4) and 2-b (F5) in ca2ab72e stand verbatim, with the same recommendation and the same sign phrases. Re-checked:
- **OLD strings:** both are still verbatim on local `main`, at §1.4 line 105 (determinism list) and line 126 (leak check).
- **2-a (F4) against 3ce1c07f:**
  - The appended `NONDETERMINISTIC_F4` rejects exactly the six new forms 2-a names: `new Date` with no parentheses, `Date()` without `new`, `process.hrtime` (and `.bigint`), `getRandomValues`, `process.pid`, and `hostname(`.
  - The allowed forms pass: `new Date(0)`, `new Date("2020-01-01")`, `Date.UTC`, `import.meta.url` and `toDate(x)`.
  - The regexes run on the whole source text, so "a form inside a comment or a string is rejected too" is true.
  - The §1.4 list (`NONDETERMINISTIC`) is unedited.
- **Update 1:** the real-builders case is vacuous today. `test/helpers/heavy-builders/` does not exist at base 0bf5db89 (a4f88ce6). 2-a's text does not depend on this.
- **Update 2:** F5 is **not built**. At 3ce1c07f, `leakExempt` is still `/(^|\/)\.git\/objects\//` or `.git/index$`, so `.git/objects/info/alternates` is still exempt. Criterion 6 waits on the signature. If signed, D5 goes on as a fourth commit on top of 3ce1c07f, still the branch's last. Cost and risk are as in ca2ab72e.
- **Update 3:** no builder exists to use alternates, because there are no builders yet.

## Plain-language summaries for the owner

**OI-160-1 (ADR-0035 §2.4, the gate selector's rules).** The ADR explains how the gate script decides which of the five slow calibration test files a ticket may skip. CAP-160 made that script stricter, and the ADR text now lags behind it. The script now reads each file twice: once as before, and once with comments removed. A comment can therefore no longer hide an import or set off a false alarm. A committed `.js` copy next to a watched `.ts` file is now watched too. Wherever the script meets code it cannot read with certainty, it runs the test instead of skipping it. The new text describes exactly this, and also names the three spellings the script still does not read. Signing changes no code and adds no gate time; it makes the written rule match the script. If you decline, the ADR describes a looser script than the one in use. That is safe, because the script only runs more tests than the text asks for, but the next reader will be misled.

**OI-160-2 (ADR-0035 §1.4, the test-fixture cache).** This item has two parts.
- **F4.** The list of banned non-repeatable calls in fixture builders grows by six more spellings of the clock, randomness, the host name and the process id. They all fall under the rule you already accepted, and the tests already enforce them, so signing only writes the list down.
- **F5.** This closes a small gap in the cache's leak check. Git keeps a tiny text file, `alternates`, that tells a repository to borrow data from another folder, and the leak check skips it today. With F5, the cache refuses to store a fixture whose `alternates` file points at the temporary folder it was built in. Reusing such a fixture would break, or quietly read leftovers from an earlier run. F5 costs one rule, one test and one mutant, with no extra gate time. Signing lets the engineer add it as the branch's last commit (criterion 6). Declining strikes criterion 6 and records the gap as an accepted residual.

## Board and ADR
- No board move.
- ADR-0035, AGENTS.md and board.md are not edited. Nothing is committed.
- No new ADR or NFR.
- OI-160-3 is the Orchestrator's and is not drafted here.
