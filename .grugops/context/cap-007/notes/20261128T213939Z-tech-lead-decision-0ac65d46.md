---
id: 20261128T213939Z-tech-lead-decision-0ac65d46
kind: decision
by: tech-lead
at: 2026-11-28T21:39:39.172Z
verified_by: 
confidence: medium
refs:
  - CAP-007
  - EPIC-001
  - FEAT-001
  - CAP-055
  - CAP-056
  - CAP-052
  - CAP-009
  - CAP-012
  - CAP-017
  - ADR-0001
  - ADR-0002
  - ADR-0004
  - ADR-0006
  - ADR-0007
  - ADR-0016
  - ADR-0020
  - ADR-0024
  - ADR-0026
  - NFR-03
  - NFR-04
  - NFR-10
  - NFR-14
  - memory-bank/plans/tickets/CAP-007.md
  - memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
supersedes: 
seal: sha256:d5602856e36e32628218a26449db93cf4d5d4fa92fecf10a9a0c0e1f7812fae6
---

Tech Lead plan for CAP-007, book init, guarded writer, hash-chained ledger and git auto-commit (Workflow 04 step 2). Subtask cap-007-tl1. Level: senior. Adapter: grugops-software-engineer-senior. Sum: 11. Size L confirmed, not XL; not SPLIT_REQUIRED.

## Base branch
grugops/ticket-to-pr-CAP-007, cut from main at 7b2a5d2. Main holds CAP-001, CAP-004, CAP-005, CAP-006 and CAP-016. No unmerged ticket is a base.

## Sequencing
- CAP-056 (src layout, file-type and import-boundary test): CAP-007 does NOT wait for it. The reasons:
  1. The CAP-056 test walks every tracked file under `src/` (`git ls-files src`), so it is retroactive. Whichever ticket merges second must pass against the other's files. The final state of main is the same in either order.
  2. Security/NFR rated X1 to X5 low (cap-001 note 20261128T083937Z-security-nfr-decision-cf935fbb), and none of them blocks. Nothing is released between the two merges. Main is local, and the owner pushes.
  3. The files do not overlap. CAP-056 edits `eslint.config.js` and adds one test file. CAP-007 edits neither, so there is no rebase cost in either order.
  4. CAP-007 is the P1 critical path: CAP-008, CAP-009, CAP-010, CAP-011, CAP-012, CAP-015 and every later write depend on it. CAP-056 is in Ready, not Ready for Dev, and still needs its own plan. Waiting would stall the epic to close a low-rated gap that the retroactive test closes anyway.
  5. CAP-007 writes its code to the CAP-056 rules from the start (see Floor). The engineer runs a self-check before the PR, and Security/NFR re-checks it.
  Recommendation to the Orchestrator: pull CAP-056 through planning now and develop it in parallel (In Development is at 0/3). If both reach the gate together, merge CAP-056 first. That is Security/NFR's preferred order, and it costs nothing then. Never hold CAP-007's start for it.
- CAP-055 (output escape set, YAML double quotes): not a dependency (ticket test notes, ADR-0002 Consequences gf-arch15 and gf-arch18). See "CAP-055 and ADR-0002 rule 4" below.
- CAP-052 (lint bans): no dependency. CAP-007 code already follows its bans (Floor).

## Reach (every place the change touches)
- Callers and contracts: `CommandSpec`, `CommandArgs` and `Io` change shape. `run()` has 6 call sites. CommandSpec literals are in test/cli/main.test.ts, test/cli/contract-qe.test.ts, test/cli/contract-qe-r2.test.ts and test/fixtures/cli/probe-bin.mjs. Io literals are in the same 4 files.
- The code registry grows by 6 codes. `test/core/codes.test.ts` pins exactly 33 codes, the warning list `[DISPATCH_FORCED]` and the exit-1 list `[INTERNAL_ERROR]`. Those three expectations are updated in the open (see T1). Every other assertion stays.
- docs/commands.md: an `init` section, 6 code rows, and a short "Book checks" section.
- src/core/model/yaml.ts gains the first YAML reader. CAP-055 edits the same file, so this is a rebase note.
- vitest.config.ts: `test.env` isolates git from the developer's global and system config.
- Exports: src/index.ts is unchanged (no library export requested).
- Future consumers: every write ticket from CAP-008 on uses the writer, the ledger format and the gate fields.

