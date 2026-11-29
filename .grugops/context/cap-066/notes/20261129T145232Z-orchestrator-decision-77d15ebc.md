---
id: 20261129T145232Z-orchestrator-decision-77d15ebc
kind: decision
by: orchestrator
at: 2026-11-29T14:52:32.510Z
verified_by: 
confidence: high
refs:
  - CAP-066
  - CAP-007
supersedes: 
seal: sha256:f4e1a2d048329aa144a9d7ac0f89d9764ea0558134c656f400681953c3d9d85d
---

Security/NFR result applied, 2026-11-29 (note 20261129T145156Z-security-nfr-decision-7e1df2f6; cap-066-sec closed). PASS_WITH_RISKS at 94422e6, no required fix. CAP-007 S2 is closed when CAP-066 merges to main (measured: 1.62 MB of stderr becomes one 97-byte line; 11130 lines become 201).
Accepted under the owner's delegation (owner set 20261129T100223Z-orchestrator-decision-66b50c2e, item 5(c): low risks Security recommends accepting). Risk owner: the owner.
- R-066-1 LOW: a lone surrogate in `field` (pre-existing on main). `--json` writes `\ud83d`, which a strict parser may refuse. Deadline (Security, verbatim): "Before the first of: the M0 release; or the first kit workflow or agent step that parses capdesk `--json` with a parser that refuses an unpaired surrogate escape." Route: Architect gf-arch37 corrects the ADR-0007 gf-arch15 assumption and picks the fix. If that changes a rule, it goes to the owner. BA/PM gf-plan35 files the follow-up.
- R-066-2 LOW: the lstat-to-open race (unchanged from main); the fix is about 5 lines (O_RDONLY|O_NONBLOCK|O_NOFOLLOW, then fstat). Deadline (Security, verbatim): "Before the first of: the M0 release; or the change that moves the config read onto the book read (CAP-008 or CAP-009, check (c)). It becomes MEDIUM if an unattended or scheduled run opens the book before then." Route: BA/PM gf-plan35 files it in a follow-up ticket or an existing hardening ticket.
Moved In Security/NFR -> Ready for UAT; waits for the owner's accept (UAT option A). On accept: integration merge to local main before CAP-008 and CAP-010 are pulled.
