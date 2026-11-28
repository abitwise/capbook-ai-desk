---
id: 20261127T215212Z-architect-design-decision-e15f5287
kind: decision
by: architect-design
at: 2026-11-27T21:52:12.411Z
verified_by: 
confidence: high
refs:
  - ADR-0012
  - memory-bank/50-decisions/ADR-0012-owner-approval-records.md
  - ADR-0004
  - ADR-0007
  - EPIC-001
  - FEAT-002
  - FEAT-003
  - FEAT-001
  - NFR-03
  - NFR-08
supersedes: 
seal: sha256:529e3274a636266b3a5929fec409b75016b73e8136949a5ad27450cc5c12ddc8
---

ADR-0012 owner approval records: accepted. Decides the storage location left open by gf-analysis decision 20261127T214014Z-system-analyst-decision-7caa058b. File: memory-bank/50-decisions/ADR-0012-owner-approval-records.md. Amends ADR-0004 and ADR-0007.

- Records are stored in the ledger entry of the gated write itself. A new optional field holds `approval {instruction verbatim, items[{kind, id}], mode}`, and the entry's `run` and `at` are reused. The record and the write form one atomic change set and are hash-chained.
- Gated M0 commands require `--approval <text>` or `--approval-file <path>`: policy set, instruments set, positions import/add when applying, artifact submit for strategy, strategy-digest and profile, and ledger adopt. A missing approval gives APPROVAL_REQUIRED (exit 2). An approval passed on a command that is not gated, or on a dry run, gives APPROVAL_NOT_APPLICABLE. prices set, run commands, status-pack and compliance-verdict submits, and context are not gated.
- approval_mode accepts only `chat` in M0. Any other value fails config validation (APPROVAL_MODE_UNSUPPORTED), which settles the analyst's point 7.
- The analyst's rule 5 (exactly one record per confirmed item) is checked by a ledger-replay test assertion. `doctor` does not enforce it in M0.
- Limit: the record is the Desk Lead's declaration. The core cannot see the conversation, which is the same limit as dispatch_mode. The record is tamper-evident but cannot be proven to come from the owner. The ledger now holds owner text, under NFR-08.
- Rejected: a manifest gate entry (a mutable file that needs a run), a separate record command (can be split by a crash), approvals.yaml, and front matter (does not fit content-addressed YAML).
- The ADR works under either BA/PM reading of design 9.1 (the analyst's point 6).
