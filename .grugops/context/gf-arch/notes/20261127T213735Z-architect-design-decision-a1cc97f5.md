---
id: 20261127T213735Z-architect-design-decision-a1cc97f5
kind: decision
by: architect-design
at: 2026-11-27T21:37:35.705Z
verified_by: 
confidence: high
refs:
  - ADR-0006
  - memory-bank/50-decisions/ADR-0006-book-layout-m0.md
  - NFR-03
  - NFR-14
supersedes: 20261127T213700Z-architect-design-decision-c4551dde
seal: sha256:992da12ec369fbc07551c7047ddf2303a7622a1399e90d76d3887ed2a1ee0724
---

Restates 20261127T213700Z-architect-design-decision-c4551dde with the ticket-shaped refs (WF-00, O-n) removed, because the trace renderer reads them as ticket ids. Content unchanged.

ADR-0006 book layout and M0 file formats (O-1 part 1) — accepted. File: memory-bank/50-decisions/ADR-0006-book-layout-m0.md.

M0 subset of §9 created by `init`; later dirs created by their milestones. Version id = sha256 of the file bytes; filenames `<NNNN>-<id16>.yaml` for policy/ and positions/, `imports/<id16>.<ext>`; full hash checked on read; rewrite of a content-addressed file refused. `.capdesk/state.yaml` holds the heads. policy.yaml schema 1 (M0 fields: base_currency, sleeves+vehicles, drift_band, cash, limits; unknown keys refused; later §9.1 fields added additively). instruments.yaml with owner-confirmed exposures (missing = coverage gap). Position version = full snapshot, decimal strings, account-scoped change. Generic CSV: RFC 4180, comma, `.` decimal, fixed columns, all-or-nothing with every failing row listed; JSON import not M0 (design §17 says manual + CSV). Prices per date file, manual only, conflicting re-set refused (corrections decided in M2); price selection id = sha256 of canonical selection. unknowns.yaml with derived ids. Run dirs `runs/<NNNN>-<workflow>/` with manifest.yaml + packs/; run ids sequential, no randomness. Agents draft in `.capdesk/scratch/` (git-ignored, not ledgered); M0 artifact kinds strategy, strategy-digest, profile, status-pack, compliance-verdict (a verdict submission appends to the manifest).

Book format becomes costly to change after M7; before then it changes freely with golden regeneration.
