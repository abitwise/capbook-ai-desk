---
id: 20261129T100703Z-system-analyst-observation-26f38bef
kind: observation
by: system-analyst
at: 2026-11-29T10:07:03.986Z
verified_by: 
confidence: high
refs:
  - FEAT-003
  - CAP-062
  - CAP-015
supersedes: 
seal: sha256:596441c2b35f0d65e8a397527f69c470128479a1835057f280beec31756b72ee
---

FEAT-003 citations retargeted from CAP-015 to CAP-062 after the gf-plan20 split. Only ticket and criterion citations were changed; no behaviour statement was edited. Mapping source: the CAP-062.md "Map from the old CAP-015 numbers" line and the CAP-015.md pointer list ("Moved to CAP-062 criterion N").

Rows changed (memory-bank/plans/features/FEAT-003.md, line numbers after the edit):
- l.46 Tickets list: CAP-062 added ("cut from CAP-015, context gf-plan20").
- l.52 new "Lines updated 2026-11-29 (context gf-analysis10)" marker.
- l.77 `positions diff` heading: "CAP-015" -> "CAP-062, on CAP-015's stored-version read and diff function".
- l.78 Forms rule 1: "(CAP-015 scope)" -> "(CAP-062 scope)".
- l.83 Result rule 4: CAP-015 criterion 4 -> CAP-062 criterion 2.
- l.154 no-argument case: "CAP-015 scope, criterion 4" -> "CAP-062 scope, criterion 2"; data shape CAP-015 criterion 13 -> CAP-062 criterion 8.
- l.155 two versions: CAP-015 criterion 4 -> CAP-062 criterion 2.
- l.157 same version twice: CAP-015 criterion 15 -> CAP-062 criterion 9.
- l.160 one argument: CAP-015 criterion 8 -> CAP-062 criterion 3.
- l.162 --as-of: "The CAP-015 command spec" -> "The CAP-062 command spec".
- l.166 no head: CAP-015 criterion 9 -> CAP-062 criterion 4.
- l.167 parent: null: CAP-015 criterion 16 -> CAP-062 criterion 10.
- l.169 REF_NOT_FOUND: CAP-015 criteria 9 and 10 -> CAP-062 criteria 4 and 5.
- l.170 REF_MALFORMED: CAP-015 criterion 10 -> CAP-062 criterion 5.
- l.171 accepted forms: CAP-015 criterion 10 -> CAP-062 criterion 5.
- l.172 REF_AMBIGUOUS: "CAP-015 registers the code" -> "CAP-062 registers the code" (CAP-062 scope "Codes this ticket registers"); CAP-015 criterion 11 -> CAP-062 criterion 6.
- l.173 FILE_MODIFIED on a resolved version: now cites both, "CAP-015 criterion 3, the head and parent half; CAP-062 criterion 1, the reference half" and "CAP-015 criteria 3 and 12, library form; CAP-062 criteria 1 and 7, command form".
- l.174 FILE_MISSING head/parent: "CAP-015 criterion 12, library form; CAP-062 criterion 7, command form".
- l.175 state.yaml hand edit: CAP-015 criterion 18 -> CAP-062 criterion 12; the malformed/missing state.yaml clause cites "CAP-015 criterion 12, library form; CAP-062 criterion 7, command form".
- l.176 code points in diff values: "for criteria 7 and 17" -> "for CAP-015 criterion 7 and CAP-062 criterion 11".

Kept with CAP-015 (diff function, version read, writer): l.84 (account-id format, CAP-015 test notes), l.86 stored-version read (criterion 3), l.158 same rows later as-of (criterion 14), l.159 string equality (criteria 5 and 14). Historical markers l.50 and l.51 left as written.

Stale behaviour text seen but not edited (out of scope for a citation pass; a later SA pass should align with gf-arch25):
- l.172 still says "Open: how the 64-bit prefix collision fixture is built ... owner the Tech Lead"; CAP-062 test notes record the injected-hash answer.
- l.173 still carries "Open, UNKNOWN - verify: whether a REF_* error follows FILE_MODIFIED ..."; ADR-0026 gf-arch25 ruled no REF_* error for a reference whose candidates are not intact (CAP-062 criteria 1 and 7 assert exactly 1 error). The read-order sentence "then REF_NOT_FOUND or REF_AMBIGUOUS" in that row should be re-read against gf-arch25.
- l.176 still says account-id code points are UNKNOWN - verify; ADR-0006 gf-arch25 rules an account id is any non-empty string (CAP-015 and CAP-062 test notes).

UNKNOWN - verify: none; every CAP-015 citation in a command row mapped through the CAP-062 map.
