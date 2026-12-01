---
id: 20261201T185952Z-orchestrator-decision-e9d6d0bc
kind: decision
by: orchestrator
at: 2026-12-01T18:59:52.455Z
verified_by: 
confidence: high
refs:
  - CAP-011
  - CAP-120
  - CAP-119
  - CAP-013
  - CAP-118
  - ADR-0029
  - AGENTS.md
supersedes: 
seal: sha256:f8aab70ea68bfd373624791ab9ab189c7a070472cc6fce2e12bfa6ee1c493ece
---

Owner rulings, 2026-12-01 (owner message: "1. pushed ; 2. sign CAP-011 0-1..0-7 ; 3. there are workflows, security findings should go to architect or tech lead to be planned fixes and then fixed by software engineer. The findings can go back with the ticket or new ticket can be made when the finding is not directly related to the ticket. ; 4. approve ADR-0029 O1 and O2").

1. Push: origin/main = 4ffe99c (batch 34: CAP-120, CAP-119, CAP-013, CAP-118), verified by fetch. CI run 46710029118 on 4ffe99c: success on all 5 legs and the test-totals job (19 s). Every leg: 8282/8282 tests, npm audit "found 0 vulnerabilities", CAP-103 B2 passed. Job times: macOS 26.x 1088 s, ubuntu 26.x 1003 s, ubuntu 24.11.0 1424 s, macOS 24.x 1926 s (was 2370 s; 774 s under the 2700 s limit), ubuntu 24.x 1397 s. CAP-120, CAP-119, CAP-013, CAP-118 -> Done.
2. CAP-011 O-1..O-7 signed by the owner as one set, exactly as presented: test/core/codes.test.ts title (:148), toHaveLength 64 -> 66 (:161), `...CAP011,` in the union (~:171), `"SLEEVES_UNCHECKED",` in the warnings list (~:337); test/cli/book.test.ts `["instruments set", true, [true, false]],` (~:170) and `"instruments set",` (~:217); vitest.config.ts:9 `"test/cli/instruments-heap.test.ts",` in HEAVY_TEST_FILES. Branch grugops/ticket-to-pr-CAP-011 head 8da22d8. Merge in integration batch 35.
3. Security-finding workflow (owner rule): a Security/NFR finding is routed to the Architect or the Tech Lead, who plan the fix; a Software Engineer fixes it. A finding directly related to the ticket under review goes back with that ticket; a finding not directly related gets a new ticket. Applied to CAP-011: F1 and F2 went back with CAP-011 and are fixed and measured (note cfd8f0fb); R1-R3 accepted. The security review's finding text stays in the scratch body and the CAP-011 ticket notes; cap-011-sec closes on this ruling. Routed to the AGENTS.md scribe to record the workflow.
4. ADR-0029 O1 (remediation windows table and the general-update rule) and O2 (7-day minimum release age via min-release-age=7 in a repository .npmrc, with the urgent-advisory exception in section 3) approved by the owner. O3a-O3e not adopted. Follow-ups: Architect marks ADR-0029 accepted; BA/PM cuts the XS .npmrc ticket (check the npm bundled with the Node 24.11.0 CI leg); after it, the AGENTS.md scribe adds the urgent-exception command form; the Release Manager adds the window check and npm outdated to the release record.
