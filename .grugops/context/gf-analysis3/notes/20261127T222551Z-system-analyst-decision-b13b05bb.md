---
id: 20261127T222551Z-system-analyst-decision-b13b05bb
kind: decision
by: system-analyst
at: 2026-11-27T22:25:51.280Z
verified_by: 
confidence: high
refs:
  - ADR-0021
  - ADR-0006
  - ADR-0008
  - ADR-0011
  - ADR-0012
  - ADR-0014
  - FEAT-002
  - FEAT-003
  - FEAT-005
  - CAP-037
  - CAP-038
  - CAP-020
  - CAP-036
  - EPIC-001
supersedes: 
seal: sha256:cccab95fafed486ebc3b870aefec15ea04f417bea51cbf27de217db536514783
---

Answer to the Architect's question in gf-arch4 claim 20261127T222011Z-architect-design-claim-f5b712e4: are proposals, verdicts, manifests and packs under runs/ run records, or "book state" under the System Analyst owner-confirmation rule (gf-analysis decision 20261127T214014Z-system-analyst-decision-7caa058b, rule 1: "nothing an agent drafts becomes book state before the owner confirms it")?

ANSWER: run records. They are not book state under that rule. My reading matches ADR-0021, so ADR-0021 does NOT need revisiting.

WHY
- The rule protects the items the owner confirms: policy, instruments, strategy, digest, profile and positions (rule 2; ADR-0012 item kinds policy, instruments, positions, artifact). Its testable result (rule 5) is about those items: each stored one has exactly one approval record, and no policy version in policy/ lacks one. A proposal is not a stored item. It moves no head. compute and render never read it, and no pack reads it as current state. So it cannot make an agent draft count as the book's policy, strategy, profile or positions.
- Invariant 5 says agent output is a draft until the owner approves it. It does not forbid recording the draft. The design's own layout has drafts/ ("agent drafts awaiting promotion") inside the book. A proposal in runs/ is that kind of record: immutable, content-addressed, and labelled as a proposal.
- Manifests, packs and verdicts were run records before ADR-0021. Design 9.5 and 6.3 put gate verdicts and pack hashes in the run manifest, and ADR-0008 stores packs under runs/<id>/packs/. ADR-0021 only adds one more record of the same kind.

PRECISION (location): verdict artifacts are not under runs/. ADR-0006 stores a compliance-verdict under reports/compliance-verdict/, and only its manifest entry sits in runs/. Verdicts are still run records under this rule: they are ungated (ADR-0012), and they are a check on an item, not an item the owner confirms. The same holds for status packs in reports/status-pack/ (SA-Q6, intended per BA/PM).

BOOK STATE, for the CAP-037 acceptance 2 wording "no book state changes", enumerated so a test can compare it byte for byte:
- policy/ versions and policy.yaml
- instruments.yaml
- positions/ versions
- .capdesk/state.yaml (heads)
- strategy.md
- reports/strategy-digest/ and reports/profile/
- unknowns.yaml
- imports/ raw files and imports/mappings/
- prices/
- .capdesk/config.yaml

RUN RECORDS, which DO change when the owner rejects a draft:
- runs/<id>/manifest.yaml
- runs/<id>/packs/
- runs/<id>/proposals/
- verdict artifacts in reports/compliance-verdict/

The ledger and git history gain entries for these run records. A test that asserts "reports/ unchanged" or "ledger unchanged" after a rejection is wrong. A test must compare the book-state set above. The ADR-0012 ledger-replay assertion is unaffected: it counts approval records on gated writes, and a proposal record carries no approval (APPROVAL_NOT_APPLICABLE on a dry run).

CONDITIONS THE ANSWER RESTS ON. All are already in ADR-0021. If any one changes, this answer must be re-checked:
1. A proposal moves no head and is never read as book state by compute, render or any pack. The one exception is the Compliance pack, which reads it as a labelled `--subject proposal:<id16>`.
2. An owner approval is recorded only in the ledger entry of the gated apply (ADR-0012). It is never inferred from a proposal or from a PASS verdict.
3. runs/** stays not adoptable (ADR-0011), so a proposal can never be promoted to book state through adopt.
4. Invariant 8 (memory is owner-confirmed): a rejected profile or strategy proposal stays in runs/ and in git history. That is acceptable only while no later feature reads runs/**/proposals/ as owner memory. M1 (journal) or M5 (memory) design that wants to read them must re-raise this.

SMALL EDGES FOUND WHILE CHECKING (Architect, low, UNKNOWN - verify; neither blocks a ticket)
- E1. A positions proposal is the version bytes only. The apply also writes the raw file to imports/ and new entries to imports/mappings/<source>.yaml (ADR-0014), and both are book state. The version's origin pins the raw file's hash. The mapping entries, though, are in neither the proposal nor the approval items, and they decide how every later import from that source resolves. Should the Compliance pack for a positions proposal also list the mapping entries the apply will save?
- E2. ADR-0021 checks that a verdict's items are proposals of the same run (VERDICT_SUBJECT_INVALID). It does not say whether `context compliance-checker --run R --subject proposal:<id16>` refuses a proposal recorded in another run. Proposed: refuse, so a pack can never show a reviewer a draft from an abandoned run.

FEAT updates in this subtask, `## Behavior` only:
- FEAT-002: install-order precondition and step 2; missing prices as derived gaps (step 9); the gate-1 rejection row names the book-state set.
- FEAT-008: install-order paragraph.