## Dev tasks
Each file path below is a suggestion. The engineer may fold modules together (for example lock and paths into writer.ts) and records the reason. Every test asserts exit code, error code and, for refusals, unchanged hashes and ledger. A shared helper, test/helpers/book.ts, provides:
- a temp dir, passed through realpath (macOS /var is /private/var);
- `snapshot(dir)`: path to sha256 for every file outside `.git`, plus `git rev-parse HEAD` and the commit count;
- `makeBook()`: runs init in-process with a fixed Io.

T1. Codes and docs. Files: src/core/codes.ts, docs/commands.md, test/core/codes.test.ts.
- Add these codes:
  - `PROFILE_DENIED`, error, exit 2 (ADR-0004);
  - `BOOK_LOCKED`, error, exit 1 (ADR-0004);
  - proposed, Architect to ratify (see Open questions): `PATH_REFUSED`, error, exit 2; `FILE_IMMUTABLE`, error, exit 2; `GIT_FAILED`, error, exit 1; `LOCK_BROKEN`, warning.
- Update the codes test: add a "CAP-007 codes" list next to SEED and expect 39 codes. The warnings become `[DISPATCH_FORCED, LOCK_BROKEN]`. Exit 1 becomes `[BOOK_LOCKED, GIT_FAILED, INTERNAL_ERROR]`, in registry order. No other assertion changes. Name this edit in the PR as a planned contract update, not a weakened test.
- G/W/T: Given the registry and docs, when the codes test runs, then 39 codes exist, the docs table equals the registry in code-unit order, and kind and exit match for each code.

T2. YAML reader. Files: src/core/model/yaml.ts (add `parseBook`), test/core/model/yaml.test.ts (append cases; leave every existing stringifyBook expectation untouched).
- Parse under the ADR-0001 options: YAML 1.2 core schema, `uniqueKeys: true`, no custom tags, no merge keys, exactly one document. Any parser error, and any warning (an unresolved tag is a warning in yaml 2.x; engineer measures on 2.9.1), counts as a failure. The function returns the value or a failure carrying `line` when known. Decoding with a fatal TextDecoder is the caller's job.
- G/W/T: Given `a: [`, or a duplicate key, or `x: !foo 1`, or `x: !!binary aGk=`, or `<<: *a`, or two documents, when parsed, then each is a failure. Given `schema: 1` plus the other three keys, when parsed, then the exact object comes back. Given the 4-key config written by stringifyBook, when parsed back, then it is deep-equal to the input. That last case is the round trip CAP-055 must keep.

T3. Config schema 1. File: src/core/book/config.ts. Test: test/core/book/config.test.ts.
- Use a zod strict schema with the keys in schema order: `schema` (literal 1), `approval_mode`, `dispatch`, `git.autocommit` (boolean).
- `configYaml(dispatch)` writes the file with stringifyBook, every key explicit.
- `loadConfig(root)` returns the config or the problems. The config check lists every fault it finds (ADR-0026, one failing check), sorted by field with byCodeUnit.
- The codes:
  - missing file, invalid UTF-8 or a parseBook failure: `CONFIG_INVALID`, `file: .capdesk/config.yaml`, no `field`;
  - unknown or missing key: `CONFIG_INVALID` with a dotted `field` (`harness`, `git`, `git.autocommit`, `git.extra`);
  - wrong type, or `schema` not 1: `CONFIG_INVALID` with `field`;
  - `dispatch` outside auto and role-load: `DISPATCH_SETTING_INVALID`, `field: dispatch`, hint "allowed: auto, role-load";
  - `approval_mode` other than `chat`: `CONFIG_INVALID`, `field: approval_mode`. This is a Tech Lead default until CAP-012 adds `APPROVAL_MODE_UNSUPPORTED`.
