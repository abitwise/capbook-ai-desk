---
id: 20261127T221603Z-system-analyst-observation-eaa6ae4f
kind: observation
by: system-analyst
at: 2026-11-27T22:16:03.333Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - FEAT-001
  - FEAT-005
  - FEAT-008
  - ADR-0004
  - ADR-0005
  - ADR-0011
  - ADR-0012
  - ADR-0013
  - ADR-0014
  - ADR-0016
  - NFR-02
  - NFR-03
  - NFR-04
  - NFR-10
  - memory-bank/plans/features/FEAT-001.md
  - memory-bank/plans/features/FEAT-005.md
  - memory-bank/plans/features/FEAT-008.md
supersedes: 
seal: sha256:b8b1301a50bd8cc01b37cc794ea86416e1b65f0c8d93bf7a9b585e6a77c542e0
---

M0 behavior map refresh, part 1 of 3: write path, ledger, adopt, runs and dispatch (FEAT-001, FEAT-005, FEAT-008). System Analyst, subtask gf-analysis2. This replaces the matching parts of gf-analysis notes 20261127T214007Z-system-analyst-observation-17137526 and 20261127T214007Z-system-analyst-observation-1798a99f, which are in another context and stay there unchanged. Full tables: the `## Behavior` section of each FEAT file.

WHAT CHANGED IN THE FLOWS
- Guarded writer: step 2a, a doctor scan after the lock, is new (ADR-0011). A blocking finding refuses every write with exit 2 OUT_OF_BAND_PENDING. That includes `run start`, so a pending hand edit stops a workflow before it starts. Blocking findings: CHAIN_BROKEN, FILE_MODIFIED, FILE_MISSING, OWNER_EDIT, and FILE_UNTRACKED under a core-managed path. Non-blocking: UNCOMMITTED, INSTALL_DRIFT, and stray untracked files elsewhere. Exempt: init, adapter generate, ledger adopt (adopt still refuses on CHAIN_BROKEN). Read commands answer, with a warning.
- Step 3 validation now also covers the approval on gated commands (APPROVAL_REQUIRED, APPROVAL_NOT_APPLICABLE; ADR-0012) and the head check for position writes, run under the lock (HEAD_MOVED; ADR-0014). The ledger entry of a gated write carries `approval {instruction, items[], mode}`.
- `ledger adopt`: gated, all-or-nothing, and every path needs a pending finding. Adoptable: strategy.md, .capdesk/config.yaml, price date files (additions only; a changed entry gives PRICE_CONFLICT with a hint to use `--correct`), and mapping files. Everything else gives NOT_ADOPTABLE, and any deletion is refused. My proposed adopt rules are therefore decided, and stricter than I proposed.
- Crash recovery is revert and re-run. Recovering from CHAIN_BROKEN means restoring the ledger from git.
- init (BA/PM rule): empty directory or empty git repository only. It writes config.yaml (approval_mode chat), .gitignore, and the book .gitattributes `* -text` (ADR-0016). Stored paths are POSIX.
- Runs (ADR-0013): one open run per book (RUN_OPEN, with an abandon hint), RUN_NOT_OPEN, `run abandon`, and status open|finished|failed|abandoned. `run finish` exits 0 and sets finished only when every chain-head artifact needing a verdict has PASS; otherwise it sets failed with outcome_reasons.
- Dispatch: unchanged, except that the core enforces REVISION_LIMIT and APPROVAL_REQUIRED in both modes. dispatch_mode as a declaration is accepted (BA/PM).
- Install order init, then adapter generate, then setup follows from ADR-0005. It stays UNKNOWN - verify until gf-arch4 confirms it.

NEW EDGE CASES FOUND IN THIS PASS (questions in the open-questions note)
- An out-of-band edit made mid-run blocks `artifact submit`, `run finish` and even `run abandon` until the owner reverts or adopts. Whether `context --run`, which stores a pack, counts as a read (warn) or a write (refuse) is SA-Q33.
- A session that crosses midnight with default `--as-of` makes renders disagree with the run's as-of: AS_OF_MISMATCH at submit. Kit rule derived from this: pass the run's as-of explicitly on every context and render call.
- An export dropped in the book root stays FILE_UNTRACKED after a successful import. It does not block writes, but `doctor` exits 2 on any finding, so end states that expect `doctor` exit 0 fail (SA-Q31).
