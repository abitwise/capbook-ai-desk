---
id: 20261214T091736Z-orchestrator-decision-483f7879
kind: decision
by: orchestrator
at: 2026-12-14T09:17:36Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - cap030-arch
  - effb19b4
  - D-030-1
  - D-030-2
supersedes: 
seal: sha256:46c25e2414c2a278b97509f25da7bab458f4726627d0014c624b221cbef84e50
---

Tech Lead plan effb19b4 received (provisional senior, sum 11 -> 10 once ruled; no split; E-1 book.test.ts command table, E-2 out-of-band-read.test.ts timeouts; 4 lock runs; base: main after CAP-023 merges). Blocked on design: routing cap030-arch -> grugops-architect-design to rule D-030-1 (encoding of non-integer exposure shares in the canonical JSON hashed for the `instruments=` ref, ADR-0010 / ADR-0002 rule 4; options A Number::toString as a string (TL recommends), B YAML source text, C fixed precision) and confirm D-030-2 (one command per kind, unknown kind -> existing COMMAND_UNKNOWN, no new code). New ADR decisions or pointers are within the overnight delegation; do not change accepted decision text - if a ruling needs that, write the draft and flag it for the owner. Consider CAP-031's verify rebuilding the ref byte for byte and cross-platform determinism (NFR-01). Record in the ADR(s) and a decision note; Board line on CAP-030 (stays Ready until CAP-023 merges). Stage only own paths; leave queue files to the Orchestrator.
