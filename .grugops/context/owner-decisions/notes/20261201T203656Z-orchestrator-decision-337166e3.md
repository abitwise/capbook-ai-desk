---
id: 20261201T203656Z-orchestrator-decision-337166e3
kind: decision
by: orchestrator
at: 2026-12-01T20:36:56.494Z
verified_by: 
confidence: high
refs:
  - CAP-011
  - CAP-121
  - ADR-0029
  - AGENTS.md
supersedes: 
seal: sha256:fa90c1cc3330dd42843eb29d72d785a173300b7e66c08d66e2d7d4966cc81323
---

Owner rulings, 2026-12-01 (owner message: "1. pushed ; 2. I select your recommendation"; earlier the same evening: "let's pause work for today, let the engineers end their work, but don't spin up new subagents").

1. Push: origin/main = df8f6f1 (batch 35: CAP-011), verified by git show-ref. CI run 46739601479 on df8f6f1 in progress at recording; CAP-011 -> Done, CI result to be recorded on CAP-011 when it completes.
2. O-121-1 (CAP-121, .npmrc min-release-age): options (a) and (d), as the Orchestrator recommended. (a) Accept the "Unknown project config" warning on the Node 24.11.0 CI leg (npm 11.6.1), which ignores the key; no CI workflow or engines change. (d) Rule: a lockfile change is made only with npm 11.11.0 or later, checked with `npm -v` in each dependency ticket and written into AGENTS.md. Follow-up for the next session: BA/PM amends CAP-121 criteria 6 and 9 to (a)+(d) and adds the npm-version check; the AGENTS.md scribe adds rule (d) with the urgent-exception command form after CAP-121 merges.
3. Pause: no new subagents this session; the running engineers (CAP-021, CAP-122) and CAP-014's queued gate finish; results are recorded only.
