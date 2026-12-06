---
id: 20261130T022634Z-orchestrator-decision-fea27cc1
kind: decision
by: orchestrator
at: 2026-11-30T02:26:34.887Z
verified_by: 
confidence: high
refs:
  - CAP-087
  - NFR-14
supersedes: 
seal: sha256:1ad7a27599c6de0cb76c3d9965ca0d8ff900bb05de1d762caa1bd6ff618c40c1
---

CAP-087 accepted, 2026-11-30. Security PASS_WITH_RISKS (note 2313b288; no required fix). Accepted under UAT option A (owner delegation). CAP-008 QE gap A is closed once CAP-087 is Done.
Risks accepted under the owner's delegation:
- R1 LOW (already on main ba6a8ac, confirmed): with the root at 0100 or .capdesk at 0300, a write takes the lock, refuses, and leaves .capdesk/lock behind. Taking the lock needs only search and write, but releaseLock's readLock goes through readBookFile, which needs a listing. Fails safe; a new process breaks the stale lock with LOCK_BROKEN. It becomes MEDIUM once a long-running in-process writer exists (the M2 monitor or an unattended run). Follow-up ticket plus an Architect line on ADR-0004 step 2 (list the root and .capdesk before the lock).
- R2 LOW: INTERNAL_ERROR with Node's path for .capdesk 0100 and root 0500. Added to CAP-079's test notes.
- R3 LOW: init into unsearchable or unreadable dirs gives INTERNAL_ERROR or a misleading GIT_FAILED hint. Follow-up ticket, "init names the errno when the target directory cannot be searched or read", plus an Architect line.
- R4 INFO: `<dir>` is the resolved --book path; wording fix in gf-arch53 and the criteria.
Owner ruling requested (R5): QE real-kernel chmod tests use describe.skipIf(isRoot); there are 10 such uses on main already. Nothing skips as non-root (this host, GitHub runners); a root run would skip them and fail the registry. Options: (a) the owner adds a registry row "chmod tests skipped when running as root", or (b) root runs of the gate are declared unsupported. Security recommends one standing ruling and not holding CAP-087; the Orchestrator recommends (b).
Routed: BA/PM gf-plan59 cuts the R1 and R3 tickets and adds R2 to CAP-079; the R4 wording goes with the next Architect touch of ADR-0026.
Board: In Security/NFR -> Ready for UAT (4/4: CAP-087, CAP-081, CAP-062, CAP-073). It merges after batches 15 and 16 (merge-tree clean against both).
