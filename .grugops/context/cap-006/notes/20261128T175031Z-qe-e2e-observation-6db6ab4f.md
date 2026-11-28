---
id: 20261128T175031Z-qe-e2e-observation-6db6ab4f
kind: observation
by: qe-e2e
at: 2026-11-28T17:50:31.904Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - NFR-01
  - ADR-0007
  - src/cli/main.ts
  - test/cli/contract-qe-r2.test.ts
  - test/cli/contract.test.ts
  - test/cli/main.test.ts
supersedes: 
seal: sha256:83ec1ff6de547e6e5a7cca9ec1581341226d8bce031855ff0f716d5d4b8a4538
---

CAP-006 QE re-review verdict: PASS. Subtask cap-006-qe3, Workflow 04 step 12, 2026-11-28. I reviewed 51fc1f8 against 18c2a75 (commits 827e426 H1 and 51fc1f8 H2) under the re-plan 20261128T174112Z-tech-lead-decision-b89abd55 and the hand-off 20261128T092827Z-tech-lead-decision-017829cd. No blocking gap. Next is the triggered Security/NFR review (step 13).

## G2: CLOSED
- src/cli/main.ts adds `optionLike(v) = v.length > 1 && v.startsWith("-")`. It is used in exactly two places, the stage 2 echo and parseFailure, and that matches Node's isOptionLikeValue.
- "-" is in AS_OF_VALUES in test/cli/contract-qe-r2.test.ts, and the R1 two-clock property passes with it.
- Repro on the built dist (probe-bin, fake-clock preload, TZ=UTC), real output:
  - CAPDESK_TEST_FAKE_NOW=2026-01-15T12:00:00.000Z and then 2028-01-15T12:00:00.000Z, `probe --as-of - --json` gave the same bytes both times, exit 2:
    `{"as_of":"-","command":"probe","data":{},"errors":[{"code":"AS_OF_INVALID","field":"as-of","message":"--as-of is not a real calendar date YYYY-MM-DD: -"}],"ok":false,"warnings":[]}`
  - `probe --book - --as-of -x --json` gives FLAG_VALUE_INVALID with field as-of, exit 2. Before the fix, parseFailure named book here.
- The engineer's 4 main.test.ts cases (at both clocks) and the contract.test.ts case (two clocks, then assertDeterministic with expectStatus 2) are present and pass. The R1 no-regression cases are unedited.

## N6: HOLDS
- readThrown guards the message read (instanceof included), the stack read and String(). It is used in internal() and in the serialisation-fallback message. The engineer's 5 cases pass.

## Break attempts (new tests, all pass on 51fc1f8)
1. An independent-oracle property in contract-qe-r2.test.ts (500 runs). It checks the result against Node's own strict parseArgs over the globals plus the command's options:
   - If Node accepts an --as-of value, as_of equals it and the stdout is byte-identical under both clocks.
   - If Node refuses, errors are exactly one entry, with the flag Node names and the matching code (FLAG_UNKNOWN or FLAG_VALUE_INVALID).
   - The noise mixes a lone "-" in every position: --book -, --profile -, --date -, --workflow -, a bare -, a trailing --as-of, --bogus and option-like values.
2. Fixed cases:
   - A lone "-" on --book, on --profile and on a command flag before an option-like --as-of names field as-of.
   - `--book - --bogus` gives FLAG_UNKNOWN with field bogus.
   - `--profile -` gives PROFILE_INVALID.
   - `run start --as-of -` gives FLAG_NOT_APPLICABLE with as_of "-", byte-identical across clocks.
   - `probe --as-of - -` and a U+2212 minus give AS_OF_INVALID, echoed.
   - `probe-date --as-of -` without --date gives FLAG_MISSING with as_of "-", byte-identical across clocks.
   - A valid --as-of after "-" wins.
   - The text-mode refusal of `--as-of -` is byte-identical on stderr across clocks.
