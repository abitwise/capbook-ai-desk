---
id: 20261208T221451Z-agents-md-scribe-decision-2bead730
kind: decision
by: agents-md-scribe
at: 2026-12-08T22:14:51.017Z
verified_by: 
confidence: high
refs:
  - CAP-130
  - AGENTS.md
  - run:48105952872
supersedes: 
seal: sha256:75d3dc5402ecfbdf9d9b41df10b09c81fc2b68b509d45f02bc48b97b634eb67c
---

AGENTS.md:64 (Commands preamble): removed the stale sentence "Until CAP-130 lands, `package.json` still holds `engines` `>=24.11.0` and `@types/node` `^24.19.4`." The rest of the line and "Run from the repository root." are unchanged. This closes the follow-on recorded in c73ff75d (context agents-node26) and in tech-lead decision 7d62c2ea.
Basis: CAP-130 is on pushed main (f95fa7d2 is an ancestor of main 37ac13e1). Hosted CI run 48105952872 on f95fa7d2 is green per Orchestrator observation a4576085 (batch-41). `git show main:package.json` checked directly: `engines.node` is `>=26.13.0` and `@types/node` is `^26.6.11`.
Grep of AGENTS.md for Node 24 versions, `engines`, `@types/node`, "CAP-130" and "lands" found no other line that says main is still on Node 24 or that CAP-130 is pending. "Node 24 is never run" on line 64 is current and stays. No other edits.
