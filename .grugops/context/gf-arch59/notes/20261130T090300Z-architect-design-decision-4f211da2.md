---
id: 20261130T090300Z-architect-design-decision-4f211da2
kind: decision
by: architect-design
at: 2026-11-30T09:03:00.053Z
verified_by: 
confidence: high
refs:
  - ADR-0001
  - CAP-093
supersedes: 
seal: sha256:5ccd6603249e09244a766ef19083a1e8772029d50f1487989d08b26dd0fc8e65
---

Architect ruling for the CAP-093 Tech Lead clarification (subtask gf-arch59; context `cap-093`, note 20261130T085744Z-tech-lead-decision-2405c523, "Findings that go beyond the ticket", items 1 and 2). ADR-0001 is amended; the lines are marked "(gf-arch59)".

## Ruling 1: the empty duplicate key line is option (a), within the rules
- Step 4 reports the line of the clashing key node's `range[0]`, as the R2 row already says, for empty keys too. That is the Tech Lead's default. The owner approved the R2 row, and the row names `range[0]`. What was wrong was the claim in the "YAML pass order" row that every refused file keeps yaml's line, because the measured pools held no empty key. So this is a correction within the rules, not an owner rule change. No file changes between accepted and refused, and every refused file keeps its reason. No ticket goes back to In Design.
- ADR-0001 "YAML pass order" now says "three exceptions", and exception (3) is added: when the clashing key is empty (no text, with or without a tag or anchor), the line can differ from yaml's. The R2 row notes that its 0-difference measurement had no empty key.
- Why the empty-key line differs (read in yaml 2.9.1 source): `composeEmptyNode` places the empty node with `emptyScalarPosition`. That skips back over spaces, comments and line breaks to just after the last token before the key: the `?` (or the key's last tag or anchor) in a block map, or the previous `,` or `{` in a flow map. yaml's DUPLICATE_KEY is raised at `keyProps.end` (resolve-block-map.js:64, resolve-flow-collection.js:165), which is where the key's props end.
- Measured (yaml 2.9.1, Node 26.12.1, `timeout 300`, `--max-old-space-size=4096`; a simulated step-4 pass, a one-pass Set per map; scalar keys only, no collection key, no `toString`; probe `scratchpad/arch59-probe.cjs`):
  - `~: 1\n?\n: 2\n` gives 2 (yaml 3)
  - `{a: 1,\n: 2,\n: 3}\n` gives 2 (yaml 3)
  - `?\n?\n` gives 2 (yaml 3)
  - `~: 1\n? # c\n: 2\n` gives 2 (yaml 3)
  - `~: 1\n?\n\n\n: 2\n` gives 2 (yaml 5). So the gap is not always 1 line, as the TL note says. The ADR says "can be earlier".
  - These give the same line as yaml: `~: 1\n: 2\n` (2), `{: 1, : 2}\n` (1) and `a: 1\na: 2\n` (2).
  - None of these texts has a step-3 error or warning under `uniqueKeys: false`.
- Rejected, (b) match yaml's line. The composed document does not keep `keyProps.end`. Getting it needs `keepSourceTokens`, and the options are fixed (ADR-0002 rule 4). A heuristic from the value node's position is not exact: an empty value, or a comment before the value, moves it. Re-running yaml's check when a duplicate is found brings back the quadratic cost on exactly the files R2 is about. All of that cost would buy one line number in a file that is refused either way.

## Ruling 2: precedence item 2 is inside exception (2), now worded
- Step 3 is `doc.errors[0] ?? doc.warnings[0]` (main `src/core/model/yaml.ts`, line 79). Exception (2) now says it covers every step-3 refusal, whatever its reason. An unknown tag (`explicit YAML tags are not allowed`, a yaml TAG_RESOLVE_FAILED warning) and a second document (`the file holds more than one YAML document`, MULTIPLE_DOCS) also win over a duplicate, wherever they sit in the file. A tag before the duplicate wins too, because the duplicate used to be an error, and errors beat warnings.
- Re-measured: `a: 1\na: 2\nb: !foo x\n` gives TAG_RESOLVE_FAILED at 3; `a: !foo 1\na: 2\n` gives it at 1; `a: 1\na: 2\n---\nc: 1\n` gives MULTIPLE_DOCS at 3. Under `uniqueKeys: true`, yaml gave DUPLICATE_KEY at 2 for all three.

## Test rows the CAP-093 engineer adds
In test/core/model/yaml-key-passes.test.ts, the TL plan's C11. These are guards: on the base, yaml's own check gives the duplicate reason at line 3, so they are red there. The PR says so.
- C11a: `~: 1\n?\n: 2\n` gives exactly `{ok: false, reason: "a key appears twice in one map", line: 2}`.
- C11b: `{a: 1,\n: 2,\n: 3}\n` gives exactly `{ok: false, reason: "a key appears twice in one map", line: 2}`.
- Keep C2's three precedence rows as the TL plan has them (tag at 3, tag at 1, multiple documents at 3).
- No other change. The criterion 3 property pool keeps no empty key: its oracle is yaml's line, which exception (3) does not follow.

## For BA/PM (next touch; this ruling edits no ticket)
- In the ticket, "every refused file keeps its reason and line" needs exception (3), the empty-key line, with exceptions (i) and (ii). Exception (ii) covers the whole step-3 class: any parser error or warning, including an unknown tag or a second document, not only the criterion 2 example.

## NFR and migration
- No NFR impact. NFR-14: the reasons stay fixed text. NFR-15: unchanged.
- No stored file changes. The callers' codes are unchanged. A `line` shows only for config.yaml (`CONFIG_INVALID`) and input files (`YAML_MALFORMED`). No file the core writes has an empty key.
