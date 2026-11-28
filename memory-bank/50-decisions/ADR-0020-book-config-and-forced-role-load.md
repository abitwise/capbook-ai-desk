# ADR-0020: Book config schema 1 and the forced role-load setting

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch4). Amends ADR-0006 (manifest field `dispatch_forced`), ADR-0007 (`init --dispatch`, the `run start` dispatch rule, new codes) and ADR-0011 (the "its schema" check for `.capdesk/config.yaml` is the schema below). Answers the FEAT-008 behaviour row "where the force setting lives, and its invalid values" and the CAP-042 Architect gap (context `gf-tickets`, note 20261127T220455Z-ba-pm-observation-80ec42f7).

Amended 2026-11-27 (Architect/Design, subtask gf-arch10), answering System Analyst SA-Q44 (context `gf-analysis5`). Rule 1's config check has a fixed place in the refusal order: after the step 2a scan, at the head of step 3 for a write and after the scan for a read (ADR-0026 section "Where the config check sits"). Rule 3 is unchanged and now follows from that order. The edits are marked "(gf-arch10)".

Amended 2026-11-28 (Architect/Design, subtask gf-arch21). Ratifies Q7 of the CAP-007 Tech Lead plan (context `cap-007`, note 20261128T213939Z-tech-lead-decision-0ac65d46) as an interim rule. Until CAP-012 lands, an `approval_mode` other than `chat` is refused with `CONFIG_INVALID`. Rule 1 gains one bullet, marked "(gf-arch21)". No new code.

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

## Consequences

- CAP-042 acceptance criterion 2 can be written: `capdesk init --dispatch spawn` exits 2 `DISPATCH_SETTING_INVALID` and writes nothing. A hand edit to `dispatch: always` makes `run start` exit 2 `OUT_OF_BAND_PENDING`, and `ledger adopt .capdesk/config.yaml` then exits 2 `DISPATCH_SETTING_INVALID` with the book unchanged.
- CAP-043's third run creates its book with `capdesk init --dispatch role-load`. Both manifests record `dispatch_mode: role-load` and `dispatch_forced: true`, which is book-state evidence for NFR-02.
- CAP-007 (`init`) writes config schema 1. CAP-024 (`run start`) implements the table above.
- The recorded mode is still a declaration: the core cannot see whether the Desk Lead actually spawned (SA-Q21). `dispatch_forced` proves only that the setting was on.
- New codes, all exit 2 with the book unchanged (NFR-10): `CONFIG_INVALID`, `DISPATCH_SETTING_INVALID`, `DISPATCH_REQUIRED`. New warning: `DISPATCH_FORCED`.
- Tests needed: every row of the table; `init --dispatch` with each valid value and with `spawn`; `CONFIG_INVALID` for an unknown key and a missing key; adopt accepting a valid edit and refusing an invalid one; `run start` refused while an edit is pending; `doctor` reporting an invalid config as a finding; the manifest fields. (gf-arch10) Also: a read refused with the scan warning kept; `ledger adopt strategy.md` refused while the config is invalid; a missing or unparseable config file (ADR-0026 table).
- (gf-arch21) CAP-007's test for `approval_mode: terminal` asserts `CONFIG_INVALID`. It is the one expectation that CAP-012 changes, and CAP-012's PR names it as a planned contract change.

## Rollback

The key and the manifest field are additive. To drop the setting before M7, stop reading `dispatch` and treat a stored value as `auto`, then supersede this ADR. To add `config set` later, add the command; the schema does not change.

(gf-arch21) The interim code ends when CAP-012 merges. No book data holds a refusal, so there is nothing to roll back.
