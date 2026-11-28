---
id: 20261127T213735Z-architect-design-decision-1f8b7afb
kind: decision
by: architect-design
at: 2026-11-27T21:37:35.600Z
verified_by: 
confidence: high
refs:
  - ADR-0004
  - memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md
  - NFR-04
  - NFR-10
supersedes: 20261127T213700Z-architect-design-decision-04540908
seal: sha256:ddf7c79f0f16ce2958a9abf828f90c663575b54fdf1ac72e0980ac6b0884877a
---

Restates 20261127T213700Z-architect-design-decision-04540908 with the ticket-shaped refs (WF-00, O-n) removed, because the trace renderer reads them as ticket ids. Content unchanged.

ADR-0004 ledger entry format, guarded writer, git auto-commit (O-13 part 2) — accepted. File: memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md.

`.capdesk/ledger.jsonl`, canonical JSON, one entry per state change: {seq, prev, hash, at, command, run, profile, files[{op, path, sha256}]}; genesis prev = 64 zeros; hash = SHA-256 of the entry without `hash`. Guarded writer in src/core/book: profile check (M0: interactive + readonly) -> O_EXCL lock `.capdesk/lock` -> validate whole change set (immutability) -> temp+fsync+rename -> append ledger -> git commit scoped to the ledger and all not-yet-committed ledgered paths (trailer Capdesk-Ledger-Seq). `doctor` codes: CHAIN_BROKEN, FILE_MODIFIED, FILE_MISSING, FILE_UNTRACKED, OWNER_EDIT (strategy.md), UNCOMMITTED, INSTALL_DRIFT; exit 2 when any. Not a sandbox (§10.4).

Open for M2 (UNKNOWN - verify): a user's commit hook or signing prompt can block an unattended auto-commit.
