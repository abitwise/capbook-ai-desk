# ADR-0004: Ledger entry format, guarded writer and git auto-commit (O-13, part 2)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch).

Amended by ADR-0011 (pending out-of-band edits block writes, `ledger adopt` rules, crash recovery is revert and re-run) and ADR-0012 (optional `approval` field on ledger entries).

Corrected 2026-11-27 (subtask gf-arch3, owner decision 8): the example entry below listed `unknowns.yaml` for `positions import`. A refused import writes nothing, and a successful import does not write `unknowns.yaml`, so the example now shows what a successful import writes (ADR-0006, ADR-0014). Paths in every stored record are POSIX (ADR-0016).

Amended 2026-11-28 (Architect/Design, subtask gf-arch21). This answers the CAP-007 open points routed to the Architect:
- Q3 of the Tech Lead plan (context `cap-007`, note 20261128T213939Z-tech-lead-decision-0ac65d46);
- from the Tech Lead re-plan (note 20261128T222004Z-tech-lead-decision-82060276): Q8 (QE gap 4b), Q9 (QE gap 10) and where the F3 break guard lives.

The QE verdict is note 20261128T221424Z-qe-e2e-observation-1490b1b5. A new section, "(gf-arch21) Writer codes, recordable paths, deletes and the lock break", holds the rules. Steps 2 and 5 each gain one sentence. The edits are marked "(gf-arch21)". The four codes the Tech Lead proposed are ratified, and no other code is added.

## Context

§9: the core is the only writer of the book (except `strategy.md`, which the owner may edit by hand); it commits each state change to the book's git repository, on by default, and records it in a hash-chained ledger; `doctor` compares files with the ledger and reports anything changed outside the core; the owner adopts or reverts it (`ledger adopt`). §10.4: every write is checked against the run's capability profile. NFR-10: a validation failure leaves the book unchanged.

## Decision

