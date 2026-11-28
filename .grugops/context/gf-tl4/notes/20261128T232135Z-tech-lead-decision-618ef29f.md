---
id: 20261128T232135Z-tech-lead-decision-618ef29f
kind: decision
by: tech-lead
at: 2026-11-28T23:21:35.387Z
verified_by: 
confidence: high
refs:
  - CAP-058
  - CAP-059
  - CAP-052
  - CAP-007
  - 20261128T232028Z-tech-lead-decision-4803754f
  - 20261128T232028Z-tech-lead-decision-ac0e534f
  - 20261128T232028Z-tech-lead-decision-615a1860
supersedes: 
seal: sha256:614ed2c605f73a5745e37660025435adcf164213af8a196cb7c3bbee6a343fab
---

Tech Lead, subtask gf-tl4, 2026-11-28. Workflow 04 step 2 plans for the three Ready for Dev tickets. The full plans are in the ticket contexts; this note only indexes them for the subtask folder.

- CAP-058: mid, `grugops-software-engineer-mid`, sum 6 (F1 1, F2 0, F3 2, F4 1, F5 1, F6 1), 3 tasks. Plan note 20261128T232028Z-tech-lead-decision-4803754f (context cap-058).
- CAP-059: mid, `grugops-software-engineer-mid`, sum 2 (F1 0, F2 0, F3 1, F4 0, F5 1, F6 0; rule 4, F3 = 1 rules out junior), 3 tasks. Plan note 20261128T232028Z-tech-lead-decision-ac0e534f (context cap-059).
- CAP-052: mid, `grugops-software-engineer-mid`, sum 7 (F1 1, F2 0, F3 2, F4 1, F5 1, F6 2), 6 tasks. Plan note 20261128T232028Z-tech-lead-decision-615a1860 (context cap-052).

Parallel safety: all three can be developed at once. CAP-058 shares no file with the others. CAP-059 and CAP-052 share eslint.config.js and are split by hunk: CAP-059 changes only the global ignores object (prettier form), CAP-052 changes the arrays, tier() and tier calls and appends L4 at the end, and never touches the ignores object or its comment. Recommended merge order CAP-059 first; the second lander rebases and reruns the full gate.

CAP-007: CAP-052 does not wait for it. No shared file; CAP-007 head ff1d081 lints clean under a CAP-052 prototype config and passes the B1/B2 checker. CAP-007 moved to Blocked during this task (Security/NFR R1/R2, hand-off 20261128T231835Z-tech-lead-decision-4a25662a); that fix round uses node:fs lstat and O_NOFOLLOW in src/core/book, which no CAP-052 entry bans.

Ticket bodies: a "## Tech Lead plan" section appended before "## Trace" in CAP-058.md, CAP-059.md and CAP-052.md. The invisible-set grep -P over the three tickets prints 0 lines; no literal backslash-u text and no C0 control other than tab and LF.
