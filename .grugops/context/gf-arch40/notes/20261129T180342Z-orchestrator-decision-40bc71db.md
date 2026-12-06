---
id: 20261129T180342Z-orchestrator-decision-40bc71db
kind: decision
by: orchestrator
at: 2026-11-29T18:03:42.623Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-063
supersedes: 
seal: sha256:91a5b5fe9020e4bb276635ef09d12c38b942ac65c818b001d79532ba255d9de4
---

Routing after gf-arch40 (Architect note 20261129T180243Z-architect-design-decision-845bf213), 2026-11-29.
Accepted as additions and corrections under ADR-0002's own precedent: a change that adds a check, relaxes nothing, and refuses no code tracked on main or on any of the 95 local branches. ADR-0002 gains 105 lines, all inside (gf-arch40) blocks.
1. Gap 2: folder names under src/ must match ^[a-z0-9._-]+$, enforced in the src-layout checker.
2. Gap 3: the data-only tiers import only within themselves, plus codes.ts and result.ts. Checker only. Two existing accept cases in src-layout.test.ts become declared planned changes.
3. S1: File, Event and URL are banned in src/core. Host globals in src/core become an allow-list (no-undef, with Buffer, TextEncoder, TextDecoder and process declared).
Borderline point, flagged for the owner (veto before the follow-up merges): the S1 host-global allow-list changes the default for host globals nobody uses yet (console, timers, URL, structuredClone). It refuses no existing code. I accept it as an addition, consistent with the gf-arch26 allow-list precedent, and list it in the owner report.
Not proposed: banning Buffer.allocUnsafe would refuse code already in src/core/book, so it is a rule change. It goes to Security/NFR to rate, at the follow-up's Security review.
Next: BA/PM cuts one follow-up ticket (size S, no src change) that branches from local main after CAP-063 merges. Security/NFR reviews it. Deadline: before EPIC-001 closes.
