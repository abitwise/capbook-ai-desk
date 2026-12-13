---
id: 20261213T170310Z-qe-e2e-observation-23e7edf1
kind: observation
by: qe-e2e
at: 2026-12-13T17:03:10.474Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - branch:grugops/qe-CAP-024
  - branch:grugops/ticket-to-pr-CAP-024
  - 20261213T165600Z-orchestrator-decision-f90d8123
  - 39b243cc
  - ADR-0030
  - ADR-0021
  - NFR-04
  - NFR-10
  - test/cli/cap024-qe.test.ts
  - test/core/run/cap024-qe-reserve.test.ts
supersedes: 
seal: sha256:46e6c3e0577d63c00eecf142393fa83396b8333994cf8fecacc472c7ff3d77fe
---

# QE: CAP-024 QE tests at 39b243cc on grugops/qe-CAP-024 (cap024-qe; an observation because an artifact-ref needs a gate run, none exists on this host)

Branch `grugops/qe-CAP-024`, worktree `/tmp/capdesk-cap024-qe`, one commit 39b243cc on top of the ticket head cd26d704. Not pushed, not merged. No merged test edited; no src line changed.

## Files (new, both light)
- `test/cli/cap024-qe.test.ts` (29 tests, through `run()`):
  - c16 through the CLI with `runs/` really missing (init's empty folder removed): `run status` gives `{runs: []}`, `run start` gives `0001-status`. The engineer's c16 test used `makeBook`, whose `runs/` exists, so the missing case was shown only at the core.
  - ADR-0030 d4: one number sequence over every workflow (`0001-status`, `0002-update`, `0003-setup`); past 9999 the next run is `10000-status`, `run status` lists `0001-status, 9999-status, 10000-status` by number (not code-unit order), `run finish 10000-status` exits 0, and an empty listed folder `9999-status` gives `RUN_NOT_FOUND` on both id commands with the book unchanged.
  - ADR-0030 d5 near-miss ids on `run finish` and `run status` (`"0001-status\n"`, leading space, `0001-Status`, trailing `/`, `/manifest.yaml`, `./`, `/../`, `00001-status`, `0001-status-x`): exactly 1 `RUN_NOT_FOUND`, `data.run` the id, book unchanged, run still open. `addToRun` with `../0001-status`: the same, book unchanged.
  - NFR-04: `--profile readonly run finish` is `PROFILE_DENIED`, 0 bytes written; `run status` with and without id reads under readonly.
  - ADR-0007 step 1: `run finish` with 0 or 2 args, `run status` with 2, `run start` with a positional, `--as-of` on `run finish` and `run status`: exactly 1 error each, book unchanged. `--workflow=`, `--dispatch=` and a repeated `--workflow status --workflow ../runs`: exactly 1 `FLAG_VALUE_INVALID` naming the flag, no argv text.
  - Scope "step 2a comes first": a hand-edited, a hand-deleted, and a hand-placed `runs/.../manifest.yaml` give `OUT_OF_BAND_PENDING` naming the file (never `RUN_NOT_FOUND`), nothing written.
  - c12 on `exampleBook()` (FX rates, a USD holding, two cash rows): `run start`'s `prices` equals `compute`'s `data.inputs.prices`; with an as-of before every prices file both give the same id.
  - ADR-0021 d6 path half: `verified_artifact` is false for a PASS verdict with no stored artifact, true after the artifact is stored (text `verified artifact: yes`), false after a later FAIL, unchanged by PASS verdicts naming `null` or another path, true again after a later PASS; each addition's ledger entry carries `run: 0001-status`.
- `test/core/run/cap024-qe-reserve.test.ts` (1 test): `addToRun` with no limits uses the reserve parse-work limit (135168001 refused with the single parse-work `VERSION_TOO_LARGE`, book unchanged; 135168000 written, 1 ledger entry). `parseWork` stubbed as in `run-cap.test.ts`. Before this, `addToRun`'s default tier was shown only in the heavy file (c20).
