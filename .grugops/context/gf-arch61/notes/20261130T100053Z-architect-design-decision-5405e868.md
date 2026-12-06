---
id: 20261130T100053Z-architect-design-decision-5405e868
kind: decision
by: architect-design
at: 2026-11-30T10:00:53.088Z
verified_by: 
confidence: high
refs:
  - ADR-0001
  - CAP-093
supersedes: 
seal: sha256:1923d2ab57dfa4b088853ae13e68a9d2e5ef26b4721b5ba21c1f8ff2269f76d4
---

Architect/Design ruling on CAP-093 QE gap G1 (subtask gf-arch61; QE note 20261130T095615Z-qe-e2e-decision-a5c5a09f). ADR-0001 amended. The new lines are marked "(gf-arch61)".

## Ruling: a correction within the rules, not an owner rule change
- I chose exception (4), and the R2 row also states the exact line rule. The "YAML pass order" claim compares refusals with ba6a8ac ("keeps its reason and line, with N exceptions"). This class changes the line a config.yaml or input-file caller shows, so it belongs in that list as (4), the way gf-arch59 added (3). The R2 row now carries the rule that holds on multi-line maps: for a clashing key that has text, the line is the smallest line among the DUPLICATE_KEY errors that yaml 2.9.1 raises under `uniqueKeys: true`. Empty keys stay under exception (3).
- Within the rules: no file moves between accepted and refused, the reason is unchanged, and only the line changes, in files that are refused either way. The owner-approved R2 rule (the clashing key with the smallest offset, the key node's `range[0]`) is what the code builds. What was wrong was only the claim that the line always matches yaml's.
- No code change and no test change. No caller code or message changes. BA/PM should reword the ticket's "keeps its reason and line" the next time they touch it, as the QE note asks. This ADR edits no ticket.

## What changed in ADR-0001
- Status: an "Amended 2026-11-30 (... gf-arch61)" paragraph.
- Row "YAML pass order": "~~(gf-arch59) three~~ (gf-arch61) four exceptions", and exception (4). It gives the cause, yaml's compose order: a flow map checks the key after its value (`compose/resolve-flow-collection.js`), a block map before (`compose/resolve-block-map.js`). It also gives the 4 measured examples, the block control, the general smallest-DUPLICATE_KEY-line rule, and the rejected alternative (copying yaml's compose order into the pass). One further line says that for steps 4 and 9, "first in document order" is the smallest offset, not the visit order. A map's callback runs before the maps nested in its values. The row's old parenthesis "(the yaml `visit` order)" was loose for those two steps.
- Row "YAML duplicate keys (R2)": the "(measured equal on the same 30000 maps)" statement now says that the pool held single-line flow maps only, so it held no exception-(4) file, and that on multi-line maps the pass gives the smallest DUPLICATE_KEY line. The Why column says which pools were measured. The 43 hand cases and the 30000 random maps (gf-arch57) held no exception-(4) file. QE Q2 (seed 9393, 2000 runs, multi-line block and flow) and the gf-arch61 probe below measured the multi-line rule.

## Code verified (git show 05b9d4e:src/core/model/yaml.ts)
`firstClash` visits every Map with 2 or more items. It walks the items in order with one Set, skips keys that are not scalars and NaN ids, and stops at the map's first key whose id is already in the Set. Over all maps it keeps the key with the smallest `range[0]`. `parseBook` reports `lineCounter.linePos(range[0]).line`. That gives the smallest-offset clashing key in the file. yaml raises DUPLICATE_KEY for every key that `mapIncludes` an earlier item of its map. It reports the error at `keyStart = props.end`, the end of the last start token, which comes right before the key token, so it falls on the key's line for any key that has text. The two sets of clashing keys are the same, and so the smallest lines are the same. Empty keys are the exception (3) case.

## Probe (bounded; yaml 2.9.1 from the main checkout's node_modules, Node 26.12.1, timeout 300, --max-old-space-size=4096, no toString, no toJS)
A transcription of firstClash/firstDuplicateKey at 05b9d4e, compared with raw parseDocument under `uniqueKeys: true`. Each file counts only when the `uniqueKeys: false` parse has no error and no warning.
- Hand cases: the 4 QE examples give 1/2/1/1, where yaml's first error gave 2/3/2/2 and the smallest DUPLICATE_KEY line is 1/2/1/1. The block control `a: 1\na:\n  b: 1\n  b: 2\n` gives 2, as yaml does. A tag or anchor on the line before a flow key (`{a: 1, !!str\n a: 2}`) gives 2, as yaml does. So does an explicit block key with its tag on the `?` line (3 = 3). `{a: {b: 1,\n b: 2}, a: 3}` gives 2 = 2.
- Random: two pools of 4000 multi-line block and flow maps (mulberry32; tagged, anchored and quoted keys; no empty key). 6097 refused files, 0 outcome mismatches, 0 differences from the smallest DUPLICATE_KEY line, and 541 files whose line is earlier than yaml's first error (the exception-(4) class).
- Scripts: scratchpad arch61/probe.cjs and probe2.cjs (not kept in the repo).

## Open
- `UNKNOWN - verify`: the claim that the gf-arch57 30000-map pool held single-line flow maps only comes from the QE note. The gf-arch57 probe scripts were not kept, so I could not re-read the pool.
- state-check: the one finding is the CAP-096 trace (trace-stale), from the concurrent cap-096 work, not from this edit.
