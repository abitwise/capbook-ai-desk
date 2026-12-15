---
id: 20261215T075959Z-architect-design-decision-ca2ab72e
kind: decision
by: architect-design
at: 2026-12-15T07:59:59.764Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - CAP-150
  - CAP-154
  - CAP-153
  - EPIC-001
  - ADR-0035
  - OI-160-1
  - OI-160-2
  - 11399b9d
  - 2bb5366f
  - 038d8b74
  - affa83b4
supersedes: 
seal: sha256:e237905ebade68e00491596ed52005345d0f5f10497a0f9bd6a77c8d19916809
---

Architect cap160-oi: owner-signable wording for **OI-160-1** (ADR-0035 §2.4) and **OI-160-2** (ADR-0035 §1.4) of CAP-160. These are **drafts only**. ADR-0035 is not edited, and the scribe applies only what the owner signs. Each edit gives the OLD text as it stands in `memory-bank/50-decisions/ADR-0035-gate-tiers-and-heavy-fixture-cache.md` today, and the NEW text verbatim.

Read for this note:
- CAP-160 and BA/PM 038d8b74;
- Tech Lead 2bb5366f;
- my note 11399b9d (context `cap154-qe`);
- QE affa83b4 (context `cap153-qe`);
- `scripts/gate-tier.mjs` and `src/core/codes.ts` at c0910502 (`git show`);
- `test/helpers/fixture-cache.ts` and `test/build/fixture-cache.test.ts` at d9d56161 (/tmp/capdesk-cap153, read only).

No test was run and no code was edited.

**What is not verified yet.** `main` is still 0206dfcb. It does not contain c0910502, d9d56161 or 7ea2a147, so the drafts describe code on those branch heads plus the CAP-160 plan in 2bb5366f. Whether the merged CAP-160 code matches the NEW text is `UNKNOWN - verify`. The scribe re-checks each sentence against the merged `scripts/gate-tier.mjs` and `test/helpers/fixture-cache.ts` before applying it.

## OI-160-1: ADR-0035 §2.4, three edits

**Do 11399b9d (a) and (b) still fit?** Their OLD strings are still verbatim in §2.4, on lines 228 and 236 today. Their NEW strings no longer fit the CAP-160 code:
- **(a) is too narrow.** It does not name the compact forms or the spaced `import (` (G-c), and it does not name `require` or `createRequire` (G-d). It also does not say that a quoted string must *end* in `dist/…js` to map (H3).
- **(b) is too loose.** After H2, the file must have exactly one `const <name> =`, and the initializer must hold exactly one quoted literal of any kind. Under (b), `"…/dist/a.js".replace("a","b")` would still be a recognised form, but the H2 code fails it closed.

Edits 1-b and 1-c below **supersede (a) and (b)**. Edit 1-a is new and covers "Input".

**A mismatch that already exists, found during this review.** The accepted fail-closed bullet says "Exclude nothing (all 5 run)" for every cause. Since CAP-154 (c0910502), the code does this:
- a repository-level fault (the base, git, or dirty files) runs all 5 gated files, through `allRun`;
- a closure form makes `closure()` return a reason for *that* gated file only, so `select()` runs that file. The other gated files keep their selection.

Running only the affected file is sound. Each of the other closures was scanned in full, and a file is excluded only when none of its triggers changed. The code is not wrong, but the text overstates what happens. Edit 1-c records the real behaviour, split into those two groups. CAP-160's G-b (a symlink member) is closure-level, as planned in 2bb5366f D2. S21, S22 and G-f are repository-level.

