---
id: 20261127T224415Z-tech-lead-decision-ab17d85e
kind: decision
by: tech-lead
at: 2026-11-27T22:44:15.025Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - CAP-005
  - CAP-001
  - CAP-007
  - EPIC-001
  - FEAT-001
  - ADR-0002
  - ADR-0007
  - ADR-0017
  - ADR-0020
  - ADR-0021
  - ADR-0022
  - ADR-0026
  - NFR-01
  - NFR-10
  - memory-bank/plans/tickets/CAP-006.md
  - docs/commands.md
supersedes: 
seal: sha256:270abfd727b62367dd8295e7d621da9f85fbd893d312162a93da4b1652037c84
---

Tech Lead plan for CAP-006, CLI contract skeleton with flags, JSON envelope and exit codes (Workflow 04 step 2). Level: senior. Adapter: grugops-software-engineer-senior. Sum: 10.

## Base branch
CAP-005 is committed on `grugops/ticket-to-pr-CAP-005` (71df22f the work, 88a5da1 a comment fix). It is cut from `grugops/ticket-to-pr-CAP-001` at 73fc22e. Neither branch is merged, and a human holds merge. CAP-005's gate notes in context `cap-005` say it is ready for In Review.
- Cut a new branch, for example `grugops/ticket-to-pr-CAP-006`, from `grugops/ticket-to-pr-CAP-005` at 88a5da1. CAP-006 needs `canonicalJson` and `byCodeUnit` (src/core/model/canonical.ts, order.ts) and the child-process helper (test/helpers/determinism.ts, fake-clock.mjs). These exist only on that branch.
- Do not cut it from main, from the planning branch or from the CAP-001 branch.
- If CAP-001 or CAP-005 changes in review, rebase onto it. Two changes are known to be coming: the eslint ignore `tools/` becomes `tools/grugops/`, and the `**` ban lands in src/core/model (ADR-0002, gf-arch6). Neither touches the CAP-006 files.
- A human decides the PR base.

## Measured facts (2026-11-27, Node v26.12.1, Linux; probes in scratch, outside the repo)
- `parseArgs` strict error codes:
  - `--bogus` gives ERR_PARSE_ARGS_UNKNOWN_OPTION ("Unknown option '--bogus'").
  - `--as-of` with no value, and `--json=x`, give ERR_PARSE_ARGS_INVALID_OPTION_VALUE.
  - A stray positional gives ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL.
- `parseArgs` with `strict: false, allowPositionals: true, tokens: true` on `run start --bogus --as-of x -- --json` returns positionals `[run, start, --json]`. The token after `--` is a positional, not the flag.
- Node cannot run src/cli/index.ts directly. Type stripping works, but `import "./main.js"` fails with ERR_MODULE_NOT_FOUND, because no .js file sits beside the .ts. So a child-process CLI test needs the built `dist/`.
- `TZ=Pacific/Kiritimati` with the instant 2026-11-26T12:00:00Z gives a local date of 2026-11-27 (getFullYear/getMonth/getDate). So the local-date rule can be told apart from UTC in a child process.
- Callers of `run()` today, by grep at 88a5da1: src/cli/index.ts (1) and test/cli/main.test.ts (5 calls). The library entry src/index.ts exports nothing.
- ESLint: the clock, env, argv and cwd bans cover `src/core/**` only. `src/cli/**` may read them, so the CAP-001 rule "no clock reads outside src/cli" holds as long as the new core files live under src/core.

## Where the change reaches
- Callers: src/cli/index.ts and test/cli/main.test.ts change with the new `run` signature.
- Consumers of the contract: every command ticket from CAP-007 on. Each one adds a registry entry, returns the result object, and adds its own flags and codes to `docs/commands.md` and the code registry.
- Config: vitest.config.ts gains a `globalSetup` that builds `dist/` once before the tests.
- Exports: the package `bin` (`dist/cli/index.js`) is unchanged. The library entry src/index.ts is unchanged (see Dropped).
- Docs: `docs/commands.md` is new. ADR-0007 names it the record of per-command flags and codes.

