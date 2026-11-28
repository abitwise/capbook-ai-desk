# ADR-0004: Ledger entry format, guarded writer and git auto-commit (O-13, part 2)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch).

Amended by ADR-0011 (pending out-of-band edits block writes, `ledger adopt` rules, crash recovery is revert and re-run) and ADR-0012 (optional `approval` field on ledger entries).

Corrected 2026-11-27 (subtask gf-arch3, owner decision 8): the example entry below listed `unknowns.yaml` for `positions import`. A refused import writes nothing, and a successful import does not write `unknowns.yaml`, so the example now shows what a successful import writes (ADR-0006, ADR-0014). Paths in every stored record are POSIX (ADR-0016).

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
2. Take the book lock: create `.capdesk/lock` with `O_EXCL` holding pid and host; a lock whose pid is not alive on the same host is broken with a warning. Held → exit 1, `BOOK_LOCKED`.
3. Validate the whole change set before writing anything (schemas, immutability: refuse to rewrite an existing content-addressed file with different bytes).
4. Write each file to a temp file in the same directory, fsync, rename. Then append the ledger entry and fsync.
5. If `git.autocommit` is on (default): `git add` and `git commit` limited to the ledger file and the paths of every ledger entry not yet committed, with message `capdesk: <command>` and trailer `Capdesk-Ledger-Seq: <seq>`. The user's git identity is used; with none configured, the commit passes `-c user.name=capdesk -c user.email=capdesk@localhost.invalid`.
6. Release the lock.

A crash between step 4's renames and the ledger append leaves files the ledger does not know; `doctor` reports them as out-of-band and the owner reverts with git or adopts. A failed commit (step 5) leaves files and ledger consistent and is retried by the next successful commit, because commit scope is "every ledger entry not yet committed".

**doctor.** Replays the ledger, checks the chain (`prev`/`hash`/`seq`), derives the expected hash of every ledgered path, and compares it with the disk. Reports, each with a stable code: `CHAIN_BROKEN`, `FILE_MODIFIED`, `FILE_MISSING`, `FILE_UNTRACKED` (present, not in the ledger, not ignored), `OWNER_EDIT` (`strategy.md` changed: expected, adopt to record it), `UNCOMMITTED` (ledgered but not in git HEAD), `INSTALL_DRIFT` (adapter or kit file differs from `.capdesk/install.json`, ADR-0005). Ignored paths: `.git/`, `.capdesk/lock`, `.capdesk/scratch/`, and the paths listed in `.capdesk/install.json`. Exit 0 when clean, 2 when anything is reported.

## Alternatives

- One ledger entry per file: more lines, and loses the grouping of one command's writes, which is what git commits and `doctor` reports need.
- Ledger as YAML or markdown: harder to append safely and to hash canonically.
- Relying on git alone (no ledger): git cannot tell a core write from an agent's direct edit; the ledger's chain can, and works with auto-commit off.
- Signing entries: any key in the book is readable by an agent; the chain plus git history is the honest level of protection, as §10.4 states ("not a sandbox").
- Overriding user git hooks and signing (`--no-verify`, `commit.gpgsign=false`): would silence the owner's own settings. Not done; see Consequences.

## Consequences

- `doctor` can prove what the core wrote and expose what it did not. It cannot stop a direct edit (§10.4, three-layer defence).
- An entry's `at` makes the ledger non-reproducible byte for byte; it is audit data, not computed output, so NFR-01 does not apply to it.
- Open (`UNKNOWN - verify`, for the M2 scheduler work): a user's commit hook or commit-signing prompt can block an unattended auto-commit. The scheduler wrapper must detect this; the fix is decided in M2.

## Rollback

The ledger is append-only JSONL with a format carried by its fields; a new format starts with an entry `{"command":"ledger migrate", …}` whose `prev` is the old chain's last hash, so history stays verifiable. Supersede this ADR.
