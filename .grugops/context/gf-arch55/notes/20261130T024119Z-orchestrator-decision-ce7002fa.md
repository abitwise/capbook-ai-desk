---
id: 20261130T024119Z-orchestrator-decision-ce7002fa
kind: decision
by: orchestrator
at: 2026-11-30T02:41:19.703Z
verified_by: 
confidence: high
refs:
  - CAP-090
  - CAP-091
supersedes: 
seal: sha256:4e01816ec675a8065b4e5215968e0a5a79ccfbad7e154c9405157066a9e804be
---

Routing after gf-arch55 (Architect note e8d11f37), 2026-11-30. The ADR-0004 and ADR-0026 lines marked gf-arch55 are accepted, within the rules.
- CAP-090: option (b). releaseLock re-reads its own lock without listing (lstat, an O_NOFOLLOW open, fstat, at most 4097 bytes) only when the book read gives unreadable; it removes the lock only if the bytes are exactly ours. The write's refusal code is unchanged. .capdesk at 0100 stays with CAP-079. Merge order: CAP-009 first, then CAP-090.
- CAP-091: INIT_TARGET_NOT_EMPTY, exit 2, `cannot check the target directory (<ERRNO>): <dir>`, a fixed hint, data.entries []; no new step in init's order. It merges after CAP-087.
- R4: the gf-arch53 wording is corrected to the resolved --book path.
Routed to BA/PM gf-plan60:
- put the final criteria wording into CAP-090 c1-c2 and CAP-091 c1-c2 (both DoR then pass);
- correct the CAP-087 criteria wording (R4);
- add to CAP-079's notes the CHAIN_BROKEN "restore the ledger from git" hint shown for a permission fault once CAP-009 merges (a LOW Architect observation);
- decide whether an empty init target at 0500 (still GIT_FAILED with the .git hint) gets a ticket.
