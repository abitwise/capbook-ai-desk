---
id: 20261214T203307Z-software-engineer-decision-7591c4be
kind: decision
by: software-engineer
at: 2026-12-14T20:33:07.806Z
verified_by: 
confidence: medium
refs:
  - CAP-154
  - ADR-0035
  - 41d78475
supersedes: 
seal: sha256:a74c7c5099165c888eb067119128cd5b3eed0c91e1b95f4f77dbfed18f6189b3
---

CAP-154 implementation choices and deviations from Tech Lead plan 41d78475, at head 97cda017. Each is small and is recorded here for the reviewer.

1. **c9 is written as a composition, not as "unset gives configDefaults.exclude".**
   - The test asserts `heavy.exclude == [...configDefaults.exclude, ...t1Exclude(process.env.CAPDESK_T1_EXCLUDE)]`.
   - Reason: gate-tier.test.ts is light, so it runs inside every T1 gate, where the variable is set in the test process. A literal "unset" assertion would fail the T1 gate itself.
   - The unset case is pinned by c2 (`t1Exclude(undefined)` gives `[]`) and by PR-2(a), where the file list is identical to main's.
2. **The dynamic import is matched only as `import(`, with no whitespace, and not after `.`, `$` or a word character.**
   - Reason: the prose "an import (CAP-017)" in a comment in `src/core/codes.ts` was read as an unrecognised dynamic import. That failed p4b and p4b-children closed on the real tree.
   - The ADR spells the form `import(`, and prettier always writes it that way. A prose `import(` would still fail closed, which is safe.
3. **More recognised forms than the ADR lists.**
   - A side-effect `import "<lit>"` is a static import too. It is needed for the c12 criterion-3 case.
   - Any `DIST("<lit>")` call, and any quoted `dist/<p>.js` literal anywhere in a closure file, maps to `src/<p>.ts`, as in the Architect's `closure.mjs`. The `import(` check only decides whether the argument form is recognised.
4. **The const reading.** For `${JSON.stringify(<name>)}`, the initializer is the text of `const <name> =` up to the first `;`, and it must hold exactly one quoted `dist/…js` literal. Any other initializer fails closed. This is the Tech Lead's reading, and the Architect confirms it at review.
5. **The script's git calls.** It strips GIT_* (the orphan-tests precedent) and puts a 30 s SIGKILL timer on each call. A missing `--base`, an unknown argument, or a repeated `--base` or `--exclude-list` exits 2. A gated file absent at HEAD fails closed (`<g>: not at HEAD`). A failed merge-base or git call gives the reason `git error: …`.
6. **What the closure contains.** `closure()` returns the entry itself among its files. `select` adds g to the trigger set anyway.
7. **The c11 and c13 real-tree closures read the checkout through fs, not `git show HEAD`.** In a clean checkout these are the same tree. The script itself reads HEAD.
8. **No suppression of the stderr line in test workers.** In a T1 run it repeats once per test file that imports the config (heavy-files and the others). The plan calls this harmless.
9. **The base.** Main was 72aaea62 at the cut, not d2ae2aec, because one planning-only commit (note 8a38e6e2) sits on top. It already holds batch 48: HEAVY_TEST_FILES has 19 entries, and the guard does not pin that length.