3. N6, harder thrown values, each checked in JSON and text mode. run() resolves, exit 1, one document, errors exactly [INTERNAL_ERROR], data {}:
   - a revoked proxy of an Error;
   - a proxy whose getPrototypeOf trap throws;
   - a proxy whose every get throws;
   - Object.create(null);
   - a throwing Symbol.toPrimitive;
   - a message getter that throws a revoked proxy;
   - a message that is a value whose toString throws;
   - a symbol message, which gives "Symbol(s)";
   - an unreadable stack, which keeps the message and puts it on stderr.
4. N6, other throw channels, each giving the fixed message:
   - an async rejection;
   - a thenable whose then getter throws;
   - a thenable that rejects with a revoked proxy;
   - a result proxy whose ownKeys trap throws;
   - text() throwing on an ok result (exit 1, empty stdout);
   - a data getter throwing a revoked proxy, which takes the serialisation fallback and gives "result could not be serialised: a thrown value could not be read".
5. Mutation check. Each mutant was applied to src/cli/main.ts by hand, run, then restored with `git checkout`; none was committed. All 6 were killed:
   - optionLike reverted to startsWith("-"): 7 failing;
   - only parseFailure reverted: 4;
   - only the echo reverted: 4;
   - message read unguarded: 13;
   - stack read unguarded: 7.

## Commits (grugops/ticket-to-pr-CAP-006, not pushed, not merged)
- a294750 test(cli): CAP-006 QE re-review break tests for the G2 and N6 fix. It adds 27 tests to test/cli/contract-qe-r2.test.ts. It also updates the stale comment in test/cli/contract.test.ts to "About 75 spawns: 5 matrix runs of 12 and 15 single runs.", which re-plan b89abd55 allows. I recounted it: 5 assertDeterministic calls and 15 single spawns.
- 970eb0f test(cli): CAP-006 lint fixes in the QE re-review break tests. This was gate self-fix round 1 of 2, for only-throw-error and prefer-promise-reject-errors in my own new code. The cases are the same, and no assertion changed.
- Test integrity: `git diff 51fc1f8 -- test` deletes exactly 1 line, the stale spawn-count comment. 0 assertion lines are deleted or weakened.

## Gate (one run on the final head 970eb0f, worktree, after `npm ci` and `rm -rf dist coverage`)
- `npm run -s lint`: exit 0. The first run, on a294750, failed with 4 errors in my new test code; it was fixed in 970eb0f.
- `npm run -s typecheck`: exit 0.
- `npm run -s build`: exit 0.
- `npx vitest run`: 28 files, 657 of 657 passed. That is 630 at 51fc1f8 plus 27 new.
- Skip count, measured with `vitest run --reporter=json`: numPendingTests 0 + numTodoTests 0, so N = 0. A grep of test/ and src/ for .skip/.todo/.only/skipIf/runIf/xit/xdescribe finds nothing.
- Skip-integrity:
  - From the worktree, `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` exits 2, "cannot read the registry file". The registry is untracked state that exists only in the main checkout.
  - From the main checkout, the same command exits 0, "No findings.", the same way the earlier QE gate runs did.
- `npx prettier --check` on the 2 changed test files: clean.
- Not run by me: `npm test` coverage and check-licences, because no source or dependency changed in my commits. The engineer's figures at 51fc1f8 (lines 98.33, check-licences ok) are in 9e5f4cd9.
- This host has no gate stamp, so no verdict stands behind this run. It is recorded as an observation.

## Gaps (none blocking)
1. Non-blocking (Orchestrator/human, process). .grugops/test-skips.md is not committed, so the skip-integrity step exits 2 from any worktree or branch checkout and passes only from the main checkout. The registry is human-owned, so I did not touch it.
2. Non-blocking, still open from earlier (N5): the Node 24.11.0 floor and macOS are UNKNOWN - verify until CAP-004's matrix runs.
3. N1 and N2 keep the routing in re-plan 007f0bcf. N7 stays dropped. I did not re-test them.

## Routing
- The QE exit is due. Per the QE role it is In Review -> In Security/NFR, because the review is triggered (re-plan 007f0bcf, F3 = 2). Per my instructions I did not edit the board or the ticket; the Orchestrator records the move.
- Security/NFR rates N6 (readThrown) and covers S1 and S2, as b89abd55 names.
