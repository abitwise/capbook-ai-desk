---
id: 20261129T194102Z-qe-e2e-observation-cba2f3dd
kind: observation
by: qe-e2e
at: 2026-11-29T19:41:02.037Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - ADR-0001
supersedes: 
seal: sha256:30fe6aac770f00f504f1aa48cec13683628a7380c347129e32cff9c606c6831c
---

# CAP-075 QE result (cap-075-qe): FAIL, BLOCKED_NEEDS_FIX

Branch `grugops/ticket-to-pr-CAP-075`. I reviewed 3cbbcb9 on a5ee32c and added QE commit 0da8e12, so the head is now 0da8e12. Inputs: Tech Lead plan 38d5c3a4, Orchestrator decision c8063e19, engineer note f3fc88ed, Orchestrator re-check c03d009f. Rule: the ADR-0001 lines marked "(gf-arch42, owner-approved 2026-11-29)" and "(gf-arch43, correction)". Node 26.12.1 on Linux. Nothing pushed.

## Gap 1 (HIGH, blocks): toJS can still throw without an alias, so removing the catch is a regression
The ticket allowed the catch to be removed "unless ... toJS can still throw without an alias". The Tech Lead ruled that it cannot. That ruling is wrong for a deeply nested collection used as an explicit key.
- Input, no `&` or `*` in it: 20 warm-up keys `? {a: {a: ... (300 deep) ... }}\n: i\n`, then one key nested 1000 to 1500 deep. The file is 13 to 38 KB, well under the 16 MiB read bound.
- At head, `parseBook` throws `RangeError: Maximum call stack size exceeded`. The stack shows doc.toJS, then yaml's stringifyKey, then stringify/stringifyString.js:285 (plainString), then stringifyCollection.js. Compose and the three visit passes succeed. The key stringify uses more stack per level than compose does.
- At a5ee32c, the old catch refused the same input with `the file uses too many YAML aliases`. That label is wrong, but the call did not throw.
- Plain node, a cold process for each case, with `node qe75-onefile.mjs <root> <warm> 300 <deep>`:
  - head throws for warm 5 with deep 1200 and 1500, for warm 20 with deep 1200 and 1500, and for warm 50 with deep 1000, 1200 and 1500;
  - base refused every one of these cases.
- In vitest, scratch test `qe75-deepkey-scratch.test.ts` (not committed):
  - head: 4 of 6 failed in each of 2 runs. The failures were parseBook (deep 1200 and 1500), readHeads on state.yaml, and applyChanges at step 1 through loadConfig on config.yaml. loadConfig called alone passed;
  - base: 6 of 6 passed.
- Effect: the callers that should return one specific refusal throw instead. These are config.yaml (CONFIG_INVALID), state.yaml (FILE_MODIFIED) and stored versions through parseVersion and storeScopedVersion. That breaks NFR-10. The writer still releases its lock (finally), and the book is unchanged because the throw comes before any write.
- The result depends on JIT warm-up: a cold single deep key gets compose's RESOURCE_EXHAUSTION refusal instead. Values nested to the deepest composable depth do not throw. That part of the Tech Lead's measurement holds.
- The fix (keep a catch around toJS with a correct fixed reason, or another guard) is a Tech Lead or Architect call. I made no production change.

## Criteria against tests (all green at head)
- C1: covered in `test/core/model/yaml-alias-refusal.test.ts` with exact toEqual on every bullet, plus `yaml.test.ts:84`. PASS.
- C2: covered in `test/core/book/alias-refusal.test.ts`: loadConfig gives exactly one error at line 6, and applyChanges never calls build and leaves the snapshot unchanged. PASS.
- C3: readHeads gives one FILE_MODIFIED with no field and no line. PASS. The dev test uses a tempDir book; my QE test adds the same case on an init book.
- C4: covered in `test/core/positions/alias-refusal.test.ts`. readVersion passes the hash check. Then parseVersion and storeScopedVersion each give exactly one FILE_MODIFIED, and the snapshot is unchanged. PASS.
- C5a, C5b and C5c: PASS. The dev test names the 4 init files. My QE test finds them by walking the book: config, state, instruments and unknowns.
- C6: ZZMARK is absent from every result in C2 to C4. PASS.
- Red first, re-checked by me: I ran the branch's 4 test files against the a5ee32c source (a git-archive copy). 13 failed: 12 of the 21 new tests (7 of 13 model, 3 of 4 book, 2 of 4 positions) plus the tightened `yaml.test.ts` bomb. This matches f3fc88ed.

