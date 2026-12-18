---
id: 20261218T230544Z-ba-pm-decision-6ace6f1e
kind: decision
by: ba-pm
at: 2026-12-18T23:05:44.407Z
verified_by: 
confidence: high
refs:
  - CAP-152
  - CAP-041
  - CAP-043
  - CAP-168
  - CAP-169
  - CAP-170
  - CAP-045
  - CAP-031
  - CAP-046
  - FEAT-001
  - FEAT-008
  - ADR-0011
  - ADR-0026
  - 923afe36
  - d0802b7a
supersedes: 
seal: sha256:f9e5e66a0a51cb4c10ae2dbfbbac0151fd6ec8bcbc9622919140cbc27a9a4d1d
---

The owner's answers (note 923afe36) are written into seven tickets and two features. Nothing is committed. The board, `AGENTS.md`, ADR-0035 and every other file are untouched by this task.

## Changes, in the order of routing note d0802b7a
1. **CAP-152:** edits 1 to 5 of note 92e7def0, checked by script to be the note's exact text. Criterion 3: the `fixture:` lines are byte-identical "apart from the `builder N ms` time". Rechecked today: the branch's merge base with `main` is still 0bf5db89, the criterion 6 diff lists exactly the 4 files, and the two diffs that A1 and A2 call empty are empty.
2. **D-041-1 option A:** `adapter generate` still refuses on `CHAIN_BROKEN`, before the config check.
   - CAP-041: the scope line on the refusal order. No criterion changed.
   - FEAT-001: step 2a, refusal order step 3, and the `CHAIN_BROKEN` row of the findings table.
   - FEAT-008: the install order paragraph, the "where its refusals sit" row and the unknown-config-key row.
3. **CAP-043:** CAP-168 is on the M0 exit list (Dependencies). No criterion changed.
4. **CAP-170:** criterion 2 is struck. G1 counts as history; G2 is a known limit under Out of scope. Scope, D-170-1, dependency, NFR line, test notes and readiness follow.
5. **CAP-169:** criteria 2 and 4 are struck, and the kit naming rule is in the scope. Criteria 3 and 5 lost their references to criterion 2, as note 650d0a12 option A says. Scope, dependency, NFR line, priority and readiness follow.
6. **CAP-045 criterion 4:** `BLOCK_STALE` is now `BLOCK_OUTDATED`. **Only the name changes:** the criterion is about a stored pack whose `prices` moved, and the outcome stays exit 0 with a warning naming `prices`. That is D-31-1 option A's `stored` mode.
7. **CAP-031:** one dependency line: CAP-046 lands first, and the plan is against 10 block kinds, not 7.

Struck criteria keep their numbers. CAP-041, CAP-043, CAP-152, CAP-169 and CAP-170 also have a board note line inside the ticket. No column or status changed.

## Left open, for the Orchestrator
- **CAP-031 criterion 10** still says "each of the 7 M0 kinds", and the 2026-12-18 state lines in its scope still list 7. I left them, because only the dependency line was approved. They need a BA/PM edit before or with the plan. Criterion 16 can stay: it names the 6 valuation kinds, and note 56dab4a4 keeps those at six.
- **The old warning name** is still in FEAT-004 (line 91), FEAT-006 (lines 70, 81 and 110) and ADR-0002, 0003, 0010, 0015, 0017 and 0036. The feature files are BA/PM or System Analyst work, the ADRs the Architect's.
- **Titles:** CAP-169 ("between a file and a folder") and CAP-170 ("or a ref with a broken name") are now wider than their scope. I left them, because the board carries titles too.
- **CAP-169:** no source says which file holds the kit naming rule. The ticket leaves that to the plan.
- **CAP-170:** D-170-1 is answered, so nothing is listed as missing now. I did not run the Definition of Ready again, and the ADR-0026 clause is not applied yet. It stays in Backlog.
- The ADR-0011 and ADR-0026 text for D-041-1 was not in the ADR files when I looked. The tickets cite note 923afe36 instead.

No test was run.