## Scope decision: which codes the registry is seeded with
Seed 32 codes (8 + 11 + 13):
- (a) The CLI's own usage and internal codes, listed in T1. No ADR names them. These names are a Tech Lead default, recorded in `docs/commands.md`, because ADR-0007 settles per-command detail ticket by ticket. The Architect may rename them before merge, since codes are additive until M7.
- (b) The ten gf-arch4 exit-2 codes and the warning `DISPATCH_FORCED`, as the ticket scope says (ADR-0020, ADR-0021, ADR-0022).
- (c) The 13 codes in the ADR-0026 table: ROW_DUPLICATE, ROW_ACCOUNT_MISMATCH, CURRENCY_MISMATCH, BOOK_EXISTS, INIT_TARGET_NOT_EMPTY, NOT_A_BOOK, POSITIONS_HEAD_NONE, POLICY_HEAD_NONE, ARTIFACT_DUPLICATE, SUPERSEDES_REQUIRED, NOTHING_TO_ADOPT, PACK_UNDEFINED, PROPOSAL_NOT_IN_RUN. ADR-0026 says "Each goes into the CAP-006 registry and docs/commands.md", and all 13 exit 2. Leave out the names that ADR-0026 mentions only as rejected or as text: INPUT_INVALID, PRICE_CURRENCY_MISMATCH and UPPER_SNAKE.

The other codes named in ADR-0003, ADR-0004, ADR-0005, ADR-0006 and ADR-0008 through ADR-0018 are NOT seeded. Examples: BOOK_LOCKED, PROFILE_DENIED, OUT_OF_BAND_PENDING, HEAD_MOVED, NO_CHANGE, ROW_UNMAPPED. The ticket that implements each one adds it, as the ticket scope says ("Each later ticket adds its command's flags and codes there"). Reason: their class is not uniform. BOOK_LOCKED exits 1. NO_CHANGE, SLEEVES_UNCHECKED and the doctor finding names (FILE_MODIFIED, OWNER_EDIT, …) may be warnings, results or finding classes rather than errors. Seeding them here would mean classifying them without the owning ticket's reading.

## Dev tasks
The engineer may move a file or deviate, and records why.

T1. Code registry: `src/core/codes.ts` (new), `test/core/codes.test.ts` (new).
- `export const CODES = { … } as const`. Each entry is `{ kind: "error", exit: 1 | 2 }` or `{ kind: "warning", exit: null }`. Derive `type ErrorCode` (kind error) and `type WarningCode` (kind warning) from it.
- Seed (a), the CLI codes:
  - COMMAND_UNKNOWN (2): no registered command matches the positionals. The hint lists the commands.
  - FLAG_UNKNOWN (2), from ERR_PARSE_ARGS_UNKNOWN_OPTION: `field` is the flag name without dashes.
  - FLAG_VALUE_INVALID (2), from ERR_PARSE_ARGS_INVALID_OPTION_VALUE, or an empty `--book ""`: `field` is set.
  - ARGUMENT_UNEXPECTED (2), from ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL or more positionals than the command takes.
  - ARGUMENT_MISSING (2): fewer positionals than the command needs.
  - AS_OF_INVALID (2): `field: as-of`.
  - PROFILE_INVALID (2): `field: profile`. M0 allows `interactive|readonly`, so `monitor` is refused too.
  - INTERNAL_ERROR (1).
  - FLAG_NOT_APPLICABLE (2) is in the gf-arch4 seed. The CLI reuses it for `--as-of` on a command that does not take it (`field: as-of`).