## Alias forms and order (probe `qe75-probe.mjs`; pinned in 0da8e12)
- Each of these is refused with the alias reason at the alias's line:
  - an alias as a key, explicit or implicit;
  - in a flow map, as key or value, and in a flow sequence;
  - nested 6 deep;
  - an alias to a scalar, a map or a list;
  - an undefined alias;
  - a top-level alias, a self-referential alias;
  - in a CRLF file, after a BOM, and on a multi-line flow sequence line.
- An alias in the second of two documents gives `the file holds more than one YAML document` at line 2 first.
- Accepted: an anchor with no alias, an anchor on a key, an anchor on a map, and `*x` or `&x` inside quotes, in a comment or in a block scalar.
- `<<: *x` gives the merge reason.
- Order checked at head:
  - a core tag (`!!str`) after the alias wins at its own line;
  - a merge key after the alias wins, and a merge key after both a surrogate and an alias wins;
  - a surrogate after the alias wins over the alias;
  - the CAP-072 anchored surrogate is still reported at line 1.
- No anchor name appears in any reason.

## Callers on a5ee32c
The only parseBook callers are config.ts:218, versions.ts:120 (readHeads) and version.ts:189 (parseVersion), the last reached through store.ts:53/62.
- config: CONFIG_INVALID with the line, for an alias in a flow map, an alias as a key and an undefined alias.
- state: FILE_MODIFIED, for an alias as a key or in a flow map, and through storeScopedVersion, which writes nothing.
- Stored version: FILE_MODIFIED (the dev tests).
- No name is echoed anywhere.
- The CLI has only `init` at a5ee32c, so no CLI command reads config yet.

## Other probes of the removed catch (`qe75-throw.mjs`, `qe75-deep.mjs`)
- Nothing else throws: huge ints and floats, 1e400, .inf and .nan, hex and octal, -0, nulls, binary-looking text, NUL and control escapes, a 1 MB string, directives, `__proto__`, and keys that are numbers, booleans, null, lists or maps.
- The Tech Lead's stderr claim is confirmed. A list or map key makes yaml call `process.emitWarning`, which prints "Keys with collection values will be stringified ..." with the key text (truncated) on stderr. Nothing else prints.

## Lower gaps (pre-existing, not caused by CAP-075)
- 2 (LOW): that stderr warning echoes book file text, which goes against the spirit of NFR-14. The Orchestrator already carries it for a later hardening ticket.
- 3 (LOW): keys that collide only after toJS are not caught by uniqueKeys, and the last one silently wins. Examples: `1: a` and `"1": b`, `~: a` and `"": b`, `[a]: 1` and `[a]: 2`.
- 4 (INFO): an unknown custom tag (`!foo`) is refused at parse time, so it wins over a merge key earlier in the file. ADR-0001 does not order tag against merge.

## Test integrity
- Among existing files, only `test/core/model/yaml.test.ts` changed. It has one hunk at line 84, `toMatchObject({ok:false})` changed to the exact `toEqual` with the alias reason at line 2. That is a tightening.
- The pinned tests `yaml-surrogate.test.ts`, `yaml-surrogate-qe.test.ts` and `yaml.test.ts:73` are unedited and green.
- No skip, todo or only in any CAP-075 test.

## QE commit
0da8e12 adds two new files, 35 tests, all green at head; 21 of them are red at a5ee32c:
- `test/core/model/yaml-alias-refusal-qe.test.ts`;
- `test/core/book/alias-refusal-qe.test.ts`.

## Gate, at head 0da8e12 in the worktree after npm ci
- `npm run lint`, `npm run typecheck`, `npm run build` and `node scripts/check-licences.mjs`: all exit 0.
- `npx vitest run --coverage`, run 1 (load average about 19): exit 1, 2492 of 2493 passed. The failure was a timeout, at 5000 ms, in `test/cli/approval-qe.test.ts` "exactly 1048576 bytes of valid UTF-8 is accepted and stored verbatim". Re-run alone, it passed in 1.7 s.
- Run 2 (with `--coverage.reportOnFailure=true`): exit 0, 2493 of 2493 passed, 0 pending, 0 todo. Coverage printed: all files 98.26 statements, 94.76 branches, 100 functions, 98.67 lines; yaml.ts 100 / 84.21 / 100 / 100.
- Skip count 0. `skip-integrity.js --skip-count 0` reported "No findings." and exited 0.
- The deep-key failure is not in the suite. Its repro is in the scratch file.
