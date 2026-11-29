---
id: 20261129T104708Z-orchestrator-decision-b59cc223
kind: decision
by: orchestrator
at: 2026-11-29T10:47:08.938Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - NFR-14
  - CAP-060
  - CAP-061
supersedes: 
seal: sha256:d476538276e435e09f6b1c4e943bf4598667474cb80be53f6ed95ea424c03395
---

Risk acceptance under the owner's delegation, and board move, 2026-11-29. Security/NFR re-check cap-007-sec3 (note 20261129T104544Z-security-nfr-decision-8ec321b2): PASS (PASS_WITH_RISKS) at 2aa9217; R1 closed, R2 matches the ruling, no required fix. Gate at 2aa9217 per Security: lint, typecheck, build, licence check pass; vitest 1139/1139, 0 pending, 0 todo. macOS and Node 24.11 not run: UNKNOWN - verify.

Delegation applied: owner note 20261129T100240Z-orchestrator-decision-ecadf64c, owner's words "I allow you to do similar decisions 1, 2 and 3"; decision 1 included "accept all risks". Applied only to items Security rates low or informational. Risk owner: Olger Oeselg. Accepted:
- Writer residual (core caller skipping bookGate can append through a symlinked .capdesk): low, accepted WITH DEADLINE, verbatim from Security: "Before any change merges that lets core code open an existing book without going through the CLI bookGate. That means the first of: (a) a non-test caller of applyChanges, writeChangeSet on an existing book, readLedger, appendEntry or takeLock that is not reached only through a CommandSpec with opensBook: true; (b) a mutates: true, opensBook: false spec other than init; (c) an unattended, scheduled or monitor-profile run; (d) a src/index.ts export of any of those. That ticket's plan runs the notABook check in applyChanges before takeLock, with a core test showing an outside .capdesk copy byte-unchanged. Otherwise Security blocks it at high."
- N1 (lock.ts readFileSync follows a symlinked .capdesk/lock; FIFO or /dev/stdin hangs writes; availability only): low, accepted with the same trigger as the writer residual, at the latest before the first unattended run. Fix direction: O_NOFOLLOW|O_NONBLOCK, fstat regular-file check, bounded read.
- QE G1 (ELOOP INTERNAL_ERROR text names the book's own absolute ledger path): informational, accepted, no deadline; pointer for the next ADR-0007 amendment.
- QE G4 (.g + U+0130 + t/config; macOS folding UNKNOWN - verify): low, accepted on condition that one macOS CI test checks it before the first command that builds a path from caller or agent text.
- K4 record line (Security's request): owner-accepted K4 also covers QE G3 (gate-to-writer swap of .capdesk) and QE G2.
Deadline tracking: BA/PM subtask gf-plan23 records the writer-residual and N1 trigger and the G4 condition on a ticket, as K2 was tracked by CAP-061.
Move: CAP-007 In Security/NFR -> Ready for UAT. Branch grugops/ticket-to-pr-CAP-007 at 2aa9217 (23 commits ahead of main, 42 behind local main afbe11c; integration merge re-runs the gate). Waits for the owner's accept (UAT option A). Subtask cap-007-sec3 closed.
