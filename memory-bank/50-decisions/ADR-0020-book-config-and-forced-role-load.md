# ADR-0020: Book config schema 1 and the forced role-load setting

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch4). Amends ADR-0006 (manifest field `dispatch_forced`), ADR-0007 (`init --dispatch`, the `run start` dispatch rule, new codes) and ADR-0011 (the "its schema" check for `.capdesk/config.yaml` is the schema below). Answers the FEAT-008 behaviour row "where the force setting lives, and its invalid values" and the CAP-042 Architect gap (context `gf-tickets`, note 20261127T220455Z-ba-pm-observation-80ec42f7).

Amended 2026-11-27 (Architect/Design, subtask gf-arch10), answering System Analyst SA-Q44 (context `gf-analysis5`). Rule 1's config check has a fixed place in the refusal order: after the step 2a scan, at the head of step 3 for a write and after the scan for a read (ADR-0026 section "Where the config check sits"). Rule 3 is unchanged and now follows from that order. The edits are marked "(gf-arch10)".

Amended 2026-11-28 (Architect/Design, subtask gf-arch21). Ratifies Q7 of the CAP-007 Tech Lead plan (context `cap-007`, note 20261128T213939Z-tech-lead-decision-0ac65d46) as an interim rule. Until CAP-012 lands, an `approval_mode` other than `chat` is refused with `CONFIG_INVALID`. Rule 1 gains one bullet, marked "(gf-arch21)". No new code.

Amended 2026-11-29 (Architect/Design, subtask gf-arch32). Answers Q1 to Q3 of CAP-066 (context `gf-plan26`, note 20261129T113710Z-ba-pm-decision-c71852b6), from CAP-007 Security/NFR S2 (context `cap-007`, note 20261129T112757Z-security-nfr-decision-0d856c4a). Rule 1 gains one bullet, and Alternatives, Consequences and Rollback gain one entry each, all marked "(gf-arch32)". A cut unknown key, a cap of 200 plus one count problem, and a 65536-byte read bound. No new code. ADR-0007 (gf-arch32) has the shared part, and ADR-0006 (gf-arch32) applies the same rule to `state.yaml`.

Amended 2026-11-30 (Architect/Design, subtask gf-arch74), on the CAP-002 spike's Claude Code half (context `cap-002`, note 20261130T204034Z-qe-e2e-observation-3ad8e6d6). No rule changes. Consequences gain one entry marked "(gf-arch74)".

## Context

Design 6.5: the Desk Lead picks spawn or role-load mode by checking for the capability, never by reading the harness name, and announces the mode at the start of a run. "A setting can force role-load mode on any harness, so it can be tested everywhere." Design 12.5: both M0 harnesses spawn, so the forced setting is part of M0, and the acceptance run is repeated once on Claude Code in that mode (NFR-02, CAP-043).

Design 9 puts local settings in `.capdesk/config.yaml` (harness, data provider, notifier, approval mode). Three ADRs already put keys there with no single schema: `git.autocommit` (ADR-0004), `approval_mode` (ADR-0012), and ADR-0011 lets the owner adopt a hand edit of the file after checking "its schema", which no ADR wrote down. ADR-0005 makes the file's presence the mark of a book. ADR-0007 already has `run start --dispatch spawn|role-load`, and ADR-0006 records `dispatch_mode` in the manifest. The core cannot observe spawning; the recorded mode is the Desk Lead's declaration (System Analyst SA-Q21, accepted in gf-tickets).

## Decision

**1. Config schema 1.** `.capdesk/config.yaml` holds exactly these keys in M0, all of them stored explicitly:

```yaml
schema: 1
approval_mode: chat     # ADR-0012; M0 accepts only `chat`
dispatch: auto          # this ADR; `auto` | `role-load`
git:
  autocommit: true      # ADR-0004; boolean
```

