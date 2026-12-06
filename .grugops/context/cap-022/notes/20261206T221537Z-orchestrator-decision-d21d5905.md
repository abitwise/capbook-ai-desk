---
id: 20261206T221537Z-orchestrator-decision-d21d5905
kind: decision
by: orchestrator
at: 2026-12-06T22:15:37.074Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-022.md
  - memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md
supersedes: 
seal: sha256:9aa022f22594bafd087e6ece4270082867a07c0c8f1e918cb587e78115475312
---

# CAP-022 owner decisions on the Security/NFR result (PASS_WITH_RISKS at c0900a9)

Olger Oeselg (owner), 2026-12-06: "CAP-022 R-022-1 accept, R-022-2 fix in CAP-022, compliance route covered by CAP-068".
1. R-022-1 (LOW; an unadopted hand-edited prices or instruments file is used in figures with only OUT_OF_BAND_PENDING): accepted risk.
2. R-022-2 (LOW; compute time grows with the square of the number of prices files because prices/ is listed again per file, against ADR-0017 decision 14 "once"): fix in this ticket. Per the AGENTS.md Security/NFR findings rule (note e9d6d0bc), the Tech Lead plans the fix and a Software Engineer fixes it; the ticket returns to In Development. After the fix: QE, then a Security/NFR delta on R-022-2.
3. Compliance route: covered by the C5 privacy disclosure in CAP-068; no separate Compliance Officer check.
Merge order: CAP-017 merges to local main first (UAT accepted the same day). The fix round therefore builds on local main with CAP-017, and the codes.test.ts / book.test.ts lines that both tickets edit are re-declared for the owner's sign-off by name before CAP-022 merges.
