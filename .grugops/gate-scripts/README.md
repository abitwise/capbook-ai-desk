# Orchestrator gate scripts (copied from the session scratchpad, 2026-12-15)

Kept here so a restarted session can rebuild the gate; the scratchpad may be cleared.

- `gate5.sh` — current gate: gate4 + CI-mode light check (owner "gate script: yes", note 3d59074b, ctx gf-orch). Used for batch 49 (b49r1 PASS).
- `gate4.sh` — T2 record, cold fixture cache, calibration n/bytes diff (CAP-151 G1 option a).
- `calib-ref.txt` — calibration reference (66 lines, from gate-cap151 d32c3710; identical at b49r1).

The scripts hard-code scratchpad paths (`O=`, `CR=`, the lock path). A new session must edit `O=` and `CR=` to its own scratchpad, and point `CR` at a copy of `calib-ref.txt`. The suite lock path (`/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock`) is shared across sessions.
Usage: `gate5.sh <worktree> <label>` — one core (taskset 0), takes the suite lock, refuses a dirty tree, exits 1 on FAIL.
OI-160-3 (owner, open) decides whether the CI-mode check enters the AGENTS.md gate text.