- Seed (b) and (c) as listed above. DISPATCH_FORCED is `{kind: "warning", exit: null}`; every other seeded code is `{kind: "error", exit: 2}`.
- G/W/T (criterion 5): Given CODES and `docs/commands.md`, when the test parses the `## Codes` table of docs/commands.md, then the set of codes equals `Object.keys(CODES)` with 0 differences either way. Every row's Kind and Exit cells also equal the registry entry. Parse rule: rows matching `^\| \`([A-Z][A-Z0-9_]*)\` \|` between `## Codes` and the next `## ` heading. On a difference the test message names every missing and every extra code.
- G/W/T: Given the Codes table, then no code appears twice.
- G/W/T: Given CODES, then every key matches `^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$`, and every error has exit 1 or 2. No code uses exit 10, which stays reserved (ADR-0007).
- G/W/T: Given the registry, then it holds each of the 32 seeded names. The test lists them, so an accidental deletion fails in the registry test as well as the docs test.

T2. Result object: `src/core/result.ts` (new), `test/core/result.test.ts` (new).
- Types:
  - `Problem<C> = { code: C; message: string; file?: string; line?: number; field?: string; hint?: string }`.
  - `CliResult = { ok: boolean; command: string; as_of: string; data: Record<string, unknown>; errors: Problem<ErrorCode>[]; warnings: Problem<WarningCode>[] }`. The field names are exactly ADR-0007's.
- Helpers:
  - `succeed(command, asOf, data, warnings = [])`.
  - `fail(command, asOf, errors: [Problem<ErrorCode>, ...Problem<ErrorCode>[]], data = {})`. It takes at least one error, so `ok: false` with an empty `errors` cannot be built.
  - `exitCodeFor(result)`: 0 when ok; otherwise 1 if any error's registry exit is 1, else 2.
- G/W/T: Given a success with a DISPATCH_FORCED warning, then exitCodeFor is 0.
- G/W/T: Given a failure with AS_OF_INVALID, then 2. Given a failure with AS_OF_INVALID and INTERNAL_ERROR, then 1.
- G/W/T (typecheck): one `// @ts-expect-error` line builds a Problem with code `"NOT_REGISTERED"` and one passes DISPATCH_FORCED as an error. `npm run typecheck` fails if either line compiles, so an unregistered code cannot be emitted.

T3. Calendar date check: `src/core/model/date.ts` (new), `test/core/model/date.test.ts` (new).
- `isIsoDate(s: string): boolean`. True only for `^\d{4}-\d{2}-\d{2}$` with month 01-12 and a day valid for that month. Leap year: divisible by 4 and not by 100, or divisible by 400.
- Integer arithmetic only, and no Date object. This is the strictest lint tier, and ADR-0017 keeps date maths off the clock. 100% branch coverage.
- G/W/T: 2026-02-30 false; 2024-02-29 true; 2100-02-29 false; 2000-02-29 true; 2026-04-31 false; 2026-12-31 true; 2026-13-01 false; 2026-00-10 false; 2026-1-05 false; " 2026-11-27" false; "2026-11-27T00:00" false.

T4. Command registry and built-ins: `src/cli/commands.ts` (new).
- `CommandSpec`:
  - `name`: may be multi-word, for example "run start".
  - `summary`.
  - `takesAsOf: boolean`.
  - `options`: the command's own parseArgs options.
  - `positionals: { min: number; max: number }`.
  - `run(args) => CliResult | Promise<CliResult>`, where `args = { book: string; asOf: string; profile: "interactive" | "readonly"; now: string; positionals: string[]; flags: Record<string, string | boolean | undefined> }`. `now` is ISO-8601 UTC, for audit timestamps only (ADR-0002 rule 1).
  - `text(result) => string`, the plain-text rendering.
- `type Registry = readonly CommandSpec[]`. `DEFAULT_COMMANDS` holds the two built-ins, reached by the flags `--version` and `--help` (command names `version` and `help` in the result):
  - `--version`: data `{version}`.
  - `--help`: data `{commands: [{name, summary}] sorted with byCodeUnit}`. The text is the usage listing the global flags and commands.
- Library parity (ADR-0007): later commands put their logic in src/core and register a thin spec here.

