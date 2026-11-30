<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-093

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T08:57:44.618Z | decision | tech-lead | high |  | Tech Lead plan for CAP-093 (subtask cap-093-tl): R2, parseBook's own linear duplicate-key pass in place of yaml's quadratic `uniqueKeys` check, and K2, two keys of one map that read as the same JS key. Inputs: the ticket; BA/PM note 45a78e2f (gf-plan61); Architect note 251215a2 (gf-arch57) and its probes; ADR-0001 rows "YAML pass order", "YAML duplicate keys (R2)" and "YAML map keys (K1, K2)"; CAP-075 Security note 43a36607 (R2); the CAP-094 Tech Lead plan cce71516 (its seams). Code read at local main fbe71ac and on the CAP-075 branch (src at dab5a87; the branch head is now 7454167, which only re-bases tests). No code, board or queue was edited. |
| 2026-11-30T09:38:13.542Z | decision | software-engineer | high |  | CAP-093 implemented by cap-093-dev (senior) on branch `grugops/ticket-to-pr-CAP-093`, from local main ca872fe (CAP-075 K1 in the base). Head aeb5641. Not pushed, not merged. Plan followed: TL note 2405c523, Architect gf-arch59 note 4f211da2 (C11a/C11b), and the board-note shapes from CAP-075 QE G3 and the Security re-review. |
