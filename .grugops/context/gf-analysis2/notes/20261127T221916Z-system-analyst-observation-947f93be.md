---
id: 20261127T221916Z-system-analyst-observation-947f93be
kind: observation
by: system-analyst
at: 2026-11-27T22:19:16.607Z
verified_by: 
confidence: high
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
  - ADR-0009
  - ADR-0010
  - ADR-0011
  - ADR-0012
  - ADR-0013
  - ADR-0014
  - ADR-0015
  - ADR-0017
  - ADR-0018
  - ADR-0019
  - ADR-0020
  - ADR-0021
  - ADR-0022
supersedes: 20261127T221610Z-system-analyst-observation-5ced7aee
seal: sha256:644152432cf3f498bc8e81eb2c49dd2e3a38055acc83be3ff41b5089b7067238
---

Revised after gf-arch4 published ADR-0020 to ADR-0022; supersedes 20261127T221610Z-system-analyst-observation-5ced7aee. Status of every question in the first M0 behavior map (gf-analysis note 20261127T214014Z-system-analyst-observation-9846657d, and the BLOCKED note 20261127T214014Z-system-analyst-observation-fae98990). Checked against ADR-0001 to ADR-0022, the 16 owner decisions (context owner-decisions) and the final BA/PM answers (gf-tickets note 20261127T220440Z-ba-pm-decision-5a42c8cb). The FEAT `## Behavior` sections now carry each answer. "OD n" = owner decision n.

RESOLVED
- SA-Q1 refused import vs unknowns.yaml: no longer BLOCKED. BA/PM option (a) is confirmed by OD 8. A refused import writes nothing and lists every row with the add/map/retry commands. ADR-0006, ADR-0007 and ADR-0004 are amended.
- SA-Q2 example book: OD 9. Setup builds the book from the shipped inputs. Setup on a configured book offers status or update (BA/PM).
- SA-Q3 thesis lines: none in M0 (BA/PM).
- SA-Q4 confirmation storage: ADR-0012. The record lives in the gated write's ledger entry. Point 6 (BA/PM): the first policy is a creation, not a POLICY_CHANGE. Point 7: approval_mode chat only (ADR-0012).
- SA-Q5 Compliance timing: OD 10, before every owner gate. The mechanism is ADR-0021: run proposals, verdicts with items and gate, VERDICT_REQUIRED on the apply.
- SA-Q6 status pack without approval: intended. A failed pack stays in reports/ with its verdict (BA/PM; ADR-0013).
- SA-Q7 missing price/FX: OD 11 and ADR-0017. Last known price used with its date; never-priced holdings excluded; coverage shown as a count.
- SA-Q8 trade in chat: OD 12 and ADR-0018. The partial-sell cost basis is still open with the owner.
- SA-Q9 ledger granularity: ADR-0004.
- SA-Q10 pending out-of-band edit: ADR-0011. Writes are refused book-wide until adopt or revert.
- SA-Q11 strategy.md hand edit: no policy field changes; OWNER_EDIT blocks writes until adopted; Compliance may FAIL a citation (BA/PM; ADR-0011).
- SA-Q12 later verify of old artifacts: ADR-0003, refined by ADR-0010 (stored refs give INPUT_MISSING, derived refs give a STALE warning).
- SA-Q13 conflicting price: PRICE_CONFLICT (ADR-0006). Correction via --correct (ADR-0015).
- SA-Q14 source name and version as-of: ADR-0014.
- SA-Q15 M0 inbox: open unknowns only (BA/PM). Doctor findings are excluded (ADR-0011), and missing prices are not unknowns (ADR-0017).
- SA-Q16 unlabelled excess: OD 13 and ADR-0017. Default false.
- SA-Q17 stale thresholds: OD 14, ADR-0017 and ADR-0010 (7 and 45 days, status column). The reading "flagged stale only past the threshold" awaits owner confirmation (ADR-0017).
- SA-Q18 Compliance FAIL on a stored pack: ADR-0013 (supersedes, bound of 3, finish outcome, closing message).
- SA-Q19 open runs: ADR-0013 (one open run, abandon, no expiry).
- SA-Q20 interview path: OD 15. Moved to M1 (FEAT-041, EPIC-002).
- SA-Q21 dispatch_mode is the Desk Lead's declaration: accepted (BA/PM).
- SA-Q22 install files: ignored by doctor, INSTALL_DRIFT, non-blocking (ADR-0004, ADR-0005, ADR-0011).
- SA-Q23 prose figures: OD 16 and ADR-0019 (M0 eval cases with figures_from_core, outside verify).
- SA-Q24 profile confirmation: ADR-0012 approval record at setup; profile propose/confirm stays in M5 (BA/PM).
- SA-Q25: never issued (numbering gap in the first map).
- SA-Q26 unknown symbol: ADR-0006, plus the ADR-0007 refusal contract.
- SA-Q27 instruments.yaml writer: ADR-0009 `instruments set`.
- SA-Q28 status-pack block kinds: ADR-0010 (changes, stale, inbox; nine required blocks enforced by verify).
- SA-Q29 price typo: ADR-0015 `prices set --correct`, in EPIC-001 as CAP-045 (BA/PM).
- Proposed adopt rules: ADR-0011 (stricter than proposed).
- Smaller items: identical-content import (ADR-0014: NO_CHANGE, or a new version with a later as-of); target-0 sleeve (absolute band only, BA/PM); unsleeved instrument in the total (counts, plus a gap, BA/PM); required sections per artifact kind (ADR-0010); routing of a missing workflow and of status before setup (BA/PM).

RESOLVED AS BEHAVIOUR, ERROR CODE STILL UNNAMED (Architect)
- Duplicate import rows: refused.
- Row or price currency differing from the master: refused. ADR-0018's CURRENCY_MISMATCH is the candidate code.
- `init` on a non-empty directory: refused.
- `--book` not a book: exit 2.
- compute with no position version: exit 2.
- The same bytes submitted twice in one run and kind: refused.
- `ledger adopt` on a path with no pending finding: refused per ADR-0011, but no code is named.

RESOLVED IN gf-arch4 (ADR-0021 is listed under SA-Q5 above)
- Force-setting location and values: ADR-0020 (config `dispatch: auto|role-load`, set via `init --dispatch` or adopt).
- What verify counts as a mention: ADR-0022 (the token `capdesk:<kind>/<id>`).

STILL OPEN, carried into the gf-analysis2 open-questions note
- Install order (init, then adapter generate, then setup) and confirming that missing prices are never written to unknowns.yaml: both still pending in gf-arch4, with no note yet.
- Role/workflow pair not served by `context` (Architect).
- Spawn failure mid-run: deferred by CAP-042. The M0 behaviour inside the failing run is UNKNOWN - verify (BA/PM).