T5. CLI core: `src/cli/main.ts` (rewrite), `src/cli/index.ts` (modify), `test/cli/main.test.ts` (modify).
- `run(argv, io, registry = DEFAULT_COMMANDS): Promise<RunResult>`, where `io = { now: Date; env: Record<string, string | undefined>; cwd: string }` and `RunResult = { code, stdout, stderr }`.
  - It becomes async so that later handlers that do I/O need no second signature change.
  - Update the 5 existing tests to await. "Exits 2 on a positional argument" now expects COMMAND_UNKNOWN on stderr.
- index.ts passes `{ now: new Date(), env: process.env, cwd: process.cwd() }`, awaits, writes stdout and stderr, and sets process.exitCode. It stays excluded from coverage.
- Steps:
  1. `--json` is on when the exact token `--json` appears before any `--`. Scan the raw argv first, so a parse failure is still reported as JSON.
  2. First pass: parseArgs non-strict with tokens and positionals. Resolve the command as the longest registered name that matches the leading positionals word for word.
     - No positionals and no `--version`/`--help`: help, exit 0, as CAP-001 has it.
     - Positionals that match nothing: COMMAND_UNKNOWN. `command` is the first positional, or "" when there is none.
  3. Second pass: strict parseArgs over the global options plus the command's own options. Map the parseArgs error codes to FLAG_UNKNOWN, FLAG_VALUE_INVALID and ARGUMENT_UNEXPECTED. Check positional arity, giving ARGUMENT_MISSING or ARGUMENT_UNEXPECTED.
  4. Resolve the globals:
     - `book = path.resolve(io.cwd, --book ?? ".")`. No upward search and no existence check; NOT_A_BOOK is CAP-007's.
     - `asOf = --as-of` if valid by isIsoDate, else AS_OF_INVALID. When absent, the local date of io.now, built from getFullYear/getMonth/getDate and zero-padded.
     - `--as-of` given to a command with `takesAsOf: false` gives FLAG_NOT_APPLICABLE.
     - `profile = --profile ?? "interactive"`, else PROFILE_INVALID.
     - `now = io.now.toISOString()`.
     - The result echoes `as_of` on every command, success or failure (ADR-0007).
  5. Call the handler inside try/catch. A throw becomes INTERNAL_ERROR with the error message, exit 1. The stack goes to stderr.
  6. Render.
     - With `--json`: stdout is exactly `canonicalJson(result) + "\n"` (ADR-0002 rule 4) and nothing else.
     - If canonicalJson throws on the handler's data (CanonicalJsonError), emit a fixed INTERNAL_ERROR envelope with `data: {}`, which is always serialisable, and exit 1. Never print half a document.
     - Without `--json`: success text on stdout. Each error and warning goes to stderr as `capdesk: <CODE>: <message>`, plus file, line and field when present, plus the hint on its own line.
     - No colour codes are ever written (no ESC byte), so the TTY and NO_COLOR rule holds by construction.
     - Exit code from exitCodeFor.
- In-process G/W/T (main.test.ts, fake io, a test registry):
  - Given `--version --json`, then the code is 0 and stdout parses to `{ok: true, command: "version", data: {version: <package.json version>}, errors: [], warnings: []}` with `as_of` set.
  - Given io.now = `new Date(2026, 10, 27, 23, 59)` (local time, so it does not depend on TZ) and a probe command with takesAsOf, then `as_of` is 2026-11-27.
  - Given `--as-of 2026-11-27` on `--version`, then the code is 2 with FLAG_NOT_APPLICABLE, `field: as-of`.
  - Given `--profile monitor`, then the code is 2 with PROFILE_INVALID, `field: profile`.
  - Given `--book sub` with io.cwd `/x`, then the probe handler receives `book: /x/sub`, as an absolute path built with path.resolve.
  - Given `--as-of` with no value and `--json`, then the code is 2 with FLAG_VALUE_INVALID, and stdout is one JSON document.
  - Given a probe command registered as "run start", then `run start --json` resolves it, and `run --json` gives COMMAND_UNKNOWN.
  - Given a handler returning data `{x: 0.1}` with `--json`, then the code is 1, stdout is one document with INTERNAL_ERROR, and `data` is `{}`.
  - Given a failure in text mode, then stderr holds the code and the field, and stdout is empty.
  - Given any text-mode output, then neither stream contains `\x1b`.

