---
id: 20261128T175809Z-security-nfr-observation-e2df6952
kind: observation
by: security-nfr
at: 2026-11-28T17:58:09.628Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - CAP-055
  - CAP-007
  - CAP-017
  - CAP-004
  - ADR-0002
  - ADR-0007
  - ADR-0026
  - NFR-01
  - NFR-04
  - NFR-08
  - NFR-10
  - NFR-14
  - src/cli/main.ts
  - docs/commands.md
supersedes: 
seal: sha256:e90f94ae33fbe3490a2c4bb6479e045902e8d0ab3577ecd7f49edfa9142b8ac6
---

Security/NFR result for CAP-006: PASS_WITH_RISKS. Workflow 04 step 13, subtask cap-006-sec, 2026-11-28.

No required fix. No ASVS L1 failure was found, so there is no finding at default severity high, and nothing blocks under block_on high. S1 and S2 from the early read (20261128T001206Z-security-nfr-observation-6fc7d2c5) are CLOSED. N6 is rated LOW and is CLOSED by 51fc1f8. The accepted risks are listed in the decision note published with this one, for the owner to confirm at merge.

Scope: `git diff 16a2b42..970eb0f` on grugops/ticket-to-pr-CAP-006 (20 files, 3605+, 41-), reviewed read-only in an isolated worktree. Config: mode lean, ASVS L1, block_on high, compliance_regime []. CAP-006 touches no personal, financial or payment data, so there is no Compliance Officer hand-off. Inputs: re-plan 20261128T174112Z-tech-lead-decision-b89abd55, hand-off 20261128T092827Z-tech-lead-decision-017829cd, QE verdicts 20261128T092435Z-qe-e2e-observation-c3359b48 and 20261128T175031Z-qe-e2e-observation-6db6ab4f, and the early read above. Recorded as an observation because this host refuses findings.

NFRs reviewed: NFR-01, NFR-04 (the CAP-006 part), NFR-08, NFR-10, NFR-14 (output side).

## Gate, run by me at 970eb0f (Node v26.12.1, Linux; worktree after `rm -rf node_modules dist coverage`)
- npm ci: exit 0. Warning: esbuild's postinstall is not in allowScripts, so it was not run.
- `npm run -s lint`: exit 0. `npm run -s typecheck`: exit 0. `npm run -s build`: exit 0.
- `npm test` (coverage): 28 files, 657 of 657 passed. All files 97.97 stmts / 96.06 branches / 100 funcs / 98.33 lines. src/cli/main.ts 98.61 / 95.6 / 100 / 98.99. Uncovered lines 151 and 546 are the defensive parseFailure fallback and the CLI-core catch.
- `node scripts/check-licences.mjs`: "check-licences: ok (package-lock.json)", exit 0. `npm audit` (with and without dev deps): 0 vulnerabilities. package.json and package-lock.json are not in the diff.
- prettier --check on the 20 changed files: clean. eslint-disable lines added by the diff: 0.
- Skip count, measured with `vitest run --reporter=json`: 657 total, 657 passed, 0 failed, 0 pending, 0 todo, so N = 0. A grep for .skip/.only/.todo/skipIf/runIf/xit/xdescribe in test/ and src/ finds 0.
- Skip-integrity, run from the main checkout (`node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`): "No findings.", exit 0.
- host-protection (main checkout): branch main is `unprotected`, and the prod environment is UNKNOWN - verify by design. A human holds merge.
- No gate stamp exists on this host, so no verdict stands behind this run.

