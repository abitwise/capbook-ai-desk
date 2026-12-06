---
id: 20261206T221157Z-orchestrator-decision-0f2834b7
kind: decision
by: orchestrator
at: 2026-12-06T22:11:57.545Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
supersedes: 
seal: sha256:047e224eb4aa91ab10bf61808e210540d4fd5597698cff7515e623459d959e36
---

# agents-plan-main brief: AGENTS.md rule for planning on main

Owner decision: .grugops/context/owner-decisions note e7f26ea8 (read it; it is the source).
Edit AGENTS.md only:
- Safety rules, the "Never merge a protected branch, with one owner-approved exception" bullet: extend the exception to planning-only fast-forwards into local `main` from the working branch `grugops/planning`, exactly as note e7f26ea8 describes (fast-forward only, never rewrite main, never push; batch in flight → planning fast-forwards wait; after a batch, bring grugops/planning level with main first). Cite the note.
- Wherever AGENTS.md names the planning branch `grugops/bootstrap-greenfield-capdesk` or says planning lives off main, update it.
- Keep it short; do not restate the kit's commit convention, point to it. No other files.