T6. Child-process contract tests: `test/cli/contract.test.ts` (new), `test/fixtures/cli/probe-bin.mjs` (new), `test/helpers/build-dist.ts` (new), `vitest.config.ts` (modify).
- build-dist.ts is a vitest `globalSetup`. It runs `tsc -p tsconfig.build.json` once, as `spawnSync(process.execPath, [<resolved typescript/bin/tsc>, …])`, and throws with tsc's output on a non-zero exit. A test must never skip because dist/ is missing.
- probe-bin.mjs imports `run` and `DEFAULT_COMMANDS` from `../../../dist/cli/*.js`. It registers two test-only commands, wired like index.ts:
  - `probe`: takesAsOf, returns data `{as_of}`, text `as_of=<date>\n`.
  - `boom`: throws `new Error("boom")`.
  - No test command ships in src.
- Spawn the CLI with the env built from scratch as in test/helpers/determinism.ts (reuse `runAcrossEnvs` or its pattern), not the inherited env.
- G/W/T (criterion 1): Given `node dist/cli/index.js frobnicate --json`, then exit 2, stdout parses as exactly one JSON document (the whole stdout, one trailing newline), `ok: false`, and `errors[0].code` matches the T1 key pattern (COMMAND_UNKNOWN). Same for `--version --bogus --json` (FLAG_UNKNOWN).
- G/W/T (criterion 2): Given `probe-bin.mjs probe --as-of 2026-02-30 --json`, then exit 2 with `errors[0].field == "as-of"` (AS_OF_INVALID).
- G/W/T (criterion 3): Given `probe-bin.mjs probe --json` under the fake-clock preload, then `as_of == "2026-11-27"` in both of these cases:
  - `TZ=Pacific/Kiritimati`, `CAPDESK_TEST_FAKE_NOW=2026-11-26T12:00:00.000Z` (UTC date the 26th);
  - `TZ=America/St_Johns`, `CAPDESK_TEST_FAKE_NOW=2026-11-28T02:00:00.000Z` (UTC date the 28th).
  So the date is local, never UTC.
- G/W/T (criterion 4): Given `probe-bin.mjs boom --json`, then exit 1, stdout is exactly one JSON document with `ok: false` and INTERNAL_ERROR, and nothing else is on stdout. stderr holds "boom".
- G/W/T (NFR-01): Given `assertDeterministic(process.execPath, [probe-bin, "probe", "--as-of", "2026-11-27", "--json"])`, then all 12 TZ, locale and clock runs give identical bytes. The same holds for the text form, and for `--as-of 2026-02-30 --json` with expectStatus 2.
- G/W/T (NFR-10): Given a temp directory holding one file, when `probe --as-of 2026-02-30 --book <dir> --json` exits 2, then the directory listing and the file bytes are equal before and after.
- G/W/T: Given `NO_COLOR=1`, and separately a piped stdout (spawnSync is never a TTY), when `--help` and a failing command run, then no output contains `\x1b`.
- Give the file a timeout that fits the build plus about 40 spawns (for example 60 s). Record the measured duration in the PR.

T7. Docs: `docs/commands.md` (new).
- `## Global flags`: `--book`, `--json`, `--as-of`, `--profile`, with the defaults from ADR-0007.
- `## Output`: the envelope and the error object.
- `## Exit codes`: 0, 1, 2; 10 reserved.
- `## Commands`: `--version` and `--help`. Later tickets add one section per command, with its flags and codes.
- `## Codes`: a table `| Code | Kind | Exit | Commands | Source |`, one row per seeded code, in byCodeUnit order. Commands and Source are prose, for example "init" and "ADR-0026". The T1 test reads only Code, Kind and Exit.

## Gate
Workflow 05 gates: lint, typecheck, unit (`npm test`, coverage lines >= 80), build. Record `node dist/cli/index.js --version --json` and `node dist/cli/index.js frobnicate --json; echo $?` (2) in the PR.