## N6, rated LOW, CLOSED
- What it was (QE c3359b48): a handler that throws a value whose message, stack or toString accessor itself throws made run() reject. Through a bin wired like index.ts with --json, that gave exit 1, 0 bytes on stdout and Node's uncaught dump on stderr. I did not re-run the pre-fix head; the evidence is QE's.
- Rating: LOW. It is not an ASVS L1 control failure. The nearest controls are V16.5.3 (L2, fail securely) and V16.5.4 (L3, last-resort handler). It fails closed: exit 1, nothing processed. It is reachable only through first-party handler code. The harm is availability of the --json contract: an agent gets no document.
- Fix verified at 970eb0f: readThrown() (src/cli/main.ts) guards the instanceof check, the message read, String() and the stack read, each in its own try. It falls back to the fixed "a thrown value could not be read", which echoes nothing. It is used in internal() and in the serialisation fallback.
- My probes (in-process, dist/cli/main.js, JSON and text mode). Each value below resolved with exit 1, exactly one document, errors [INTERNAL_ERROR], data {} in JSON, and empty stdout in text mode:
  - a message getter that throws;
  - a stack getter that throws (the message is kept);
  - a toString that throws itself;
  - a revoked proxy, and a proxy whose getPrototypeOf throws;
  - Object.create(null), a throwing Symbol.toPrimitive, and undefined;
  - an async rejection with a revoked proxy;
  - text() throwing an unreadable value;
  - a data getter throwing an unreadable value, which takes the fallback and gives "result could not be serialised: a thrown value could not be read";
  - spec.run not a function, and a spec.options getter that throws.
- Child process: a bin wired like index.ts throwing `{toString(){throw this}}` with --json gave stdout `{"as_of":"2026-11-28","command":"boom","data":{},"errors":[{"code":"INTERNAL_ERROR","message":"a thrown value could not be read"}],"ok":false,"warnings":[]}`, the fixed message on stderr, and exit 1.
- The fallback's second canonicalJson cannot throw. It serialises only CLI-built strings, and JSON.stringify escapes lone surrogates (canonical.ts encode).

## S1 (handler-result guard), CLOSED
- checkResult() in src/cli/main.ts snapshots each field once, refuses extra keys (Reflect.ownKeys, symbols included), checks `command` and `as_of` against the CLI's own values, requires plain-object `data`, and copies each entry with `typeof code === "string"`, `Object.hasOwn(CODES, code)` and the right kind. It rebuilds the envelope from the snapshot and names the rule, never the value.
- Probes, each giving exit 1, one document and exactly [INTERNAL_ERROR]:
  - an extra key (the planted "S3CRET" does not reach stdout);
  - a foreign as_of, and a foreign command;
  - ok:false with no errors, and an ok getter that flips;
  - codes `__proto__` and `hasOwnProperty`;
  - DISPATCH_FORCED in errors;
  - data [1], and data Map.
- QE's 1000-run oracle property and its mutants cover the rest.

## S2 (repeated --profile), CLOSED
- readonly then interactive gives readonly in the separate, inline and mixed forms, with a global before the command, and with a third repeat. The handler saw readonly each time.
- Each of `READONLY`, `readonly ` (trailing space), `readonly\0` and `bogus` among valid values gives PROFILE_INVALID, and the handler is not called. `--no-profile` gives FLAG_UNKNOWN. After `--`, `--profile interactive` is a positional, which gives a usage error and no loosening.
- Advisory for the `run start` ticket (ADR-0007 lists `run start [--profile <p>]`), not CAP-006: a command that redeclares `profile` in its own options overrides the global's type. Probed: as a string or `multiple: true`, the most-restrictive rule still holds (readonly). As a boolean, it fails closed (PROFILE_INVALID ""). The `run start` spec should not redeclare `profile`, or it must keep it a single string.

## NFR-01 (determinism of refusals)
- In-process sweep of 504 argv combinations, each run at two io.now values with different local dates:
  - 12 as-of values: -, -1, --, 2026-02-30, 2026-11-27, "", x, U+2212 minus, full-width digits, a trailing LF, 0000-02-29, 9999-12-31;
  - both forms;
  - 7 noise sets;
  - 3 commands.
- Every refusal with an as-of value counted as given, per the docs rule, was byte-identical across the two clocks. Every exit was 0, 1 or 2. There was no rejection.
- The only non-JSON outputs were the 21 `--as-of -- … --json` cases. That is N7: `--json` after `--` is not scanned, as stage 1 documents, and the Tech Lead dropped it. It is not a security issue.
- The as-of default is resolved only in src/cli, from local getters. src/core reads no clock (lint bans; date.ts uses integer arithmetic). The fake-clock preload lives under test/ only, and tsconfig.build.json includes src/**/*.ts only.
- Node 24.11 floor and macOS: UNKNOWN - verify until CAP-004 (see accepted risk A4).

