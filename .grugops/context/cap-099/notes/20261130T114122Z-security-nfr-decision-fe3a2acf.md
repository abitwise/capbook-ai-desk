---
id: 20261130T114122Z-security-nfr-decision-fe3a2acf
kind: decision
by: security-nfr
at: 2026-11-30T11:41:22.982Z
verified_by: 
confidence: high
refs:
  - CAP-099
  - CAP-095
supersedes: 
seal: sha256:eeda7de28ed7a524114bd07374aedb71226625ef91aa6b69348ac8c96fd7cf53
---

CAP-099 Security/NFR result (cap-099-sec). Verdict: PASS_WITH_RISKS. No required fix blocks it, so CAP-099 can move In Security/NFR -> Ready for UAT. Reviewed read-only: `git diff 9990a2e..171d76b` (8 commits, 11 files, all under test/ plus vitest.config.ts). Probes ran in a detached scratch worktree of 171d76b, which has been removed. Host Linux, uid 1000, Node 26.12.1, vitest 5.1.2, load 13 to 17. Every probe ran under `timeout -s KILL 300` with `--max-old-space-size=4096`.

Inputs: the ticket; TL note 6c6c6489; engineer note d48bf37b; QE note 38a854e3; owner-decisions note 7c9aeb91, item 4. CAP-095 has no Security note: its ticket records "Security/NFR: not triggered", and context cap-095 holds only the TL, SE and QE notes. Config: lean, ASVS L1, block_on high, compliance_regime []. No personal, financial, health or payment data is involved, so no Compliance Officer hand-off is needed.

## Scope check (what reaches the product)
- No src/ change. tsconfig.build.json includes only `src/**/*.ts`, so neither the seam nor the reporter can reach dist/. package.json has `"private": true`.
- No new dependency. package.json, package-lock.json and .github/ are unchanged. The reporter takes only type imports from `vitest/node`. vitest 5.1.2 is already locked. The ci.yml `npm audit --audit-level=high` step is unchanged.
- ASVS L1 checklist: there is no authentication, session, access-control, input-from-user, crypto, data or logging surface in the change, so the items are N/A. The evidence is the diff file list above.

## (1) The preload seam, test/helpers/fake-names.mjs
Leak, rated INFO:
- It does nothing unless both of these hold: NODE_OPTIONS `--import` names it, and CAPDESK_TEST_FAKE_NAMES is set.
- Only `fakeNamesEnv()` creates both, and only as a spawn env object. It is used by `doctorJson(seam, ...)`, through runDoctor `{...process.env, ...env}`, and by `walkWithFakeNames`.
- Nothing assigns process.env. The fs patch and `syncBuiltinESMExports` run in that child process only, never in a vitest worker or the main process. Other tests cannot see it. Nothing in src/ reads either variable (grep).
- Unlike the fake-clock precedent, these child envs are not built from scratch. They inherit the parent env, and NODE_OPTIONS is replaced. runDoctor already behaved this way. The doctor child's own children (git) also inherit NODE_OPTIONS, but git is not Node.

Masking, rated LOW:
- The seam half checks the same values as branch (a):
  - doctor: code and file pairs `[FILE_UNTRACKED, f+U+FFFD] x2`, the exact message, and the FE-only run equal to `[first]`;
  - walk: the same two-entry literal (path, raw 66 FE then 66 FF, `utf8: false`, kind file).
- On Linux, the added `expect(s.errors).toEqual(r.errors)` compares the seam with the real file system in the same run.
- Probe P2 (product mutation): I reversed the raw tie-break in src/core/book/read.ts (`Buffer.compare(b.raw, a.raw)`); globalSetup rebuilds dist from src.
  - The walk test went red at read-walk.test.ts:349. That is the seam expect, which runs before branch (a), so a macOS leg catches this regression with the seam alone.
  - Doctor criterion 23 stayed green; see G5.
- The seam fails safe:
  - if the product moves away from `readdirSync(dir, {encoding:"buffer"})` (string encoding, withFileTypes, or async/opendir), the seam injects nothing and both seam halves go red;
  - if the product reads a faked file's content, it gets ENOENT and the test goes red;
  - if the dir path does not match exactly, nothing is injected and the test goes red;
  - engineer M6 showed that a seam injecting nothing turns both tests red.
- Residual: on a refusing volume (macOS), product behaviour on real non-UTF-8 names cannot be observed. Such names cannot exist on APFS, so this is not a user-reachable gap.

## (2) The run-time guard, test/helpers/skip-guard.ts
- CI, covered. ci.yml:45-46: `unit` runs `npm test`, which is `vitest run --coverage` with no `--reporter`, so the config reporters, the guard included, run on all 5 legs.
  - Probe R1 (planted `{ skip: <run-time value> }`, a form the static guard misses): exit 1, the exact R5 line, `  skipped: test/zz-sec99.test.ts > sec99 computed skip option`.
- Gate, covered (QE G1). Probe R3, the AGENTS.md:85 capture (`--reporter=json --outputFile`):
  - the guard is off and vitest exits 0, but the JSON reports numPendingTests 1;
  - vitest 5.1.2 counts `result.state === "skip"` (run-time skips) as well as `mode === "skip"` (cli-api chunk, line 10294);
  - skip-integrity.js lines 186-199 exit 1 when the count is above the number of justified rows, and the registry has 0 rows. WF05 step at line 39 STOPS the gate on any non-zero exit;
  - so a skip of any kind still blocks the gate even with the guard off. Probe R4, the combined command below: exit 1, the R5 line, and the JSON is still written (1 pending).
