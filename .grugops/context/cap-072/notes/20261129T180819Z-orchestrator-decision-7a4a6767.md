---
id: 20261129T180819Z-orchestrator-decision-7a4a6767
kind: decision
by: orchestrator
at: 2026-11-29T18:08:19.510Z
verified_by: 
confidence: high
refs:
  - CAP-072
  - CAP-012
supersedes: 
seal: sha256:a9bd03df5de994714aa53c355ef6ae7d86f040b8ffb003cbd36c9d5a9a92a3eb
---

Security/NFR result applied, 2026-11-29 (note 20261129T180745Z-security-nfr-decision-5409cd42; cap-072-sec2 closed). PASS at 2074771, with no required fix and no new risk for the owner. F-1 (LOW) is closed and M4 (1)-(3) are met. R-066-1 is closed once CAP-072 merges to main.
INFO items, no acceptance needed: QE INFO 1-4. appendEntry's unchecked optional `line` is acceptable; the CAP-064 writer-call grep may add appendEntry to its watch. Windows argv is UNKNOWN - verify (not a supported platform).
Merge order (enforced): CAP-012 merges first at 105f7f0, then CAP-072 at 2074771. If CAP-012 gains a commit first, CAP-072 re-merges it and re-runs the gate, and Security re-checks only if writer, ledger, approval, config or yaml change. UAT covers CAP-072's own changes only; CAP-012's code inside this branch is accepted separately.
Owner acceptance: accepted under UAT option A at 2074771 (per-ticket UAT option A is delegated). CAP-072 implements the owner-instructed gf-arch37 rule change (owner decision 5f3bcc59, item 4), so it carries a veto point in the owner report: on a veto, CAP-072 is withdrawn before merge and the Architect reverts the gf-arch37 ADR lines.
Moved In Security/NFR -> Ready for UAT (now 4/4: CAP-070, CAP-012, CAP-063, CAP-072). Every ticket there waits for In UAT to drop below 4, which needs the owner's push.