- `init` writes every key, so a stored config never relies on a default (the same rule as ADR-0017's materialised policy defaults).
- Unknown keys are refused with `CONFIG_INVALID`, naming the field. A missing key is `CONFIG_INVALID` too. `approval_mode` keeps its own code, `APPROVAL_MODE_UNSUPPORTED` (ADR-0012).
- Every command that opens a book loads and validates the whole file. A failure exits 2 with `file: .capdesk/config.yaml` and the `field`; nothing is written. `doctor` is the exception: it reports the failure as a finding with the same code and still reports everything else, because it is the diagnosis tool.
- (gf-arch10) Where the check runs: after `NOT_A_BOOK`, the profile check, the lock and the step 2a scan, as the first check of step 3 for a write; after the scan for a read, which refuses too (the scan's findings stay in `warnings[]`); and for `ledger adopt`, after its `CHAIN_BROKEN` refusal, so adopting any path while the config is invalid is refused. A missing or unparseable file is `CONFIG_INVALID` with `file` and no `field`. ADR-0026 has the full order and the cases.
- Later milestones add keys additively (data provider and notifier in M2, `terminal` approval mode when it is built). `schema` increments only on an incompatible change.
- (gf-arch21) **Interim, until CAP-012 lands.**
  - CAP-007 refuses an `approval_mode` other than `chat` with `CONFIG_INVALID`, `field: approval_mode`, `file: .capdesk/config.yaml`.
  - CAP-012 (its plan, T3 and T4) registers `APPROVAL_MODE_UNSUPPORTED` and returns it for this case. Only the code changes. The refusal, its place in the order and NFR-10 stay the same.
  - CAP-012 starts after CAP-007 merges (CAP-012 plan). Whether any release is cut between the two merges is `UNKNOWN - verify` (none is planned in M0).
- (gf-arch32) **Output bounds of the config check** (CAP-066; CAP-007 Security/NFR S2). They sit in `src/core/book/config.ts`, where the check builds its result. So the library, `--json` and text mode carry the same values, and every caller gets them: bookGate, the writer, `ledger adopt` and doctor.
  - **Q1, the cut.** An unknown key keeps at most its first 64 code points, then `...` (ADR-0007 Output, gf-arch15 and gf-arch32). A cut problem has the message `unknown key (key cut to 64 code points)`. A key of 64 code points or fewer keeps `field` equal to the key and the message `unknown key`, as CAP-007 builds it. The cut happens when the problem is built, before the sort, and the sort stays by `field` with `byCodeUnit`. A stable sort keeps the file's order for equal values, so the output is deterministic (NFR-01).
  - **Q2, the cap.** After the sort, at most 200 problems are kept. The constant is the one in ADR-0007 (gf-arch17), so changing it needs an amendment there. The cap counts the check's whole list, not only unknown keys, because a valid schema has 4 keys and a few faults of other kinds. When the check found more than 200, one problem follows the 200:
    - `code: CONFIG_INVALID`, `file: .capdesk/config.yaml`, no `field`, `line` or `hint`;
    - `message: the config file has <T> faults; only the first 200 are listed`, where `<T>` is the decimal total, the length of the list without the cap.

    With 200 or fewer faults there is no count problem. So text mode prints at most 201 `capdesk:` lines, and `--json` holds at most 201 errors.
  - **Q3, the read bound.** `loadConfig` reads at most 65536 bytes (64 KiB) of `config.yaml`, and never holds more than 65537. It reads as `readInputFile` does in step 3 (ADR-0026, gf-arch15): read up to the bound plus 1, and the `stat` size decides nothing.
    - A file of 65537 bytes or more is one `CONFIG_INVALID`, `file: .capdesk/config.yaml`, no `field`, with `message: the config file is larger than 65536 bytes`. ADR-0026's config table treats it as it treats an unparseable file. No byte of the file is decoded or parsed.
    - The `lstat` refusal of a symlink and of a non-regular file stays first, unchanged.
    - The bound is one constant, shared with the `state.yaml` read (ADR-0006, gf-arch32). It is not `INPUT_FILE_MAX_BYTES`.
    - Why 64 KiB: `init` writes about 70 bytes, and later milestones add only a few keys. 64 KiB leaves about 900 times that, so a hand-edited file with comments fits. A 64 KiB file holds fewer than about 13200 distinct keys (a 3-character key, a colon and LF are 5 bytes), which bounds parse memory. That count is arithmetic, not a measurement. The cap above bounds the output.
  - When CAP-008 moves the config read onto the book read (CAP-066 check (c)), the move keeps these three values and the CAP-066 tests unedited.

**2. The `dispatch` setting.**
- `auto` (default): the Desk Lead's capability reading decides the mode.
- `role-load`: role-load mode is forced on any harness.
- Any other value, `spawn` included, is refused with exit 2 `DISPATCH_SETTING_INVALID`, `field: dispatch`, hint "allowed: auto, role-load". `spawn` cannot be forced: whether a harness can spawn is a property of the harness, and a setting cannot grant it.

**3. How the setting is set.**
- At creation: `capdesk init [--dispatch auto|role-load]`, default `auto`. An invalid value refuses `init` before anything is written.
- Later: the owner edits `.capdesk/config.yaml` and runs `capdesk ledger adopt .capdesk/config.yaml --approval-file <path>` (ADR-0011 adopt class "modified, its schema"; ADR-0012 approval). Adopt validates the edited file against schema 1, so an invalid value is refused there (`DISPATCH_SETTING_INVALID`, book unchanged, the edit stays pending).
- Until it is adopted, a hand edit is a blocking finding (`FILE_MODIFIED`). So `run start` after an unadopted edit refuses with exit 2 `OUT_OF_BAND_PENDING` naming `.capdesk/config.yaml`, whether the new value is valid or not (ADR-0011 step 2a runs before validation).
- (gf-arch10) An invalid edit can never be adopted, and while it is on disk every other adopt is refused too (rule 1). The owner first reverts it with git or corrects it to a valid value; a corrected edit is then adopted, alone or in the same adopt as other pending paths.
- No `config set` command in M0.

**4. `run start` resolves the mode (amends ADR-0007).** The Desk Lead passes `--dispatch` with the mode the harness's capability statement allows (ADR-0005 adapter). The core applies the setting:

| `dispatch` in config | `--dispatch` | Recorded `dispatch_mode` | Result |
|---|---|---|---|
| `auto` | `spawn` | `spawn` | ok |
| `auto` | `role-load` | `role-load` | ok |
| `auto` | omitted | — | exit 2 `DISPATCH_REQUIRED`; the manifest needs a mode and the core cannot detect one |
| `role-load` | `spawn` | `role-load` | ok, warning `DISPATCH_FORCED` |
| `role-load` | `role-load` | `role-load` | ok |
| `role-load` | omitted | `role-load` | ok |

- The result returns `data.dispatch_mode` and `data.dispatch_forced`.
- The manifest gains `dispatch_forced: true|false` (amends ADR-0006). It is true whenever the config said `role-load` at `run start`.
- The core never reads the harness name to decide the mode. `--harness` stays a record only.

**5. Kit rule.** The Desk Lead reads the adapter's capability statement, passes the mode it allows as `--dispatch`, then announces `data.dispatch_mode` from the `run start` result, never its own guess. It works in that mode for the whole run. A run's mode never changes after `run start`.

## Alternatives

- **An environment variable** (`CAPDESK_DISPATCH`). Rejected: it is invisible in the book, a harness may not pass it to its shell tool, and nothing records that it was set. A setting must be reviewable and must hold for both the `setup` and the `status` run of the acceptance check.
- **A flag on `adapter generate`** that writes a "cannot spawn" capability statement. Rejected: it would make the capability statement false, and install files are not book state. A later regeneration would silently undo it.
- **A `config set` command.** Rejected for M0: one more gated writer for a file with three owner-facing keys, when `init` and adopt already cover it. Revisit when M2 adds provider and notifier keys.
- **Refuse `--dispatch spawn` when the setting forces role-load.** Rejected: the Desk Lead would have to retry. Resolving in the core keeps one source of truth, and the Desk Lead announces what the core returns.
- **A per-run flag only** (`run start --force-role-load`). Rejected: design 6.5 asks for a setting, and the Desk Lead would have to remember it on every run.
- **Allow `spawn` as a forcing value.** Rejected: see decision 2.
- (gf-arch21) **Register `APPROVAL_MODE_UNSUPPORTED` in CAP-007.** Rejected. CAP-012's plan registers it together with the other approval codes. If both tickets added the same code, they would collide in the exact-list codes test. The interim is one branch of the config loader.
- (gf-arch32) **The count in `data.errors_total`,** as for the import (ADR-0007, gf-arch17). Rejected. bookGate and the writer return `errors[]` only, so the count would need new plumbing in both. Every config refusal would also change `data` from `{}`, which CAP-007 criterion 13 asserts. A count problem travels unchanged on every path the config check's errors already take, and doctor's list too.
- (gf-arch32) **A smaller cap for the config check (for example 20).** Not chosen. A second constant would buy little, because above 200 problems only a hostile or broken file remains, and 200 problems are at most about 34 KB (the gf-arch17 estimate per error).
- (gf-arch32) **The 1 MiB input-file cap for `config.yaml`.** Rejected. It allows 16 times the keys, and so the parse memory, for a file that legitimately holds 4 keys.

## Consequences

- CAP-042 acceptance criterion 2 can be written: `capdesk init --dispatch spawn` exits 2 `DISPATCH_SETTING_INVALID` and writes nothing. A hand edit to `dispatch: always` makes `run start` exit 2 `OUT_OF_BAND_PENDING`, and `ledger adopt .capdesk/config.yaml` then exits 2 `DISPATCH_SETTING_INVALID` with the book unchanged.
- CAP-043's third run creates its book with `capdesk init --dispatch role-load`. Both manifests record `dispatch_mode: role-load` and `dispatch_forced: true`, which is book-state evidence for NFR-02.
- CAP-007 (`init`) writes config schema 1. CAP-024 (`run start`) implements the table above.
- The recorded mode is still a declaration: the core cannot see whether the Desk Lead actually spawned (SA-Q21). `dispatch_forced` proves only that the setting was on.
- New codes, all exit 2 with the book unchanged (NFR-10): `CONFIG_INVALID`, `DISPATCH_SETTING_INVALID`, `DISPATCH_REQUIRED`. New warning: `DISPATCH_FORCED`.
- Tests needed: every row of the table; `init --dispatch` with each valid value and with `spawn`; `CONFIG_INVALID` for an unknown key and a missing key; adopt accepting a valid edit and refusing an invalid one; `run start` refused while an edit is pending; `doctor` reporting an invalid config as a finding; the manifest fields. (gf-arch10) Also: a read refused with the scan warning kept; `ledger adopt strategy.md` refused while the config is invalid; a missing or unparseable config file (ADR-0026 table).
- (gf-arch21) CAP-007's test for `approval_mode: terminal` asserts `CONFIG_INVALID`. It is the one expectation that CAP-012 changes, and CAP-012's PR names it as a planned contract change.
- (gf-arch32) CAP-066. BA/PM writes the values in; this ADR edits no ticket.
  - Criterion 1: the cut message is `unknown key (key cut to 64 code points)`, for cases (iii) and (iv).
  - Criterion 2: N = 200. The total goes in a 201st problem with the message above (`the config file has 20000 faults; only the first 200 are listed`), not in `data`. Text-mode stderr has at most 201 lines. One unknown key gives the CAP-007 result, unchanged.
  - Criterion 3: B = 65536, with the message `the config file is larger than 65536 bytes`.
  - Every CAP-007 config test passes unedited, because none has more than 200 faults or a file over 64 KiB.
  - The build stays in `config.ts` and does not need CAP-015's `read.ts`. So CAP-066 can merge before or after CAP-015.
- (gf-arch74) CAP-002 check 5 on Claude Code 2.1.332: an instruction to work in role-load mode was followed while spawning stayed allowed. The agent read `.capdesk/kit/roles/desk-lead.md` and made no `Agent` call. So rule 5's premise holds there. On Antigravity it is `UNKNOWN - verify`.
  - Role-load mode reads files under `.capdesk/kit/`, and Claude Code loads a subdirectory's `CLAUDE.md` and `.claude/skills` once a file there is touched. ADR-0005 rule 5 (gf-arch74) keeps those names out of `.capdesk/`, so both modes load the same instructions.
  - This is still one instruction on one version. NFR-02's forced run (CAP-043) is the evidence that counts.

## Rollback

The key and the manifest field are additive. To drop the setting before M7, stop reading `dispatch` and treat a stored value as `auto`, then supersede this ADR. To add `config set` later, add the command; the schema does not change.

(gf-arch21) The interim code ends when CAP-012 merges. No book data holds a refusal, so there is nothing to roll back.

(gf-arch32) The cut, the cap and the bound are code in `config.ts` and two constants. No book data holds a refusal. Moving the bound needs an amendment here and new CAP-066 tests.
