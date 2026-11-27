---
id: 20261127T221916Z-system-analyst-observation-d4eb54ec
kind: observation
by: system-analyst
at: 2026-11-27T22:19:16.556Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - FEAT-001
  - FEAT-002
  - FEAT-003
  - FEAT-005
  - FEAT-006
  - FEAT-007
  - FEAT-008
  - ADR-0020
  - ADR-0021
  - ADR-0022
  - CAP-032
  - CAP-037
  - CAP-038
  - CAP-042
  - NFR-02
  - NFR-03
  - NFR-10
supersedes: 
seal: sha256:cf0e89708284c40276d92ba860dd98324d7e307b5fe0504c30b00fd531956ec5
---

M0 behavior map refresh, addendum: ADR-0020, ADR-0021 and ADR-0022 (gf-arch4) are folded into the FEAT `## Behavior` sections. Read this together with parts 1 to 3 in this context: 20261127T221603Z-system-analyst-observation-eaa6ae4f, -823d9e2c and -ed072109. Where they say "open, gf-arch4" for these three items, this note and the FEAT files win.

PRE-GATE COMPLIANCE (ADR-0021; FEAT-002, FEAT-003, FEAT-005, FEAT-006, FEAT-007)
- Every gated step in a workflow now runs: dry run with `--run` (records a proposal: the exact bytes the apply would store, under runs/<id>/proposals/ and in manifest proposals[]) -> `context compliance-checker --subject proposal:<id16>` -> compliance-verdict with `items` and `gate` -> owner gate -> apply with `--run` and the approval. The apply is refused VERDICT_REQUIRED unless each item's latest verdict, matched by content hash, is PASS. A gated write without `--run` while a run is open gives RUN_FLAG_REQUIRED.
- Setup gate 1 uses `instruments set --dry-run`, the new `policy set --dry-run --instruments`, and the new `artifact submit --dry-run` for strategy, digest and profile (gate setup-1). Gate 2 uses the import dry run (gate setup-2). Update uses gate `update`; the instruments route gets its own proposal and verdict. A refused (unmapped) dry run records no proposal.
- The gate-1 PASS covers the stored strategy, digest and profile artifacts at `run finish`, so no second review is needed.
- Draft revisions are now bounded: 3 FAIL verdicts per item kind per run, then REVISION_LIMIT and a hand-back. An owner rejection does not count.
- Behaviour consequence: "owner rejects" now means no BOOK STATE changes, while run records (manifest, packs, proposals, verdicts) do. CAP-037 acceptance 2 needs that wording (BA/PM; the Architect flagged the same).
- New edges mapped: HEAD_MOVED after a verdict means a new proposal, verdict and confirmation, because the version bytes change with the parent; VERDICT_SUBJECT_INVALID; a PASS revoked by a later FAIL. An owner's own terminal write with no run open needs no verdict.

FORCE SETTING (ADR-0020; FEAT-001, FEAT-005, FEAT-008)
- Config schema 1 is {schema, approval_mode chat, dispatch auto|role-load, git.autocommit}, every key explicit. CONFIG_INVALID covers unknown or missing keys; doctor reports it as a finding. `init --dispatch` sets it; it changes only by a hand edit plus `ledger adopt` (adopt validates schema 1). `spawn` cannot be forced: DISPATCH_SETTING_INVALID.
- `run start` resolves the mode: under auto it takes `--dispatch` (DISPATCH_REQUIRED if omitted); under role-load it is always role-load (DISPATCH_FORCED warning if spawn was passed). The manifest gains dispatch_forced. The Desk Lead announces data.dispatch_mode from the result.

MENTIONS (ADR-0022; FEAT-006)
- A mention is the token `capdesk:<kind>/<id>`, outside computed block bodies and marker lines. Failures: REF_NOT_FOUND (every M0 token), REF_KIND_UNKNOWN, REF_MALFORMED. Each is reported with its line. A prose mention without the token is not detected. The FEAT-006 acceptance bullet "mentions a decision id" should say "token" (BA/PM).

Still pending in gf-arch4 when this note was written: confirming the install order (init, then adapter generate, then setup) and confirming that missing prices are never written to unknowns.yaml. Both stay marked UNKNOWN - verify / pending in FEAT-002, FEAT-008 and part 3.