- G1, rated LOW (accepted, owner: Orchestrator). A CLI `--reporter` turns the guard off in an ad-hoc run, which is not a gate. CI is unaffected. The gate still counts N. To bring the guard back into the gate run, name it on the CLI (command below).
- G6 filtered-run rule, rated LOW. QE understated this one.
  - Probe R2: `-t .` on the planted file gives exit 0 and no line. A run-time-computed skip option (mode "skip", which is CAP-095 QE G2) is NOT caught by the static guard either. So with `-t .` added to `npm test`, both guards miss it.
  - Abuse needs a visible package.json or ci.yml edit. The gate's JSON count is unaffected (probe R5: `-t .` still gives numPendingTests 1). A filtered gate run therefore fails closed.
  - Recommended hardening (non-blocking, owner: Tech Lead, follow-up): when the only filter is a name pattern, also count skipped or todo tests whose full name matches the pattern. With `-t .` every test matches, so the rule closes this hole.
- G7 exitCode reset, rated INFO. It needs an edit to the config, a globalSetup or a reporter, all of which are reviewed. Test files run in the forks pool (vitest's default; the config sets no pool), so they cannot reach the main process's exitCode. The gate's JSON count does not depend on the exit code. Optional hardening: the reporter could set exitCode = 1 again in a `process.once("exit")` listener.

## (3) QE G2 and G5
- G2, tests that never register (`if (cond) it(...)`, `it.each([])`, `describe("x")` with no function), rated LOW. This is the direct successor of runIf for a platform skip that neither guard sees. Today there are 0 instances. Accepted risk, owner: the human owner. Follow-up for BA/PM: a CI check that all 5 legs report the same numTotalTests. That is the robust fix: it catches any platform-conditioned registration, including `it.each` over a list filtered by platform. A static rule for `if` around `it`, `test` or `describe` would be a cheaper partial fix.
- G5, doctor criterion 23's "66 FE first" proves nothing. Rated LOW, pre-existing from 3090f38, not a CAP-099 regression.
  - P2 confirms it: with the raw order reversed in the product, doctor criterion 23 passes, in branch (a) and in the seam half alike. Doctor's JSON error has no raw field, so the two FILE_UNTRACKED errors are byte-identical.
  - The order cannot be observed in doctor's output, so it has no user-visible effect today. The raw-byte order claim is carried by the walk test (seam and real), and P2 shows that test catches the regression.
  - Recommendation: no change in CAP-099. The human owner decides later between two options:
    - (a) keep the assertions and reword the doctor test's name so it no longer claims raw order. This is a declared test edit with no expect change;
    - (b) a product ticket that adds a distinguishing field (for example the raw name as hex) to FILE_UNTRACKED, then a real order assertion. This changes an existing expect line, so it needs the owner's sign-off by name.
  - Owner: the human owner. BA/PM cuts a ticket if the owner wants one.
- G4 (`it.fails`, 0 uses): INFO. It can be added to the static guard if the owner wants.

## (4) Supply chain and NFR
- Supply chain: no new package, lock or CI change (above). PASS.
- Suite cost, rated LOW. The change adds about 15 child vitest runs (skip-guard 9, skip-guard-qe 6). Each is bounded by a 50 s SIGKILL inside a 60 s test timeout, gets env {PATH, HOME}, and has its temp dir removed in `finally`. Doctor criterion 23 now runs 4 doctor children under TIMEOUT. walkWithFakeNames has a 10 s SIGKILL. A child that times out under load fails red, never silently. The engineer measured npm test at 78.5 s.
- UNKNOWN - verify (owner: QE on the first CI run after the owner pushes): the macOS create errno (EILSEQ expected), and the seam on the Node 24.11.0 leg. Record which branch each of the 5 legs took. Any other outcome fails red by criterion 2 (c).

## Required fixes
None blocking.

Recommended, non-blocking:
- R-1, owner Orchestrator (AGENTS.md scribe): change AGENTS.md:85, the skip-count capture, to the combined command below, so the gate run also prints the guard line.
- R-2, owner Tech Lead (follow-up ticket): the G6 name-pattern hardening.
- R-3, owner BA/PM (follow-up ticket): the G2 cross-leg numTotalTests check.
- R-4, owner the human owner: the G5 decision.

## Recommended clean-room / gate command (trees that contain CAP-099)
In a fresh detached worktree: `npm ci`, then `npm run lint`, `npm run typecheck` and `npm run build`. Then:
`timeout -s KILL 600 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/vitest.json; echo vitest_exit=$?`
then `N=$(node -e 'const j=require(process.argv[1]);process.stdout.write(String(j.numPendingTests+j.numTodoTests))' <scratch>/vitest.json)` and `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"`.

Pass only when all three hold: vitest_exit 0, N 0 with no R5 line, and skip-integrity exit 0.

Rules:
- no `-t`, file, `file:line`, `--project` or `--config` filter;
- a missing or unparseable JSON is `UNKNOWN - verify`, never 0;
- `--reporter=default` alone does NOT keep the guard;
- for CI parity, `npm test` alone, exit 0;
- on a tree without test/helpers/skip-guard.ts (cut before CAP-099), drop that one flag. vitest cannot load a missing reporter, so the run would error and fail closed. The JSON N still covers the gate.

Ratings summary:
- seam leak: INFO;
- seam masking: LOW;
- G1: LOW;
- G2: LOW (accepted, human owner);
- G5: LOW (pre-existing, human owner);
- G6: LOW;
- G7: INFO;
- G4: INFO;
- supply chain: none;
- suite cost: LOW.

No HIGH or CRITICAL finding, so nothing meets block_on high. No board or ticket edit was made. No background process is left running, and the scratch worktree and probe files are removed.
