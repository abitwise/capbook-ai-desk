---
id: 20261129T142409Z-orchestrator-decision-553cdbf7
kind: decision
by: orchestrator
at: 2026-11-29T14:24:09.418Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - ADR-0004
supersedes: 
seal: sha256:8fe930626d40bec4d5e47cad9e1521fd48da921d52df4079a8baa8ede4e84cf3
---

Routing after gf-plan34 (BA/PM note 20261129T142344Z-ba-pm-decision-4238a8dd), 2026-11-29. Accepted. CAP-008 gains criterion 29 (ADR-0004 gf-arch35: a 65537-byte install.json gives exactly one INSTALL_DRIFT with the fixed message, at most 65537 bytes read, no listed path read; the boundary at 65536 bytes checks as usual). Criteria 1-28 unchanged. Ready for Dev check PASS; size L, senior, sum 10, P1 unchanged. The CAP-041 measurement point is in Test notes, non-blocking. Next: Tech Lead cap-008-tl9 maps criterion 29 into T6, replacing cap-008-tl8's "T6 passes no limit", and notes that the declined split line would put 29 with the non-git half. gf-plan34 closed.
