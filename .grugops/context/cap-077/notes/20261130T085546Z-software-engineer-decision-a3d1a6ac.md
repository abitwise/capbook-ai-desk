---
id: 20261130T085546Z-software-engineer-decision-a3d1a6ac
kind: decision
by: software-engineer
at: 2026-11-30T08:55:46.943Z
verified_by: 
confidence: high
refs:
  - CAP-077
supersedes: 
seal: sha256:f36390d537dc1645864378f19c88b25e80631fb312106d82676b3f69e8e9e36e
---

Software Engineer (mid) hand-off for CAP-077, subtask cap-077-dev. Branch grugops/ticket-to-pr-CAP-077, head ce11d21, merge-base main fbe71ac. Status: implemented, gate green, ready for In Review. Plan followed exactly (T1 to T4, red first, three commits); no deviation.

## Commits (git log fbe71ac..HEAD)
1. efe603f test(lint): the 185 cases in the new test/lint/core-ambient-process.test.ts (the texts of the Tech Lead note 2cacebf4, verbatim). Every case first asserts 0 fatal messages, then filters by rule id and tag.
2. 5d7cdb7 feat(lint): eslint.config.js only. `coreSyntax` gains the R1 ambient selector (tag `ADR-0002 rule 2, gf-arch46`), `NewExpression:matches([callee.name='WeakRef'], [callee.name='FinalizationRegistry'])` and `MetaProperty[meta.name='import']` (tag `ADR-0002 rule 1, gf-arch46`). `coreProperties` gains `Atomics.wait` and `Atomics.waitAsync` (rule 1 tag). New `processSyntax` with the two ADR selectors (rule 2 tag), used only by the tier (a) `tier()` call as `syntax: [...coreSyntax, ...processSyntax]`. `src/core/codes.ts` and `src/core/result.ts` join the tier (b) `files`.
3. ce11d21 test(lint): the declared change, test/lint/determinism-breadth.test.ts line 170 only, `process.exitCode` -> `process.kill`. The import line 169 is byte-identical; no assertion or test name changes.

## Red first (criteria 9 and 7)
- After commit 1 (fbe71ac config): `npx vitest run test/lint/core-ambient-process.test.ts` gives 128 failed, 57 passed (185). Breakdown of the 128: 70 criterion 2 + 38 criterion 5 + 8 (G7) + 8 (G6) + 2 + 2 (contract modules), as expected. 0 of the 128 failed on a fatal message (126 "expected 0 to be greater than 0", 2 "expected false to be true", read from the vitest JSON report). The 57 passing are the not-refused and control cases.
- After commit 2: the new file is 185 of 185; test/lint is 964 of 965 with exactly one failure, "src/core/book: allows node:process" in determinism-breadth.test.ts (criterion 7 red proof: the unchanged fixture fails on the new config).
- After commit 3: test/lint 965 of 965 (21 files); "src/core/book: allows node:process" and "src/core/artifacts: flags node:process" pass.

## Criterion 7 proof
`git diff` of commit 3 is one line: `-'import process from "node:process";\nexport const a = process.exitCode;',` / `+'import process from "node:process";\nexport const a = process.kill;',`. The import line is unchanged.

## Gate (on ce11d21, clean tree)
- `npm ci`: ok. `npm run lint`: exit 0. `npm run typecheck`: exit 0. `npm run build`: exit 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: exit 0, 173 files, 3781 of 3781 tests passed, 0 skipped, no timeout (so no load-timeout file needed a solo re-run; nothing to record on that).
- `node scripts/check-licences.mjs`: "check-licences: ok (package-lock.json)", exit 0.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings."
- `git diff --stat fbe71ac..HEAD -- src`: empty. Diff touches only eslint.config.js, test/lint/core-ambient-process.test.ts (new) and one line of test/lint/determinism-breadth.test.ts.

## T4: type-aware `npx eslint src` with this branch's eslint.config.js (criterion 11)
Scratch detached worktree at ce11d21 with this checkout's node_modules, `src` swapped to each commit; `node --max-old-space-size=4096`, `timeout 300`. Removed afterwards (not in `git worktree list`).
- grugops/ticket-to-pr-CAP-075 at 7454167 (34 files in src): exit 0.
- grugops/ticket-to-pr-CAP-009 at 07fc6a3 (35 files): exit 0. The branch head has since moved to 8afcd92 (35 files): exit 0 too.
- grugops/ticket-to-pr-CAP-010 at dddab88 (34 files): exit 0.
Nothing in the in-flight branches is refused; no ticket must adapt.

## Notes
- The task named CAP-075 at 7454167; the Tech Lead plan named dab5a87. The branch head is 7454167; that is the commit measured.
- Prettier is applied to both changed JS/TS files (`npm run lint` covers it as the repo defines).
- No background process of mine is running.

Not checked: Node 24.11.0 floor and macOS (lint reads syntax and names, not the runtime); the Security/NFR review of the selectors is still to do (ticket requires it); the one-line fixture change leaves "process.kill" read as a property access, so the allowed-form coverage of the `node:process` import row rests on the criterion 6 cases.
