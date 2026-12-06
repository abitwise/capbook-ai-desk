---
id: 20261206T121556Z-security-nfr-decision-d3275519
kind: decision
by: security-nfr
at: 2026-12-06T12:15:56.837Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - CAP-123
  - NFR-15
  - NFR-14
  - NFR-10
  - NFR-01
  - ADR-0007
  - ADR-0014
  - ADR-0026
  - ASVS-V5.2.1
  - ASVS-V5.3.2
  - ASVS-V1.2.5
  - 182f3d4427390438c2d0d2224673db3ac164557f
  - 20261206T075926Z-architect-design-decision-1688c5bb
  - 20261206T101624Z-tech-lead-decision-f5ca42ca
  - 20261206T115325Z-qe-e2e-observation-1c71e88b
  - 20261206T115322Z-qe-e2e-observation-1a6721c7
  - 20261129T204045Z-security-nfr-decision-800cafb8
  - 20261129T112757Z-security-nfr-decision-0d856c4a
  - 20261129T113332Z-security-nfr-decision-de1895b0
supersedes: 
seal: sha256:4c0456c8b6840145557ff1816d44b4e13bbc5d0bf648db6263c1d8b1eebf3f8d
---

Security/NFR review of CAP-017 (`positions import`), subtask cap-017-sec, 2026-12-06. Candidate 182f3d4427390438c2d0d2224673db3ac164557f (branch grugops/ticket-to-pr-CAP-017, cut from local main 43bc461). Read and probed in a new detached worktree, /tmp/capdesk-cap017-sec (npm ci, npm run build, Node v26.12.1, Linux, /bin/sh = dash), removed afterwards. The engineer's worktree, the branch, the board, the ticket and the queue were not edited. Nothing committed.

Inputs: ticket CAP-017; Architect rulings 1688c5bb and 98caeda4; Tech Lead plan f5ca42ca; engineer 56b64cf3, 1db99473, 42e9780a; QE 1d396c11, 221d210b, 1a6721c7, 1c71e88b; owner acceptances 61daf04d and a2a665f7. Earlier Security/NFR notes: S1 0d856c4a (acceptance 065d6b6f), N4 de1895b0, CAP-074 800cafb8 (R-074-1, F-074-1; acceptance 23544e43). Compliance 0c8593ba (cap-015). Config: lean, ASVS L1, block_on high, compliance_regime [].

I did not re-run the full suite. The gate evidence (8594/8594, N = 0, lint, typecheck, build, licences) is QE 1d396c11's.

## Result: PASS_WITH_RISKS. No required fix. Nothing is high, so with block_on: high nothing blocks.
- Two LOW accepted risks need the owner's name: R-017-1 and R-017-2 (observation note in this context). Both are LOW, so the Orchestrator may record them under the owner's standing delegation for low items (ecadf64c, as in 065d6b6f).
- A Compliance Officer check, or the owner's waiver, is needed before the ticket leaves In Security/NFR (role stop rule; see the observation note).
- The In UAT hold until CAP-123 is on local main stands (R-074-1, F-074-1).

## 1. L1 input read (ASVS V5.2.1, gate condition): PASS
- import.ts checkRows: `readInputFile` is the first call of the row check, before `readCsv`. A fault returns through refuseRows as the only error (errors_total 1).
- input-file.ts (CAP-057, unchanged): stat follows links, a non-regular file is never opened, open O_RDONLY|O_NONBLOCK, fstat isFile, at most 1048577 bytes read, an exact-size copy returned, fixed messages (errno name checked against ^[A-Z][A-Z0-9_]*$; never err.message or a path).
- One read, one byte object: `read.bytes` is what readCsv parses, what bareSha256 hashes for `origin.file` and the imports/ name, and what the change set stores (planImport, import.ts:452 and :482). planImport runs once per command: the dry run calls it directly, and the apply calls it once inside the writer's build, under the lock.
- Usage comes first: FLAG_MISSING / FLAG_NOT_APPLICABLE / FLAG_VALUE_INVALID are decided in checkFlags from argv, before run() opens anything (criteria 11, 12, 33; QE: file absent).
- Criteria 16-18 assert the cap, FIFO, /dev/zero, folder, ENOENT, exact 1 MiB and symlink cases (QE 1a6721c7, plus probes for a symlink to /dev/zero and ELOOP).
- INFO (no action): the input reader follows links by design. A caller may name a file inside the book, as QE's E9 did with imports/<id16>.csv. That does not bypass R1: the bytes are treated as untrusted input and pass every stage, and the book readers are not involved.

