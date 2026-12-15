---
id: 20261214T223850Z-software-engineer-decision-d4ec2d41
kind: decision
by: software-engineer
at: 2026-12-14T22:38:50.510Z
verified_by: 
confidence: high
refs:
  - CAP-158
  - 337497c3
  - 7669b060
  - CAP-112
  - CAP-144
supersedes: 
seal: sha256:1ddffc0fb1c5505f2e1889d647b57d5d0c5cd4cdb9cc7816a0d1223fbb34225e
---

CAP-158 candidate (steps 1, 4, 5 done; lock-bound steps open). Branch grugops/ticket-to-pr-CAP-158 (local, not pushed), worktree /tmp/capdesk-cap158, head 5335f2b4bacba3b21aa2f1bf9c4ec2ceded56667, base local main 2b6378da (docs-only above 9f8e8586; the six file blobs match the ticket: 90da02bb, fb0a0ad5, 274fcbef, db7376c6, 7f54f288, 0e8d4e71). Six commits, one per E-line, each a trailing '  }, 10_000);' on the old '  });' close, no line moved: E-1 bd60165b test/cli/run.test.ts:399 (close 414); E-2 7f094e29 test/cli/out-of-band-write.test.ts:356 (close 371); E-3 29937fa8 test/core/book/cap060-gap2.test.ts:123 (close 143); E-4 df0e9fda test/cli/compute.test.ts:793 (close 816); E-5 d0e02f51 test/cli/cap008-doctor-qe2.test.ts:423 (close 447); E-6 5335f2b4 test/cli/run-faults.test.ts:96 (close 105). Message form: 'test(CAP-158): E-n <file>:<line> timeout 10_000 (owner sign-off pending)'. The old it() text of each matched the Scope before the edit. T = 10_000 is the Tech Lead's expected value from the hosted times alone; it is NOT confirmed by criteria 1 and 2 until the 30 alone runs are done (lock-bound). Owner must sign CAP-158 E-1..E-6 by name before merge (ADR-0001 gf-arch72); under the Split rule an unsigned line is dropped with its one commit. No artifact-ref note yet: it needs sha, gate_run and content_hash from the gate, which has not run; the Orchestrator or I publish it after the gate. Lock-bound script (not run): /tmp/claude-1000/s/316987055407/scratchpad/cap158-dev/lockrun.sh.