- G/W/T:
  - Given an extra `harness` key, then 1 error, `CONFIG_INVALID`, field `harness`.
  - Given no `git` key, then field `git`.
  - Given both, then 2 errors in field order.
  - Given `dispatch: spawn`, then `DISPATCH_SETTING_INVALID`.
  - Given `a: [`, or a deleted file, then exactly 1 `CONFIG_INVALID` with file and no field.
  - Given the file init wrote, then ok.

T4. Change-set paths (NFR-14). File: src/core/book/paths.ts. Test: test/core/book/paths.test.ts.
- A path is refused with `PATH_REFUSED`, `file: <path>`, exit 2, when any of these holds:
  - it is empty or absolute;
  - it holds a backslash or NUL;
  - it has an empty, `.` or `..` segment;
  - its first segment is `.git` in any letter case (macOS file systems ignore case; writing into `.git/hooks` would run code);
  - it is reserved for the writer (`.capdesk/ledger.jsonl`, `.capdesk/lock`);
  - the realpath of its deepest existing ancestor, or of the target itself when it exists, is not under realpath(book root).
- G/W/T: Given each of `../x`, `a/../../x`, `/etc/x`, `a\b`, `a//b`, `./a`, `""`, `.git/hooks/pre-commit`, `.GIT/config`, `.capdesk/lock`, and `out/x` where `out` is a symlink to a dir outside the book, when checked, then each is `PATH_REFUSED` naming it. Given `in/x` where `in` is a symlink to a dir inside the book, then it is allowed (the rule is containment, as the ticket says).

T5. Lock. File: src/core/book/lock.ts. Test: test/core/book/lock.test.ts.
- Create `.capdesk/lock` with O_EXCL. It holds one line of canonical JSON, `{"host":…,"pid":…}`. pid and host come from CommandArgs (see T9), not from `node:os`, which src/core bans.
- When the file exists:
  - same host and the pid is dead (`process.kill(pid, 0)` gives ESRCH): remove the lock and retry once, with warning `LOCK_BROKEN` (fixed message; the host string is book text and goes in no message);
  - same host and the pid is alive (EPERM counts as alive), or another host, or unreadable content: `BOOK_LOCKED`, exit 1, lock untouched.
- Release in `finally`, and remove the lock only when its content is ours.
- G/W/T:
  - Given a lock holding a live child process's pid on our host, then `BOOK_LOCKED` exit 1 and the lock bytes are unchanged.
  - Given an exited child's pid on our host, then the write succeeds with `LOCK_BROKEN` in warnings, and no lock remains.
  - Given host `other-host` and a dead pid, then `BOOK_LOCKED`.
  - Given garbage content, then `BOOK_LOCKED`.
  - Given a change-set builder that throws, then `INTERNAL_ERROR` and no lock remains.

T6. Ledger. File: src/core/book/ledger.ts. Test: test/core/book/ledger.test.ts.
- The entry follows ADR-0004: `{at, command, files[{op, path, sha256}], hash, prev, profile, run, seq}`.
- `hash`, `prev` and `files[].sha256` are BARE 64 lowercase hex, as in the ADR-0004 example. hash.ts returns `sha256:<hex>`: strip the prefix in ledger.ts and leave hash.ts unchanged.
- `hash` is the sha256 of canonicalJson(entry without hash). `files[]` are sorted by path with byCodeUnit. A delete has `sha256: null`. `at` is CommandArgs.now unchanged, `run` is null in CAP-007, and `profile` is the effective profile.
- Each line is canonicalJson(entry) plus LF, appended (O_APPEND) and then fsynced.
- Reading the last entry: a last line that does not parse is a throw, so `INTERNAL_ERROR` exit 1, with nothing written. Full chain checks are CAP-008 and CAP-009.
- G/W/T:
  - Genesis has seq 1 and prev of 64 zeros.
  - Recomputing the hash from the stored line gives the stored hash.
  - A second entry has prev equal to the first entry's hash and seq 2.
  - Files given in the order b, a are stored as a, b.
  - A fixed all-ASCII entry gives one pinned exact line. This is the only pinned bytes in the ticket, and CAP-055 does not change it.

