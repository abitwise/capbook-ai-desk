---
id: 20261201T190152Z-architect-design-decision-6d602efa
kind: decision
by: architect-design
at: 2026-12-01T19:01:52.362Z
verified_by: 
confidence: high
refs:
  - ADR-0029
  - CAP-011
  - ADR-0026
  - ADR-0001
  - ADR-0016
supersedes: 
seal: sha256:fcaaa371e677cccec737f069fa02eaaf9f23fcf3eb651234c576aa3a57baffee
---

Architect/Design, subtask gf-arch84, 2026-12-01. ADR edits only; no code, no ticket text, nothing run beyond note/trace/state tools.

## 1. ADR-0029 accepted
Owner approved O1 (remediation windows table and the general-update rule) and O2 (7-day min-release-age via a repository .npmrc, with the §3 urgent exception) on 2026-12-01 (context owner-decisions, note 20261201T185952Z-orchestrator-decision-e9d6d0bc, item 4). O3a-O3e not adopted.
- ADR-0029 Status: "accepted (gf-arch84)" line added above the kept gf-arch83 "proposed" line. It names the note, says O3a-O3e are not adopted, and says the conditional phrases in §4 and Consequences ("only if O1/O2 is approved", "once O1 is approved", "pending O1 and O2") now read as approved. §5 (CAP-120, merged before the approval) stands as written.
- §1 and §3 headings: "not approved" -> "owner-approved 2026-12-01, note e9d6d0bc".
- §2 "Owner items, not proposed by this ADR." gains "Not adopted (owner, 2026-12-01, note e9d6d0bc; gf-arch84)."
- Nothing else in the body changed.
- ADR-0001 and ADR-0016 gf-arch83 Status lines: each gains a (gf-arch84) clause saying ADR-0029 is accepted, O1/O2 approved (and in ADR-0016, O3a-O3e not adopted).
Follow-ups stay as the owner note lists them: BA/PM cuts the XS .npmrc ticket (check the npm bundled with Node 24.11.0; UNKNOWN - verify, per ADR-0029 Consequences); then the AGENTS.md scribe adds the urgent-exception command form; the Release Manager adds the window check and npm outdated to the release record.

## 2. CAP-011 QE N2 ruling: intended, no change
The QE note is 20261201T170831Z-qe-e2e-decision-66108bf8. A broken instruments.yaml gives data.errors_total: 1 on `policy validate --instruments` but no data.errors_total on `instruments set`. That difference is intended.
- ADR-0007 gf-arch18: data.errors_total sits on a result where one of the capped checks fails, and "is absent on success and on every other refusal". So whether a fault carries it depends on which check found the fault, not on which file the fault is in.
- policy validate/set: ADR-0026 gf-arch25 C5 puts the master read inside S4 of the policy check, which is capped. Alternatives (gf-arch25) chose not to read it before S1. So it gives errors_total 1.
- instruments set: the master is book state the write merges into. It is read among the book reads (ADR-0009 gf-arch76; CAP-011 Tech Lead plan step 1, ratified by ADR-0026 gf-arch76 "Order"), before and outside the capped validation, as gf-arch25 item 8's head check and version read are. So it gives no errors_total. The same holds for unknowns.yaml.
- Recorded as one line in ADR-0026, under S4's C5 bullet, marked (gf-arch84). No new rule and no code change, so no ticket carries anything. QE's pin of the as-built form stays.
