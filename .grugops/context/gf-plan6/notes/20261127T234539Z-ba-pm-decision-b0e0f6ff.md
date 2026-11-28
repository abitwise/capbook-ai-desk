---
id: 20261127T234539Z-ba-pm-decision-b0e0f6ff
kind: decision
by: ba-pm
at: 2026-11-27T23:45:39.229Z
verified_by: 
confidence: high
refs:
  - CAP-048
  - CAP-050
  - CAP-017
  - CAP-018
  - CAP-027
  - CAP-026
  - CAP-028
  - CAP-022
  - CAP-030
  - CAP-020
  - CAP-038
  - CAP-034
  - CAP-037
  - ADR-0021
  - ADR-0025
  - ADR-0006
  - ADR-0026
  - ADR-0002
  - ADR-0023
  - FEAT-003
  - FEAT-005
  - FEAT-006
  - FEAT-007
  - EPIC-001
  - NFR-10
  - NFR-11
  - memory-bank/plans/tickets
supersedes: 
seal: sha256:561643dcccef5ffcfe4f3394ad4891306f42f54fe2ba5d8286dc78ebaa40b585
---

gf-plan6 (BA/PM): gf-arch12 folded into the ticket text, the kit choice ADR-0021 left open is decided, and the CAP-037 gate 2 rule now also sits in CAP-038 and CAP-034. Source: Architect note 20261127T232122Z-architect-design-decision-0f31db2c, its "For BA/PM" list. I did not touch the board, any column:/status: line, ADRs, FEAT files, src/, CAP-001, CAP-005, CAP-006, CAP-016 or CAP-004's Tech Lead plan. Nothing is committed.

KIT CHOICE (decided here): Compliance reviews a `mapping` proposal in ITS OWN verdict, separate from the `positions` verdict of the same dry run. Both carry the same gate id (`setup-2` or `update`). The owner still sees one gate, and the apply's approval still names both items.
- Why: a verdict is one judgement on all its items. In a joint verdict, a FAIL caused only by the positions rows (rows missing, wrong account) also counts against (mapping, source). That source scope is shared by every account that imports from that source (ADR-0021 rule 7, worked example 3). So FAILs on ACC-1 rows would refuse ACC-2's dry run, and this is the early hand-back the per-scope rule exists to prevent (NFR-11). The reverse also holds: a mapping-only FAIL would count against (positions, account).
- With separate verdicts, a mapping that is truly wrong makes the positions wrong too. Compliance then FAILs both verdicts and both scopes count, which is correct.
- Also: after a positions-only FAIL, re-running the dry run usually re-records byte-identical mapping bytes as a no-op. Its PASS still matches by content hash, so the mapping needs no second review.
- Cost: one more verdict artifact at a gate that adds mapping entries. This is agent work, not owner time. ADR-0023 allows many verdicts per run, and the two verdicts differ in items, so ARTIFACT_DUPLICATE does not fire. One Compliance pack built with both subjects may back both verdicts.
- The core stays neutral: CAP-048 counts whatever the verdicts hold, and CAP-018 / CAP-051 accept a PASS on each item in one verdict or in two.
- Confidence: high on the counting effect, which follows from ADR-0021 rule 7. Medium on the cost being negligible: whether 32 KiB holds both subjects together is not measured. If it does not, the existing ADR-0021 rule 3 split applies.

