---
id: 20261127T232122Z-architect-design-decision-0f31db2c
kind: decision
by: architect-design
at: 2026-11-27T23:21:22.108Z
verified_by: 
confidence: high
refs:
  - ADR-0021
  - ADR-0026
  - CAP-048
  - CAP-026
  - ADR-0025
  - ADR-0006
  - ADR-0013
  - ADR-0002
  - CAP-020
  - CAP-027
  - CAP-028
  - CAP-050
  - CAP-022
  - CAP-030
  - NFR-11
  - FEAT-005
  - FEAT-006
supersedes: 
seal: sha256:b44faaafd3e7ca608ce471e9676d7ab97d60cc1f651c8c9c820dbccbd99bd8ba
---

Architect/Design gf-arch12. Three items from BA/PM (context gf-plan4, notes 20261127T231311Z-ba-pm-decision-b679caac and 20261127T231404Z-ba-pm-observation-d5b4f404). ADR text edited in place, marked "(gf-arch12)", history kept (old rule 7 struck through).

1. REVISION_LIMIT PER REVISION SCOPE -> ADR-0021 rule 7 amended to the BA/PM decision. Owner: CAP-048 (criteria 6 to 8).
- Scopes: (positions, account) for an import, from origin.account; (positions) for a positions add batch, a separate scope from every account scope; (mapping, source); (artifact, front matter kind: strategy, strategy-digest, profile); (policy); (instruments).
- Count: the number of FAIL entries in verdicts[] whose items hold a proposal of that scope. One FAIL counts once in each distinct scope its items touch, and two items in one scope count once. A review after submit (artifact set, items empty) never counts; ADR-0013's chain bound covers it.
- Refusal: recording a new proposal in a scope that already has 3 FAILs gives exit 2 REVISION_LIMIT, naming the item kind and the scope. Other scopes are still recorded.
- An import dry run that records positions and mapping in one change set is refused whole when either scope is at the limit, and nothing is written.
- A byte-identical re-record stays the rule 2 no-op.
- CORRECTION to my own gf-arch8 recommendation ("scope from the proposal bytes alone, no new manifest field"): it fails for mapping. The mapping proposal bytes are {schema, entries} (ADR-0014) and do not name the source, and proposals[] was {kind, id, path}. Fix: a mapping entry in proposals[] gains `source: <name>`, written by the import dry run, which knows it. This is additive, and the manifest format is free before M7. The same field also closes a latent gap: the ADR-0025 / CAP-027 Compliance pack must diff a mapping proposal against imports/mappings/<source>.yaml, and before this nothing recorded which file. Amended to match: ADR-0025 (proposal bullet, revision-bound bullet), ADR-0006 (manifest line), ADR-0013 (status summary line).
- Worked examples in ADR-0021 rule 7 (normative for CAP-048):
  (1) Two accounts. 3 FAILs on ACC-1 positions: an ACC-2 dry run is recorded; a 4th ACC-1 dry run is refused, naming positions and ACC-1.
  (2) Shared-counter case. FAIL 1 covers all five gate-1 proposals; FAILs 2 and 3 cover strategy and policy. Strategy and policy are now at the limit; digest and profile are at 1, so their revisions are still recorded. Under the old per-kind rule, `artifact` stood at 3 and the profile was refused.
  (3) A shared mapping source. 3 FAILs on one verdict holding (positions, ACC-1) and (mapping, broker-x). An ACC-2 dry run from broker-x that adds mapping entries is refused whole. One that adds no entries is accepted, and so is one from broker-y.
- Rejected: scope from the bytes alone with mapping counted per kind. Every account's dry run that adds mapping entries would then share one counter, which defeats the per-account decision. Also rejected: deriving the source from the sibling positions proposal through the ledger entry, which would make both the pack builder and the limit check read the ledger.

2. BOTH HEADS MISSING IN A NON-REQUIRED SECTION -> CORRECTED, recorded in ADR-0026 (a new paragraph below the builder table, plus the desk-lead row).
- Both fixed lines render, each on its own line, POLICY LINE FIRST:
  "Not available: no policy version yet." then "Not available: no position version yet."
  They replace only the head-dependent part of the section; the rest of the section still renders.
- Same order for the codes: whenever both are listed (compute, render, or a refusing builder), errors[] holds POLICY_HEAD_NONE before POSITIONS_HEAD_NONE. This fixes this pair only; errors[] order in general is not decided.
- Why: ADR-0002 rule 3's single comparator byCodeUnit gives this order for both the lines and the codes ("pol" < "pos"), so no special order is needed in code; the pack front matter already lists policy before positions (ADR-0008); setup stores the policy (gate 1) before the positions (gate 2), so the remedies read in the order they happen.
- Rejected: position line first (BA/PM's reading; no rule gives it); one combined line (a third fixed string, and an agent can no longer match one line per head).
- In M0 the case occurs only in the Desk Lead inbox on a book with neither head, such as a fresh book at the start of setup.

3. `**` LINT EXCEPTION FOR src/core/model/decimal.ts -> CONFIRMED: it belongs to CAP-020, not CAP-005. ADR-0002 already says so explicitly: the gf-arch7 status bullet, and rule 2 "Who lands what" (CAP-005 lands the ban with no exception; CAP-020 creates decimal.ts and adds the one-file exception in the same change). The gf-arch11 text also names "the CAP-020 decimal.ts exception". No ADR-0002 edit was needed. The stale wording is only in the immutable gf-arch6 context note; this note supersedes it in substance.

FOR BA/PM (tickets; nothing edited here):
- CAP-048: in the scope bullet, drop "derived from the proposal bytes alone, with no new manifest field" for mapping: the mapping scope reads proposals[].source. The ADR-0021 rule 7 dependency is met. Optionally add worked example 3, or the whole-dry-run refusal, as a criterion.
- CAP-050: a mapping entry of proposals[] carries `source`; criterion 9 can assert it. CAP-017 and CAP-018, which record the mapping proposal on the import dry run, write it.
- CAP-027: the mapping subject's diff reads the saved file named by proposals[].source (criterion 9, source broker-x).
- CAP-026: change "the position line first" to "the policy line first" in scope and test notes, and drop the UNKNOWN - verify. Optionally add the both-heads case to criterion 8.
- CAP-028: Desk Lead golden on a fresh book shows both lines, policy first, plus the open-unknowns count.
- CAP-022, CAP-027, CAP-030: when both head codes are listed, errors[] order is POLICY_HEAD_NONE, POSITIONS_HEAD_NONE.
- CAP-020: the scope has no line for the decimal.ts `**` / `**=` lint exception. Add one: the exception covers that one file only and lands in the same change that creates the file (ADR-0002 rule 2). Also add a lint fixture showing that `**` still fails elsewhere in src/core/model.
- Kit choice, not decided here: whether Compliance reviews a mapping proposal in its own verdict, so that a positions-only FAIL does not count against the shared source scope (ADR-0021 example 3).

FOR THE SYSTEM ANALYST:
- FEAT-005 / FEAT-006 behaviour rows: per-scope REVISION_LIMIT, with the mapping scope read from proposals[].source.
- FEAT-005 builder cell: two lines when both heads are missing, policy first.
- SA-Q42 can be marked resolved (BA/PM decision plus ADR-0021 gf-arch12).