T7. Git. File: src/core/book/git.ts. Test: test/core/book/git.test.ts.
- Run `execFileSync("git", args, { cwd: root })`. Do not use promisify: `node:util` is banned in src/core (ADR-0002 rule 2, gf-arch16). Every call passes `--literal-pathspecs` (a file named `a*` or `:(glob)x` must not match others) and the explicit `--git-dir=<root>/.git --work-tree=<root>`, so an inherited GIT_DIR or GIT_WORK_TREE cannot redirect the commit to another repository.
- Identity: when `git config user.name` or `user.email` is unset, the commit adds `-c user.name=capdesk -c user.email=capdesk@localhost.invalid`. Never pass `--no-verify`, and never override signing (ADR-0004).
- Scope: the entries not yet committed are those with seq above the line count of `git show HEAD:.capdesk/ledger.jsonl`. With no HEAD, or no ledger in HEAD, every entry is uncommitted. Run `git add -A -- <ledger> <paths>`, then `git commit -m "capdesk: <command>" -m "Capdesk-Ledger-Seq: <seq>" -- <ledger> <paths>`. A pathspec commit leaves the owner's other staged changes out.
- Any git failure is `GIT_FAILED`, exit 1, with a fixed message and hint ("files and ledger are consistent; the next successful write commits them"). Git stderr and hook output are untrusted text and are not echoed.
- init runs `git init -q` when `.git` is absent.
- The engineer measures: a pathspec commit of a deleted path; the `-m` trailer form, which needs no `--trailer` flag (old gits lack it).
- G/W/T:
  - Given isolated config with no identity, then the commit author is `capdesk <capdesk@localhost.invalid>`.
  - Given a repo-local identity, then the commit uses it.
  - Given an out-of-band untracked `ab` next to a ledgered `a*`, then the commit holds only `a*` and the ledger.
  - Given GIT_DIR in the environment pointing at another repository (vi.stubEnv), then the commit lands in the book, and the other repository gains no commit.

T8. Guarded writer. File: src/core/book/writer.ts. Test: test/core/book/writer.test.ts.
- `applyChanges(book, ctx, build)`. `ctx` holds `{command, profile, run: null, now, pid, host}`. `build(config)` returns a change set or problems. The change set is a `Map<string, Uint8Array | null>` (ADR-0002 rule 3: never `obj[path] = …`).
- The steps, in this order:
  1. profile check (`readonly` denies every write: `PROFILE_DENIED`);
  2. lock;
  3. a one-line comment marking where CAP-009 inserts step 2a (no hook, no abstraction);
  4. `loadConfig`;
  5. `build`;
  6. the change-set check: T4 on every path, then immutability. An existing content-addressed file (ADR-0006: `policy/<NNNN>-<id16>.yaml`, `positions/<NNNN>-<id16>.yaml`, `imports/<id16>.<ext>` but not `imports/mappings/`, `runs/*/proposals/*`) with different bytes is `FILE_IMMUTABLE`, naming the file. Identical bytes pass. Every fault of this check is listed together;
  7. for each file: temp file in the same dir, fsync, rename (parent dirs created as needed);
  8. append the ledger entry and fsync;
  9. commit only when `git.autocommit` is true;
  10. release the lock (finally).