## 2. The two A2 values in `message` (ADR-0007 Output, cap-017-arch): CONFIRMED, one LOW residual
- Checked currency codes: CONFIRMED, no residual. CURRENCY_MISMATCH interpolates `row.currency` and `entry.currency`. A row reaches that step only if validateRows pushed it, which needs `^[A-Z]{3}$` (rows.ts:42, :178). The master side is the zod schema `regex(/^[A-Z]{3}$/)` (master.ts:45). CASH_NEGATIVE's currency is the same validated cell. Three ASCII capitals cannot carry text, so they are codes.
- The `--account` argv value: CONFIRMED as ruled, with residual R-017-1 (LOW).
  - Source: `input.account` = `String(args.flags.account)` (commands.ts run), never the cell. The rows stage refuses a row whose cell differs (ROW_ACCOUNT_MISMATCH), so the value equals every accepted row's cell.
  - It is used in CASH_NEGATIVE only, never in a hint.
  - Probe P1: --account = `A`, LF, `CAPDESK: OK: forged`, U+202E, ESC `[31mX`, BEL, with a -250.00 EUR cash row. `--json`: the only raw control byte in stdout is the final LF. The message parses back exactly, with \n, ‮, \u001b and \u0007 escaped. Text mode: exactly one `capdesk:` line, shown as `A\x0aCAPDESK: OK: forged\u{202e}\x1b[31mX\x07`. Line structure holds in both modes.
  - Volume is bounded: the value must equal the cell of every accepted row, so its length times the number of negative cash rows is bounded by the 1 MiB input. ROW_DUPLICATE allows at most one cash row per currency.
  - Residual: see R-017-1. In the agent flow the agent may copy the account id out of the export it read, so the message can carry export text. The L3 promise (message is fixed text) narrows to "fixed text plus the caller's escaped account id" on this one warning.

