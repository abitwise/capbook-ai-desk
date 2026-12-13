---
id: 20261213T233317Z-architect-design-decision-10a2de11
kind: decision
by: architect-design
at: 2026-12-13T23:33:17.008Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - CAP-026
  - CAP-033
  - CAP-050
  - ADR-0030
  - ADR-0013
  - ADR-0021
  - ADR-0006
  - ADR-0026
  - NFR-03
  - NFR-10
  - NFR-14
  - NFR-15
  - cap025-026-arch
  - dada3e5e
  - 0368ac79
  - fc850568
  - 5fb3b4ea
supersedes: 
seal: sha256:6c4b50a230d32e1bf876c2c58fa59992ca8084097d3bd5f42880b45a7846df15
---

Architect/Design rulings for CAP-025 D-25-1 to D-25-6 (BA/PM note dada3e5e; routing 0368ac79). These are recorded as new decisions 10 to 14 in ADR-0030, marked "(cap025-026-arch)", with pointer lines in the Status of ADR-0006, ADR-0013, ADR-0021 and ADR-0026. No accepted text was edited. No owner item. No new error code (`RUN_OPEN` is ADR-0013's and CAP-025 registers it).

- D-25-1 (decision 10). Every writer writes `outcome_reasons` and `reason` on every manifest, after `finished_at`.
  - `outcome_reasons` is `[]` unless `failed`. A `failed` run gets one `{artifact, verdict: FAIL|null, reasons}` per head without a PASS, in `artifacts[]` order, with the reasons copied unchanged.
  - `reason` is `null` unless the run was abandoned with `--reason`.
  - Schema refinements: `outcome_reasons` is non-empty exactly when `failed`, and `reason` is non-null only when `abandoned`.
  - The reader takes an absent key as `[]` or `null`, so CAP-024 manifests stay readable (ADR-0013 Rollback, "additive").
  - `run status` adds both to `data`. `run finish` and `run abandon` return `{run, status, finished_at}`.
  - Why: one shape. ADR-0013 lists the artifact with its reasons. Strict presence would lock out an open CAP-024 run.
- D-25-5 (decision 11). Each `artifacts[]` entry gains a required `hash` (`sha256:` plus the hex of the stored bytes, equal to the ledger entry's hash). CAP-033 writes it.
  - The latest verdict is the last `verdicts[]` entry that names the path or holds an `artifact` item whose id ends in `@<hash>`. It is one pure function.
  - `run finish` reads no stored file, so there is no new bound, fault, group or shared CAP-033 reader.
  - Build order: CAP-025 depends only on CAP-026 (plus the merged CAP-009, CAP-024 and CAP-055). Fixtures come from `addToRun`. This replaces gf-arch85's "CAP-025 keeps CAP-050" (note 5fb3b4ea).
  - Rejected: reading the stored bytes (fault table, NFR-15 reads, CAP-033 coupling, an owner adopt of strategy.md flipping an outcome) and taking the hash from the ledger replay.
- D-25-6 (decision 11). `verified_artifact` uses the same function, both halves. This is CAP-025's change. Why: ADR-0013 calls `run status` the "finished, with a passing artifact" signal.
- D-25-2 (decision 12). `RUN_OPEN` is in group 2. It lists `runs/` once (group 5 reuses that listing) and reads only the latest `RUN_ID` run's manifest, the last of `runIds`.
  - Non-`RUN_ID` names are skipped for this check and still count for numbering.
  - A decision 6 fault on that manifest refuses `run start`. It is not skipped, because a skip could open a second run.
  - Why the latest is enough: under `RUN_OPEN`, only the latest run can be open. The cost is one listing plus one read, whatever the number of runs (NFR-15).
  - Residual: an older open run from before `RUN_OPEN` existed is not seen (`UNKNOWN - verify` whether any book has one).
  - Shape: no file or field. Message `a run is already open in this book`, hint `capdesk run abandon <id>`, `data {run, started_at}`.
- D-25-3 (decision 13). `run abandon` on a finished, failed or abandoned run gives `RUN_NOT_OPEN` (`field: id`, `data.run`) and leaves the book unchanged. The order is the same group 2 shared check as S24-2.
- D-25-4 (decision 14). `--reason` gets a step 1 check, `FLAG_VALUE_INVALID` with `field: reason`, for three cases: an unpaired surrogate, empty, or more than 4096 UTF-8 bytes. Messages are fixed, and the hint is `give a reason of 1 to 4096 bytes of text, or leave out --reason`.
  - 4096 is a default, not a measurement. Escaped, the reason is at most 24576 bytes, inside the 1048576-byte reserve.
  - Its parse work is `UNKNOWN - verify` and is pinned by criterion 19 at the real constants.

Applied to the ticket:
- Criteria 1, 3, 4, 5, 6 and 14 are pinned. New criteria 17 to 22 cover: abandon on a closed run, the `--reason` refusals, the 4096-byte reason at the reserve, `RUN_OPEN` latest-only and damaged-manifest cases, `verified_artifact`, and an older manifest without the keys.
- Dependencies, NFR-15 line, test notes, a size view (M holds, `UNKNOWN - verify` for BA/PM), Readiness and Board note.
- CAP-033 got a Board note about writing `hash`.

Definition of Ready, on the Architect's reading: every check holds now. The one unmerged dependency is CAP-026, which merges first. BA/PM confirms the size and makes the Backlog to Ready move (Ready 5/8 at the time of writing).

NFR owners: tech-lead. Security/NFR checks NFR-10, NFR-14, NFR-15 and NFR-03 at the gate.

Open, not blocking: under ADR-0013, a status run with no status pack finishes `finished` and becomes the `changes` default base. The draft for the owner is in ADR-0030 Consequences. Also for the CAP-025 Tech Lead: the `runs/` listing moves to group 2, so a CAP-024 test that pairs an unlistable `runs/` with `DISPATCH_REQUIRED` may change (`UNKNOWN - verify`).
