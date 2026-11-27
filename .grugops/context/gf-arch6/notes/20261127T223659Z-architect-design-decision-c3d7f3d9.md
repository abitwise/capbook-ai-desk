---
id: 20261127T223659Z-architect-design-decision-c3d7f3d9
kind: decision
by: architect-design
at: 2026-11-27T22:36:59.934Z
verified_by: 
confidence: high
refs:
  - ADR-0024
  - memory-bank/50-decisions/ADR-0024-run-writes-under-a-pending-edit.md
  - ADR-0008
  - ADR-0011
  - ADR-0021
  - ADR-0004
  - ADR-0012
  - ADR-0013
  - CAP-026
  - CAP-009
  - CAP-012
  - CAP-024
  - CAP-025
  - FEAT-001
  - FEAT-005
  - EPIC-001
  - NFR-03
  - NFR-10
supersedes: 
seal: sha256:0e41cb370cc0c6abc6982b6dd0de6ce97f48891b9f3ad9ef1caac247b867e8f9
---

ADR-0024 (new, accepted): `context --run` is a write; a run blocked by an out-of-band edit; `ledger adopt` during a run. Answers SA-Q33.

Decision:
1. `context <role> --run <id>` is a write, like a dry run with --run (ADR-0021):
   - profile check (readonly gives PROFILE_DENIED);
   - the lock;
   - the ADR-0011 step 2a scan (OUT_OF_BAND_PENDING, no pack stored);
   - RUN_NOT_OPEN.
   Without --run it stays a read that warns.
   Reason: a pack built from a hand-edited instruments, price or mapping file would be stored as the run's record, and the agent would reason on unrecorded state.
2. Refusal order follows the ADR-0004 steps: profile, lock, scan, validation. So `run start` with an edit pending and a run left open reports OUT_OF_BAND_PENDING first, and RUN_OPEN only after the findings clear.
3. The pending edit does not close the run. Every write in the run is refused while the finding is pending, `run finish` and `run abandon` included, with no exemption. The owner reverts with git (always possible) or adopts. Then the SAME run continues at the refused step.
   - A derived ref moved by the adopt gives BLOCK_STALE at the next submit, and the agent re-renders.
   - `run abandon` works once the scan is clean.
4. GAP FOUND AND CLOSED. ADR-0021 rule 5 (RUN_FLAG_REQUIRED: "a gated write without --run while a run is open is refused") would, read literally, refuse `ledger adopt`, which is gated and takes no --run. A blocked run could then only be reverted, never adopted.
   - Adopt is now exempt from RUN_FLAG_REQUIRED and VERDICT_REQUIRED.
   - Its ledger entry has run: null.
   - It still needs the approval and still refuses on CHAIN_BROKEN.
   - Every other gated write keeps rule 5.
5. Kit rule for the Desk Lead: stop, quote the findings and hints, ask the owner to revert or adopt (an adopt needs the owner's words), then resume the same run.

Rejected:
- `context --run` as a read.
- Exempting `run abandon`. It buys nothing, because the next `run start` is refused anyway, and it could overwrite a hand edit of that run's own manifest.
- Auto-abandon.
- Leaving adopt under RUN_FLAG_REQUIRED.

Amends ADR-0008, ADR-0011 and ADR-0021.

Tickets: CAP-026, CAP-009, CAP-012, CAP-024, CAP-025.

NFR-03: packs are still recorded with --run. NFR-10: no change.

FEAT-001 and FEAT-005 SA-Q33 rows to update (System Analyst).
