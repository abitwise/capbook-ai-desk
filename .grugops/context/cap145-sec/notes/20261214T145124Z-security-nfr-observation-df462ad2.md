---
id: 20261214T145124Z-security-nfr-observation-df462ad2
kind: observation
by: security-nfr
at: 2026-12-14T14:51:24.512Z
verified_by: 
confidence: high
refs:
  - CAP-145
  - S24-1
  - R-024-1
  - R-024-3
  - NFR-10
  - NFR-14
  - NFR-15
  - ADR-0030
  - ADR-0026
  - CAP-025
  - CAP-026
  - CAP-033
  - CAP-050
  - 3edf5351
  - b32e5a69
  - 20261214T094221Z-qe-e2e-decision-64191f12
  - 20261214T094216Z-qe-e2e-observation-a16c38e3
  - 20261214T093305Z-orchestrator-decision-0a1d9b77
  - 20261214T144805Z-orchestrator-observation-05686104
  - 20261213T171119Z-security-nfr-decision-fc850568
  - memory-bank/plans/tickets/CAP-145.md
supersedes: 
seal: sha256:91186f01190b1f0a2d02aa0fd8f10309b5526d7de042136938e760b7fb4ee076
---

# Security/NFR: CAP-145 result PASS_WITH_RISKS at 3edf5351 (QE head b32e5a69). NFR-10, NFR-14 and NFR-15 PASS. S24-1 met, R-024-1 retires. No required fix. 3 LOW accepted risks (cap145-sec)

Config: `asvs_level` L1, `block_on` high, `compliance_regime` []. Code read: `git diff main...b32e5a69` in /tmp/capdesk-cap145-qe (src/core/run/manifest.ts, src/core/run/commands.ts, src/cli/commands.ts, src/core/codes.ts, docs/commands.md). Evidence: gate 0a1d9b77, engineer 1792b316 and 4b487599, QE 64191f12 and a16c38e3, routing 05686104. The CAP-024 rulings fc850568 and c1e94f17 set the S24-1 condition. The ticket's `## Scope` and `## NFRs touched` are authoritative. Nothing was edited in product code. No suite or heavy file was run.

## S24-1 (fc850568): met
- **Place.** `readerAccepts(m)` runs first in the shared `checkedWrite`. `startRun`, `addToRun` (via `changeRun`) and `finishRun` (via `changeRun`) all go through it. `checkManifestWrite` still runs last (decision 7).
- **What it checks.** `schema.safeParse(m).success` is the reader's own strict schema. That covers `run` matching `RUN_ID`, `workflow` in the list (the library P3 case), strict entries in all 4 lists, and the prices/heads refine. Then a well-formed walk over every key and string value runs. The `&&` short-circuit means the walk only sees a schema-bounded shape, so it cannot recurse without bound or loop on a cycle.
- **The refusal.** Exactly 1 `INTERNAL_ERROR`, the decision 15 message, and no file, line, field, data or hint. It is returned, not thrown, inside the `applyChanges` builder, so the lock is released and nothing is written (NFR-10). The QE tests cover byte-identity on all 3 writers and 14 bad entries (64191f12).
- **The step 1 half.** `--harness` gets an `isWellFormed` check in `runStartCommand.checkFlags`: `FLAG_VALUE_INVALID`, `field: harness`, fixed text. It runs before the book checks (c5: no `NOT_A_BOOK`).
- **The reader's other refusals, checked against the writer.**
  - Duplicate keys and JS key clashes: the keys are fixed by `manifestText`'s projection and the strict schema.
  - Tags and merge keys: none are emitted.
  - Aliases: `aliasDuplicateObjects: false`.
  - Bad UTF-8: the strings are well-formed after the walk.
  - Size and parse work: `checkManifestWrite`.
  - `run !== id`: by construction, because the target path is `manifestFile(m.run)`, `changeRun` reads `m` for `id`, and no change function alters `run`. A JS caller that forces `field: "run"` into `addToRun` turns `run` into an array, and the schema refuses it.
  - The residual is the yaml stringify/parse round-trip itself (SN145-1).
