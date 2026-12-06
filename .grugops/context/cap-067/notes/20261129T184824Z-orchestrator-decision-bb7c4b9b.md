---
id: 20261129T184824Z-orchestrator-decision-bb7c4b9b
kind: decision
by: orchestrator
at: 2026-11-29T18:48:24.539Z
verified_by: 
confidence: high
refs:
  - CAP-067
  - CAP-064
supersedes: 
seal: sha256:4ba7cc2f83d7783e9c73ee16f3077c5d44a800a808db6e69b7155bee70617c5d
---

Security/NFR delta result applied, 2026-11-29 (note 20261129T184737Z-security-nfr-decision-28ea7a81; cap-067-sec2 closed). PASS_WITH_RISKS at 2d61837, with no required fix. R-067-1 is closed: time is linear, there is one listing, and at most 200 opens. N4 stays closed. R-067-2 stands (LOW, accepted); its NFR target deadline is met by NFR-15.
Accepted under the owner's delegation (risk owner: the owner):
- R-067-3 LOW: readListedFile trusts its caller to have listed the directory. Control: a reader caller grep beside the CAP-064 writer grep (`git grep -n "readListedFile(" -- src` gives exactly 2 hits: read.ts definition, versions.ts call). Deadline: the grep line is in place before the next plan that adds a book read (CAP-010). Routed to BA/PM gf-plan46 for CAP-064, together with the appendEntry caller watch from CAP-072 Security (note 5409cd42).
- R-067-4 LOW: the swap race window runs from the single listing to each open (ADR-0004 residual; fails closed). No deadline.
- R-067-5 LOW (new; pre-existing code): no cap on intact copies. Hard links and sparse files make the "linear in bytes on disk" wording of ADR-0006 gf-arch41 inexact. The Architect corrects the wording at the next ADR-0006 touch. Re-rate before any unattended or scheduled run reads a stored version (CAP-064 trigger (c)).
Accepted under UAT option A at 2d61837. Board: Ready for UAT is at its 4/4 limit (CAP-070, CAP-012, CAP-063, CAP-072, all waiting for the owner's push), so CAP-067 stays in In Security/NFR with Security passed and waits for a Ready for UAT slot. That is the same practice as CAP-071 earlier. It merges after the push, in any order with CAP-012 and CAP-072, and before CAP-010.
