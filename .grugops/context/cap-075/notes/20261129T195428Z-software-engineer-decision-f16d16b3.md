---
id: 20261129T195428Z-software-engineer-decision-f16d16b3
kind: decision
by: software-engineer
at: 2026-11-29T19:54:28.534Z
verified_by: 
confidence: high
refs:
  - CAP-075
supersedes: 
seal: sha256:2e8e29b3b6c82c8c7e088ba831acc2e7a4a09d28caf9c2ebf81cd6f10b260376
---

# CAP-075 fix round (cap-075-dev2): narrow RangeError catch around toJS

Branch `grugops/ticket-to-pr-CAP-075`, head 62a8b11 on 0da8e12. Plan: Tech Lead amendment 8fa18a1b (T7, T6, T5), after QE gap 1 (cba2f3dd). Node 26.12.1, Linux. Nothing pushed.

## Commits
- bdab4ba: test, new file `test/core/model/yaml-tojs-overflow.test.ts` (cases A-D). Committed failing.
- 62a8b11: fix, `src/core/model/yaml.ts`. `doc.toJS()` sits in a try/catch. It catches only `RangeError` (instanceof, no message text), returns `{ok:false, reason:"the file is not valid YAML"}` with no line, and re-throws anything else. One short comment says why.

## Red first (run at bdab4ba, source still 0da8e12)
- A: FAIL, `RangeError: Maximum call stack size exceeded` thrown out of parseBook.
- B: PASS. It is a guard (a TypeError from toJS propagates), green at head, not a red test.
- C: FAIL, the RangeError escaped readHeads.
- D: FAIL, `expected [ 'threw:RangeError', ...(11) ] to deeply equal []`, so 12 depths threw.
- Result: 3 failed, 1 passed (4).

## D depth results (`node --jitless --stack-size=300`, dist build, map as key, depths 100-400 step 5)
- Before the fix: 12 of 61 depths threw RangeError.
- After the fix (scratch scan `c75b-scan.mjs`, same flags):
  - 100-180: ok;
  - 185-240: refused "the file is not valid YAML", no line (the toJS guard);
  - 245-400: refused "the file is not valid YAML", line 1 (compose);
  - none threw.
- D passes after the fix: some depth is ok, some is refused by compose, none throws.

## Gate at 62a8b11 (after npm ci)
- `npm run lint`, `npm run typecheck`, `npm run build`: exit 0.
- `npx vitest run --coverage`: exit 0. 128 files, 2497 of 2497 passed (2493 earlier plus the 4 new). Coverage printed: all files 98.27 / 94.77 / 100 / 98.67 (statements, branches, functions, lines); yaml.ts 100 / 85 / 100 / 100. The load average was about 29 at the start. No timeout occurred, so no re-run was needed.
- `node scripts/check-licences.mjs`: ok, exit 0.
- `npx prettier --check` on yaml.ts and the new test: clean.
- `skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings.", exit 0.

## Deviations
- None from the instruction. The Tech Lead plan also mentioned adding one sentence to the function's doc comment; the instruction said one short comment and no other change, so I added only the inline comment above the catch.
- No existing test file edited; yaml.test.ts:84 untouched. Nothing else changed in src.
- Not touched: board, tickets, queue, QE's two files.
