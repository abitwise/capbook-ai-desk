---
id: 20261129T120621Z-orchestrator-decision-5b0d99f3
kind: decision
by: orchestrator
at: 2026-11-29T12:06:21.844Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - CAP-065
  - CAP-067
supersedes: 
seal: sha256:901fa789de03146fa973fc58deb663854f3f6d6d7a9116be989e6c12cb511b36
---

Tech Lead amendment accepted, 2026-11-29 (note 20261129T120538Z-tech-lead-decision-9fc78faf; cap-008-tl8 closed). Security gf-sec1 section 4 taken in full: every git call contained in git.ts (no message, stderr or argv kept), blob id from ls-tree checked against a fixed hex pattern before cat-file, cat-file maxBuffer 64 MiB, gitRead refusal with fixed text, one GIT_FAILED, seam and forged-ledger tests. 12 of 14 planned fs/child_process calls take book text; none uncontained. So the S1 trigger 4 match is cleared in plan: CAP-065 is not a prerequisite of CAP-008 while section 4 holds; Security re-checks at the CAP-008 review. Sum 10, senior. Start rule: CAP-007, CAP-066 and CAP-015 all on main. Merge note: CAP-008 and CAP-067 both add the readBookFile size limit; the second to land rebases. Queued, not dispatched: BA/PM gf-plan32 (CAP-008 Dependencies line now resolved; CAP-010 open trigger-4 sentence -> no match) and Architect gf-arch35 (install.json read bound, low priority).
