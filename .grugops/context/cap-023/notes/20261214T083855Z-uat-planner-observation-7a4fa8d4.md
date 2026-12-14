---
id: 20261214T083855Z-uat-planner-observation-7a4fa8d4
kind: observation
by: uat-planner
at: 2026-12-14T08:38:55.165Z
verified_by: 
confidence: high
refs:
  - UAT-CAP-023
  - CAP-023
  - EPIC-001
  - FEAT-004
  - FR-04
  - NFR-01
  - NFR-15
  - ADR-0017
  - R-023-1
  - memory-bank/plans/uat/UAT-CAP-023.md
  - branch:grugops/qe-CAP-023
  - branch:grugops/ticket-to-pr-CAP-023
  - commit:27fc430f
  - commit:baa7e488
  - 20261214T082130Z-orchestrator-decision-3801b52d
  - 20261214T083343Z-orchestrator-decision-a4a4080a
  - 20261214T081838Z-security-nfr-decision-bc401e1a
  - 20261214T081855Z-security-nfr-observation-c20789d1
  - 20261214T081040Z-qe-e2e-decision-3c3dac0b
  - 20261214T012443Z-software-engineer-observation-f48355af
  - CAP-128
supersedes: 
seal: sha256:1b75971a032b023060b9e62a813fa77f7b53917e2711722b846c00a0fc1914e5
---

# UAT Planner: UAT-CAP-023 pack for candidate 27fc430f (artifact pointer)

Task cap023-uat, routing 3801b52d, 2026-12-14 (UTC). Pack: `memory-bank/plans/uat/UAT-CAP-023.md`, ref UAT-CAP-023. Candidate `27fc430fd8bf0054e9342f3947bf79ad06134f7d` on `grugops/qe-CAP-023`. Its product head is `baa7e48817f11666651df5f4660fc3f939f45ff7` on `grugops/ticket-to-pr-CAP-023`, and QE adds two test files only. Accepting human: Olger Oeselg (owner). No agent signs.

## Scenarios (15; U15 optional)
- U1 setup: git archive, npm ci, build.
- U2 example book loaded.
- U3 example concentration equals example.golden.txt except the helper's positions id; coverage 92.19% with BOND-EUR-CORP the one gap; criterion 16 line (c2, c16).
- U4 byte-equal JSON across runs, TZ/locale and the readonly profile; compute writes nothing (NFR-01).
- U5 no sector map is a gap (80.00%, 1 gap); a never-priced fund is not a gap (c1, c12).
- U6 USD cash under USD at 10.00%; a fund whose master currency is USD with no currency map is a currency gap, non-base 9.09% (c8, c10).
- U7 the cash lines are their own field at 5% and 60%, under 50% limits, with no breach (c9).
- U8 sector 40.00% and 30.01% breach, 30.00% does not (c3, c4).
- U9 at the limit no breach; non-base sum 20.01% is one breach with no per-currency breach; DE 80.01% is one country breach (c5, c13).
- U10 constructor, toString, energy at 0, Technology and technology (c6, c19).
- U11 V = 0: concentration null, gaps listed, same data keys; V 1000: coverage -400.00% (c14, c18).
- U12 a share out of range: second fixed message, gaps listed (c15).
- U13 INFO-2: the cash line alone out of range in a cash-sleeve book. Contrast: local main f77493e4 shows weights for the same book.
- U14 criterion 17 book through the CLI: equal to concentration.golden.txt except the positions id (the policy id matches); 8 breaches in order, six fields each (c17).
- U15 (optional) six test files one at a time, 75/75.
- Evidence only: c7 (heavy child, engineer f48355af), c11 and the count rule (QE CLI cases).

## Limitations (L1 to L10)
- L1: R-023-1 LOW, accepted under ecadf64c, owner risk owner, on the condition of the pre-merge heap probe (Security c20789d1; build routed as cap023-dev3, a4a4080a; full-size run by the Orchestrator under the lock after batch 47). A 1536 MiB abort is an NFR-15 finding for the Architect; a 1280-only abort is an owner item.
- L2: INFO-2, the cash-sleeve cash line in the share domain (ADR-0017 line 247). Fails safe. U13 shows it.
- L3: CAP-128 G-3 / QE G-4 / INFO-3. A repeated id is merged per dimension at this candidate; CAP-128 R1 makes it unreachable. Read-only `git merge-tree` of 27fc430f with grugops/integration-batch-47 (b2eff887) and with grugops/qe-CAP-128 (024a44da) gave exit 0 with no conflict. The compute cases on a tree that has both: UNKNOWN - verify, at the batch gate.
- L4: E-1..E-5 by name before merge.
- L5: QE G-1 to G-3.
- L6: INFO-1.
- L7: as-designed surprises.
- L8: out of scope.
- L9: compliance via CAP-068 C5 (d21d5905).
- L10: zsh and macOS not rehearsed.

## Before merge
1. The answer.
2. "CAP-023 E-1..E-5" by name. `git diff --stat e906931a baa7e488` on the 8 E-files gives 8 files, 139 insertions and 16 deletions, which equals the sum of E-commits 614c7091, d53ff5ad, 75ea9a3f, 8c317cee and 31e3ec71. No other non-merge commit touches those files (0773d313 adds the new golden pair).
3. The R-023-1 probe.
4. The gate twice with the QE files.
5. The CAP-128 tree.
6. Drift.
7. Hosted CI incl. macOS.

## Acceptance question (verbatim in the pack)
"Olger, do you accept CAP-023 (compute: concentration by sector, country and non-base currency, each with its coverage and every gap listed, and the three concentration limits) at candidate 27fc430fd8bf0054e9342f3947bf79ad06134f7d on grugops/qe-CAP-023 (product head baa7e48817f11666651df5f4660fc3f939f45ff7 on grugops/ticket-to-pr-CAP-023), on the evidence of scenarios U1 to U14, with limitations L1 to L10 (R-023-1 accepted LOW on condition that the heap probe runs before merge; INFO-2, the cash line in cash-sleeve books, as designed; CAP-128 G-3/G-4, the compute tests still to run on the tree that holds both tickets)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell. Sign "CAP-023 E-1..E-5" on a separate line."
