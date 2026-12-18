---
id: 20261218T230324Z-orchestrator-decision-923afe36
kind: decision
by: orchestrator
at: 2026-12-18T23:03:24.226Z
verified_by: human:Olger Oeselg
confidence: high
refs:
  - CAP-041
  - CAP-152
  - CAP-160
  - CAP-168
  - CAP-169
  - CAP-170
  - ADR-0011
  - ADR-0035
supersedes: 
seal: sha256:662ce65f01e7af2839c7eb21f9626f24d6d7cd78f24a6261578ab31723c2ae0c
---

Owner decisions, 2026-12-18 late evening (Olger Oeselg, in the Claude Code session). The Orchestrator listed six decisions with a recommendation for each and asked whether the owner agrees with all six. The owner's words: "yes agree, yes save any relevant info, handoffs are not needed, but session will autocompact very soon".

1. **D-041-1 (CAP-041, note 816fef2f): option A.** `adapter generate` refuses when the ledger is broken and writes nothing. This changes ADR-0011 (and the ADR-0026 text) as drafted in 816fef2f. Unblocks the S-1 fix.
2. **CAP-152 wording: approved.** Edits 1 to 5 of note 92e7def0 as written, and edit 6: criterion 3's `fixture:` lines are byte-identical "apart from the `builder N ms` time". Edit 4 makes criterion 5 easier to pass for prices-heap case 2; the owner was told.
3. **ADR-0035 §1.4: approved.** One sentence: the fixture cache also refuses a stored file or result that holds the checkout's path, and a result that holds the cache's own path. The code already does this.
4. **OQ-168-1: yes.** CAP-168 goes on the M0 exit list (CAP-043).
5. **OQ-170-1: yes.** Count G1 (commits only a detached worktree points to) as history; document G2 (broken ref names) as a known limit. Drops CAP-170 criterion 2; adds the ADR-0026 (gf-arch21) clause.
6. **OQ-169-1: no.** An upgrade does not replace a folder with a file of the same name. Drops CAP-169 criteria 2 and 4; adds a kit naming rule.

Not asked as a decision, stated as the Orchestrator's plan: the LOW spread gap of QE note ddc9ff41 is fixed inside CAP-160.
