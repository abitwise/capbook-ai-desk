---
id: 20261127T233058Z-tech-lead-decision-f324b7dc
kind: decision
by: tech-lead
at: 2026-11-27T23:30:58.596Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - CAP-005
  - CAP-001
  - CAP-007
  - CAP-033
  - EPIC-001
  - FEAT-001
  - ADR-0002
  - ADR-0007
  - ADR-0020
  - ADR-0021
  - ADR-0022
  - ADR-0026
  - NFR-01
  - NFR-10
  - memory-bank/plans/tickets/CAP-006.md
  - docs/commands.md
  - test/helpers/fake-clock.mjs
supersedes: 20261127T224415Z-tech-lead-decision-ab17d85e
seal: sha256:7107d472195b761dcdbd7d82b6c23e041c5f1476ef025dc063fb6a7eaf7c9fc7
---

Tech Lead plan for CAP-006, CLI contract skeleton with flags, JSON envelope and exit codes (Workflow 04 step 2), amended. Subtask cap-006-tl2. Level: senior. Adapter: grugops-software-engineer-senior. Sum: 10 (unchanged).

This note supersedes 20261127T224415Z-tech-lead-decision-ab17d85e and restates the whole plan, so the engineer reads this note only. What changed:
- gf-arch10 (Architect decision 20261127T231153Z-architect-design-decision-ce138c3b, ADR-0007 as amended): FLAG_MISSING is seeded (33 codes), CommandSpec gains `requiredFlags`, step 3 checks them, criterion 6 probe tests, a docs row.
- gf-arch8 (20261127T225745Z-architect-design-decision-b7118784): the 8 usage codes, the FLAG_NOT_APPLICABLE reuse for `--as-of` and the placement of src/core/codes.ts and src/core/result.ts are ratified. The old "Open for the Architect" list is closed.
- CAP-005 re-plan 20261127T230047Z-tech-lead-decision-73d5457d, gap 3: the fake-clock residuals move here (new task T8).
- Base branch: the CAP-005 head 685848f.
- SA-Q44 (where the config check sits) changes nothing here: CAP-006 opens no book and reads no config.

## Base branch
- Cut `grugops/ticket-to-pr-CAP-006` from `grugops/ticket-to-pr-CAP-005` at 685848f. That branch is CAP-001 73c3bc8 plus the eight CAP-005 commits (engineer note 20261127T232514Z-software-engineer-observation-da7528a7). CAP-006 needs canonicalJson and byCodeUnit (src/core/model/canonical.ts, order.ts), test/helpers/determinism.ts and test/helpers/fake-clock.mjs, which exist only there.
- Not from main, the planning branch or the CAP-001 branch.
- Known upstream movement: CAP-001 Security/NFR returned BLOCKED_NEEDS_FIX with R1 (note 20261127T232715Z-security-nfr-observation-96aaf0e7): one eslint.config.js block for src/core/**/*.{js,mjs,cjs} plus lint tests. CAP-005 (In Review) will rebase onto that. CAP-006 touches neither eslint.config.js nor test/lint, so its rebase is mechanical: `git rebase --onto <new CAP-005 head> 685848f grugops/ticket-to-pr-CAP-006`, then re-run the full gate and record it. If CAP-006 is not yet started when that lands, cut from the new CAP-005 head instead.
- Pull timing is the Orchestrator's call: the plan does not need CAP-005 QE green to start, but every CAP-005 or CAP-001 change before merge means one rebase and one gate run here. A human decides the PR base.

