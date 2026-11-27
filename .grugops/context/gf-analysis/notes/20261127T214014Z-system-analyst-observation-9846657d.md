---
id: 20261127T214014Z-system-analyst-observation-9846657d
kind: observation
by: system-analyst
at: 2026-11-27T21:40:14.859Z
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
  - FEAT-007
  - FEAT-008
  - ADR-0003
  - ADR-0004
  - ADR-0006
  - ADR-0007
  - ADR-0008
supersedes: 
seal: sha256:a02e1015bb13d6e7a63c71575de46a0619c55a67e8ebe9d8730df4b7b4673c0c
---

Open questions from the M0 behavior map, checked against ADR-0001 to ADR-0008. Each names who decides; none is guessed. SA-Q1 is BLOCKED (separate note). The rest block only the tickets they touch.

RESOLVED BY ADRs (no action)
- SA-Q9: one ledger entry per command, listing every file (ADR-0004).
- SA-Q12: a later verify of an old artifact passes with a STALE warning; inputs are immutable and addressable (ADR-0003, ADR-0006).
- SA-Q13: a conflicting price for the same date is refused, PRICE_CONFLICT (ADR-0006).
- SA-Q22: install files are ignored by doctor; drift shows as INSTALL_DRIFT (ADR-0004, ADR-0005).
- SA-Q26: an unknown symbol is unmappable, and the import is refused (ADR-0006). This leads to SA-Q27.
- Doctor exit code (2), context outside a run (stdout only), and required sections over budget (exit 2) are settled by ADR-0007 and ADR-0008.
- SA-Q4: answered in the gf-analysis decision note on owner confirmation. Its point 6 still needs BA/PM.

OWNER or BA/PM
- SA-Q2 What is the M0 "example book": an input fixture (preset choice + CSV export + prices) that setup turns into a book, or a ready book? Only the first gives setup real work. Also: setup re-run on an existing book.
- SA-Q3 Thesis lines are a setup output (design 8, 7.2), but dossiers are M1 (17). Proposed: M0 setup omits them.
- SA-Q5 Compliance timing: 6.3 says "before any artifact reaches the owner"; the order in 8 puts Compliance last, after the owner gates. Before each gate, or once at the end?
- SA-Q6 Invariant 5 (draft until approved) vs status gate "none". ADR-0006 stores the status pack in reports/ on submit. Confirm that this is intended for reports.
- SA-Q7 A held instrument has no price or FX at as-of: weights over the priced subset with coverage %, or refuse status?
- SA-Q8 A trade described in conversation: who supplies the cash change? The agent must not compute it (invariant 7). Also partial sells, and one version per confirmed batch.
- SA-Q11 After a strategy.md hand edit (OWNER_EDIT), what happens to policy fields whose cited sentence changed?
- SA-Q15 The inbox (FR-20, FEAT-011) is M1, but the M0 status pack shows "the inbox". Proposed M0 inbox = open unknowns + pending doctor findings.
- SA-Q16 Cash labels are M1. With excess_must_be_labelled true (in the M0 schema), every M0 status with excess cash shows an unlabelled-excess breach. Intended?
- SA-Q17 The "stale data" section has no thresholds in M0: ADR-0006 defers the policy monitoring block. Add stale_price_days and stale_positions_days to the M0 schema, or show dates without judging staleness?
- SA-Q20 FR-01 says preset OR interview; design 17 says one preset. Is the interview path in M0? It is not needed for the exit.
- SA-Q21 The manifest dispatch_mode is the Desk Lead's declaration; the core cannot observe spawning. Accept that the exit proves the declaration? (Design 15 judges on book state, which suggests yes.)
- SA-Q23 Prose numbers are unchecked in M0 (ADR-0003). Anti-goal 1 then rests on Compliance and agent evaluations, which have no milestone (gf-product item 4). Place early eval cases in EPIC-001?
- SA-Q24 Profile confirmation is needed in M0 setup (FR-01), but `profile propose/confirm` is in the M5 memory area. ADR-0006 submits the profile as an artifact; the confirmation follows the decision note.

ARCHITECT
- SA-Q10 With an out-of-band edit pending at interactive run start, or on a path a write targets: warn and continue, or refuse until adopt/revert?
- SA-Q14 How the source name for imports/mappings/<source>.yaml is chosen per import; where a version's as_of comes from (export date vs import date).
- SA-Q18 Compliance FAIL on a status pack already stored in reports/: mark it, supersede it, or leave it? The revision-loop bound, and what the owner is told.
- SA-Q19 A run left open after a crash; run start while another run is open.
- SA-Q27 NEW. ADR-0007 lists no command that writes instruments.yaml. Setup must create entries, and the owner must add an instrument after an import is refused for an unknown symbol.
- SA-Q28 NEW. The status-pack sections "what changed", "inbox" and "stale data" have no M0 block kind in ADR-0003. Add kinds such as a positions diff, stale dates and inbox counts, or rule those sections figure-free.
- SA-Q29 NEW (BA/PM with Architect). M0 manual-price typos have no correction path except out-of-band edit + adopt, which breaks later verify of older artifacts (BLOCK_INPUT_MISSING). See the gf-analysis decision note answering the Architect's items 5-7.
- Proposed rules for ADR-0004, UNKNOWN - verify: `ledger adopt` refuses immutable inputs and schema-invalid files.
Smaller UNKNOWN - verify items stay in the FEAT `## Behavior` tables: duplicate import rows, row currency mismatch, identical-content import, target-0 relative drift, an unsleeved instrument in the total, compute with no version, init on a non-empty directory, submit twice, the force-setting location, spawn failure mid-run.
