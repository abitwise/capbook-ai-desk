---
id: 20261129T224327Z-orchestrator-decision-fb8a737c
kind: decision
by: orchestrator
at: 2026-11-29T22:43:27.218Z
verified_by: 
confidence: high
refs:
  - CAP-076
  - NFR-14
supersedes: 
seal: sha256:b5c7f16f671dd8d6ddd65916ac0346c0165317d07c70311501b60552427a8be3
---

CAP-076 accepted, 2026-11-29. Security PASS_WITH_RISKS (note 1013fb7b; no required fix; nothing MEDIUM or higher). Accepted under UAT option A (owner delegation). R-064-2 is closed on Linux; it is marked fixed once CAP-076 is Done, releasing the CAP-064 trigger (c) pointer.
Risks accepted under the owner's delegation:
- R-076-1 LOW: errno messages print the absolute ledger path. This is gf-arch33, already owner-approved; the earlier "CAP-064 G1" label was wrong. Fix point: internal()/readThrown() in src/cli/main.ts, which needs an ADR-0007 amendment first. Routed to a follow-up.
- R-076-2 LOW: parseLedger lets JSON.parse's error quote about 10 characters of a ledger line, against the letter of ADR-0007 gf-arch15. An XS follow-up throws `ledger: line <n> is not an entry`.
- R-076-4 LOW: the swap-before-append leftover.
- R-076-5 LOW: macOS is UNKNOWN - verify.
INFO: R-076-3 (a ledger removed before the append is recreated; doctor's chain check catches it; the removed-before-read case goes to CAP-008's review).
Routed: BA/PM gf-plan54 cuts the follow-ups:
- (1) R-076-2, the parseLedger fixed text;
- (2) R-076-1, the CLI INTERNAL_ERROR errno mapping, after an Architect ADR-0007 line;
- (3) the CAP-008 Security pointers: listDir dropping entries on any lstat error and the readBookFile/readListedFile ENXIO pointer (J5), one small read.ts ticket before M0.
Merge: CAP-076 merges now as integration batch 11 into local main 2269d62. The Tech Lead found it independent of CAP-008, CAP-075 and CAP-010. Full gate run on its own. Moved In Security/NFR -> Ready for UAT -> In UAT (4/4).
