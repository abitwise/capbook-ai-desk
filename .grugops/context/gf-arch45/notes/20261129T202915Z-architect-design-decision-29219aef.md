---
id: 20261129T202915Z-architect-design-decision-29219aef
kind: decision
by: architect-design
at: 2026-11-29T20:29:15.224Z
verified_by: 
confidence: high
refs:
  - ADR-0004
  - CAP-008
supersedes: 
seal: sha256:0c0b84e3a9b6e6b697d13da47b6ff0a3b14c645def6b37604651ca1d44a8f86e
---

Architect/Design, subtask gf-arch45, 2026-11-29. Ruling on CAP-008 QE gap 7 (engineer D1; context cap-008, note 20261129T201517Z-qe-e2e-observation-0beb91ac) and the Tech Lead's "Architect line" (note 20261129T202635Z-tech-lead-decision-78ba28ac, W gap 7). ADR-0004 amended in place, edits marked "(gf-arch45)": one Status line, two bullets under gf-arch24 item 2 "Paths listed in `.capdesk/install.json`", and the doctor paragraph (line 53).

## Ruling
1. An absent listed install path (lstat finds nothing, meaning of gf-arch21 item 3) gives one INSTALL_DRIFT naming that path, message `the installed file is missing`, INSTALL_DRIFT hint. This is the message at src/core/book/doctor.ts:134 on grugops/ticket-to-pr-CAP-008 (34d46ae). An lstat that fails with any other errno is not "nothing": it is the class `the installed file cannot be read (<ERRNO>)`, consistent with the cap-008-tl11 gap 1 ruling (locate: ENOENT only gives "missing").
2. A listed path that is not unchanged is not ignored. It gets its INSTALL_DRIFT, and the walk rules also apply at that path. A listed path not in the ledger state that is present with other bytes, or is not a regular file, gives TWO findings, both naming it: INSTALL_DRIFT and FILE_UNTRACKED (blocking or not by location, ADR-0011). An absent listed path gives no FILE_UNTRACKED (nothing is present).
   - Why two, not one: INSTALL_DRIFT says the adapter or kit no longer matches what generation wrote (ADR-0005); it is not book state, never blocks a write, and step 2a does not compute it (ADR-0011 lines 46, 61). FILE_UNTRACKED says a file changed outside the core is in the book. Folding it into INSTALL_DRIFT would let install.json exempt any bytes at a listed path from the out-of-band rules and from step 2a. A listed path is trusted only while its bytes match what generation recorded.
   - Rejected: one finding (INSTALL_DRIFT only). It needs a special case in the walk and opens the exemption above.
3. ADR-0004 line 53 now reads "the unchanged paths listed in `.capdesk/install.json` (gf-arch24 item 2)" (old wording struck through, marked gf-arch45).

## Clarification, not a change in what the tool refuses
Confirmed. doctor reports findings and refuses nothing. Item 2 (gf-arch24) already said "An unchanged path is ignored" and "other bytes gives INSTALL_DRIFT", and line 53 already carried the pointer "Read this paragraph under the gf-arch24 section below"; the CAP-008 Scope already says "unchanged paths listed". ADR-0011's blocking set is "minus the ignored paths of ADR-0004", so it follows item 2 as it stood since gf-arch24; no command gains a refusal, and step 2a (CAP-009) is not built. No new code, no new message class, no new finding code. The code on the ticket branch stays as built (D1); no follow-up change in doctor.ts.
- UNKNOWN - verify: whether any generated listed path lies under a core-managed location (where its FILE_UNTRACKED would block). Only CAP-041 builds install.json.

## ACTION BA/PM, CAP-008 criterion 4 (append after "...reports exactly that code and path.")
"For `INSTALL_DRIFT`, the fixture's `.capdesk/install.json` lists `AGENTS.md`, which is absent, and the finding's message is `the installed file is missing` (ADR-0004 gf-arch45). A listed file whose bytes changed is not ignored, so it gives `INSTALL_DRIFT` and `FILE_UNTRACKED`, both naming it."

## Not done
No ticket, board, queue or code edit; nothing committed. No Move line. QE re-review of CAP-008 can cite gf-arch45 for gap 7.
