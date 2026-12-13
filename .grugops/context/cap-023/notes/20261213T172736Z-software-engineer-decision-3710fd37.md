---
id: 20261213T172736Z-software-engineer-decision-3710fd37
kind: decision
by: software-engineer
at: 2026-12-13T17:27:36.462Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - ADR-0017
  - NFR-01
  - NFR-15
  - FR-04
  - branch:grugops/ticket-to-pr-CAP-023
  - 20261213T105027Z-tech-lead-decision-75c472fb
  - 20261213T171800Z-orchestrator-decision-7e0ccfbc
supersedes: 
seal: sha256:09f38ec70510b062d54312ea4bf7cbeddb1330071d0fc86afa4fb4e263ab40fe
---

# Software Engineer: CAP-023 build choices and deviations from plan 75c472fb

- **E-1 check form (deviation).** The plan expected the golden JSON diff to only add lines and commas. The three .golden.json files are one canonical JSON line each, so the line diff is one replaced line. Checked structurally instead: each new file, parsed, equals its 9778bf7e form once only the decision 15 additions (`concentration`, `exposure_gaps`, the three `limits` fields, `sector`/`country` null on each breach) are removed. All three EQUAL. `example.golden.txt` only adds lines (41); every existing line keeps its bytes.
- **Example book figures, hand-checked:** sector names 86.53% + Cash (no sector) 5.66% = coverage 92.19% = 100% minus BOND-EUR-CORP's 7.81% weight; non-base 61.47% = currency coverage 92.19% minus EUR 30.72%. Limits 30/50/75; no concentration breach.
- **Criterion 17 book (plan left the figures open):** V 10000.00, sleeves equity 0.6 / em 0.1 / bonds 0.3, abs 5 pp, rel 25%, cap 0.5, floor 0.005 with labels required, sector max 0.2, country max 0.5, non-base max 0.5. T1 6600 (equity; Technology, US, USD), E1 700 (em; energy, DE, EUR), B1 2600 (bonds; energy 0.6 / financials 0.4, FR, EUR), EUR cash 100. Drifts +6 pp/10%, -3 pp/-30%, -4 pp/-13.33%; energy 2260 = 22.60%; exactly the eight breaches.
- **Repeated id in `command.ts`:** each dimension takes the last entry that carries that map, as `sleeveOf` does (plan T3). No test pins it (Orchestrator 5fc66696).
- **Map pair order:** `concentrationFigures` does not re-sort pairs. Each pair adds to a different name, so the order of pairs inside one map cannot change any total; the determinism case shuffles pair order to show it.
- **Domain:** `cashW` (C / V) is now a side with a `cash` sleeve too (decision 15). It equals the cash sleeve's own weight when no instrument sits in that sleeve, so no CAP-022 output changed.
- **Heavy file:** a copy of the CAP-022 builder with only the master swapped to the gap-free block master (dist `stringifyBook`, 1024 per block), the most entries within PARSE_WORK_MAX and VERSION_FILE_MAX_BYTES, asserted before the run (within both; one more is over one of them). CAP-022's `warnings: []` and summary checks are kept; concentration null-ness and currency name count are recorded in `annotate`, not asserted. The 1280 MiB headroom run is to be done from a throwaway copy, so no heap knob is committed (I dropped an env knob I had drafted).
- **Docs:** the `compute` header now cites decisions 8 to 15.
