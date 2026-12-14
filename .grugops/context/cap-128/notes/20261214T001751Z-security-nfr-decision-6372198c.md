---
id: 20261214T001751Z-security-nfr-decision-6372198c
kind: decision
by: security-nfr
at: 2026-12-14T00:17:51.126Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - cap128-sec
  - 20261214T001200Z-orchestrator-decision-4bdd2f50
  - 20261214T000902Z-qe-e2e-decision-431ec8e4
  - 20261214T000902Z-qe-e2e-observation-95516573
  - 20261213T235442Z-software-engineer-observation-307b974c
  - 3f113aeb
  - 024a44da
  - FR-02
  - FR-04
  - NFR-01
  - NFR-10
  - NFR-14
  - NFR-15
  - ADR-0006
  - CAP-023
  - CAP-086
  - src/core/instruments/master.ts
supersedes: 
seal: sha256:527717067201cd48e1c6f5d89738ff356982ca546f989041742438901e0e447f
---

# Security/NFR (cap128-sec): CAP-128 PASS_WITH_RISKS at candidate 3f113aeb (QE head 024a44da). No required fix. 4 LOW risks. In Security/NFR -> Ready for UAT

Routing 4bdd2f50. Config: `asvs_level` L1, `block_on` high, `compliance_regime` []. The ticket's `## Scope` and `## Risks` are authoritative. Evidence: engineer notes c20524e6, 538fc42c, 4d10ab17 and 307b974c (9117/9117 twice at 3f113aeb, N = 0); QE notes 95516573, 431ec8e4 and 6a0378bd; this review's code read, one single-file run and one bounded probe (below). Nothing pushed or merged, no stash, main untouched.

## What changed (code read, 633230d0..3f113aeb)
- Product code: one Set loop in `readMaster` (`src/core/instruments/master.ts`) after the zod schema check, plus one header line. Nothing else in `src/` changed.
- It returns `fileModified("instruments.yaml", "the instrument master holds an instrument id more than once")`, a fixed literal with the existing hint. It has no `field`, no `line` and no `data`.
- Ids are compared after the parse and the schema check. YAML quoting styles, flow or block style, and an alias (`*a`) that repeats an entry all reduce to the same JS string, so none of them gets past the check. The id regex `^[A-Z0-9][A-Z0-9._-]*$` has no `m` flag, so a trailing newline cannot make a near-twin id. QE pins the quoting cases, and `FX-A` / `FX-A.` stay two ids.

## Risk surface the routing names
1. **Money figures from `compute`: PASS.** `compute/command.ts:53` reads `readInstruments` -> `readMaster` before the prices listing. A repeated id now refuses before any sleeve weight is built, so the `sleeveOf` last-entry pick is never reached. M1 to M5 give the read refusal with no figure text, and M1/M2 and M3/M4 are byte-equal in JSON and text mode (engineer + QE). The fault is fail-closed: an exit 2 refusal, never a different number.
2. **Every master reader's repeated-id rule: PASS.** At 3f113aeb the master readers are exactly `compute/command.ts:53`, `policy/check.ts:100,108`, `instruments/set.ts:588`, `prices/set.ts:86` and `positions/import.ts:335`, all through `readMaster`. `scan.ts`, `init.ts` and `adopt.ts` only hash, write `[]` or refuse by path (my grep of `src/`). Under `--instruments`, the draft's own repeat is still refused by `checkInstrumentsInput` (set.ts:321-334), and the book side is now unique, so the merged master cannot repeat an id. CAP-017's `AMBIGUOUS_ID` stays as defence in depth. In-flight readers: CAP-023's `readHeldInstruments` (baa7e488, master.ts:172-177) and CAP-086's `adopt-prices.ts:300` (58c767fe) both call `readMaster` and pass its fault on unchanged, so they inherit the rule. A grep of both branches' test diffs finds no test that pins a repeated master-id pick. CAP-086's "repeated" cases are about prices closes.
3. **Read order: PASS.** `state.yaml`, the policy version and the positions version refuse first. A damaged or unlistable `prices/` is not reached (engineer + QE, with a control). `instruments set --dry-run` refuses at `build` step 1, before `unknowns.yaml`, the policy head and the draft. Policy S1 to S3 and the import `COLUMN_*` stage come first, as at the base. Applies are refused by the step-2a scan before the build callback, as at the base, so `masterCurrency` is never reached.
4. **Error text, NFR-14: PASS.** The message is a source literal, and no id, index or book byte is interpolated. `fileModified` adds only the fixed `HINT_MODIFIED`. The QE text-mode cases show no `FX-A` in stdout or stderr. JSON output is serialised by the existing writer, not built from input (ASVS V1.2.3).
5. **NFR-15 heap cost of the id check: LOW, now measured (was `UNKNOWN - verify`, QE G-2).**
   - Bounded probe, scratch only, not a test. It used `taskset -c 0 timeout 300 node --max-old-space-size=4096 --expose-gc` against the candidate's built `dist/` (byte-identical to the QE worktree's rebuild).
   - The master was the largest that `readMaster` accepts in its densest minimal shape: **205,676 unique ids**, 13,985,968 bytes, parse work 144,178,891 of 144,179,200. The parse-work budget binds before the 16 MiB byte bound.
   - The Set of ids retains **5.0 MiB (25 bytes per id**, averaged over 5 Sets; it holds references to strings the entries already hold). The read's V8 heap total is about 1235 MiB, so the Set is about 0.4%. The loop takes 38 ms against a 14.8 s `readMaster`.
   - The five named heavy children (compute, instruments, policy, prices, positions-import) passed under the 1536 MiB cap in the engineer's gate run at 3f113aeb (307b974c). Their unique-id masters run the loop over every entry.
   - Residual: the figure comes from a scratch probe and is not pinned in a test. That is consistent with the ticket's "no new heavy test".

