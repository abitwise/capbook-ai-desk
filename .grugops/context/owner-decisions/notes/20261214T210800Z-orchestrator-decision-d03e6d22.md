---
id: 20261214T210800Z-orchestrator-decision-d03e6d22
kind: decision
by: orchestrator
at: 2026-12-14T21:08:00Z
verified_by: 
confidence: high
refs:
  - ADR-0035
  - OI-1
  - OI-2
  - CAP-123
  - CAP-157
  - CAP-150
  - AGENTS.md
supersedes: 
seal: sha256:0f0ea4b628b6997226259d5918a1db12fe28ced01c89a0596fb9002f5551fa49
---

Owner answers from chat, 2026-12-14, verbatim: "OI-1 signed – Olger; OI-2 yes".

**OI-1 signed.** The AGENTS.md text in ADR-0035 §3 is to be applied:
- line 82, its last two sentences;
- line 93, replaced by the T2 and T1 lines;
- line 96, replaced;
- a new cache line after line 85.

`<id>` in the T2 line is this note's id. Routed to the AGENTS.md scribe as agents-oi1.

The text itself says "On a tree without scripts/gate-tier.mjs, every gate is a T2". Until CAP-154 merges, every gate is therefore still the full run. T1 becomes usable only once CAP-154 (the selector) is on main.

**OI-2: yes.** A cached copy built earlier by the same test code under the same key satisfies CAP-123 criteria 1 and 2 ("built at test time through storeScopedVersion"). CAP-157 now meets its Definition of Ready and waits on CAP-152 and CAP-153.