- Nothing is written before step 7. A throw in step 7 removes our temp files as a best effort and leaves the rest to doctor, per ADR-0004.
- G/W/T:
  - criterion 3: a test command writing 2 files gives +1 entry listing both with their sha256, +1 commit whose subject is `capdesk: <command>` and whose trailer is `Capdesk-Ledger-Seq: <seq>`;
  - criterion 4: a change set where 1 of 2 files breaks immutability (or T4) gives exit 2, the error names that file, and the snapshot is identical;
  - criterion 6;
  - criterion 7: a pre-commit hook exiting 1 gives exit 1 `GIT_FAILED`, files on disk, and the ledger entry present. Remove the hook, and the next write's commit holds the earlier entry's paths too;
  - criterion 8;
  - criterion 14 (unknown config key plus readonly gives `PROFILE_DENIED`; plus a held lock gives `BOOK_LOCKED`);
  - `git.autocommit: false` (fixture ledgered via the writer) gives +1 entry and 0 new commits;
  - a delete op gives `sha256: null`, and the file is gone and committed.

T9. Book gate and CLI wiring. Files: src/core/book/open.ts, src/cli/commands.ts, src/cli/main.ts, src/cli/index.ts. Mechanical literal updates: test/cli/main.test.ts, test/cli/contract-qe.test.ts, test/cli/contract-qe-r2.test.ts, test/fixtures/cli/probe-bin.mjs. Change no assertion in them. New test: test/cli/book.test.ts.
- `openBook(dir)`: `NOT_A_BOOK` naming the directory when the dir is missing or `.capdesk/ledger.jsonl` is not a regular file. No upward search.
- `CommandSpec` gains two REQUIRED fields, `opensBook` and `mutates`. version and help set both to false; init sets false and true. Before the handler, main.ts runs, in this order:
  - `opensBook`: `openBook`, which gives `NOT_A_BOOK`;
  - `mutates`: the writer's own profile check, which gives `PROFILE_DENIED`. It is the same function step 1 uses, so library and CLI agree;
  - `opensBook` and not `mutates` (a read): `loadConfig` (a refusal, no data). A comment marks CAP-009's scan slot before it.
  The order is then structural: no later command can skip it or read its input file first.
- `Io` and `CommandArgs` gain `host` and `pid`. index.ts reads `os.hostname()` and `process.pid` once (ADR-0002 rule 1).
- Optional `refusalText(result)`: main.ts writes its output to stderr after the problem lines, in text mode only, when `ok` is false. It goes through the document pass. init uses it for the entry names, and CAP-017 can reuse it for its refused-import list.
- G/W/T:
  - criterion 12: run every `opensBook` command in the registry at a non-book dir and at a missing path. The argv is generated from each spec: `--<flag> x` for each required flag and `x` for each required positional. Each gives `NOT_A_BOOK` naming the dir. The same with `--profile readonly` on every `mutates` command gives `NOT_A_BOOK`. `--version` and `--help` there exit 0.
  - criterion 5: every `mutates` command in the registry, on a real book with `--profile readonly`, gives `PROFILE_DENIED` with the snapshot unchanged. Today that is init plus the test write command; later commands join automatically.
  - criterion 10 and criterion 13: on a read test command, via run() with `--json`.
  - Usage errors still come before `NOT_A_BOOK` (one probe with a missing required flag).