## Scores (complexity rubric)
- F1 files touched = 2. 15 files: src/core/codes.ts, src/core/result.ts, src/core/model/date.ts, src/cli/commands.ts, src/cli/main.ts, src/cli/index.ts, docs/commands.md, vitest.config.ts, test/core/codes.test.ts, test/core/result.test.ts, test/core/model/date.test.ts, test/cli/main.test.ts, test/cli/contract.test.ts, test/fixtures/cli/probe-bin.mjs, test/helpers/build-dist.ts.
- F2 spec completeness = 1. Files, changes and G/W/T cases are named. Three points are Tech Lead defaults rather than design:
  - the CLI usage code names (no ADR names them);
  - `command` for an unresolved command;
  - `run()` turning async.
  No structural question is open, so this is not 2.
- F3 risk surface = 2. Tags:
  - test integrity: criterion 5 is the guard every later code relies on, and the dist-building globalSetup plus the child-process fixture become the harness later CLI tickets reuse;
  - public interface: the envelope, exit codes and code names that agents parse;
  - config: vitest.config.ts.
- F4 novelty = 1. Precedents: src/cli/main.ts (parseArgs, `run` returning {code, stdout, stderr}), test/helpers/determinism.ts and fake-clock.mjs (child process, faked clock), src/core/model/canonical.ts. New mix: the two-pass parse, the docs-parsing test, and building dist in globalSetup. No new dependency.
- F5 test burden = 2. Unit tests (codes, result, date), in-process CLI tests, and child-process tests against the built dist with a new fixture bin, the 12-run matrix and a temp-directory byte compare.
- F6 blast radius = 2. Today: 2 callers of `run()` (grep at 88a5da1). But the result object, Problem type, code registry and CommandSpec are a shared contract that every command ticket from CAP-007 on implements, across src/core modules.
- Sum = 10. Rule fired: 8-12 gives senior (rule 6). F3 = 2 also excludes junior.

## Dropped (nobody asked)
- Colour output of any kind. No ESC byte is ever written, which satisfies the TTY and NO_COLOR rule.
- Library exports from src/index.ts. The first ticket with a library command function exports what it needs.
- Seeding the codes from ADR-0003, ADR-0004, ADR-0005, ADR-0006 and ADR-0008 through ADR-0018 (see the scope decision).
- An upward book search, and any book existence check (NOT_A_BOOK is CAP-007's).
- A refusal of repeated single-value flags; parseArgs keeps the last value.
- The `monitor` profile (M2), and exit 10.
- A `CAPDESK_DEBUG` switch for stacks. The stack always goes to stderr on INTERNAL_ERROR.
- Running src .ts directly in children (it would need a loader or `.ts` import rewriting across the codebase).
- A JSON-lines mode.

## Floor (never cut)
- With `--json`, stdout is exactly one JSON document on every path: success, usage error, handler throw, unserialisable data.
- `ok: false` always has at least one error. Every emitted code is registered (typecheck) and documented (criterion 5).
- `--as-of` is validated as a real calendar date before any handler runs.
- The as-of default is the local date resolved in src/cli. No clock, env or cwd read appears under src/core (the lint tiers stay green with no eslint-disable).
- A validation failure writes nothing (NFR-10 temp-directory test).
- Every criterion has an automated test, and none is skipped.

## Open for the Architect (none blocks dispatch)
- The usage code names COMMAND_UNKNOWN, FLAG_UNKNOWN, FLAG_VALUE_INVALID, ARGUMENT_UNEXPECTED, ARGUMENT_MISSING, AS_OF_INVALID, PROFILE_INVALID and INTERNAL_ERROR, and the reuse of FLAG_NOT_APPLICABLE for `--as-of` on a command that does not take it. Rename before CAP-006 merges if wanted; the change is two-way.
- The registry location (src/core/codes.ts, src/core/result.ts). architecture.md names no module for shared contract types.

Ticket stays in Ready for Dev. Next: the Orchestrator dispatches grugops-software-engineer-senior.
