---
id: 20261129T174343Z-orchestrator-decision-02b54f1d
kind: decision
by: orchestrator
at: 2026-11-29T17:43:43.785Z
verified_by: 
confidence: high
refs:
  - CAP-063
  - CAP-052
supersedes: 
seal: sha256:c73edbc6b86f30d8f123edfa998aaa7e754acde2a8b86faeae08bf7915ca42ef
---

Security/NFR result applied, 2026-11-29 (note 20261129T174312Z-security-nfr-decision-50509169; cap-063-sec closed). PASS_WITH_RISKS at bb0d9cc, with no required fix. When CAP-063 merges, it closes: N1 (MEDIUM); QE gap 1 (MEDIUM); the regex-literal finding (rated MEDIUM, fixed at 923115c); and Security's interim grep, which retires.
Accepted under the owner's delegation (risk owner: the owner):
- Gap 2, LOW: the tier match is case-sensitive. The Architect rules, before EPIC-001 closes.
- Gap 3, INFO: tiers are checked per file, so "model is pure" is not enforced through imports. It is a question for the Architect, due before the first such import and at the latest when EPIC-001 closes.
- Phantom specifier after a quote regex, LOW: it fails closed. Owner: the Tech Lead. It goes away when the token scan is retired.
- S1, LOW (new, older than this ticket): clock and random reads through unbanned globals (File.lastModified, Event.timeStamp, URL.createObjectURL). The Architect writes an ADR-0002 rule 1 line before EPIC-001 closes.
- A1, LOW: stays as accepted.
Routing: one Architect subtask takes gap 2, gap 3 and S1 together (queued as gf-arch40, after gf-arch39). BA/PM then cuts the follow-up ticket(s) from the ruling.
Moved In Security/NFR -> Ready for UAT. Accepted under UAT option A at bb0d9cc (per-ticket UAT option A is delegated). Merge order is free against every waiting branch; Security advises merging soon because of the N1 deadline. It waits in Ready for UAT until In UAT drops below 4 (note ab7c9d61).