## Risks (each LOW; none at or above `block_on: high`; no required fix)
- **R-128-1, LOW, accepted (owner, 2026-12-13, "keep R1", Orchestrator 08c66515).** A read over an in-progress hand edit that repeats an id stops answering. Before this change it answered wrong figures with a warning, so the new behaviour is the fail-closed direction. No data is exposed. The remedy is a git restore (ADR-0011) or finishing the edit. Owner: Olger Oeselg (recorded).
- **R-128-2, LOW, closes at merge.** Until CAP-128 merges, `compute` over such a master gives figures that depend on entry order, with `OUT_OF_BAND_PENDING`, and writes are refused. No action beyond the merge. Owner: Orchestrator.
- **R-128-3, LOW (NFR-15).** The Set's cost is measured at the bound (5.0 MiB, about 0.4% of the read heap), but no test pins it. The heavy children guard the cap. Risk owner: the Tech Lead (NFR line owner per the ticket). The Orchestrator may accept it under the LOW delegation ecadf64c.
- **R-128-4, LOW (merge condition, QE G-1 and G-3).** The rule's coverage of CAP-023's `readHeldInstruments` and CAP-086's adopt-prices reader rests on a code read of their branch heads. The engineer's and QE's CAP-128 cases (`cap128-repeated-id`, `cap128-qe`, `master-cap128-qe`, `cap128-docs-qe`) must run in the gate-form run of whichever tree first joins CAP-128 with CAP-023 or CAP-086 (for example the integration batch), at N = 0. Neither ticket may add a test that pins a repeated-id pick. Owner: Orchestrator (carries it into the batch).

## ASVS L1 (applicable items, with evidence)
- **V2.1.1 PASS:** ADR-0006 (unique ids, cap-128-arch) and `docs/commands.md` (six sentences, criterion 6, QE docs test) state the rule.
- **V2.2.1 PASS:** the master is validated against its structure (zod) and now against the business rule "id is unique" before any decision uses it.
- **V5.2.1 PASS:** the existing 16 MiB bound and the parse-work budget still bound the file. The new check is O(n) with a 5 MiB worst case (probe).
- **V1.2.3 PASS:** the error is a fixed literal, and JSON is produced by the existing serialiser.
- Not touched: V1.2.5 (no OS call added), V1.3.2 (no dynamic code), V5.3.2 (no new path built). Auth, session, crypto, network and secrets are not in scope: this is a local CLI change with no new data flow.
- **Failure-mode signal:** every refusal is exit 2, one `FILE_MODIFIED` naming `instruments.yaml`, and the read-side `OUT_OF_BAND_PENDING` warning. No silent path is left.

## My runs
- `/tmp/capdesk-cap128-qe` at 024a44da: `taskset -c 0 timeout 600 npx vitest run` on `test/core/instruments/master.test.ts`, `master-cap128-qe.test.ts`, `test/cli/cap128-repeated-id.test.ts`, `cap128-qe.test.ts` and `cap128-docs-qe.test.ts`. Result: 5 files, **109/109**, 38.8 s. None of them is a heavy file, so no suite lock was taken. The worktree's stale `dist/` (a 00:09 build) was rebuilt by `test/helpers/build-dist.ts` during the run, and it is now byte-identical to the candidate's.
- The NFR-15 probe above (two bounded runs, exit 0). The fixture and script live only in the scratch directory.
- Not run: no full suite and no heavy file (CAP-023 holds the suite lock). Criterion 4 rests on 307b974c.

## Compliance Officer hand-off (role stop rule: financial data)
CAP-128 adds a refusal only. It adds no new data category, recipient, network call, telemetry or stored field, and it reads the same master the readers already read. On the CAP-022 and CAP-024 precedent, the Orchestrator can record that CAP-015 Compliance C5 (placed in CAP-068) covers it, or route a short Compliance check. I do not settle that here. The ticket moves on Security/NFR grounds.

## Still open before merge (not Security's)
- The owner signs "CAP-128 E-1..E-3" by name (QE G-5).
- R-128-4 runs in the batch gate.

## Board
CAP-128: In Security/NFR -> Ready for UAT (owner: UAT Planner).
