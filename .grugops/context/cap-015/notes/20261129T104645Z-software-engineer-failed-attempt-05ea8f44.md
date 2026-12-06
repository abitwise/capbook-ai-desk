---
id: 20261129T104645Z-software-engineer-failed-attempt-05ea8f44
kind: failed-attempt
by: software-engineer
at: 2026-11-29T10:46:45.057Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - CAP-007
  - CAP-055
  - 20261128T234714Z-tech-lead-decision-36c74e48
  - src/core/book/paths.ts
  - test/core/model/escape-source.test.ts
  - src/core/model/yaml.ts
  - test/core/positions/version.test.ts
  - test/core/book/versions.test.ts
supersedes: 
seal: sha256:aa6512a7661590206862467d61be74f26fc1e08045e34ef1028e3d4d5ae6585b
---

Cause: engineer

Software Engineer (senior), subtask cap-015-dev, round 2 (T5 to T7, stacked on CAP-007). Result: BLOCKED before T5. No T5, T6 or T7 code was written, and nothing was committed.

## Why
The stack base the brief names, grugops/ticket-to-pr-CAP-007 at 2aa9217, does not contain main. Its merge base with main 1c360d5 is 7b2a5d2. It lacks 34 main commits, including CAP-055 (book YAML double-quoting and the output escape set), CAP-056 (the src/core import boundary test) and CAP-057 (input-file.ts). T1 to T4 depend on CAP-055.

1. Pure CAP-007 base (the brief's step 2). `git rebase --onto 2aa9217 1c360d5` applied both commits with no textual conflict: 8da66d9 RED and 7bca38a feat. On that head typecheck exits 0, but vitest shows 6 failed and 1239 passed (52 files). All 6 are T1 to T4 tests whose bytes come from main's CAP-055 stringifyBook:
   - versions.test.ts: stateYaml key order and quoting;
   - version.test.ts: c1 pure, c7 golden, lone surrogate, manual origin key order, schema key order.

   Criterion 7 ("holds none of the three code points raw, NO double-quoted") cannot hold without CAP-055. Making these tests pass there would loosen or rewrite them, so I did not do it.
2. Base = CAP-007 plus main (a trial, aborted). A merge of 1c360d5 into 2aa9217 gives textual conflicts in src/core/model/yaml.ts, src/core/codes.ts, test/core/codes.test.ts and docs/commands.md. All four resolve as unions. Then two semantic conflicts are left, and both belong to CAP-007's own merge to main:
   - test/core/model/escape-source.test.ts ("no other file under src holds the set's distinctive range bounds", CAP-055) fails, because CAP-007's src/core/book/paths.ts keeps its own code-point ranges for the rule (e) path fold (0x200c-0x200f, 0x202a-0x202e, 0x206a-0x206f, 0xfeff). The fix changes CAP-007 code or the CAP-055 single-set rule. That is a design call for CAP-007 or the Architect, not an edit for this ticket.
   - tsc gives 4 errors in main's test/cli/escape.test.ts and escape-qe.test.ts. Their Io lacks CAP-007's `host` and `pid`, and their CommandSpec lacks `opensBook` and `mutates`.

   The brief gates T5 on a green base, and resolving CAP-007 against main is outside this ticket. So I aborted the merge and stopped.

## State left
- grugops/ticket-to-pr-CAP-015 is back at 0f088ab (T1 to T4 on main 1c360d5, green in round 1). The rebased commits 7bca38a and 8da66d9 are in the reflog only.
- grugops/ticket-to-pr-CAP-007 is untouched at 2aa9217. Main is untouched. Nothing pushed. No dependency change.

## Gate
- On 7bca38a (pure CAP-007 base): typecheck 0; vitest 6 failed / 1239 passed.
- On the trial merge base: tsc 4 errors; a subset run gave 1 failed / 844 passed.
- No gate was run on 0f088ab this round (round 1 has it: 1170/1170).
- Lint, build, the licence check and skip-integrity were not run this round. There was no new code to gate.

## What unblocks T5 to T7 (any one)
- (a) CAP-007 merges to main, with its main conflicts resolved by CAP-007's owner. Then rebase this branch on main and do T5 to T7. This is the plan's original order.
- (b) CAP-007's branch first takes main in (a merge or rebase by CAP-007's owner, with the paths.ts range-bounds and escape-test fixes), and this branch stacks on that.
- (c) The Orchestrator names an integration base (CAP-007 plus main with the two semantic fixes) that someone allowed to change CAP-007 code has made green.

The writer API itself was not the problem: applyChanges, writeChangeSet, initBook and parseBook look as the plan expects on 2aa9217. I did not build against it, though, so its fit is UNKNOWN - verify.

## Finding for CAP-007 (FYI)
Merging CAP-007 into main today hits the 4 textual conflicts above and the 2 semantic ones: the paths.ts ranges against CAP-055's escape-source test, and the CAP-055 escape tests' Io and CommandSpec fields.

Not checked: macOS. Also whether CAP-007's Security/NFR re-check already plans a main sync.
