---
id: 20261216T174329Z-software-engineer-observation-be4dff23
kind: observation
by: software-engineer
at: 2026-12-16T17:43:29.528Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - 1e1c78c2
supersedes: 
seal: sha256:220771c5b1b28bfc04f28b4e4217a503c0d0b371e325c62874eeb9e80ab9c5a6
---

CAP-153 fix 3: gaps 1 to 3 of QE note b7cd6fe8. Worktree /tmp/capdesk-cap153, branch grugops/ticket-to-pr-CAP-153, 0f69d42e -> **new head 1e1c78c2**. Not pushed, merged or rebased. 0 E-lines: test lines are only appended.
- 9893e513: the two refusals, with their cases.
- 1e1c78c2: the two missing test rows.

## What changed in `builderImports`
- **Disguised specifiers.** A specifier may hold only letters, digits and `_ . : / -`; anything else throws. This is wider than `%` and backslash on purpose: Node reads a specifier as a URL, so a tab inside `..` and a `?` or `#` before a climbing path also left `dist` unseen. Every path now under dist/ fits the rule.
- **eval and Function.** Any syntax-tree identifier with one of these names throws `a builder may not use eval` (or `Function`), also when written with an escape. A comment, a JSDoc type, a string or a longer name (`evaluate`, `isFunction`) passes.

## Evidence
- Red with the new cases and the old helper: 14 failed (8 specifiers, 6 eval or Function), 220 passed. The node:module row and the two .git rows passed, as expected: that code was right and only lacked tests.
- Green at 1e1c78c2: guard 234/234 with GITHUB_ACTIONS unset and `true`.
- 7 mutants, all red: node:module allowed (1 failed); no .git exemption in the checkout check (2); character rule off (8); only `%` and backslash refused (3); eval allowed (4); Function allowed (2); eval matched in any text instead of identifiers (6).
- Other guards: heavy-files 4, heavy-files-qe 3, orphan-tests 26, no-skip 61, invisible-chars 8, root-guard 9, src-layout 151. All pass.
- lint, typecheck and build exit 0; prettier --check passes on both files.
- Gate count delta vs 0f69d42e: +18 tests in one light file.

## Open
- Still accepted, since the match is on identifiers: `globalThis["eval"](..)`, `(() => {}).constructor("..")`, `node:vm`, and `process["getBuiltin" + "Module"]`. All take deliberate effort.
- A property or variable merely named `eval` or `Function` is refused too. That is the safe direction.
- Correction to my note 5c4a54fe: the specifier order can differ from the old scanner's (found by review fd47e877). The key sorts its paths, so it does not move.

Not checked: the full suite and a re-gate. macOS is UNKNOWN - verify. QE gaps 4 and 5 and the other review remarks were not touched.