## Measured facts
2026-11-27, Node v26.12.1, npm 11.20.0, Linux. Probes in scratch, outside the repo, unless named.
- parseArgs strict: `--bogus` gives ERR_PARSE_ARGS_UNKNOWN_OPTION; `--as-of` with no value and `--json=x` give ERR_PARSE_ARGS_INVALID_OPTION_VALUE; a stray positional gives ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL. (First plan.)
- parseArgs non-strict with tokens on `run start --bogus --as-of x -- --json` gives positionals [run, start, --json]: a token after `--` is a positional. (First plan.)
- Node cannot run src/cli/index.ts directly (`./main.js` is not beside the .ts), so a child-process CLI test needs the built dist/. (First plan.)
- TZ=Pacific/Kiritimati at 2026-11-26T12:00:00Z gives local date 2026-11-27. (First plan.)
- Callers of `run()` at 685848f (git grep): src/cli/index.ts 1, test/cli/main.test.ts 5. src/index.ts exports nothing.
- Callers of the determinism helper at 685848f: test/determinism/helper.test.ts only (runAcrossEnvs, assertDeterministic); fake-clock.mjs is loaded only through determinism.ts NODE_OPTIONS.
- ESLint at 685848f: the clock, env, argv and cwd bans cover src/core/** only, so src/cli may read them.
- Fake-clock routes (new probes):
  - `Date.prototype.constructor` is writable and configurable.
  - `Intl.DateTimeFormat.prototype.format` is a configurable getter; `formatToParts` is a writable, configurable method.
  - Node 26 ships `Temporal` as a global object. `Temporal.Now` has six non-enumerable, writable, configurable methods: instant, timeZoneId, plainDateTimeISO, zonedDateTimeISO, plainDateISO, plainTimeISO. They read the real clock, and the preload at 685848f does not fake them.
  - `Temporal.Instant.fromEpochMilliseconds(Date.parse("2026-11-26T12:00:00Z")).toZonedDateTimeISO("Pacific/Kiritimati").toPlainDate()` gives 2026-11-27.
  - Whether Node 24.11 (the floor) has a `Temporal` global: UNKNOWN - verify. The fake must patch it only when `globalThis.Temporal` exists.

## Where the change reaches
- Callers: src/cli/index.ts and test/cli/main.test.ts change with the new `run` signature.
- Consumers of the contract: every command ticket from CAP-007 on registers a spec, returns the result object, declares its unconditional required flags, and adds its flags and codes to docs/commands.md and the registry. Conditional required flags (CAP-033's `--run` on the apply) are added by the owning ticket, same code, still before the book is opened.
- Test helper consumers: test/determinism/helper.test.ts today; every later determinism test (CAP-007, CAP-015, CAP-022 and on) through assertDeterministic.
- Config: vitest.config.ts gains a globalSetup that builds dist/ once.
- Exports: package `bin` unchanged; src/index.ts unchanged (gf-arch8: exported when the library first exports a command).
- Docs: docs/commands.md is new.

## Seed: 33 codes (9 + 11 + 13)
- (a) 9 usage and internal codes, ADR-0007 (gf-arch8 ratified, gf-arch10 added): COMMAND_UNKNOWN 2, FLAG_UNKNOWN 2, FLAG_VALUE_INVALID 2, FLAG_MISSING 2, ARGUMENT_UNEXPECTED 2, ARGUMENT_MISSING 2, AS_OF_INVALID 2, PROFILE_INVALID 2, INTERNAL_ERROR 1.
- (b) The ten gf-arch4 exit-2 codes and the warning DISPATCH_FORCED: CONFIG_INVALID, DISPATCH_SETTING_INVALID, DISPATCH_REQUIRED, VERDICT_REQUIRED, RUN_FLAG_REQUIRED, VERDICT_SUBJECT_INVALID, FLAG_NOT_APPLICABLE, REF_NOT_FOUND, REF_KIND_UNKNOWN, REF_MALFORMED (ADR-0020, ADR-0021, ADR-0022).
- (c) The 13 ADR-0026 table codes: ROW_DUPLICATE, ROW_ACCOUNT_MISMATCH, CURRENCY_MISMATCH, BOOK_EXISTS, INIT_TARGET_NOT_EMPTY, NOT_A_BOOK, POSITIONS_HEAD_NONE, POLICY_HEAD_NONE, ARTIFACT_DUPLICATE, SUPERSEDES_REQUIRED, NOTHING_TO_ADOPT, PACK_UNDEFINED, PROPOSAL_NOT_IN_RUN. Not INPUT_INVALID, PRICE_CURRENCY_MISMATCH or UPPER_SNAKE (rejected or prose in ADR-0026).
- Not seeded: codes of ADR-0003…0006 and ADR-0008…0018 (BOOK_LOCKED, PROFILE_DENIED, OUT_OF_BAND_PENDING, HEAD_MOVED, NO_CHANGE, ROW_UNMAPPED, APPROVAL_REQUIRED, …). Each implementing ticket adds its own: their class is not uniform (BOOK_LOCKED exits 1; some are warnings or finding classes).

## Dev tasks
The engineer may move a file or deviate, and records why.

T1. Code registry: src/core/codes.ts (new), test/core/codes.test.ts (new).
- `export const CODES = { … } as const`; each entry `{ kind: "error", exit: 1 | 2 }` or `{ kind: "warning", exit: null }`. Derive `type ErrorCode` and `type WarningCode`.
- Leaf module (gf-arch8): imports nothing from src/core except result.ts/codes.ts; src/core/** lint tier.
- Seed (a), (b), (c) above. DISPATCH_FORCED is the only warning; INTERNAL_ERROR the only exit 1.
- Usage meanings (recorded in docs/commands.md):
  - COMMAND_UNKNOWN: positionals match no registered command; hint lists the commands.
  - FLAG_UNKNOWN: ERR_PARSE_ARGS_UNKNOWN_OPTION, a flag the command's option set does not define at all; field = name without dashes.
  - FLAG_VALUE_INVALID: ERR_PARSE_ARGS_INVALID_OPTION_VALUE, or any string option given an empty value (`--book ""`, `--date=`); field set (ADR-0007 gf-arch10 boundary).
  - FLAG_MISSING: a declared required flag absent from argv; field = name without dashes; one error per flag.
  - ARGUMENT_UNEXPECTED / ARGUMENT_MISSING: positional arity.
  - AS_OF_INVALID (field as-of), PROFILE_INVALID (field profile; `monitor` refused in M0).
  - FLAG_NOT_APPLICABLE reused for `--as-of` on a command with takesAsOf false (field as-of).
  - INTERNAL_ERROR: a handler throw or unserialisable data.
- G/W/T (criterion 5): Given CODES and docs/commands.md, when the test parses the `## Codes` table (rows matching `^\| \`([A-Z][A-Z0-9_]*)\` \|` between `## Codes` and the next `## ` heading), then the code set equals Object.keys(CODES) with 0 differences either way, and every row's Kind and Exit equal the registry entry. A difference names every missing and every extra code.
- G/W/T: no code appears twice in the table.
- G/W/T: every key matches `^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$`; every error has exit 1 or 2; none uses 10 (reserved).
- G/W/T (criterion 5): the registry holds exactly the 33 names, listed literally in the test, so Object.keys(CODES).length is 33 and an accidental deletion or addition fails here as well as in the docs test.
- G/W/T (criterion 5): CODES.FLAG_MISSING deep-equals `{kind: "error", exit: 2}`, and the parsed docs table has a FLAG_MISSING row with Kind error, Exit 2.

T2. Result object: src/core/result.ts (new), test/core/result.test.ts (new).
- `Problem<C> = { code: C; message: string; file?: string; line?: number; field?: string; hint?: string }`.
- `CliResult = { ok: boolean; command: string; as_of: string; data: Record<string, unknown>; errors: Problem<ErrorCode>[]; warnings: Problem<WarningCode>[] }`, ADR-0007 field names exactly.
- `succeed(command, asOf, data, warnings = [])`; `fail(command, asOf, errors: [Problem<ErrorCode>, ...Problem<ErrorCode>[]], data = {})` (non-empty tuple, so ok:false with no error cannot be built); `exitCodeFor(result)`: 0 when ok, else 1 if any error's registry exit is 1, else 2.
- G/W/T: success with a DISPATCH_FORCED warning gives 0. Failure with AS_OF_INVALID gives 2; with AS_OF_INVALID and INTERNAL_ERROR gives 1.
- G/W/T (typecheck): one `// @ts-expect-error` builds a Problem with code "NOT_REGISTERED"; one passes DISPATCH_FORCED as an error. `npm run typecheck` fails if either compiles.

T3. Calendar date check: src/core/model/date.ts (new), test/core/model/date.test.ts (new).
- `isIsoDate(s)`: true only for `^\d{4}-\d{2}-\d{2}$`, month 01-12, day valid for the month; leap year = divisible by 4 and not by 100, or by 400. Integer arithmetic, no Date object (model tier). 100% branch coverage.
- G/W/T: 2026-02-30 false; 2024-02-29 true; 2100-02-29 false; 2000-02-29 true; 2026-04-31 false; 2026-12-31 true; 2026-13-01 false; 2026-00-10 false; 2026-1-05 false; " 2026-11-27" false; "2026-11-27T00:00" false.

T4. Command registry and built-ins: src/cli/commands.ts (new).
- `CommandSpec`: `name` (may be multi-word, "run start"); `summary`; `takesAsOf: boolean`; `options` (the command's own parseArgs options); `positionals: { min; max }`; `requiredFlags?: readonly string[]` (NEW, gf-arch10: unconditional required flags, names without dashes, default empty); `run(args) => CliResult | Promise<CliResult>` with `args = { book; asOf; profile: "interactive" | "readonly"; now; positionals; flags }` (`now` ISO-8601 UTC, audit timestamps only, ADR-0002 rule 1); `text(result) => string`.
- `type Registry = readonly CommandSpec[]`. `DEFAULT_COMMANDS` holds the built-ins reached by `--version` (data {version}) and `--help` (data {commands: [{name, summary}] sorted with byCodeUnit}; text = usage with the global flags and commands). Neither declares required flags.
- No hook for conditional requirements (ticket scope). A later ticket adds its condition in its own spec code path before the handler touches the book.
- Library parity (ADR-0007): later commands keep logic in src/core and register a thin spec here.

T5. CLI core: src/cli/main.ts (rewrite), src/cli/index.ts (modify), test/cli/main.test.ts (modify).
- `run(argv, io, registry = DEFAULT_COMMANDS): Promise<RunResult>`, `io = { now: Date; env; cwd }`, `RunResult = { code, stdout, stderr }`. Async so later I/O handlers need no second signature change. Update the 5 existing calls to await; "exits 2 on a positional argument" now expects COMMAND_UNKNOWN on stderr.
- index.ts passes `{ now: new Date(), env: process.env, cwd: process.cwd() }`, awaits, writes both streams, sets process.exitCode. Stays out of coverage.
- Steps. Each stage runs only if the earlier one passed; a failing stage reports only its own errors (Tech Lead default, recorded in docs/commands.md).
  1. `--json` is on when the exact token `--json` appears before any `--`. Scan raw argv first, so a parse failure is still JSON.
  2. Non-strict parse with tokens and positionals. Resolve the longest registered name matching the leading positionals word for word. No positionals and no --version/--help: help, exit 0 (CAP-001 behaviour). Unmatched positionals: COMMAND_UNKNOWN, `command` = first positional or "".
  3. Strict parse over global plus command options. Map the parseArgs codes to FLAG_UNKNOWN, FLAG_VALUE_INVALID, ARGUMENT_UNEXPECTED. An empty string value for any string option is FLAG_VALUE_INVALID with field. Check positional arity (ARGUMENT_MISSING / ARGUMENT_UNEXPECTED). Then (NEW) for each entry of `requiredFlags`, in declared order, absent from the parsed values: one FLAG_MISSING `{field: <name>, message, hint: "pass --<name> <value>"}`. All missing flags are reported together.
  4. Globals: `book = path.resolve(io.cwd, --book ?? ".")` (no upward search, no existence check; NOT_A_BOOK is CAP-007's). `asOf = --as-of` if isIsoDate, else AS_OF_INVALID; when absent, the local date of io.now from getFullYear/getMonth/getDate, zero-padded. The as-of path never uses Intl or Temporal. `--as-of` on takesAsOf false gives FLAG_NOT_APPLICABLE (field as-of). `profile = --profile ?? "interactive"`, else PROFILE_INVALID. `now = io.now.toISOString()`. `as_of` is echoed on every result, success or failure.
  5. Call the handler in try/catch. A throw is INTERNAL_ERROR with the message, exit 1; the stack goes to stderr.
  6. Render. With --json: stdout is exactly `canonicalJson(result) + "\n"` (ADR-0002 rule 4). If canonicalJson throws (CanonicalJsonError), emit a fixed INTERNAL_ERROR envelope with `data: {}`, exit 1; never half a document. Without --json: success text on stdout; each error and warning on stderr as `capdesk: <CODE>: <message>` plus file, line, field, and the hint on its own line. No ESC byte is ever written. Exit code from exitCodeFor.
- In-process G/W/T (fake io, a test registry):
  - `--version --json`: 0; stdout parses to {ok: true, command: "version", data: {version: <package.json>}, errors: [], warnings: []} with as_of set.
  - io.now = `new Date(2026, 10, 27, 23, 59)` and a probe with takesAsOf: as_of 2026-11-27.
  - `--as-of 2026-11-27` on `--version`: 2, FLAG_NOT_APPLICABLE, field as-of.
  - `--profile monitor`: 2, PROFILE_INVALID, field profile.
  - `--book sub` with io.cwd /x: the handler receives book /x/sub (path.resolve).
  - `--as-of` with no value and --json: 2, FLAG_VALUE_INVALID, stdout is one JSON document.
  - A probe registered as "run start": `run start --json` resolves it; `run --json` gives COMMAND_UNKNOWN.
  - Handler data {x: 0.1} with --json: 1, one document with INTERNAL_ERROR, data {}.
  - Text-mode failure: stderr holds the code and the field; stdout empty. No `\x1b` in either stream.
- NEW in-process G/W/T, criterion 6. Probe `probe-date`: options {date: {type: "string"}}, requiredFlags ["date"], takesAsOf true; its handler records that it was called and returns data {date}.
  - Without --date, --json: code 2, errors has exactly 1 entry, code FLAG_MISSING, field "date"; the handler was not called.
  - `--date` with no value: 2, FLAG_VALUE_INVALID, field date. `--date=` (empty): 2, FLAG_VALUE_INVALID, field date. Neither gives FLAG_MISSING.
  - `--date 2026-11-27`: 0, ok true.
  - Probe `probe-two`: requiredFlags ["date", "currency"], both string options. Neither given: errors is exactly [FLAG_MISSING date, FLAG_MISSING currency], in that order. Declared ["currency", "date"]: the order flips (declared order, not alphabetical). Only --date given: exactly 1 error, field currency.
  - Order before any book check: probe `probe-book` with requiredFlags ["date"] whose handler always returns fail(NOT_A_BOOK) (it stands in for CAP-007's check). Run with `--book <a temp dir that is not a book>` and no --date: the code is FLAG_MISSING, NOT_A_BOOK is absent, the handler was not called. With --date: NOT_A_BOOK (the handler ran).
  - Stage order: probe-date with no --date and `--as-of 2026-02-30`: exactly 1 error, FLAG_MISSING (step 3 before step 4). With `--bogus` and no --date: exactly 1 error, FLAG_UNKNOWN (the strict parse fails first).

T6. Child-process contract tests: test/cli/contract.test.ts (new), test/fixtures/cli/probe-bin.mjs (new), test/helpers/build-dist.ts (new), vitest.config.ts (modify).
- build-dist.ts is a vitest globalSetup: runs `tsc -p tsconfig.build.json` once via `spawnSync(process.execPath, [<resolved typescript/bin/tsc>, …])`; throws with tsc's output on non-zero. A test never skips because dist/ is missing.
- probe-bin.mjs imports `run` and DEFAULT_COMMANDS from dist/cli, registers test-only `probe` (takesAsOf, data {as_of}, text `as_of=<date>\n`) and `boom` (throws new Error("boom")), wired like index.ts. No test command ships in src.
- Spawn with an env built from scratch (reuse runAcrossEnvs or its childEnv pattern).
- G/W/T (criterion 1): `node dist/cli/index.js frobnicate --json`: exit 2, the whole stdout is one JSON document plus one newline, ok false, errors[0].code matches the T1 pattern (COMMAND_UNKNOWN). Same for `--version --bogus --json` (FLAG_UNKNOWN).
- G/W/T (criterion 2): `probe-bin.mjs probe --as-of 2026-02-30 --json`: exit 2, errors[0].field "as-of".
- G/W/T (criterion 3): `probe-bin.mjs probe --json` under the fake-clock preload: as_of "2026-11-27" for TZ=Pacific/Kiritimati with CAPDESK_TEST_FAKE_NOW=2026-11-26T12:00:00.000Z (UTC 26th), and for TZ=America/St_Johns with 2026-11-28T02:00:00.000Z (UTC 28th). So the date is local, never UTC.
- G/W/T (criterion 4): `probe-bin.mjs boom --json`: exit 1, stdout exactly one JSON document, ok false, INTERNAL_ERROR, nothing else on stdout; stderr holds "boom".
- G/W/T (NFR-01): assertDeterministic(process.execPath, [probe-bin, "probe", "--as-of", "2026-11-27", "--json"]) gives identical bytes in all 12 runs; same for the text form, and for `--as-of 2026-02-30 --json` with expectStatus 2.
- G/W/T (NFR-10): a temp dir holding one file; `probe --as-of 2026-02-30 --book <dir> --json` exits 2; listing and file bytes equal before and after.
- G/W/T: NO_COLOR=1, and separately a piped stdout (spawnSync is never a TTY): `--help` and a failing command write no `\x1b`.
- File timeout fits the build plus about 40 spawns (e.g. 60 s). Record the measured duration in the PR.

T7. Docs: docs/commands.md (new).
- `## Global flags`: --book, --json, --as-of, --profile, with ADR-0007 defaults.
- `## Output`: the envelope and the error object.
- `## Usage checks` (NEW): the stage order of T5 steps 2-4 (command, strict parse, arity, required flags, globals), all before any book check (ADR-0026 step 1); FLAG_MISSING vs FLAG_VALUE_INVALID vs the *_REQUIRED codes, one sentence each, citing ADR-0007 gf-arch10. Each command section lists its required flags.
- `## Exit codes`: 0, 1, 2; 10 reserved.
- `## Commands`: --version and --help. Later tickets add one section per command.
- `## Codes`: `| Code | Kind | Exit | Commands | Source |`, one row per seeded code (33, FLAG_MISSING included, Source "ADR-0007 (gf-arch10)"), byCodeUnit order. The T1 test reads Code, Kind and Exit only.

T8. Fake-clock residuals, CAP-005 QE gap 3 (NEW): test/helpers/fake-clock.mjs (modify), test/fixtures/determinism/clock-routes.mjs (new), test/determinism/helper.test.ts (modify).
- fake-clock.mjs, all inside the existing `if (iso !== undefined)` branch:
  - `RealDate.prototype.constructor = FakeDate`, so `new (new Date(0).constructor)()` is the fake instant.
  - Intl.DateTimeFormat: redefine the `format` getter on Intl.DateTimeFormat.prototype so the bound function it returns maps an `undefined` argument to `fixed`; wrap `formatToParts` the same way. A given argument passes through unchanged.
  - Temporal, only when `globalThis.Temporal` exists: replace Temporal.Now.instant with `() => Temporal.Instant.fromEpochMilliseconds(fixed)`; plainDateTimeISO, zonedDateTimeISO, plainDateISO and plainTimeISO derive from that instant in `tz ?? Temporal.Now.timeZoneId()`. timeZoneId is left real (it reads TZ, which the matrix sets).
  - Header comment: list what is faked, and the documented residuals that still read the real clock: performance.timeOrigin, performance.now, process.hrtime, process.uptime, OS time. Rule 1 and the src/core lint carry those (the plan of CAP-005 already dropped faking them).
- clock-routes.mjs prints one line per route: `new (new Date(0).constructor)().toISOString()`, `new Intl.DateTimeFormat("en-US", {timeZone: "UTC", dateStyle: "short"}).format()`, the year part of `formatToParts()`, and when Temporal exists `Temporal.Now.instant().toString()` and `Temporal.Now.plainDateISO("UTC").toString()`; else the fixed word `no-temporal`.
- G/W/T: Given CAPDESK_TEST_FAKE_NOW=2026-01-15T12:00:00.000Z, when clock-routes.mjs runs under the preload, then the constructor line is 2026-01-15T12:00:00.000Z, the Intl line is 1/15/26, the parts year is 2026, and the Temporal lines are 2026-01-15T12:00:00Z and 2026-01-15 (or no-temporal).
- G/W/T: Given runAcrossEnvs(node, [clock-routes]), then each of the 12 runs prints the values of its own CAPDESK_TEST_FAKE_NOW: the six 2026 runs print 2026-01-15 values and the six 2028 runs print 2028-01-15 values (the routes follow the fake, not the real day).
- G/W/T: `new Intl.DateTimeFormat("en-US", {timeZone: "UTC"}).format(new Date(Date.UTC(2020, 0, 2)))` still prints 1/2/2020 under the preload (an explicit argument is untouched).
- G/W/T (no regression): every existing helper.test.ts case passes unedited (stable passes; clock fails on exactly the six 2028 runs; tz and locale fail on their axis; the from-scratch env and NODE_OPTIONS checks). Test integrity: `git diff 685848f -- test/determinism test/helpers` shows 0 deleted assertion lines.

## Gate
Workflow 05: lint, typecheck, unit (`npm test`, lines >= 80), build, check-licences, prettier on changed files, skip-integrity with N measured (registry .grugops/test-skips.md, 0 rows). Record `node dist/cli/index.js --version --json` and `node dist/cli/index.js frobnicate --json; echo $?` (2) in the PR. This host has no gate stamp: record results as observation notes. Node 24.11.0 and macOS stay UNKNOWN - verify until CAP-004's matrix runs.

## Scores (complexity rubric)
- F1 files touched = 2. 18 files: src/core/codes.ts, src/core/result.ts, src/core/model/date.ts, src/cli/commands.ts, src/cli/main.ts, src/cli/index.ts, docs/commands.md, vitest.config.ts, test/core/codes.test.ts, test/core/result.test.ts, test/core/model/date.test.ts, test/cli/main.test.ts, test/cli/contract.test.ts, test/fixtures/cli/probe-bin.mjs, test/helpers/build-dist.ts, test/helpers/fake-clock.mjs, test/fixtures/determinism/clock-routes.mjs, test/determinism/helper.test.ts.
- F2 spec completeness = 1. Files, changes and G/W/T are named; the code names, FLAG_MISSING rules and module placement are now ADR text. Remaining Tech Lead defaults, not design: `command` for an unresolved command, `run()` turning async, one failing stage reports only its own errors, the empty-string rule applied to every string option. No structural question is open.
- F3 risk surface = 2. Tags: test integrity (criterion 5 guards every later code; the dist globalSetup and probe fixture become the CLI harness; T8 changes the shared determinism preload every NFR-01 test relies on); public interface (envelope, exit codes, code names, requiredFlags); config (vitest.config.ts).
- F4 novelty = 1. Precedents: src/cli/main.ts (parseArgs, run returning {code, stdout, stderr}), test/helpers/determinism.ts and fake-clock.mjs, src/core/model/canonical.ts. New mix: two-pass parse, docs-parsing test, dist globalSetup, Intl/Temporal patching. No new dependency.
- F5 test burden = 2. Unit (codes, result, date), in-process CLI, child-process against built dist with a new fixture bin and the 12-run matrix, a temp-dir byte compare, and helper tests with a new fixture.
- F6 blast radius = 2. 6 call sites of run() today (grep at 685848f), but the result object, Problem type, code registry, CommandSpec (now with requiredFlags) and the fake-clock preload are shared contracts every command ticket from CAP-007 on uses.
- Sum = 10. Rule 6 (8-12) gives senior; F3 = 2 also excludes junior. Not SPLIT_REQUIRED: one PR, one contract. Size note for BA/PM: 18 files is large for an S; it is still one reviewable PR.

## Dropped (nobody asked)
- Colour of any kind; no ESC byte is ever written.
- Library exports from src/index.ts.
- Seeding the codes of ADR-0003…0006 and ADR-0008…0018.
- An upward book search and any book existence check (CAP-007).
- A hook or DSL for conditional required flags (owning ticket's code, ticket scope).
- Required boolean flags, and a registry self-check that requiredFlags names defined options (each command ticket's own criteria test its flags).
- Refusing repeated single-value flags (parseArgs keeps the last).
- The `monitor` profile, exit 10, a CAPDESK_DEBUG switch, a JSON-lines mode.
- Running src .ts directly in children.
- Faking performance.timeOrigin, performance.now, hrtime, uptime or OS time (documented residual).
- The ADR-0002 rule 2 bans gf-arch11 said "a BA/PM ticket or CAP-006" could carry (ImportExpression, node:module, require). Security/NFR placed them in a new BA/PM ticket (L1-L4 in 20261127T232719Z-security-nfr-decision-3a508e9c); they need an ADR amendment and are not in CAP-006's scope.

## Floor (never cut)
- With --json, stdout is exactly one JSON document on every path: success, usage error, FLAG_MISSING, handler throw, unserialisable data.
- ok:false always carries at least one error. Every emitted code is registered (typecheck) and documented (criterion 5); the registry holds exactly 33.
- All usage checks, FLAG_MISSING included, run before any handler and so before any book check.
- --as-of is a real calendar date; the default is the local date resolved only in src/cli, never through Intl or Temporal.
- No clock, env or cwd read under src/core; lint stays green with no eslint-disable.
- A validation failure writes nothing (NFR-10).
- The fake-clock change only adds faked routes; no existing helper test is edited, skipped or weakened.
- Every criterion has an automated test, none skipped.

## For other roles (not CAP-006 scope, not blocking)
- Security/NFR and Architect (ADR-0002 rule 1/2, L3 clock reads): `Temporal` is a global on Node 26, and `Temporal.Now.*` reads the clock. coreGlobals in eslint.config.js at 685848f lists Intl, fetch, globalThis and global, not Temporal, so `Temporal.Now.plainDateISO()` in src/core is not banned by name. The lint effect is not measured here (UNKNOWN - verify); it belongs with L3 in the later ADR-0002 ticket.

Ticket stays in Ready for Dev. Next: the Orchestrator dispatches grugops-software-engineer-senior.
