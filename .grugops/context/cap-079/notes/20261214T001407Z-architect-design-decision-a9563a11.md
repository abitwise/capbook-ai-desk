---
id: 20261214T001407Z-architect-design-decision-a9563a11
kind: decision
by: architect-design
at: 2026-12-14T00:14:07.113Z
verified_by: 
confidence: high
refs:
  - CAP-079
  - ADR-0007
  - ADR-0011
  - ADR-0026
  - CAP-087
  - D-79-1
  - arch-030-031
  - 6b83d9ae
  - 0e560940
  - 406bf5c0
supersedes: 
seal: sha256:d373fdadbd68e2ac5bbd23755be308adaef13380ab69363cde39e6065dd602d0
---

Architect/Design, task arch-030-031 (routing 6b83d9ae), 2026-12-14. CAP-079 Q-079-1. Read: CAP-079.md, gf-arch51 note 406bf5c0, CAP-087 Security note 2313b288 (R2), ADR-0004 gf-arch55 lines 562 and 702-703, ADR-0026 gf-arch15 (exit classes) and gf-arch55/56 (init refusals), ADR-0011 gf-arch69 (CHAIN_HINT). Written: pointer in ADR-0007 Status (Q-079-1) and ADR-0011 Status (D-79-1); memory-bank/plans/tickets/CAP-079.md.

Q-079-1 RULED (pointer, accepted, no accepted text edited): the gf-arch51 owner proposal changes only INTERNAL_ERROR text and does not answer R2, so R2 gets its own line. A permission fault on a book's own path during a write (.capdesk/lock create EACCES, root temp-file open EACCES) stays in the exit 1 class for book I/O, git and internal faults (ADR-0026 gf-arch15 "Exit 1 stays for book I/O, git and internal faults"); it is not a named exit-2 refusal. init's gf-arch55/56 refusals are not a precedent: the caller named the target and the check runs before any write. Under the gf-arch51 proposal they print `EACCES: open failed`, exit 1; on the owner's yes BA/PM may add the two R2 cases to criterion 1. Rejected: a named exit-1 code for permission faults (needs errno classification at each core fs call site, which CAP-079 scope excludes, for a message gf-arch51 already makes clear); exit-2 refusals (the caller's arguments are not wrong).

D-79-1 DRAFTED FOR THE OWNER (not applied): step 2a / doctor CHAIN_BROKEN hint for a permission fault. Proposed rule (ADR-0011 text once approved): when the CHAIN_BROKEN finding is the ledger read fault and its errno is EACCES or EPERM, the hint is `check that you can read the book's folders and .capdesk/ledger.jsonl, then run capdesk doctor again`; every other CHAIN_BROKEN keeps the gf-arch69 hint. Fixed ASCII (^[\x20-\x7e]+$), no path beyond the fixed name, no file byte (NFR-14). Message, code, exit, order unchanged. Why owner: it changes gf-arch69's "one hint for every CHAIN_BROKEN" (accepted text). Recommendation: yes, LOW; independent of the 406bf5c0 answer. On yes, BA/PM places it in CAP-079 or a new S ticket (it touches src/core/book/scan.ts, outside CAP-079's current one-place scope); tests that pin the CHAIN_BROKEN hint for the EACCES case move (declared edits).

CAP-079 still waits on the owner's yes/no on 406bf5c0 (not answered here). DoR FAIL, column Backlog, S, P3 unchanged.