## 3. The F-074-1 line in import.ts: PASS, by reading and by measurement
- Reading: `readMaster` is called in checkRows (import.ts:318). Its result is held only in checkRows locals: `master`, `resolved` and `entryOf`. No closure that escapes captures them. checkRows returns `{bytes, positions, cash, warnings}`, and positions carry only `entry.id` strings. planImport calls planScoped (the head read) after checkRows has returned.
- String retention probe: a stringifyBook master of 16105780 bytes (56000 entries, under the 16 MiB read bound) is about 222 MiB of live heap when parsed. After the drop and a gc, the heap returns to baseline, with or without 50 kept `entry.id` strings (9.7 MiB vs 9.5 MiB). The ids do not pin the master's source text.
- Heap probe, R-074-1 shape. Built through storeScopedVersion: 14 one-character accounts x 17576 cash rows, head 16241180 bytes. The import for a 15th account has 8100 cash rows (8200 gives VERSION_TOO_LARGE, so this is about 0.04% under the cap). Each run is a child `node --max-old-space-size=<lim>`, judged by its JSON result (GNU time's %x reads 0 on a signal):
  - dry run and apply both complete at 1536, 1408, 1344, 1280 and 1216, and both abort at 1152 and 1024. Their peaks match within one bisection step: 20.8 to 25% headroom under 1536. A heap abort on the apply left `git status --porcelain --ignored` clean apart from the lock.
  - The dry run's extra work (diffVersions over the whole head, plus the rows and diff in stdout) does not raise the peak above the apply's.
  - The same dry run with instruments.yaml at its bound (the 16105780-byte master dropped in out of band, so OUT_OF_BAND_PENDING): completes at 1216 and 1280. That is the same threshold as with a small master.
  - Negative control: the same build with one line added that keeps the master alive (`globalThis.__keepMaster = master` after readMaster) aborts at 1280 and at 1344. So the probe detects retention, and the real code does not retain the master.
- Not done here: the apply with a ledgered master at its bound. The scan refuses an out-of-band master on the apply, and building a 16 MiB master through the ledger is CAP-123 criterion 2's setup. CAP-123 remains the durable NFR-15 evidence and the R-074-1 acceptance condition, and the In UAT hold stands. For CAP-123's open point ("does the dry run need its own child"), these probes show the same peak as the apply. Whether the dry run gets its own child stays the Tech Lead's call.
- Node 24.11 and macOS: UNKNOWN - verify.

## 4. The raw-file store path `imports/<id16>.<ext>`: PASS (ASVS V5.3.2)
- import.ts:482: `imports/${hex.slice(0, 16)}.csv`, where hex is sha256 over the bytes read. No part of the path comes from the file argument, its name, its extension, argv or a cell. The plan dropped `<ext>` from the file name, and the ext is the literal `csv`.
- The writer's IMMUTABLE list holds `^imports\/[0-9a-f]{16}\.[^/]+$` (writer.ts:106). If a file exists with different bytes, checkChanges gives FILE_IMMUTABLE before any write; the same bytes pass (E9). pathProblems and conflict run on the path as on every writer path (R1).
- INFO, no action: 16 hex is a 64-bit prefix. A crafted pair of exports with the same prefix needs about 2^32 work. The second one is refused by FILE_IMMUTABLE with nothing written: an availability nuisance, never a silent swap.
- S1 trigger (0d856c4a, "the first command that builds an fs path from ... import data"): this command meets the trigger, but S1 does not re-rate to MEDIUM. The only import-derived path part is hex. S1 itself is closed at this base: run() writes every LF-separated part of a stack as its own labelled `  stack: ` line, value-escaped unless it is printable ASCII (main.ts:651-662, CAP-065 commits 2a27eef and f6088c5, ADR-0007 gf-arch33). So no import text reaches a thrown message here.
- N4 (de1895b0): closed at this base. readPath bounds every book-file read at VERSION_FILE_MAX_BYTES + 1 (read.ts:58, :243-269; CAP-067). The master is bounded at 16 MiB with P4 (ticket "Parse work"; QE).

## 5. QE G-1 (retry_command / map_command do not round-trip a value starting with `-`): NOT a security issue
Ruling: a correctness defect in the "exact command" contract. It is not OS command injection, not option injection with impact, and not a path to a write.
- The shell layer is safe. Criterion 23 (dash) and QE's bash run: /bin/sh delivers the arguments one for one (V1.2.5).
- The CLI layer fails closed. Each case below: original command with `--account=<v>` and `-- <file>`, then the retry_command run through `sh -c` with `capdesk` defined as the built binary on the same book. Each exits 2 with a usage error, and the book is byte-identical (file hashes and commit count):
  - account `-A`: FLAG_VALUE_INVALID account
  - account `--dry-run`: FLAG_VALUE_INVALID account
  - account `-`: exits 2 ROW_UNMAPPED (round-trips)
  - file `-f.csv`: FLAG_UNKNOWN f
  - file `--book=/tmp`: ARGUMENT_MISSING
  - file `--expect-head=none`: ARGUMENT_MISSING + FLAG_NOT_APPLICABLE
  - file `--approval=x`: ARGUMENT_MISSING
  - file `--help`: FLAG_UNKNOWN help
  - file `--version`: FLAG_UNKNOWN version
  - file `--`: ARGUMENT_UNEXPECTED + FLAG_MISSING account + FLAG_MISSING expect-head
- Why it cannot become a write: the retry always ends in `--dry-run`. If the arguments shift so that `--dry-run` is read as a positional (file `--`), the command is read as an apply. That form is refused at usage for the missing `--expect-head`, and the writer would still need an approval (group 4). Option-like values never replace the single positional. node:util parseArgs (strict) refuses a dash-leading value after `--account`.
- map_command adds only `--map <isin|symbol>:<value>=<instrument-id>`. That argument starts with a letter, and `--map` is FLAG_UNKNOWN until CAP-018.
- Recommendation, functional, Tech Lead then owner (not a Security fix): QE's fix (`--account=<v>`, `--source=<v>`, and `--` before the file) is cheap and makes the contract hold. Forward condition for Security: any later exact command that is not a dry run, or that puts cell text in an option-value slot (CAP-018, CAP-020, CAP-050), must use `--flag=value` and `--`. If it does not, Security/NFR re-rates there.
- QE G-2 (repeated id in an out-of-band master): not a security issue. It is reached only on the dry run, OUT_OF_BAND_PENDING is shown, and the apply is refused by the scan. It is FR-02 integrity and the Architect's to rule, as QE routed.

## Other surface checked
- Writer group 3: headCheck runs under the lock, after the scan and readConfig and before the approval (writer.ts onLocked). HEAD_MOVED is fixed text with no ids. The approval items are computed after the build (writeBuilt), so `last` is set when `items()` runs; QE confirmed `[{kind: positions, id}]`. The apply always passes the approval to the writer (R-a), so a missing approval gives APPROVAL_REQUIRED. The readonly profile gives PROFILE_DENIED (QE).
- planScoped keeps storeScopedVersion's calls in the same order. The byte cap and P4 come before nextNumber. The schema self-parse throws a TypeError with fixed text and no row value (CAP-015 G1, Compliance C3). buildScoped's import-origin guard sees origin.account == change.account (both `--account`).
- No eval, Function, child_process, console or direct fs call was added in src (grep of the src diff).
- Refusal text: the `  draft:`, `  add:`, `  map:` and `  retry:` lines go through escapeValue, and identifiers through quoteValue (commands.ts importRefusalText). Criterion 22 and the C3 table (O-10) pin it.

## ASVS L1 (agent-factory/checklists/security-nfr-checklist.md, filtered to L1)
- V5.2.1 PASS, section 1.
- V5.3.2 PASS, section 4.
- V1.2.5 PASS on dash and bash (criterion 23; G-1 probes); zsh/macOS UNKNOWN - verify.
- V1.2.3 PASS: JSON output escapes control and escape-set characters (P1; criteria 22, 24).
- V1.3.2 PASS: no dynamic code.
- V2.1.1 PASS: docs/commands.md `### positions import` lists the stages, reasons, fields and codes (QE checked it against the code).
- V2.2.1 PASS: positive validation everywhere:
  - currency ^[A-Z]{3}$;
  - the decimal grammar;
  - --source [a-z0-9][a-z0-9-]{0,63};
  - --expect-head `none` or FULL_ID;
  - the account equal to --account;
  - exact identifier lookups, with no folding (criterion 32 case i).
- V2.2.2 PASS: every check is in src/core, or in the CLI's argv stage before the core.
- V2.3.1 PASS with R-017-2: the apply is bound to the head under the lock, but not to the dry run's file.
- V5.2.2 PASS for L1: the content is validated as strict UTF-8 CSV with an allow-listed header. The extension of the given name is never used.
- V8.2.1 PASS: the gated apply needs an approval, and readonly is denied.
- V11.4.1 PASS: sha256.
- V15.3.1 PASS: the dry run returns only the scoped account's rows, and refusals carry fixed text plus data slots.
- The HTTP, session, password, token, TLS, XML, cookie and CORS items do not apply: this is a local CLI with no network (NFR-08 lint ban).

## NFRs
- NFR-14 PASS: no new path from input text, nothing written outside the book (writer R1 unchanged), YAML through stringifyBook, raw file byte for byte.
- NFR-10 PASS: every refusal in my probes left the book byte-identical, an aborted apply included.
- NFR-15: see section 3, with CAP-123 owed.
- NFR-01: QE's TZ/locale run.
- Failure modes leave a record: every refusal has a stable code and exit 2. An apply writes one ledger entry and commit. A heap abort exits 134 with V8's message and a stale lock, which lock.ts breaks with a warning on the same host (R-074-1).

Evidence (scratch, not committed): /tmp/claude-1000/s/303344377090/scratchpad/f074-probe.mjs, dense-build.mjs, note bodies. The probe books were removed.