### Edit 1-a: the "Input" bullet (§2.4, line 221)
OLD:
```
- **Input.** `node scripts/gate-tier.mjs --base <ref>` (the ticket's target branch, local `main`). The script reads `git diff --no-renames --name-only <base>...HEAD`, so a deletion or rename lists both paths, and `git status --porcelain --untracked-files=no`. Its output depends only on the commits (the merge base and HEAD) and the tree at HEAD.
```
NEW:
```
- **Input.** `node scripts/gate-tier.mjs --base <ref>` (the ticket's target branch, local `main`). The script reads `git diff --no-renames --name-only <base>...HEAD`, so a deletion or rename lists both paths, `git status --porcelain --untracked-files=no`, the index flags from `git ls-files -v`, and the file modes of the tree at HEAD. It also looks in the working tree for a `.js` file beside each closure `.ts` file. Its selection depends only on the commits (the merge base and HEAD) and the tree at HEAD. The index flags and the working-tree check can only make it fail closed; they never exclude a file.
```
**Reason.** Under S21 and S22 the selector reads two inputs besides the diff and the porcelain status. The last sentence keeps the "HEAD only" claim true for what gets excluded.

### Edit 1-b: trigger-set item 2 (§2.4, line 228; supersedes 11399b9d (a))
OLD:
```
  2. its static import closure at HEAD over `src/**` and `test/**`. That covers `import … from`, `export … from` and `import("<literal>")`; a `DIST("<literal>")` argument or a `dist/<path>.js` literal maps to `src/<path>.ts`. Today's closures are in Context 4;
```
NEW:
```
  2. its static import closure at HEAD over `src/**` and `test/**`. That covers `import … from` and `export … from`, with or without whitespace around the braces, the `*` and `from`; a side-effect `import "<literal>"`; `import("<literal>")`, also with whitespace before the parenthesis; `require("<literal>")`; and `createRequire(…)("<literal>")`. Any `DIST("<literal>")` call, and any quoted string that ends in `dist/<path>.js`, in a closure file maps to `src/<path>.ts`. Today's closures are in Context 4;
```
**Reason.** It records 11399b9d (a): the side-effect import, any `DIST` call, and any quoted dist literal. It adds the forms CAP-160 brings into the closure: G-c (compact and spaced literal) and G-d (literal `require` and `createRequire`). "Ends in" is the H3 boundary.

### Edit 1-c: the fail-closed bullet (§2.4, lines 233 to 238; supersedes 11399b9d (b))
OLD:
```
- **Fail closed. Exclude nothing (all 5 run) and record the reason when:**
  - the base does not resolve, or a git command fails;
  - tracked files are dirty;
  - an `import(` argument is in no recognised form. The recognised forms are a string literal, `${JSON.stringify(DIST("<literal>"))}`, and `${JSON.stringify(<name>)}` where `<name>` is a `const` bound to a `dist/…js` literal in the same file;
  - a `DIST` or `dist/` reference maps to no existing `src` file;
  - a relative import does not resolve.
```
NEW:
```
- **Fail closed, and record the reason.** Failing closed only adds runs; it never removes one.
  - *All 5 run* when:
    - the base does not resolve, git cannot be run, or a git command fails (the reason says which);
    - tracked files are dirty;
    - any tracked file is marked assume-unchanged or skip-worktree (`git ls-files -v`), in a closure or not; the reason names the path and the flag;
    - an untracked or ignored `.js` file sits beside a closure `.ts` file with the same stem; the reason names the path.
  - *That gated file runs* when its closure holds any of these; the reason names the file and the form:
    - an `import(` argument in no recognised form. The recognised forms are a string literal, `${JSON.stringify(DIST("<literal>"))}`, and `${JSON.stringify(<name>)}` where the file has exactly one `const <name> =` and its initializer (its text up to the first `;`) holds exactly one quoted literal, which is a `dist/…js` literal. Any other initializer is not a recognised form;
    - a `DIST(` call, anywhere in the file, whose argument is not one string literal;
    - a quoted string that holds `dist/<path>.js` followed by more text before its closing quote;
    - a `require(` or a `createRequire` in any form other than the two in item 2;
    - a member that the tree at HEAD stores as a symlink (mode 120000). The link is not followed;
    - a `DIST` or `dist/` reference that maps to no existing `src` file;
    - a relative import that does not resolve.
  - *Ignored, because it is not a reference:* `import` followed by whitespace and `(` whose argument is not a string literal. Comment prose contains this text: `src/core/codes.ts` holds `// positions import (CAP-017)`, and that file is in the p4b and p4b-children closures. Failing closed on it would run both files at every T1, about 590 s more per gate (CAP-160 R-160-1). A real dynamic import spelled that way with a computed argument is a known fail-open form. Adding one edits a closure file, which fires its own trigger at that gate, and the batch's T2 covers the rest ("Loss, stated plainly").
```
**Reason.**
- It records the "all 5 or this file" split that the code has had since CAP-154.
- It adds the CAP-160 fail-closed forms: H1, H2 (replacing 11399b9d (b)), H3, G-d's other forms, G-b, S21, S22 and the G-f wording.
- It states the one form left open on purpose, the spaced non-literal `import (`. The Tech Lead's codes.ts:98 finding shows why failing closed there is wrong: it costs about +590 s on every T1, for a form that already fires its own trigger.
- A side note: §2.5 item 4, "each fail-closed form gives 'exclude nothing'", reads per gated file under 1-c. No edit is proposed there, because it describes single-file synthetic cases.

**Code effect of signing or declining.** None. The CAP-160 code meets the accepted text either way, because a fail-closed rule only adds runs (11399b9d, A2). Signing records the reading. The scribe applies it after CAP-160 merges.

**Suggested owner sign phrase:** "I sign OI-160-1: apply edits 1-a, 1-b and 1-c of Architect note cap160-oi to ADR-0035 §2.4 after CAP-160 merges; they supersede 11399b9d (a) and (b)."

## OI-160-2: ADR-0035 §1.4, two edits

### Edit 2-a, F4: the determinism list (§1.4 builder contract, line 105)
OLD:
```
- It reads no clock, randomness or environment. The guard (1.7) rejects these in builder sources: `Date.now`, a `new Date()` with no argument, `Math.random`, `randomUUID`, `randomBytes`, `performance.now` and `process.env`.
```
NEW:
```
- It reads no clock, randomness or environment. The environment includes facts of the host and of the process, such as the host name and the process id. The guard (1.7) rejects these in builder sources: `Date.now`, a `new Date()` with no argument, `new Date` with no parentheses, `Date()` called without `new`, `Math.random`, `randomUUID`, `randomBytes`, `getRandomValues`, `performance.now`, `process.hrtime` (and `process.hrtime.bigint`), `process.env`, `process.pid` and `hostname()` (as in `os.hostname()`). The guard matches text, so a form inside a comment or a string is rejected too. The list is a floor, not the whole rule: a read it misses still breaks the contract, and §1.7 item 4 is the backstop.
```
**Reason.**
- **The reading criterion 5 asked for: confirmed.** All six new forms fall inside the accepted rule "reads no clock, randomness or environment". `new Date;`, `Date()` and `process.hrtime` are clocks, `getRandomValues` is randomness, and `process.pid` and `os.hostname()` are facts of the run's environment.
- So D4 (the appended `NONDETERMINISTIC_F4` list in the guard test) meets the accepted text whether or not the owner signs. 2-a records the enumerated list.
- The comment-or-string sentence states R-160-2 for builder authors.
- These allowed forms are unchanged, per 2bb5366f D4: `new Date(<arg>)`, `Date.UTC(…)` and `import.meta.url`.

### Edit 2-b, F5: the alternates leak (§1.4 leak check, line 126)
OLD:
```
- The helper refuses to store, and **throws**, which fails the test, when the destination's absolute path or its realpath appears in the result JSON or in any stored file. Files under `.git/objects/` and `.git/index` are not scanned.
```
NEW:
```
- The helper refuses to store, and **throws**, which fails the test, when the destination's absolute path or its realpath appears in the result JSON or in any stored file. Files under `.git/objects/` and `.git/index` are not scanned, except `.git/objects/info/alternates`, which is scanned like any other file. It is plain text, and git reads objects from the paths it lists, so an absolute destination path there would point a restored repository at another run's object store.
```
**Reason.**
- This exemption exists because object and index bytes are binary and compressed: a path inside them is not a usable reference, and scanning them would give false refusals.
- `alternates` is different. It is a plain-text list of object directories that git *follows*.
- A builder that runs `git clone --shared` or `--reference` against a repository under `out` writes the absolute destination path there. A restored entry would then read objects from a removed directory, or from another run's directory. That is exactly the class of fault the leak check exists to refuse.
- At d9d56161, `leakExempt` matches `(^|/)\.git/objects/` and so exempts this file.

**Cost of F5.**
- **Code:** one rule in `leakExempt` (`test/helpers/fixture-cache.ts`), which is 2bb5366f D5. It is the branch's last commit, so a decline drops it cleanly.
- **Tests:** one appended test in `test/build/fixture-cache.test.ts` with three cases (the path, the realpath, and a control with no alternates file that is still stored), plus one QE mutant.
- **Runtime:** one more small file is scanned, only when it exists. That is negligible.
- **Gate:** no extra gate time. The fixture-cache guard is light, and CAP-160's T1 already runs the T2 file count.
- **E-lines:** 0. L7 (`.git/objects/ab/cd` and `.git/index` allowed) stays as it is and still passes.

**Risk of F5.**
- **False refusals: none expected.**
  - A refusal happens only when `alternates` holds the destination path, and such an entry is broken on restore. Every refusal is therefore a real builder bug. The builder fixes it with a relative alternates path, a clone without `--shared` or `--reference`, or `git repack -a -d` followed by removing `alternates`.
  - No builder exists yet (CAP-155 is the first), and QE affa83b4 found none that uses alternates.
  - The match is a plain substring match, the same as for every other scanned file, so this adds no new kind of false refusal.
- **Which way it fails:** a refusal throws and turns the test red, never green. ADR §1.2's "a cache error never fails a test" is untouched, because a leak is a contract error, which §1.2 already excepts.
- **Left open:**
  - an `alternates` entry that points *outside* the destination, such as the host checkout's objects. That is not the destination path, so it is not a leak under §1.4, but it would tie a fixture to host state;
  - `.git/objects/info/http-alternates`;
  - the other `info/*` files.

  All three are dropped in 2bb5366f, and §1.7 item 4 plus a cold T2 and CI bound them. Nested `.git/modules/*/objects/` and bare `*.git/objects/` paths are already scanned, because the exemption needs a `.git/objects/` path segment.
- **If the owner declines:** a builder that writes an absolute alternates path stores an entry that breaks on a warm T1. That usually gives a confusing red. It can give a stale green only if the old destination directory survived, for example after a run was killed. T2 and CI are cold and bound it. The Orchestrator records F5 as an accepted residual, and criterion 6 is struck.

**Recommendation.**
- **Sign both edits.** F5 costs one rule, one test and one mutant. It closes the hole by construction, and its only refusals are entries that could not be restored correctly anyway.
- Declining saves almost nothing, because D5 is already planned as an isolated last commit, and it leaves a residual on the board.
- F4 (2-a) only records a reading the code meets either way.

**Suggested owner sign phrase:** "I sign OI-160-2: apply edits 2-a (F4) and 2-b (F5) of Architect note cap160-oi to ADR-0035 §1.4; CAP-160 criterion 6 stands."

**To decline F5 only:** "I sign OI-160-2 edit 2-a and decline 2-b; strike CAP-160 criterion 6 and record F5 as an accepted residual."

## Board and ADR
- No board move: CAP-160 stays in Ready.
- ADR-0035 and board.md are not edited.
- No new ADR or NFR. These are wording edits to an accepted ADR, applied by the scribe only on the owner's signature (28e33095).
- OI-160-3 belongs to the Orchestrator and is not drafted here.
