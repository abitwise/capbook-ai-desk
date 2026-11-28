---
id: 20261127T221816Z-architect-design-decision-dee9608f
kind: decision
by: architect-design
at: 2026-11-27T22:18:16.372Z
verified_by: 
confidence: high
refs:
  - ADR-0020
  - memory-bank/50-decisions/ADR-0020-book-config-and-forced-role-load.md
  - CAP-042
  - CAP-043
  - CAP-007
  - CAP-024
  - FEAT-008
  - EPIC-001
  - NFR-02
  - NFR-10
  - ADR-0004
  - ADR-0005
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - ADR-0012
supersedes: 
seal: sha256:a1dff6f036b4904088f954ce8218f178879b0cf59d1499bdb26794fb5d5d4d38
---

ADR-0020 Book config schema 1 and the forced role-load setting: accepted. File: memory-bank/50-decisions/ADR-0020-book-config-and-forced-role-load.md. Answers the CAP-042 gap and the FEAT-008 row on where the force setting lives. Amends ADR-0006 (manifest), ADR-0007 (init, run start) and ADR-0011 (the adopt schema check).

- Location: `.capdesk/config.yaml`. Schema 1 holds exactly four keys, all stored explicitly by init:
  - `schema: 1`
  - `approval_mode: chat` (ADR-0012)
  - `dispatch: auto | role-load` (new)
  - `git.autocommit` (ADR-0004)
- Unknown or missing keys: CONFIG_INVALID. Every command that opens a book validates the whole file; doctor reports a failure as a finding instead of refusing.
- `dispatch` values: `auto` (default) and `role-load`. Anything else, `spawn` included, is DISPATCH_SETTING_INVALID (exit 2, field `dispatch`, hint "allowed: auto, role-load"). Spawn cannot be forced: it is a harness capability.
- Setting it:
  - at creation, `capdesk init [--dispatch auto|role-load]`;
  - later, a hand edit plus `ledger adopt .capdesk/config.yaml --approval-file`, where adopt validates schema 1;
  - no `config set` command in M0.
  - An unadopted edit makes `run start` exit 2 OUT_OF_BAND_PENDING (ADR-0011 step 2a), valid value or not.
- `run start` resolves the mode:
  - config auto: the Desk Lead's `--dispatch` is recorded; an omitted flag is DISPATCH_REQUIRED.
  - config role-load: role-load is recorded whatever is passed; passing spawn gives the warning DISPATCH_FORCED.
  - The result returns `data.dispatch_mode` and `data.dispatch_forced`. The manifest gains `dispatch_forced`.
- Kit rule: the Desk Lead passes the mode the capability statement allows, then announces `data.dispatch_mode` from the result. The harness name is never read.
- CAP-042 AC2, ready to write:
  - `init --dispatch spawn` exits 2 DISPATCH_SETTING_INVALID and writes nothing.
  - A hand edit to an invalid value makes `run start` exit 2 OUT_OF_BAND_PENDING, and adopt then exits 2 DISPATCH_SETTING_INVALID with the book unchanged.
- CAP-043's third run uses `capdesk init --dispatch role-load`. CAP-007 writes config schema 1. CAP-024 implements the resolution table.
- Rejected: an env var (invisible, unrecorded); an adapter flag faking the capability statement; a `config set` command; refusing spawn when forced (forces a retry loop); a per-run flag only; `spawn` as a forcing value.
- The limit stays: the core cannot see spawning, so `dispatch_forced` proves only that the setting was on (SA-Q21).
