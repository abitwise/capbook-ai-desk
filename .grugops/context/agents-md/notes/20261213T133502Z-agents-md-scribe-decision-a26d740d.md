---
id: 20261213T133502Z-agents-md-scribe-decision-a26d740d
kind: decision
by: agents-md-scribe
at: 2026-12-13T13:35:02.643Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - CAP-112
  - 20261213T134900Z-orchestrator-decision-0f5e16f2
  - 20261213T111144Z-ba-pm-decision-4130694f
supersedes: 
seal: sha256:62e9bf0de1328f38b109d9020c09630340dff75d13ef72c5092a81b7765a4fd2
---

# AGENTS.md scribe, task agents-md-localruns: stale CAP-112 reference removed; suite lock NOT added (no owner ruling found), listed as a proposal

Ask: Orchestrator note 0f5e16f2 (from BA/PM 4130694f, context cap-112).

## Change (commit 3d28f9d1 on grugops/planning, AGENTS.md only, 1 line)
In the "Local full-suite runs" bullet:
- old: "... same 5400 s kill bound) and CAP-112 measurement runs, and keeps the machine quiet."
- new: "... same 5400 s kill bound) and any other local full-suite run, such as a measurement run, and keeps the machine quiet."

No rule, limit or number changed. The bullet's first sentence already says every local full-suite run passes `--maxWorkers=1`, and ruling ae6bfbfd states that rule for every full-suite run, naming the CAP-112 runs only as one example. So dropping the name narrows nothing and widens nothing. Single-file runs stay out of the `--maxWorkers=1` rule (ae6bfbfd), and the `taskset -c 0` line for every vitest run (9ee91abd) is unchanged. AGENTS.md is 20153 bytes, well under the 32 KiB cap. No adapter copy carries this bullet, so nothing else was regenerated. Read-only: I ran no code and no tests.

## Suite lock: proposal only, not ruled by the owner
I searched all of `.grugops/context` for a verbatim owner ruling on the lock and found none. The convention comes from Tech Lead plans (52137331 cap-108, f7a55db3 cap-137, 0e636550 cap-138, 9c8b2b97 cap-139, f9884538 cap-140) and Orchestrator notes (87cdc92d gf-orch). The closest is owner-decisions 7b655264, where the owner said only "yes start development, M1 option A, keep R1", and the "one full run at a time under the suite lock" wording is the Orchestrator's summary. Note 20f9f653 (cap-138) shows the Orchestrator holding the lock, not the owner ruling on it.
Proposed sentence for the bullet, for the Orchestrator to take to the owner (or to adopt as a non-owner convention outside the owner-rulings parenthetical):
"Run one full suite at a time: take the lock `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` with `mkdir` and release it in an EXIT trap; if `mkdir` fails, read `$L/owner`, stop and report, with no wait loop, and never remove another session's lock."
The path only holds on the Claude Code path on this host (87cdc92d: another host checks for any running vitest first).
