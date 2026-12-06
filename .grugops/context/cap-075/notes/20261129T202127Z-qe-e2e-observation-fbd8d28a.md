---
id: 20261129T202127Z-qe-e2e-observation-fbd8d28a
kind: observation
by: qe-e2e
at: 2026-11-29T20:21:27.156Z
verified_by: 
confidence: high
refs:
  - CAP-075
supersedes: 
seal: sha256:6cfa3f4328763916834514a970e0b4c465e3578532ef5d68346c571976e81532
---

# CAP-075 QE re-check (cap-075-qe2): FAIL, BLOCKED_NEEDS_FIX

Branch `grugops/ticket-to-pr-CAP-075`. I reviewed 62a8b11 on 0da8e12 and added one test-only commit, 54d18ea, so the head is now 54d18ea. Inputs: Tech Lead amendment 8fa18a1b, Orchestrator routing 6aaf2c9a, engineer note f16d16b3, Orchestrator re-check 0577e08d, my earlier note cba2f3dd, and criterion 7 in CAP-075.md on `grugops/bootstrap-greenfield-capdesk`. Node 26.12.1 on Linux, yaml 2.9.1. Nothing pushed.

## 1. Gap 1 from cba2f3dd is closed for the measured shape
- My deep-key repro, re-run at 62a8b11 in cold processes (`qe75b-onefile.mjs`, a map used as a key, 0 to 50 warm-up keys, deep 1000 to 1500, plain node): every case was refused or accepted, none threw. Under `--jitless --stack-size=300`, depths 185 to 240 are refused with no `line` (the new guard), and 245 and deeper are refused by compose.
- Warm, in vitest (scratch `qe75b-scratch.test.ts`, not committed), 2 runs, deep 1200 and 1500. Each of these gave exactly one refusal and no throw:
  - parseBook: `the file is not valid YAML` with no line (the toJS guard was hit);
  - loadConfig: one `CONFIG_INVALID`, message `the config file is not valid YAML: the file is not valid YAML`, no field;
  - readHeads (state.yaml): one `FILE_MODIFIED`, `the heads file is not valid YAML`, no line;
  - applyChanges: one `CONFIG_INVALID` at step 1, build never called, book unchanged, lock released;
  - a stored version (parseVersion): one `FILE_MODIFIED`, no line.
- Deep 1000 sometimes parses in a warm worker. That is an accepted file with schema errors, not a failure.

## 2. Gap 5 (HIGH, blocks; a regression from a5ee32c): toJS throws a plain `Error` for an anchor name yaml will not print
- Input, 15 bytes, no alias: `? [&a b x]\n: 1\n` (a no-break space inside an anchor name, on a node inside a map key). The lexer accepts the anchor. `toJS` turns the key into text (`stringifyKey`), and `stringifyProps` then calls `anchorIsValid`, which throws `Error: Anchor must not contain whitespace or control characters: "a b"` (yaml `doc/anchors.js:11-18`).
- The guard re-throws it because it is not a RangeError. So parseBook throws. Through the callers, all 5 threw: loadConfig, readHeads, applyChanges and parseVersion.
- Same result for U+0001, U+3000, U+2028 and U+FEFF in the name, and for a flow key, a flow-map key and a block-sequence key. ASCII `,[]{}` are refused by compose, and a tab splits the name.
- a5ee32c refused all of these (with the wrong alias label). 0da8e12 and 62a8b11 throw. So the branch turns a refusal on main into an exception, against NFR-10.
- The exception message carries file bytes (the anchor name). That goes against NFR-14 if anything prints it.
- Found by a random fuzz (`qe75b-fuzz.mjs`, 500,000 small texts, 2 seeds). It was the only non-RangeError throw found.
- The fix is a Tech Lead call. Options: refuse anchors on nodes inside a collection key, or anchor names that fail `anchorIsValid`, in a visit pass before toJS. Or treat any error from toJS as a refusal. Or take the K1 proposal, which refuses collection keys and so removes `stringifyKey` from the path.

## 3. Gap 6 (HIGH against criterion 7; pre-existing at a5ee32c): yaml's CST parser overflows inside parseDocument, outside every guard
- Input, 5 KB, no alias: `"- ".repeat(2500) + "x\n- y\n"`. At default Node settings, cold or warm, with or without `--jitless`, parseBook throws `RangeError: Maximum call stack size exceeded` from yaml `parse/parser.js` (Parser.step to blockMap/blockSeq to pop, one recursion per level).
- It is not composing and not building values: compose's guard (`compose-node.js:36-42`) never runs, and the toJS guard is not reached.
- Other shapes that throw:
  - from depth 3000 (6 to 40 KB): `? ` + `- `×n + `x\n: 1\n`, a compact sequence then a sibling, and `? `×n + `x\n: 1\n`;
  - block maps with an explicit key or a sibling at depth 3000.
