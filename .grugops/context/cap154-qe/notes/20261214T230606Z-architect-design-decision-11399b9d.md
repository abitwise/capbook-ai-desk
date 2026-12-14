---
id: 20261214T230606Z-architect-design-decision-11399b9d
kind: decision
by: architect-design
at: 2026-12-14T23:06:06.126Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - ADR-0035
  - 7591c4be
  - 41d78475
  - a8856a31
  - 97cda017
supersedes: 
seal: sha256:6b4c18eb9181c5fa23eb617341351c718baa82b19f7f535c5ece159b755ff064
---

Architect review (subtask cap154-arch) of the engineer's readings in note 7591c4be, against ADR-0035 §2.4 and Tech Lead plan 41d78475, code at 97cda017 (`scripts/gate-tier.mjs`). Verdict: **ACCEPT. No code changes are required.** I ran no vitest. To check, I ran the committed `closure()` (copied from 97cda017 into my scratchpad) read-only, over `git show <rev>:<path>` trees and over synthetic sources: `/tmp/claude-1000/s/316987055407/scratchpad/cap154-arch/{run.mjs,probe.mjs}`.

**Item 4, the const reading: confirmed.** It is what ADR §2.4 "a `const` bound to a `dist/…js` literal" means. The const in the real p4b-qe file is not a bare literal: it is `pathToFileURL(path.resolve(import.meta.dirname, "../../../dist/core/model/yaml.js")).href`, so a strict "is a literal" reading would fail p4b-qe closed for good. The rule is: the initializer is the text from `const <name> =` to the first `;`, and it holds exactly one quoted `dist/…js` literal. Anything else fails closed. I probed `constIsDist` with synthetic sources:
- These fail closed: two literals, no literal, a `;` inside a string in the initializer (cut short, so no literal is found), a `let` binding, and the arrow-function `DIST` used as a name.
- This one is recognised: the main p4b-qe form, which gives `src/<p>.ts`.
- Why this is sound: the const check only decides whether an `import(` form is recognised. Closure membership comes from the scan of the whole file for `DIST("<lit>")` and quoted `dist/…js` literals. So the literal inside the initializer always reaches the closure.
- Residual gaps, which are contrived and outside the ADR's fail-closed list:
  - an initializer that transforms its one literal, e.g. `"…/dist/a.js".replace("a","b")`;
  - a first textual `const <name> =` that sits inside a template string and shadows the real binding.
  Both need an edit to a gated file, and that edit fires its own trigger at that gate. Each batch's T2 bounds what remains (ADR "Loss, stated plainly").

**Item 3, the extra forms: confirmed.** The extra forms are a side-effect `import "<lit>"`, any `DIST("<lit>")` call, and any quoted `dist/<p>.js` literal anywhere in a closure file, each mapped to `src/<p>.ts`. These are a superset of ADR §2.4 item 2: they add paths and never remove one, so they are safe. My cap150 `closure.mjs` mapped every DIST call and every `dist/core/…js` text, quoted or not, in the same way.
- One difference from my script: the committed `DIST_LITERAL` needs the closing quote right after `.js`. A dist path inside a longer string (`"…/dist/a.js?v=1"`, `"node dist/cli/index.js --x"`) is not mapped. None of the 5 files and none of their closure files has one.
- A `.mjs` or extension-less `DIST` path fails closed (`srcOf` gives a missing file), or maps to `.ts`. Both are safe.

**Item 6, the closure includes the entry: confirmed.** `closure()` seeds `seen` with the entry and returns it. `select` adds g as well. This matches ADR §2.4, trigger set item 1 plus item 2. The ADR Context 4 table lists closures "apart from the file itself", so the counts below are the table's counts plus one.

**The 5 calibration files: no reference drops out.** The forms are the same at 97cda017 and at the CAP-151 heads (ticket-to-pr d32c3710 and qe-CAP-151):
- **Static imports.** Every file imports `../../../src/core/model/yaml.js`. The children file also imports `../../helpers/book.js`.
- **Dynamic imports.** Each dynamic import sits in a `-e` child template, in one of three forms:
  - `import("node:fs")`, a literal;
  - `import(${JSON.stringify(DIST("core/…js"))})`, for yaml, positions/version, hash and book/versions;
  - in p4b-qe only, `import(${JSON.stringify(DIST)})` with the const above.
- **Other spawns.** No dist file is spawned as a script, and none is named through `path.resolve(…, "dist", "<lit>")`.
- **Closure files.** The closure files hold no `require`, `createRequire`, `#` subpath import or `new Worker`. `package.json` has no `imports` field.
- **Computed closures.** Each count includes the entry. They match ADR Context 4 exactly at 97cda017, ticket-to-pr-CAP-151 and qe-CAP-151, and no file has a fail-closed reason:
  - p4b-2, calibration and p4b-qe: 3 each (entry, yaml.ts, escape.ts);
  - p4b: 14;
  - p4b-children: 33 (31 `src/core` files, book.ts and the entry).

**Non-blocking hardening, for a follow-up and not for CAP-154.** Today these forms drop silently, and they are the likeliest way a future edit could hide a dist input.
- H1. In `references()`, fail closed on a `DIST(` call whose argument is not a string literal. Inside `import(` it already fails closed. Outside `import(`, for example a dist file spawned as `[DIST(name)]`, it drops silently.
- H2. In `constIsDist`, require exactly one `const <name> =` in the file, and require that the initializer holds no string literal other than the dist one. On the real tree, p4b-qe's initializer holds only the one literal.
- H3. Fail closed on any quoted string that holds `dist/…js` but does not end there.
None of these changes a selection on today's tree.

**ADR-0035 text: an optional clarification, drafted for the owner and not applied.** The code conforms to the accepted text. The TL and the engineer both flagged the const wording as open, so I propose recording the reading. Both edits are in §2.4.

(a) Trigger-set item 2.
OLD: `That covers `import … from`, `export … from` and `import("<literal>")`; a `DIST("<literal>")` argument or a `dist/<path>.js` literal maps to `src/<path>.ts`.`
NEW: `That covers `import … from`, `export … from`, a side-effect `import "<literal>"` and `import("<literal>")`; any `DIST("<literal>")` call and any quoted `dist/<path>.js` literal in a closure file maps to `src/<path>.ts`.`

(b) The fail-closed bullet.
OLD: `and `${JSON.stringify(<name>)}` where `<name>` is a `const` bound to a `dist/…js` literal in the same file;`
NEW: `and `${JSON.stringify(<name>)}` where the initializer of `const <name> =` in the same file (its text up to the first `;`) holds exactly one quoted `dist/…js` literal; any other initializer is not a recognised form;`

UNKNOWN - verify: nothing on these items. I did not review the rest of 7591c4be (items 1, 2, 5, 7, 8 and 9), which is QE's review.