- **R-024-1 retires** for its 3 named paths: the lone-surrogate `--harness`, the out-of-schema addition and the library `workflow`.

## Open-run check `readOpenRun`
- `RUN_ID` is checked before any fs call. QE ran 13 malformed ids with 0 fs calls.
- There is one `readManifest`. Its `RUN_NOT_FOUND` is re-shaped to the caller's field, and every other fault passes through unchanged (`FILE_MODIFIED` wins over `RUN_NOT_OPEN`).
- `RUN_NOT_OPEN` has a fixed message and hint, and `data.run` is an id that has already passed `RUN_ID`.
- An unmatched id is echoed only in `data.run`, as decision 5 specifies, and it is escaped on output (CAP-024 P6).
- No command calls it yet (QE G1).

## NFRs reviewed
- **NFR-10: PASS.** Every refusal in c2 to c5 is the only error, and the book stays byte-identical: manifest bytes, ledger, `HEAD`, and no new file. This is shown by the engineer and QE tests: 44 QE tests, 42 of them red at the base.
- **NFR-14: PASS.** All three messages are fixed text with 0 argv characters:
  - `RUN_NOT_OPEN`: `the run is not open`;
  - `--harness`: `--harness must be well-formed Unicode text`;
  - S24-1: the decision 15 text.

  The id form is checked before any path is built. The change adds no new parse of untrusted input and no new path built from input.
- **NFR-15: PASS on its stated target.** `run-heap.test.ts` passed 2/2 unedited under the 1536 MiB child (gate 0a1d9b77, QE a16c38e3). Weighing the c19 figure of 1467 MiB maxRSS:
  - The c19 `run start` manifest has 4 empty lists. Its peak comes from reading the policy, positions and prices inputs. The self-check on that object costs next to nothing, so the +18 MiB is not caused by this change.
  - 1467 is inside CAP-024's own 3-run band at the base: 1449, 1610 and 1444 MiB (c1e94f17).
  - RSS is not the V8 old-space limit. It includes new space, code space and external buffers, and the target is verified by exit code.
  - c20 near-limit children: 755, 783 and 644 MiB, against 650 to 793 MiB at CAP-024.
- **NFR-15 probe (mine, bounded).** The question was the self-check's cost on the densest shape, which run-heap does not cover: c20 uses a few 1 MiB strings. I built a manifest with 140000 `roles[]` entries: 14058181 bytes, parse work 134823285, against the reserve budget of 135168000. I ran it from the QE worktree's `dist` (it contains `readerAccepts`) under `taskset -c 0`, `timeout 300` and `--max-old-space-size=1536`:
  - `readerAccepts` took 159 ms with a transient heap of about +34 MiB;
  - `manifestText` took 2938 to 3195 ms;
  - maxRSS was 441 MiB with the check and 447 MiB without.

  The writer's stringify stays the peak, and the self-check adds no measurable RSS. The probe script is in the session scratchpad under `cap145-sec/` and is not committed.

## ASVS L1 (filtered; each pass cited)
- **V1.2.3** (output encoding, JSON and text): pass. The new messages are fixed text, `data.run` is escaped as in CAP-024 P6, and the manifest text still goes through `stringifyBook`.
- **V1.2.4, V1.2.5** (injection, OS command): N/A. None is added.
- **V2.1.1** (validation rules documented): pass. `docs/commands.md` `run start` documents the `--harness` rule and the step 5 S24-1 refusal. The Codes table has the `RUN_NOT_OPEN` row.
- **V2.2.1** (positive validation): pass. `--harness` now has a well-formedness rule. It is free text by design, record-only, and never decides the mode.
- **V2.2.2** (validation at the trusted layer): pass. The S24-1 gap from CAP-024 c1e94f17 is now closed in the core (`checkedWrite`), not only at the CLI.
- **V2.3.1** (step order): the building block is present (`RUN_NOT_OPEN`). Enforcement on `run finish` is S24-2, which binds CAP-025 and is still open there.
- **V5.2.1** (size): unchanged. The decision 7 tiers stay last.
- **V5.3.2** (paths from untrusted data): pass. `RUN_ID` is checked before any path, with 0 fs calls on a malformed id (QE seam).
- **V8.2.1, V8.3.1** (function-level access): unchanged. No new command exists, and the readonly profile handling is untouched.
- **V15** (dependencies): no change.
- **V3, V4, V6, V7, V9 to V14, V16** at L1: N/A. This is a local CLI with no HTTP, authentication, session, token or crypto change.