- All 5 callers threw in vitest (2 runs).
- It is identical on a5ee32c, 0da8e12 and 62a8b11, so CAP-075 did not cause it. But criterion 7 says "Given a file with no alias that is nested too deep ... it returns a refusal and does not throw". The NFR-10 line says "a file nested too deep gives exactly 1 refusal, not an exception". This input breaks both.
- Deterministic, so it can be a red test. One fix is to put parseDocument under the same RangeError-only guard.

## 4. Visit passes and other throws (the Tech Lead's open point)
- I tried 20 shapes: flow, block, compact and mixed nesting; keys inside keys; maps and lists as explicit and implicit keys; a deep key with a deep block value. Each ran under `--jitless --stack-size=300` (depth 5-600, 2 passes), `--stack-size=300` with JIT (to 700) and the default stack (to 2400). I also ran each with 0 to 9,000 frames already used (`qe75b-deep2.mjs`, default and jitless).
- No throw came from a visit pass or from toJS, other than gap 5. Every overflow that escaped came from the CST parser (gap 6).
- The visit risk remains unmeasured but I found no case: visit uses 1 to 2 small frames per level, and compose uses 3 to 4 larger ones.

## 5. Criterion 7 tests A-D bite
- On the 0da8e12 source (a git-archive copy with the new test files copied in), A, C and D failed and B passed, plus my new test failed: 4 failed, 1 passed. This matches f16d16b3.
- B pins the re-throw. With the guard changed to catch everything (a scratch mutant of 62a8b11), B failed and A, C and D passed.

## 6. QE commit 54d18ea (new file, deterministic)
- `test/core/model/yaml-tojs-overflow-qe.test.ts`, 1 test. A child process with `--jitless --stack-size=300` scans depths 100 to 400 (a map used as a key) through loadConfig, readHeads, applyChanges and parseVersion. It requires:
  - 0 throws;
  - every result keeps its caller's code (CONFIG_INVALID; FILE_MODIFIED; FILE_MODIFIED);
  - build is never called;
  - some depth is refused by compose with a line.
- Green 3 of 3 runs at 62a8b11 (3 to 9 s). Red on the 0da8e12 source: 49 throws.
- It is the deterministic form of my old deep-key repro through the callers. The warm plain-node repro itself depends on the JIT, so I left it uncommitted. Gaps 5 and 6 have no committed test: they are red, and the fix is not decided.

## 7. No regression in criteria 1-6
- The full suite passes, including my 35 earlier tests (`yaml-alias-refusal-qe.test.ts`, `alias-refusal-qe.test.ts`).
- The alias probe gives the same results as in cba2f3dd.
- Since a5ee32c, the only existing test file changed is `test/core/model/yaml.test.ts` (the declared tightening). The engineer's and QE's files are new.

## Gate at 54d18ea, in the worktree after npm ci (load average 7.7 to 9.9)
- `npm run lint`, `npm run typecheck`, `npm run build` and `node scripts/check-licences.mjs`: all exit 0.
- `npx vitest run --coverage`: exit 0. 129 files, 2498 of 2498 passed, 0 failed, 0 pending, 0 todo. There were no timeouts, so nothing was re-run.
- Coverage printed: all files 98.27 statements, 94.77 branches, 100 functions, 98.67 lines; yaml.ts 100 / 85 / 100 / 100.
- Skip count 0. `skip-integrity.js --skip-count 0` reported "No findings." and exited 0.

## Still carried (unchanged)
- Gaps 2 and 3 (LOW) and gap 4 (INFO) from cba2f3dd, under the owner's K1/K2/K3 decision.
- New, LOW: when a tab ends an anchor name inside a collection key, the key text holds the anchor (`[ &a b x ]`). That is yaml's own key stringify, already covered by gap 3 and K1.

## Scratch (scratchpad, `qe75b-` prefix)
`qe75b-anchor.mjs`, `qe75b-anchor2.mjs`, `qe75b-fuzz.mjs`, `qe75b-cst.mjs`, `qe75b-cst1.mjs`, `qe75b-deep3.mjs`, `qe75b-stage.mjs`, `qe75b-onefile.mjs`, `qe75b-deep2.mjs`, `qe75b-scratch.test.ts`, and copies of a5ee32c (`qe75b-base`), 0da8e12 (`qe75b-qe1`) and the 62a8b11 mutant (`qe75b-mut`).