## Error output and untrusted-input echo
- Usage messages echo the caller's own argv: positionals, flag names, as-of and profile values. The handler-result guard opens no new echo path.
- On a refusal, `as_of` holds the caller's argv string as given (documented in docs/commands.md `## Output`). It may be any string, up to the OS argument limit: a 100,000-character value gave 200,179 bytes on stdout. Consumers should treat `as_of` as a date only when `ok` is true.
- Text mode: clean() escapes C0 (except tab and LF), DEL and C1 as `\xNN`. Probe: `\x1b[31m\x9b`. No ESC byte reaches either stream; NO_COLOR is honoured; a text-mode failure holds 0 ESC bytes.
- Still open, confirmed at 970eb0f, routed to CAP-055 under ADR-0002 rule 4 and ADR-0007 Output (gf-arch15):
  - In JSON, as_of `--as-of=<U+009B>31m<U+202E><U+200B>` is written raw: `c2 9b 33 31 6d e2 80 ae e2 80 8b` (N1/N2).
  - In text mode, an LF inside an echoed argv value starts a forged stderr line. `frob\ncapdesk: OK: forged line` printed `capdesk: OK: forged line` as its own line (L4).
  - Today only the caller's own argv reaches these paths, so they are accepted risk A1.
- Stack traces: INTERNAL_ERROR writes the stack, with absolute paths, to stderr in both modes; stdout carries err.message (accepted risk A2).

## ASVS L1 checklist, items that apply (everything else is N/A: no HTTP, HTML, URL, DB, XML, upload, auth, session, token, OAuth, crypto or TLS surface in this diff)
- V1.2.3 JSON injection: PASS. Every string goes through JSON.stringify inside canonicalJson (src/core/model/canonical.ts encode); --json stdout is one document on every probed path.
- V1.2.5 OS command injection: N/A. src has no node:child_process (grep). build-dist.ts (test only) uses spawnSync with no shell.
- V1.3.2 dynamic code: PASS. src has no eval, new Function or dynamic import (grep).
- V2.1.1 documented validation rules: PASS. docs/commands.md `## Global flags`, `## Usage checks` and `## Output`.
- V2.2.1 positive validation: PASS. strict parseArgs over declared options only; the PROFILES allow-list; the isIsoDate calendar check with ASCII-only `\d`. Probes above.
- V2.2.2 validation at the trusted layer: PASS. Usage checks run in src/cli before any handler; handler output is validated at checkResult.
- V2.3.1 step order: PASS. Stages 1-6, and FLAG_MISSING comes before any handler or book check (criterion 6 tests).
- V5.3.2 file paths from user input: N/A in CAP-006. `--book` is resolved, never opened or written; CAP-007 owns NOT_A_BOOK and the book-root checks.
- V8.3.1 authorization at the trusted layer: PASS for CAP-006's part. The profile is resolved in src/cli and never loosened (S2). Enforcing readonly starts in CAP-007 (NFR-04).
- V15.1.1 remediation time frames: UNKNOWN - verify. This is project documentation and not in this diff. No dependency changed, and npm audit finds 0.
- V15.3.1 return only the required fields: PASS. The envelope is rebuilt from six fields, and extra keys are refused. CommandArgs carries no env, and main.ts never reads io.env (grep: env appears only in the Io type); NFR-08.
- NFR-10: CAP-006 has no write path. src's only fs use is readFileSync of package.json in commands.ts. QE's temp-dir byte compare passes.
- Failure modes: each one leaves an error code on stdout (JSON) or stderr (text), and INTERNAL_ERROR also leaves a stack on stderr. The CLI emits no metrics, and none is warranted.

## Process notes (not blocking)
- .grugops/test-skips.md is not on the ticket branch, so skip-integrity passes only from the main checkout (QE gap 1).
- Branch main is unprotected on the git host; a human confirms host protection and holds merge.

Board: with PASS_WITH_RISKS, CAP-006 moves In Security/NFR -> Ready for UAT. The owner confirms the accepted risks in the decision note at merge. I did not edit the board or the ticket; the Orchestrator records the move.
