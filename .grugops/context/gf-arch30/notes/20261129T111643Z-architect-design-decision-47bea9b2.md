---
id: 20261129T111643Z-architect-design-decision-47bea9b2
kind: decision
by: architect-design
at: 2026-11-29T11:16:43.198Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-052
  - CAP-063
supersedes: 
seal: sha256:7434d108e60831a8742189a846ab55c75d8869969ce2e4ab49c903598fb28fed
---

Architect ruling gf-arch30, 2026-11-29: CAP-052 QE N1 (the checker reads a src/core specifier as a path, Node reads it as a URL). Inputs: QE note 20261129T110109Z-qe-e2e-observation-abe16bd3, Security/NFR note 20261129T110902Z-security-nfr-decision-022d9228 (MEDIUM), acceptance 20261129T110952Z-orchestrator-decision-942ced6e, ADR-0002 gf-arch23/26/27, CAP-063. Recorded as one ADR-0002 rule 2 line marked "(gf-arch30)", a sub-bullet of the gf-arch26 "No % in a src/core specifier" bullet.

## Rule
- Allow-list, not deny list. The import-boundary check refuses every import or export specifier of a src/core file (relative, bare or node:) unless the whole specifier matches `^(?:node:)?[A-Za-z0-9._/-]+$`. Refuse, never decode.
- Why an allow-list: Node ends the path at `?`/`#`, drops TAB/LF/CR, decodes `%2e`; the URL parser treats more characters specially than any list names, and deny lists fell behind before (gf-arch26). With the allow-list the path reading and the URL reading agree by construction. Rejected: the deny list `[\\%?#]` plus C0, space and DEL.
- A scoped package or any other character needs an ADR-0002 amendment.

## Interaction with B1 and B3
- One condition. It replaces `/[\\%]/.test(fileName)` as the first branch of the `ok` ternary. Backslash and `%` are outside the class, so B1 and B3 become named cases of it; their comments and cases stay.
- At most one failure line per specifier, text unchanged (`<file>: import-boundary rule: <specifier>`), because the B1/B3 cases assert it with toEqual. CAP-052 criterion 22 `node:fs%2fpromises` and CAP-063's cases still see exactly one line. The CAP-063 node: tier list runs after it in the same expression and must add no second line.
- Adds a ban, relaxes nothing (not Fundamental).

## Measured (2026-11-29, Node v26.12.1, scratch scripts only, nothing written to the repo)
- All 87 local branches: 33 distinct src/core blobs, 30 distinct specifiers (ts.preProcessFile over git ls-tree per branch). 0 fail the allow-list.
- test/build/src-layout.test.ts at f7fd48a: 65 import texts, 114 specifier checks in src/core/model and src/core/book; old and new condition agree on all 114, so every existing case passes unedited.
- New condition refuses: `../../cli/zzq_target.js?/../../core/model/zzq_decoy.js`, the `#` form, `../.\t./cli/x.js`, the `\n` and `\r` forms, `../../../node_modules/yaml/dist/index.js?/../../../../src/core/model/y.js`, `node:crypto?x`, `./a b.js`. Accepts `..`, `zod/v4`, `yaml/.hidden`, `../model/hash.js`.

## Lint
- Checker only. The checker is the one place that reads specifier text and runs at every gate via npm test. These characters come only from deliberate construction, so an editor message helps no honest author; a no-restricted-imports regex would be a second copy every tier block must re-list (flat config replaces options). Security/NFR called the lint twin optional.

## Carrier
- Ships in CAP-063, after CAP-052 merges (deadline per acceptance: before EPIC-001 closes and before the M2 provider exception).
- CAP-063 must: change the first branch of `ok` in test/build/src-layout.test.ts checkSrc to the allow-list negation, with a comment citing gf-arch30; add cases each expecting exactly one line: the `?` and `#` forms, `../.\t./cli/x.js`, the `\n` and `\r` forms (escapes in the virtual source), the node_modules `?` form; accepted control `../model/hash.js`; real run stays 0 failures. Existing B1/B2/B3 and CAP-056 cases stay unedited.
- BA/PM adds this to CAP-063 scope and criteria (and the P1 priority from the acceptance). Security/NFR's interim grep in each src/core review ends when CAP-063 merges.
- Rollback: restore `/[\\%]/` as the first branch and drop the gf-arch30 cases.

UNKNOWN - verify: the Node 24.11.0 floor and macOS (the rule reads specifier text only, so no runtime dependence expected).
