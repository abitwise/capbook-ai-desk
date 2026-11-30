---
id: 20261130T210300Z-orchestrator-decision-31db8be3
kind: decision
by: orchestrator
at: 2026-11-30T21:03:00.959Z
verified_by: 
confidence: high
refs:
  - CAP-002
  - CAP-043
  - CAP-049
  - ADR-0005
supersedes: 
seal: sha256:08bc80918304dd0276f869c4190eeeb61215c1d9f2a7cddbf4bea71e0aec82ca
---

Owner decisions, 2026-11-30 (verbatim: "pushed ; yes to all three decisions"):

1. Pushed: origin/main = 569920f (batch 28: CAP-104, CAP-106, CAP-034, CAP-105, AGENTS.md sync).
2. gf-arch74 owner item 1 YES: close CAP-002 on its Claude Code half (criteria 2 and 3 met); BA/PM opens a follow-up "Harness spike on Antigravity CLI" (7 checks + Antigravity clean profile, ancestor .agents/ and GEMINI.md, comment stripping), dependent on the owner installing and logging in to Antigravity CLI; it replaces CAP-002 as the Antigravity dependency of CAP-040, CAP-043, CAP-003, CAP-049. M0 exit unchanged: both harnesses required.
3. gf-arch74 owner item 2 YES: acceptance and evaluation runs on Claude Code (CAP-043, CAP-049, CAP-003) use `--setting-sources project,local` and record it; NFR-02 is judged without the owner's user-level configuration.
4. gf-arch74 owner item 3 YES: the acceptance and evaluation scripts (CAP-043, ADR-0019 prepare) refuse a book path with a `scratchpad` or `.artifact-work` segment (dev tooling only).
