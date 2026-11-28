---
id: 20261127T222101Z-orchestrator-decision-ccad7cdc
kind: decision
by: orchestrator
at: 2026-11-27T22:21:01.465Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - ADR-0020
  - ADR-0021
  - ADR-0022
supersedes: 
seal: sha256:c9d0ed4ac38d683dd765e4d8ec334e739dd6bde06ab23252e3e3ba78d8b5b685
---

Subtask gf-plan3 — BA/PM: align the M0 backlog with ADR-0016…ADR-0022 and answer the new product questions.

Read first: `owner-decisions`, `gf-plan2`, `gf-arch3` (claim 20261127T220603Z-architect-design-claim-1a20a027), `gf-arch4` (claim 20261127T222011Z-architect-design-claim-f5b712e4 — full list of ticket edits), `gf-analysis2` (notes 20261127T221916Z-system-analyst-observation-b3dbc58a open questions, 20261127T221933Z-system-analyst-observation-d2b2f9bd handover), ADR-0016…ADR-0022, FEAT-001…FEAT-008.

Scope:
1. Align Backlog/Ready tickets with the ADRs: CAP-017, CAP-020, CAP-022, CAP-046, CAP-049 (ADR-0017/0018/0019); CAP-037 acceptance 2 → "no book state changes" (run records are written); CAP-043 follows the confirmed install order (`init` in an empty directory → `adapter generate` → copy example inputs into `.capdesk/scratch/inputs/` → setup; prices via `prices set`); FEAT-006 acceptance 3 names the `capdesk:decision/<id>` token (ADR-0022). Check every ADR-0020/0021/0022 command or rule (e.g. `policy set --dry-run`, `artifact submit --dry-run`, proposals under `runs/<id>/proposals/`, `VERDICT_REQUIRED`, `RUN_FLAG_REQUIRED`, `dispatch:` in `.capdesk/config.yaml`, `init --dispatch`) is owned by a ticket; add or extend tickets where none is (no XL).
2. Product questions you own (decide from the design where it decides; otherwise list as owner questions in one `observation` note, plain wording, with a recommended option each):
   - SA-Q30: which M0 step and role enters manual prices, so the M0 exit cannot pass on an empty valuation (consider a minimum valuation-coverage condition in the CAP-043 exit).
   - SA-Q31: an export the owner drops in the book root stays untracked and `doctor` then exits non-zero.
   - SA-Q35: multi-account setup as one dry run/Compliance/gate/apply per account in sequence.
   - SA-Q36: interrupted setup — what is a "configured book", does setup resume.
   - Architect recommendation: a never-priced holding shows in the M0 inbox as a derived source.
3. Re-check moved tickets against the Definition of Ready; keep the board's column WIP limits (Ready 8, Ready for Dev 6 — CAP-001 is In Development); update `column:`/`status:` on any ticket you move; replace `_Updated:` in place.
Out of scope: ADRs, NFR files, FEAT `## Behavior` sections (System Analyst), CAP-001 (in development — do not edit its ticket), code.
Still with the owner, do not assume: preset values (CAP-013/014), cost basis after a partial sell (CAP-020), the 3-hour NFR-11 reading, the stale-flag reading.
Refs discipline: only real CAP-, EPIC-, FEAT-, ADR-, NFR- ids, `req:FR-nn`, file paths.
Commit: none.