TICKETS CHANGED, with the Definition of Ready result (every changed ticket's Readiness and Trace name context gf-plan6)
- CAP-048 (Backlog): MEETS; size M; P1.
  - Mapping scope: it now reads proposals[].source. The gf-arch8 "bytes alone, no new manifest field" wording is dropped.
  - Added to scope: two items in one scope count once; a review after submit never counts; the whole-dry-run refusal when either scope is at the limit; the re-record no-op at the limit; the core counts what the verdicts hold.
  - New criteria: 10 (worked example 3, including the whole refusal, the no-entries case and broker-y), 11 (separate verdicts: a positions-only FAIL x3 with a mapping PASS leaves (mapping, broker-x) at 0) and 12 (byte-identical re-record at the limit is a no-op).
  - The Architect dependency is met. Criteria 10 and 11 can use the CAP-050 library and do not need CAP-018.
- CAP-050 (Backlog): MEETS; size M. A mapping entry of proposals[] carries `source`, passed in by the caller; no other kind carries it. Criterion 9 asserts `{kind: mapping, id, path, source: broker-x}`, and that the positions entry has no `source`.
- CAP-017 (Backlog): MEETS; size M. Out of scope now says the `source` field is CAP-018's, and that the positions proposal's account scope comes from origin.account. No criterion changed.
- CAP-018 (Backlog): MEETS; size M; P2.
  - Scope: proposals[] `{kind: mapping, id, path, source}`, where source is the import's --source. Criterion 4 asserts source broker-x.
  - Criterion 5 accepts a latest PASS on each item, in one verdict or two.
  - The per-source REVISION_LIMIT is out of scope (it is CAP-048's).
  - The stale "BA/PM re-checks the priority" test note is closed; gf-plan5 already decided P2.
- CAP-027 (Backlog): MEETS; size L.
  - The mapping diff reads the saved file named by proposals[].source. New criterion 10: broker-x.yaml and broker-y.yaml are both saved; the diff is against broker-x only.
  - Scope and criterion 7: errors[] holds POLICY_HEAD_NONE then POSITIONS_HEAD_NONE.
- CAP-026 (Backlog): MEETS; size M.
  - Scope says "policy line first" (it said position first): each line on its own line, nothing between them, and the rest of the section still renders. errors[] order is in scope.
  - The UNKNOWN - verify in the test notes is dropped.
  - Criterion 8 gains the both-heads non-required case (exactly two lines, policy first) and the both-heads required case (errors[] POLICY_HEAD_NONE then POSITIONS_HEAD_NONE).
- CAP-028 (Backlog): MEETS; size S. Criterion 4: the fresh-book Desk Lead pack equals its golden file and shows the two lines, policy first, plus the open-unknowns count 0. New criterion 5: the one-head case.
- CAP-022 (Backlog): MEETS; size L. Scope and criterion 7: neither head gives exactly POLICY_HEAD_NONE then POSITIONS_HEAD_NONE.
- CAP-030 (Backlog): MEETS; size M. Scope and criterion 6: the same order.
- CAP-020 (Backlog): MEETS; size L.
  - New scope bullet: the decimal.ts `**` / `**=` exception covers that one file only. It lands in the same change that creates the file (ADR-0002 rule 2, "Who lands what"), and nothing else is relaxed.
  - New criterion 10: `**` passes in decimal.ts while bare Date() and Math.pow still fail there; `**` still fails as another src/core/model file and as src/core/model/sub/decimal.ts; npm run lint exits 0; the CAP-005 fixtures stay green and unedited.
  - The CAP-005 dependency now names the ban.
- CAP-038 (Backlog): MEETS; size M.
  - New scope bullet: the update evidence checklist. A positions or mapping proposal is judged against its source, not the policy, and a breach in recorded holdings is not a FAIL reason (the CAP-037 gate 2 rule).
  - The mapping proposal gets its own verdict (kit choice). Criterion 5 now expects two PASS verdicts with gate update, one per item.
  - New criterion 6: a breaching export ends with a PASS on the positions item, no FAIL in the run, and compute reporting the breach.
  - CAP-022 is added as an explicit dependency, for criterion 6.
- CAP-034 (Backlog): MEETS; size M. Two new Compliance Checker rules: the gate 2 rule (for positions and mapping proposals at setup-2 and update), and separate verdicts for a positions and a mapping proposal from one dry run. New criterion 7.
- CAP-037 (Backlog): MEETS; size L. Not on the brief's list, but it carries the kit, so the kit choice is applied there too.
  - The mapping scope bullet and criterion 3 now say: one more setup-2 PASS whose items hold only the mapping proposal, and the positions verdicts hold no mapping item.
  - The stale dependency line "the ADR text still says per kind" is replaced: rule 7 was amended in gf-arch12.

NOTES FOR OTHERS
- Gate 2 rule on positions add: CAP-034's Compliance rule is worded for every positions proposal at the update gate. So the CAP-020 conversation path inherits it through the role file, and CAP-020's text was not changed for it. A trade the owner reports is a fact, like an export row. Confidence medium, the same as the gf-plan5 rule.
- System Analyst: FEAT-005 / FEAT-006 behaviour rows: per-scope REVISION_LIMIT with the mapping scope from proposals[].source; the FEAT-005 builder cell gets two lines, policy first; the FEAT-003 / FEAT-005 kit rows get a separate verdict for a mapping proposal. SA-Q42 can be marked resolved.
- Optional, for the owner: the kit choice changes nothing the owner sees at a gate.
