---
id: 20261129T100837Z-system-analyst-observation-2922e7f5
kind: observation
by: system-analyst
at: 2026-11-29T10:08:37.976Z
verified_by: 
confidence: high
refs:
  - FEAT-003
  - ADR-0026
  - ADR-0006
supersedes: 
seal: sha256:dc7ce21789e7bb0c1f2eeca2117d1bac1bc6b73725170019532b69f35cbddc62
---

FEAT-003 behaviour rows aligned with the Architect's gf-arch25 rulings (follow-up to gf-analysis10 note 20261129T100703Z-system-analyst-observation-26f38bef). Only memory-bank/plans/features/FEAT-003.md was edited. Line numbers below are after the edit.

Rows changed:
- l.53: new marker "Lines updated 2026-11-29 (context gf-analysis11)".
- l.173 (REF_AMBIGUOUS row): the open item on the 64-bit prefix collision fixture (gf-plan16 open item c) is now marked settled. A real collision is not affordable (Tech Lead measurement, CAP-015 plan T2), so the read function takes an injected hash in tests, and the first case of CAP-062 criterion 6 runs with it. The byte-identical-copy case needs no collision. Source: CAP-062 test notes, and CAP-015 test notes (gf-plan20). This was a Tech Lead plan decision recorded by BA/PM, not an ADR ruling. The row carries a dated marker.
- l.174 (FILE_MODIFIED on a resolved version): the read-order sentence now reads "then REF_NOT_FOUND or REF_AMBIGUOUS only for a reference whose candidates are all intact (ADR-0026 gf-arch25, R3)". The "Open, UNKNOWN - verify" clause is replaced by the R3 ruling as written. A reference with a candidate that is not intact gets no REF_* error, whether its FILE_MODIFIED was reported at this reference or an earlier one. REF_NOT_FOUND in the read check is only for a full id whose candidates are all intact and none matches. So on a changed V1, `<V1 id16> <V1 full id>` gives exactly 1 error, FILE_MODIFIED at a. Cites CAP-062 criteria 1 and 7, and gf-plan16 open item b as closed. The row carries a dated marker.
- l.177 (code points in diff values): the UNKNOWN - verify on account ids is replaced by ADR-0006 gf-arch25 (CAP-015 R4). An account id is any non-empty string, kept exactly as written: no pattern, no trimming and no normalisation. So the case applies. Cites CAP-015 criterion 7, CAP-062 criterion 11, and CAP-015 open item a as closed. The row carries a dated marker.

Stale text seen but not edited (out of scope for this pass):
- FEAT-003 l.85, Result rule 5: "no account-id format rule exists (CAP-015 test notes)". ADR-0006 gf-arch25 now states the rule: any non-empty string. Owner: the next System Analyst pass.
- CAP-062 scope l.28: the read-order sentence "(FILE_MODIFIED once per file, then REF_NOT_FOUND or REF_AMBIGUOUS)" lacks the R3 qualifier. Its criteria 1 and 7 already follow gf-arch25. Owner: BA/PM.
- CAP-062 criterion 11, and CAP-015 criterion 7, still say "if account ids accept it". Both tickets' test notes record that the condition is met under ADR-0006 gf-arch25. Owner: BA/PM.

No ADR was edited. UNKNOWN - verify: none introduced.