**Ledger file.** `.capdesk/ledger.jsonl` (the design's `.capdesk/ledger`; the extension is added for tooling). UTF-8, one JSON object per line in the canonical form of ADR-0002, append-only. One entry per state change (one core command that wrote anything), not one per file:

```json
{"at":"2026-11-27T21:30:00Z","command":"positions import","files":[{"op":"write","path":".capdesk/state.yaml","sha256":"<64hex>"},{"op":"write","path":"imports/9f8e7d6c5b4a3f2e.csv","sha256":"<64hex>"},{"op":"write","path":"imports/mappings/generic.yaml","sha256":"<64hex>"},{"op":"write","path":"positions/0002-1a2b3c4d5e6f7a8b.yaml","sha256":"<64hex>"}],"hash":"<64hex>","prev":"<64hex>","profile":"interactive","run":"0003-update","seq":2}
```

- `seq`: 1-based, contiguous. `prev`: the previous entry's `hash`; the first entry (written by `init`) has `prev` = 64 zeros.
- `files[]`: sorted by `path`; `op` is `write` or `delete`; `sha256` is of the file bytes after the write (`null` for `delete`). Paths are book-relative, POSIX, no `..`.
- `command`: the CLI command name without arguments. `run`: run id or `null`. `profile`: the effective profile. `at`: the injected `now` from the CLI (audit only; ADR-0002).
- `hash`: SHA-256 of the canonical JSON of the entry without `hash`.
- `ledger adopt <path>…` writes an entry with `command: "ledger adopt"` recording the current hash of out-of-band-changed files the owner accepts.

**Guarded writer.** `src/core/book` exposes one function that takes a change set (`path → bytes | delete`) and applies it:
1. Check the profile allows every path (M0 implements `interactive` and `readonly`; `monitor` arrives in M2 with the full table of §10.4). Denied → exit 2, `PROFILE_DENIED`, nothing written.
2. Take the book lock: create `.capdesk/lock` with `O_EXCL` holding pid and host; a lock whose pid is not alive on the same host is broken with a warning. Held → exit 1, `BOOK_LOCKED`. (gf-arch21) A stale lock is broken only while the breaker holds the break guard `.capdesk/lock.break` (section below).
3. Validate the whole change set before writing anything (schemas, immutability: refuse to rewrite an existing content-addressed file with different bytes).
4. Write each file to a temp file in the same directory, fsync, rename. Then append the ledger entry and fsync.
5. If `git.autocommit` is on (default): `git add` and `git commit` limited to the ledger file and the paths of every ledger entry not yet committed, with message `capdesk: <command>` and trailer `Capdesk-Ledger-Seq: <seq>`. The user's git identity is used; with none configured, the commit passes `-c user.name=capdesk -c user.email=capdesk@localhost.invalid`. (gf-arch21) `git add` passes `-f`, so an ignore rule never keeps a ledgered path out of the commit.
6. Release the lock.

A crash between step 4's renames and the ledger append leaves files the ledger does not know; `doctor` reports them as out-of-band and the owner reverts with git or adopts. A failed commit (step 5) leaves files and ledger consistent and is retried by the next successful commit, because commit scope is "every ledger entry not yet committed".

**doctor.** Replays the ledger, checks the chain (`prev`/`hash`/`seq`), derives the expected hash of every ledgered path, and compares it with the disk. Reports, each with a stable code: `CHAIN_BROKEN`, `FILE_MODIFIED`, `FILE_MISSING`, `FILE_UNTRACKED` (present, not in the ledger, not ignored), `OWNER_EDIT` (`strategy.md` changed: expected, adopt to record it), `UNCOMMITTED` (ledgered but not in git HEAD), `INSTALL_DRIFT` (adapter or kit file differs from `.capdesk/install.json`, ADR-0005). Ignored paths: `.git/`, `.capdesk/lock`, `.capdesk/scratch/`, and the paths listed in `.capdesk/install.json`. Exit 0 when clean, 2 when anything is reported.

**(gf-arch21) Writer codes, recordable paths, deletes and the lock break (CAP-007).**

1. **Codes (plan Q3), ratified as the Tech Lead named them.**

   | Code | Kind | Exit | When |
   |---|---|---|---|
   | `PATH_REFUSED` | error | 2 | Step 3: a change-set path breaks a path rule (NFR-14 and items 2 and 3 below). `file` names the path. The message is fixed text giving the reason. |
   | `FILE_IMMUTABLE` | error | 2 | Step 3: an existing content-addressed file (ADR-0006) would get different bytes. `file` names it. Identical bytes pass. |
   | `GIT_FAILED` | error | 1 | Step 5: any git failure. The message and hint are fixed text. Git stderr and hook output are not echoed. Files and ledger stay as written. |
   | `LOCK_BROKEN` | warning | — | Step 2: a stale lock was broken. The message is fixed text. The host string in the lock is not echoed. |

   - These sit with `PROFILE_DENIED` (exit 2) and `BOOK_LOCKED` (exit 1), which this ADR already names.
   - The names follow the `<NOUN>_<STATE>` pattern. Exit 1 for git follows ADR-0007 Exit codes ("1 unexpected failure: I/O, git, book locked").
   - No existing code fits:
     - `ADAPTER_TARGET_REFUSED` is only for the adapter target (ADR-0005).
     - `PRICE_CONFLICT` is only for a price entry.
     - doctor's `FILE_*` codes are findings, not refusals.

2. **Every path the writer accepts is one git can record (re-plan Q8, QE gap 4).** Step 3 refuses with `PATH_REFUSED` every path that git would refuse to add, and step 5 never lets an ignore rule drop a ledgered path. So the `GIT_FAILED` hint ("the next successful write commits them") holds whenever git itself works. Hooks, identity and repository health are outside this rule.
   - **a. `.git` in any segment,** case-insensitive. This is git's own rule (re-plan F2, gap 4a).
   - **b. No symbolic link on the path.**
     - The rule: a path is refused when any existing component of it below the book root is a symbolic link, the final component included. This holds whether the link points into the book or out of it.
     - Why: git refuses such a path ("beyond a symbolic link", measured below). With auto-commit on, the path would stay in commit scope, so it would jam every later commit.
     - This replaces the Tech Lead's default "a symlink to a directory inside the book is allowed" (plan T4, re-plan F2).
     - It also closes QE gap 2 by construction (`g -> .git`, `c -> .capdesk`). The resolved-path check of F2 may stay as defence in depth.
     - Where the rule starts: realpath(root). The book root's own path (the `--book` argument and its ancestors) may hold symlinks.
   - **c. `.capdesk/scratch/` and everything under it is reserved for the writer.** The comparison is case-insensitive, as for `.capdesk/ledger.jsonl` and `.capdesk/lock`. ADR-0006 says scratch is "git-ignored, not ledgered". Agents draft there directly, and no core command writes there.
   - **d. Ignored paths are committed.**
     - Step 5 runs `git add -A -f -- <stage set>`. The `-f` touches only the listed paths.
     - So a ledgered path is committed even when an ignore rule covers it. That holds for the book `.gitignore`, a nested `.gitignore`, `.git/info/exclude` and `core.excludesFile`.
     - Why: the ledger decides what the book tracks, not the ignore files. Step 5 already scopes the commit to every ledgered path not yet committed. doctor reports a ledgered path missing from HEAD as `UNCOMMITTED`.
   - **e. git's NTFS and HFS spellings of `.git` belong to the same class.** Examples: `.git.`, `git~1`, and `.git` with Unicode-ignorable code points on HFS+. Which of them the path rule refuses is for Security/NFR to rule at the CAP-007 review (QE gap 11). `UNKNOWN - verify`.
   - **Measured** 2026-11-28 (gf-arch21) with git 2.53.0 on Linux, in a scratch repository outside the product repository:
     - With `in` a symlink to a directory inside the repository, `git --literal-pathspecs add -A -- in/x` exits 128 ("pathspec 'in/x' is beyond a symbolic link").
     - For a path that `.git/info/exclude` ignores, `add -A` exits 1. `add -A -f` exits 0, and a pathspec `commit -- <path>` then records the path.

3. **Deleting a path that does not exist (re-plan Q9, QE gap 10) is refused.**
   - Step 3 refuses it with `PATH_REFUSED`, with `file` naming the path and a fixed reason. Nothing is written, and no entry is made.
   - "Does not exist" means `lstat` finds nothing at the path.
   - It sits with the re-plan F4 checks (a directory target, an ancestor that is a file).
   - Why:
     - No M0 command deletes a file. ADR-0009 says "M0 has no delete", and ADR-0011 refuses to adopt a deletion. So such a delete is a core bug, and refusing it makes the bug loud and deterministic.
     - A recorded no-op entry would claim a state change that did not happen.
     - Dropping the delete silently would change the caller's change set without telling it.

4. **Where the break guard lives (re-plan F3): `.capdesk/lock.break`, not under `.capdesk/scratch/`.** This changes the Tech Lead's default. Why:
   - `.capdesk/scratch/` is the agent drafting area. Agents write and clear it directly, not through the core. If a held guard is deleted mid-break, the window F3 closes opens again: two breakers can each unlink and create the lock.
   - `.capdesk/` always exists in a book, because the ledger lives there. `.capdesk/scratch/` is an empty directory that git does not track, so a clone lacks it, and the lock code would have to create it.
   - doctor ignores `.capdesk/scratch/`. A guard left by a crash blocks every write with `BOOK_LOCKED`. At `.capdesk/lock.break`, doctor reports it as `FILE_UNTRACKED`, so the owner can find it.

   What follows from the new place:
   - No ignore line is added, and the `.gitignore` that `init` writes is unchanged (ADR-0006). The guard lives for one break, and every `git add` and `git commit` is limited to ledgered paths, so it never enters a commit.
   - The path joins the writer-reserved set, compared case-insensitively.
   - A `BOOK_LOCKED` given because the guard exists carries a fixed hint. The hint names `.capdesk/lock.break` and says to remove it when no capdesk process is running.
   - The guard is never broken automatically, so a leftover guard fails safe.
   - The rest of F3 stands as the Tech Lead wrote it: the invariant and the suggested mechanism.

## Alternatives

- One ledger entry per file: more lines, and loses the grouping of one command's writes, which is what git commits and `doctor` reports need.
- Ledger as YAML or markdown: harder to append safely and to hash canonically.
- Relying on git alone (no ledger): git cannot tell a core write from an agent's direct edit; the ledger's chain can, and works with auto-commit off.
- Signing entries: any key in the book is readable by an agent; the chain plus git history is the honest level of protection, as §10.4 states ("not a sandbox").
- Overriding user git hooks and signing (`--no-verify`, `commit.gpgsign=false`): would silence the owner's own settings. Not done; see Consequences.
- (gf-arch21) **Refuse an ignored path in step 3 (`git check-ignore`).** Rejected. A pattern in the owner's global excludes file, such as `*.csv`, would refuse every import because of a setting outside the book. Validation would also depend on git config.
- (gf-arch21) **Leave ignored paths out of the commit.** Rejected. It jams auto-commit (QE gap 4), and doctor reports `UNCOMMITTED` forever.
- (gf-arch21) **`-f` overrides the owner's settings, as `--no-verify` would.** Not the same case. `-f` touches only paths the ledger already holds. A hook is the owner's check on a commit. An ignore rule on a ledgered path contradicts the book contract.
- (gf-arch21) **Allow in-book symlinks and commit the resolved path.** Rejected. The ledger path and the git path would differ, and doctor compares ledger paths.
- (gf-arch21) **Record, or silently drop, a delete of a missing path.** Rejected; see item 3 of the gf-arch21 section.
- (gf-arch21) **The break guard under `.capdesk/scratch/`** (the Tech Lead's default). Rejected; see item 4 of the gf-arch21 section.

## Consequences

- `doctor` can prove what the core wrote and expose what it did not. It cannot stop a direct edit (§10.4, three-layer defence).
- An entry's `at` makes the ledger non-reproducible byte for byte; it is audit data, not computed output, so NFR-01 does not apply to it.
- Open (`UNKNOWN - verify`, for the M2 scheduler work): a user's commit hook or commit-signing prompt can block an unattended auto-commit. The scheduler wrapper must detect this; the fix is decided in M2.
- (gf-arch21) CAP-007. BA/PM adds the criteria; this ADR edits no ticket.
  - The `GIT_FAILED` hint holds with no exception for gap 4b.
  - The engineer's case in `test/core/book/paths.test.ts`, "allows a path through a symlink to a dir inside the book", flips to `PATH_REFUSED`. This is a planned contract change, and the PR names it. It is not a weakened test.
  - The QE tests in `test/core/book/writer-qe.test.ts` and `writer-qe-gaps.test.ts` stay unchanged and still pass under these rules.
  - Security/NFR re-checks items 2 and 4 at its CAP-007 review.

## Rollback

The ledger is append-only JSONL with a format carried by its fields; a new format starts with an entry `{"command":"ledger migrate", …}` whose `prev` is the old chain's last hash, so history stays verifiable. Supersede this ADR.

(gf-arch21) The path rules and `-f` are code in `src/core/book`. Loosening any of them needs an amendment here and new CAP-007 tests. No ledger entry changes, because a refusal writes nothing. Moving the break guard means changing one constant. A guard left at the old path is then removed by hand once.
