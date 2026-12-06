---
id: 20261129T182004Z-orchestrator-decision-db8f3fc0
kind: decision
by: orchestrator
at: 2026-11-29T18:20:04.634Z
verified_by: 
confidence: high
refs:
  - CAP-067
  - CAP-010
supersedes: 
seal: sha256:b369013ffc4674b4cb28819f9e95f2bc7780067156525e23cbe5843337180f13
---

Security/NFR result applied, 2026-11-29 (note 20261129T181910Z-security-nfr-decision-c0cd5e92; cap-067-sec closed). PASS_WITH_RISKS at 9389ded, with no required fix. N4 closes for readHeads and readVersion when CAP-067 merges. The CAP-070 open is confirmed in readBookFile. Merge order is free.
Decisions (under the owner's delegation; risk owner: the owner):
- R-067-1, MEDIUM: readVersion lists one problem per bad candidate with no cap, and the time is quadratic. Deadline (Security): fixed on main before CAP-010, CAP-017, CAP-020 or CAP-062 enters development. Ruling: FOLD the fix into CAP-067 as criterion 6, not a new ticket. CAP-067 must be on main before the same tickets anyway, and Ready for UAT is full until the owner pushes, so the round costs no calendar time. Route:
  1. the Architect confirms the form as an extension of gf-arch32 (stop after 200 problems, take the count from the directory listing, linear time), subtask gf-arch41;
  2. BA/PM adds criterion 6;
  3. the engineer builds it;
  4. delta QE and a Security delta on that diff.
- R-067-2, LOW: about 48 MiB transient per accepted 16 MiB read, and about 1.1 GB of heap for a 16 MiB parse; no memory NFR exists. Accepted, with the deadline that the Architect adds a peak-heap NFR target before the first CLI command that parses a stored version is pulled (CAP-010 first), ideally together with the owner's answer on P1. Same Architect subtask, gf-arch41. Not verified (Security): a stale lock after an out-of-memory abort in storeScopedVersion. gf-arch41 rules whether a test or a ticket is needed.
- INFO: readBookFile's default bound is the largest, so each new caller names its own bound. Carried into the CAP-010 plan refresh.
Moved In Security/NFR -> In Development (criterion 6 round).