## Failure modes leave a signal
- The S24-1 refusal is exit 1 with the fixed `INTERNAL_ERROR` on stderr or in JSON. Nothing is written, so no ledger entry exists.
- The fixed message does not say which check failed. That is deliberate (decision 15, NFR-14), and it means a core bug that trips the check has to be reproduced to be located. I accept this and raise no finding.
- `RUN_NOT_OPEN` and `FLAG_VALUE_INVALID` are exit 2 with field and data.

## Findings (all accepted risks; none is an ASVS L1 failure, so no default-high; none blocks under `block_on: high`)
- **SN145-1, LOW, accept (residual of S24-1).** By decision 15, S24-1 is the schema check plus the string walk, not a self-parse. The writer can still produce text that the reader refuses only if yaml's stringify/parse round-trip fails on a schema-valid, well-formed value.
  - Mitigations: every string is double-quoted, aliases are off, the escape set is applied after stringify, the keys are fixed and the nesting is bounded.
  - QE's 52-string round-trip probe found no such case, but the probe is not exhaustive (QE G2). Reach: none known.
  - Impact if it happens: one run cannot be read. After CAP-025 lands, that would block `run start`. Recovery is a git reset of that run's commit.
  - **Risk owner: Olger Oeselg.** The Orchestrator may record it under the standing low-item delegation (ecadf64c).
  - **Disposition:** accept. Any change of the yaml version should re-run the round-trip probe (ADR-0029 dependency review).
- **SN145-2, LOW, carry (R-024-3 unchanged).** The c19 child's NFR-15 old-space headroom is still unmeasured. RSS of 1467 MiB says nothing about heap headroom.
  - This change does not move c19's peak (see the NFR-15 section).
  - **Owner:** Tech Lead (the NFR-15 owner), as in c1e94f17.
  - **Disposition:** no action on CAP-145. The optional `--trace-gc` run of the c19 child stays open for when the lock is free.
  - Trigger: any exit 134, or a kill at the 240 s timer, is an ADR-0001 rule (6) stop for the Architect.
- **SN145-3, LOW, advisory to downstream.** `readOpenRun` takes no lock of its own.
  - The risk: a writing caller (CAP-025 `run finish` and `run abandon`, CAP-033 `artifact submit --run`, CAP-050) that calls it outside its `applyChanges` builder can check and then write on a run whose status changed in between. That can happen with parallel role processes under `spawn` dispatch.
  - ADR-0026 already puts group 2 under the lock, and `changeRun` already reads under the lock.
  - **Owner:** the Tech Lead of each caller ticket.
  - **Disposition:** each writing caller calls `readOpenRun` inside its locked builder, and its plan names that. Read-only `context --run` (CAP-026) is not affected. No change is needed in CAP-145.

## Not in this review's remit, still open before merge
- The owner's signature on "CAP-145 E-1".
- The integration batch gate at the QE head (+2 files, +44 tests; QE G6).
- S24-2 in CAP-025.

S24-1 binds this ticket, so CAP-145 merges before CAP-025 and CAP-026.

## Compliance
The change adds no data category, recipient, network call or telemetry. It adds a check and a code. `compliance_regime` is []. The CAP-024 route (CAP-015 Compliance C5, placed in CAP-068) is unchanged, so no new hand-off is needed.

## Board
I recommend moving the ticket from In Security/NFR to Ready for UAT on these grounds. I did not edit the board or the ticket; the Orchestrator's planning commit carries that move.