T10. init. File: src/core/book/init.ts (registered in DEFAULT_COMMANDS from src/cli/commands.ts). Test: test/core/book/init.test.ts.
- Command: `capdesk init [--dispatch auto|role-load]`, default `auto`; `opensBook: false`, `mutates: true`, `takesAsOf: false`.
- Order (Tech Lead default, see Open questions): usage, `PROFILE_DENIED`, `DISPATCH_SETTING_INVALID` (`field: dispatch`), `BOOK_EXISTS` (`.capdesk/` present), `INIT_TARGET_NOT_EMPTY`. That one fires on any entry other than `.git`, and the history inside `.git` is not inspected. Its message gives the count and names the directory (argv, the caller's own). `data.entries[]` holds the names sorted with byCodeUnit; no name goes in message or hint (ADR-0007 gf-arch15).
- Then: create `.capdesk/` with a non-recursive mkdir (EEXIST from a racing init is `BOOK_EXISTS`); take the lock; `git init` when needed; write through the writer machinery with no prior entry (genesis, prev of 64 zeros); commit; release.
- Ledgered files at genesis: `.capdesk/config.yaml`, `.capdesk/state.yaml` (`policy: null`, `positions: null`), `.gitignore` (`.capdesk/scratch/` and `.capdesk/lock`), `.gitattributes` (`* -text`), `instruments.yaml` (`[]`) and `unknowns.yaml` (`[]`).
- Empty directories created (git does not track them): `policy/`, `positions/`, `imports/mappings/`, `prices/`, `reports/`, `runs/`, `.capdesk/scratch/`.
- Not written by init:
  - `strategy.md`, `strategy-digest.md`, `profile.md` (artifact submit, CAP-03x);
  - `policy.yaml` (it must equal a `policy/` version; `policy set`, CAP-010);
  - `.capdesk/install.json` and `.capdesk/kit/` (adapter generate, ADR-0005).
- data: `{book: <abs dir>, dispatch}`. Text: one line naming the dir.
- G/W/T:
  - criterion 1: assert each path, config bytes === `stringifyBook(expected)`, the parsed config deep-equal to the 4 keys, 1 ledger line, 1 commit, exit 0;
  - criterion 2: json and text. The text check is the stderr lines `a.csv` then `notes.txt` after the problem line;
  - criterion 9;
  - criterion 11;
  - a dir holding only an empty git repository (no commit) gives exit 0 and exactly 1 commit;
  - two inits in two dirs with the same Io.now give byte-identical trees outside `.git` (NFR-01);
  - `--profile readonly` gives `PROFILE_DENIED` and the dir is unchanged.

T11. Test isolation. File: vitest.config.ts.
- Set `test.env`: `GIT_CONFIG_GLOBAL=/dev/null` and `GIT_CONFIG_NOSYSTEM=1`. A developer's commit signing, hooksPath or templateDir must not change results. CI runners have no identity, so CI covers the fallback path.
- Tests that need an identity set it per temp repo.
- Hooks for criterion 7 are written into the temp repo's `.git/hooks` with mode 0755.

## Scores (complexity rubric)
- F1 files touched = 2. About 29 files, if the engineer keeps the suggested split:
  - 14 src and doc files: src/core/codes.ts, src/core/model/yaml.ts, src/core/book/{config,paths,lock,ledger,git,writer,open,init}.ts, src/cli/{commands,main,index}.ts, docs/commands.md;
  - about 15 test and config files: test/core/codes.test.ts, test/core/model/yaml.test.ts, 7 test/core/book/*.test.ts, test/cli/book.test.ts, test/helpers/book.ts, 3 test/cli literal updates, test/fixtures/cli/probe-bin.mjs, vitest.config.ts.
- F2 spec completeness = 1. Files, changes and G/W/T are named, and the design is ADR text (ADR-0004, ADR-0006, ADR-0020, ADR-0026). Open items are Tech Lead defaults, not design: the init path list, the state.yaml shape, 4 code names, the init check order, a missing init target, `refusalText`, and `approval_mode` until CAP-012. Each is cheap to change before the first real book. Precedent: the CAP-016 plan named eight codes, and gf-arch13 ratified them later.
- F3 risk surface = 2. Tags:
  - data writes (the only writer of the book);
  - concurrency (O_EXCL lock, stale-lock break);
  - security (path traversal, symlinks, `.git` writes, git pathspec magic and inherited GIT_DIR, untrusted file names, NFR-14);
  - integrity (hash chain, NFR-03 and NFR-10);
  - config (schema 1);
  - public interface (CommandSpec, Io, codes).
- F4 novelty = 2. No precedent for disk writes, locking or a git child process in src/core. That is a new integration (git). Precedents exist only for the contract parts: src/cli/main.ts, src/core/codes.ts, src/core/model/canonical.ts and test/cli/main.test.ts.
- F5 test burden = 2. Cross-layer: core units, in-process CLI via run(), registry-driven iteration, temp git repositories with hooks, symlink and lock fixtures, environment stubs.
- F6 blast radius = 2. This is a shared contract across modules: every later write ticket (CAP-008 on) uses the writer, the ledger format and the gate fields. `CommandSpec`, `Io` and `CommandArgs` change for 6 `run()` call sites and 4 files of literals.
- Sum = 11. Rule 6 (8-12) gives senior; F3 = 2 also excludes junior.
- Not SPLIT_REQUIRED. The writer, the ledger, the lock and init are one invariant (the core is the only writer). A split would leave either a writer with no book to test on or an init with no writer. About 14 production files is one reviewable PR at size L.

## CAP-055 and ADR-0002 rule 4 (gf-arch18, gf-arch15)
- CAP-007 writes `.capdesk/config.yaml`, `.capdesk/state.yaml`, `instruments.yaml` and `unknowns.yaml` only through `stringifyBook`, and JSON only through `canonicalJson`.
- It changes neither function's options and does not create src/core/model/escape.ts. Both belong to CAP-055.
- Golden rule for this ticket: no hard-coded YAML bytes and no hard-coded hash anywhere. Instead:
  - YAML files are asserted as `bytes === stringifyBook(expected)` and as parsed values;
  - hashes are recomputed from the bytes on disk;
  - the one pinned ledger line (T6) is all ASCII, with no member of the escape set.
  So when CAP-055 makes stringifyBook write double quotes, CAP-007's tests stay green unedited. The regeneration duty in the ticket's test notes, for whichever ticket merges second, is then empty for CAP-007. The engineer confirms that in the PR.
- No hostile-text YAML criterion is needed here. Config and state hold only code literals (`auto`, `role-load`, `chat`, booleans, null), and gf-arch18's list does not name CAP-007.
- Text mode: until CAP-055 lands, the entry names in init's refusal pass only through CAP-006's `clean()`. So a file name holding LF can still split a line in text mode. JSON stays exact. This is accepted by the ticket ("once CAP-055 has landed"), and is a Security/NFR residual.
  - If CAP-055 merges first, CAP-007 applies its value escape to each entry line.
  - If CAP-007 merges first, CAP-055's existing scope covers it ("any text a renderer copies from a directory listing"). Its engineer routes init's `refusalText` lines through the value escape.
- Rebase notes: both tickets edit src/core/model/yaml.ts (parseBook vs options), test/core/model/yaml.test.ts and src/cli/main.ts (gate and refusalText vs replacing `clean()`). Whichever lands second keeps both.

## Floor (never cut)
- Every refusal (exit 2) leaves every book file hash, the ledger and git HEAD unchanged (NFR-10). Each test proves it with snapshot().
- Nothing is written before the whole change set passes the check. Exactly 1 ledger entry per successful write (NFR-03).
- `readonly` denies every mutating command, checked from the registry (NFR-04).
- No write outside the book root, and no write into `.git` (NFR-14). YAML custom tags and merge keys are refused on read.
- The lock is always released on every path that took it.
- A git failure never loses a ledger entry. The next commit carries it.
- Untrusted text never lands in message or hint: entry names go in `data.entries`, and git and hook output is not echoed. The lock's host string is not echoed.
- Determinism: no clock, env, argv or cwd read in src/core. `now`, `host` and `pid` are injected.
- The CAP-056 and CAP-052 rules are followed now:
  - only `.ts` files under src/core;
  - src/core imports only relative src/core modules, `node:` built-ins (`node:util` excluded; `node:os` stays banned), `yaml` and `zod`;
  - no import of src/cli or src/index.ts;
  - no inline eslint directive in src/core;
  - no dynamic import, `require`, `process.env`, `process.hrtime` or `performance`.
  Engineer self-check before the PR: `git ls-files src | grep -v '\.ts$'` is empty, and a grep of the src/core import specifiers matches the list above.
- No new dependency; package.json is unchanged.
- Every acceptance criterion has an automated test; none is skipped.

## Dropped (nobody asked)
- Directory fsync after renames (ADR-0004 names the file fsync only). Crash consistency is doctor plus a git revert.
- Full chain verification on write (CAP-008, CAP-009). The writer reads only the last line.
- Commit-hook bypass, signing overrides and author-date pinning.
- Echoing git stderr or hook output.
- Showing the lock holder's pid or host in the result.
- Library exports from src/index.ts.
- `.gitkeep` files for empty directories.
- A plugin or hook mechanism for step 2a (CAP-009 inserts its call; a comment marks the place).
- The `monitor` profile and the §10.4 path table (M2).
- `doctor` (CAP-008), `ledger adopt` (CAP-009), approval records (CAP-012).
- `APPROVAL_MODE_UNSUPPORTED` (CAP-012).
- Escaping file names locally (CAP-055 owns the escapes; no second copy of the set).

## Open questions (Tech Lead defaults; non-blocking; for the Architect to ratify, the BA/PM for scope)
The engineer builds the defaults and lists them in the PR.
- Q1. Which ADR-0006 paths init creates (T10 list). Criterion 1 says "every ADR-0006 M0 path". The default excludes content files with no valid empty form and the ADR-0005 install files.
- Q2. The `.capdesk/state.yaml` shape at init: `policy: null`, `positions: null`. CAP-010 and CAP-015 own the heads.
- Q3. The codes `PATH_REFUSED`, `FILE_IMMUTABLE`, `GIT_FAILED` (exit 1) and `LOCK_BROKEN` (warning). No ADR names them, and ADR-0004 needs refusals for them.
- Q4. init's check order: `PROFILE_DENIED`, then `DISPATCH_SETTING_INVALID`, `BOOK_EXISTS`, `INIT_TARGET_NOT_EMPTY`.
- Q5. init at a path that does not exist: default, create it (`mkdir -p`). At a path that is not a directory: default, exit 2 `INIT_TARGET_NOT_EMPTY` with an empty `data.entries` and a fixed message.
- Q6. `CommandSpec.refusalText` (refusal data on stderr in text mode) as a CAP-006 contract addition. CAP-017 needs the same thing.
- Q7. `approval_mode` other than `chat` gives `CONFIG_INVALID` until CAP-012.
Recommendation: the Orchestrator queues one Architect pass for Q1 to Q6 in parallel with development. A changed answer costs a rename or a list edit before any real book exists.

## Security/NFR
Triggered: yes. The review should cover:
- the canonicalisation and collision class, now that the hash chain exists (CAP-005 re-plan 20261127T230047Z-tech-lead-decision-73d5457d, condition (c));
- the rule 3 data-keyed object rule (change sets are Maps);
- the rule 4 deny-list residual, and whether the gf-arch16 items are in CAP-055 scope (they are);
- the git pathspec and GIT_DIR handling;
- the symlink TOCTOU residual between the check and the rename;
- the text-mode LF residual until CAP-055;
- the CAP-056 boundary self-check;
- the stale-lock break.

## Gate
Workflow 05:
- lint, typecheck, `npm test` (lines >= 80), build, `node scripts/check-licences.mjs`, prettier on changed files;
- skip-integrity with N measured (`.grugops/test-skips.md`).
Record these in the PR:
- `node dist/cli/index.js init --book <tmp> --json`;
- `git -C <tmp> log --format=%B`;
- `cat <tmp>/.capdesk/ledger.jsonl`.
This host has no gate stamp: record results as observation notes. macOS and Node 24.11.0 run in the CAP-004 CI matrix; the realpath and case rules in T4 matter there.
