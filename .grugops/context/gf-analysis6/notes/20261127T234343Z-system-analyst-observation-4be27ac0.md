---
id: 20261127T234343Z-system-analyst-observation-4be27ac0
kind: observation
by: system-analyst
at: 2026-11-27T23:43:43.869Z
verified_by: 
confidence: medium
refs:
  - EPIC-001
  - FEAT-001
  - FEAT-002
  - FEAT-003
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - FEAT-008
  - ADR-0005
  - ADR-0007
  - ADR-0020
  - ADR-0021
  - ADR-0025
  - ADR-0026
  - CAP-017
  - CAP-020
  - CAP-022
  - CAP-024
  - CAP-034
  - CAP-038
  - CAP-041
  - CAP-048
supersedes: 20261127T230452Z-system-analyst-observation-cdd7c710
seal: sha256:d403678b4507c6d3a069f0e20036f4f6d21f184efebf5fa5e58d268690d5a544
---

Open questions after gf-analysis6. This replaces the open list in gf-analysis5 note 20261127T230452Z-system-analyst-observation-cdd7c710. Items from that note not listed here are unchanged. Nothing here is guessed.

RESOLVED. Each is folded into the FEAT `## Behavior` text.
- SA-Q44, where the config check sits. ADR-0026 section "Where the config check sits" (gf-arch10), with pointers in ADR-0020 rules 1 and 3, ADR-0011 and ADR-0024. Writes: after OUT_OF_BAND_PENDING, as the first check of step 3. Reads: after the scan, and the read refuses with the warnings kept. doctor never refuses. Folded into FEAT-001 (order and case rows), FEAT-004, FEAT-005 and FEAT-008.
- SA-Q46, missing required flag. FLAG_MISSING (ADR-0007 gf-arch10): a usage check from argv, with field = the flag name. A requirement that depends only on other flags is still FLAG_MISSING. *_REQUIRED codes depend on the book. Folded into FEAT-006 (submit without --run on the apply, --kind, --role), FEAT-004 (prices set), FEAT-005 (--workflow), FEAT-003 (--account), FEAT-008 (--harness) and FEAT-001.
- SA-Q42, REVISION_LIMIT scope. BA/PM chose per revision scope (gf-plan4 note 20261127T231311Z-ba-pm-decision-b679caac). ADR-0021 rule 7 is amended in gf-arch12, with the mapping scope read from the new proposals[].source field (ADR-0025, ADR-0006, ADR-0013). Folded into FEAT-005, FEAT-006, FEAT-002 and FEAT-003.
Also closed and folded: SA-Q35 (owner 7A, one cycle per account) in FEAT-002 and FEAT-003. The both-heads rendering (ADR-0026 gf-arch12, policy first) in FEAT-005, FEAT-006 and FEAT-004. `positions close` deferred to M1 (gf-plan4) in FEAT-003. Spawn failure mid-run (gf-plan4) in FEAT-007 and FEAT-008.

STILL OPEN
- SA-Q45 (owner). Is the cash sleeve flagged on drift? Unchanged. gf-plan5 isolated it to the marked line in CAP-022 criterion 8. The example book does not depend on it.

NEW
- SA-Q47 (Architect; then BA/PM for CAP-041 criterion 1; medium, a test-visible contradiction). The `adapter generate` target refusal disagrees with the ADR-0026 refusal order.
  ADR-0005 rule 2 (and FEAT-008, CAP-041 scope and criterion 1) says the writer refuses with exit 2 ADAPTER_TARGET_REFUSED unless the target (`--book`) holds `.capdesk/config.yaml`, and refuses a target inside this repository. ADR-0026 (gf-arch8) makes NOT_A_BOOK step 2 for every command except init, --version and --help. A directory is a book only when `.capdesk/ledger.jsonl` exists.
  So:
  (a) A target inside this repository, or any non-book directory, gets NOT_A_BOOK, not ADAPTER_TARGET_REFUSED. CAP-041 criterion 1 would fail as written.
  (b) A book whose config is missing gets CONFIG_INVALID with no field at the config check that adapter generate now runs (gf-arch10), not ADAPTER_TARGET_REFUSED.
  (c) Where the `.grugops/`-ancestor check sits in the order (before or after NOT_A_BOOK and the config check) is not stated. It is the only case where ADAPTER_TARGET_REFUSED stays reachable for a real book.
  Options: exempt adapter generate's target check from step 2 and run it first; or keep the ADR-0026 order, narrow ADAPTER_TARGET_REFUSED to the `.grugops/` ancestor (and to a book inside this repository), and have CAP-041 criterion 1 expect NOT_A_BOOK for a non-book target.
- SA-Q48 (Architect, low). Inside step 3, does a command stop at its first failing check or list every failing check? ADR-0026 fixes the errors[] order only for POLICY_HEAD_NONE / POSITIONS_HEAD_NONE and says the general order is not decided. ADR-0007 lists every failing row of an import.
  Undefined cases with test-visible outcomes:
  (a) run start without --dispatch under `auto` while a run is open: DISPATCH_REQUIRED, RUN_OPEN, or both (CAP-024).
  (b) An import dry run whose (positions, account) scope is at REVISION_LIMIT and whose file also has an unmapped row: REVISION_LIMIT, ROW_UNMAPPED, or both. The (mapping, source) scope is known only after rows resolve (CAP-048, CAP-017).
  (c) APPROVAL_REQUIRED together with VERDICT_REQUIRED on a gated apply.
  Recorded in FEAT-001.

FOLLOW-UPS FOR BA/PM (not questions; these are folds of decisions already made)
- CAP-017 and CAP-020: the apply without --expect-head is FLAG_MISSING with field expect-head under the ADR-0007 gf-arch10 rule ("the command ticket that owns the flag states the condition"). Neither ticket states it yet.
- CAP-038 and CAP-034: the gate-2 breach-not-a-FAIL rule, as BA/PM's own gf-plan5 note already lists.

FOR THE ARCHITECT (tidy, not a contradiction)
- ADR-0026 "What these do not change" still says the compute refusal with no policy head is an Architect default that BA/PM may change. BA/PM kept it (gf-plan4 decision 1).
