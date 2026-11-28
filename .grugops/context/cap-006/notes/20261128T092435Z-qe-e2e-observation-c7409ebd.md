---
id: 20261128T092435Z-qe-e2e-observation-c7409ebd
kind: observation
by: qe-e2e
at: 2026-11-28T09:24:35.762Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - ADR-0007
  - NFR-01
  - NFR-04
  - test/cli/contract-qe-r2.test.ts
  - src/cli/main.ts
supersedes: 
seal: sha256:4efae7579c09e64cd2cb63ac228bea47ddb3acb49cbba6e995faf09247a788ef
---

CAP-006 QE re-review tests added. This note is the pointer; artifact-ref is refused on this host, so it is recorded as an observation. Commit 18c2a75 on grugops/ticket-to-pr-CAP-006, "test(cli): CAP-006 QE re-review break tests for the fix round". Not pushed. No product code or config changed, and no engineer test was edited.

The commit adds one new file, test/cli/contract-qe-r2.test.ts: 12 tests, about 2 s.
1. R1 property (fast-check, 400 runs), two io.now values whose local dates differ:
   - Input: a command (probe, probe-date, run start, --version, an unknown one), up to 3 `--as-of` values in both forms (-1, --x, 2026-02-30, 2026-11-27, "", x, -1x), and noise (a bare --as-of, --profile bogus/readonly, --bogus, a positional, --book b), shuffled.
   - Property: whenever AS_OF_INVALID or FLAG_NOT_APPLICABLE is in the result, the two stdouts are byte-identical. Any other difference between the two runs is the default as_of alone.
   - The lone "-" value is left out on purpose, with a comment: it is gap G2 (verdict note), and its fix adds it.
2. R3 property (400 runs): 0 to 5 `--profile` values from interactive, readonly, bogus, monitor and Readonly, in mixed separate and inline forms.
   - When any value is invalid: exit 2, one PROFILE_INVALID per distinct invalid value in first-seen order, each message naming its value, and the handler is not called.
   - Otherwise: readonly when any readonly was given, else interactive.
3. R2 property (1000 runs, JSON and text mode) against an independent oracle written in the test.
   - Generated results are mostly valid with single faults:
     - ok: "true" or 1;
     - command "other";
     - as_of a foreign date or absent;
     - data null, [1], a string or a Map;
     - errors/warnings: null, a string or an array-like;
     - entry code: the wrong kind, "toString", "__proto__", an unregistered name, or 5;
     - message: 5, undefined or absent;
     - file 1, line 1.5, "3" or 2**53, field 5, hint null;
     - an extra key on an entry or on the result.
   - A valid result comes back rebuilt with the right exit code (0, 2, or 1 when INTERNAL_ERROR is present).
   - An invalid one gives exit 1, errors exactly [INTERNAL_ERROR] with "handler returned an invalid result: " and data {} in JSON. In text mode, stdout is empty and stderr holds `capdesk: INTERNAL_ERROR: handler returned an invalid result: `.
   - A marker planted in every bad value never reaches stdout or stderr.
4. Five explicit guard cases, each refused with exactly [INTERNAL_ERROR]: a symbol key on the result, a non-enumerable extra key, an error entry that inherits `field` from its prototype, an own `file: undefined`, and a revoked proxy.
5. An `errors` getter that changes between reads is read exactly once, so the envelope stays consistent (exit 2, NOT_A_BOOK).
6. NFR-01 (assertDeterministic, 12 runs over TZ x locale x fake clock), each byte-identical:
   - `probe --as-of=2026-02-30 --as-of=-1 --profile readonly --profile bogus` in JSON and text, exit 2, as_of "-1", errors [AS_OF_INVALID, PROFILE_INVALID];
   - `--version --as-of=-1 --json` (FLAG_NOT_APPLICABLE, as_of "-1");
   - a success with `--profile readonly --profile interactive`.

Mutation check: mutants were applied to a scratch copy of the tree outside the repo. src/ on the branch was never edited. Each mutant was run 3 times against this file.
- Killed 3 of 3 times:
  - M1: "-" added to the as-of values. This is the G2 detector: it fails on the current code.
  - M2: extra string keys allowed on the result.
  - M4: the last --profile wins.
  - M5: the R1 inline check reverted.
  - M6: the ok-vs-errors check dropped.
  - M7: an own `undefined` optional field allowed.
  - M8: command no longer compared.
  - M9: extra string keys allowed on an entry.
- Survived: M3, `code in CODES` in place of Object.hasOwn. It is equivalent, because the kind check that follows still refuses "toString" and "__proto__".
