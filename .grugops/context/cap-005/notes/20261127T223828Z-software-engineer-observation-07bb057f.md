---
id: 20261127T223828Z-software-engineer-observation-07bb057f
kind: observation
by: software-engineer
at: 2026-11-27T22:38:28.266Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - EPIC-001
  - FEAT-004
  - ADR-0002
  - NFR-01
  - src/core/model/canonical.ts
  - src/core/model/hash.ts
  - src/core/model/num.ts
  - src/core/model/order.ts
  - src/core/model/yaml.ts
  - test/helpers/determinism.ts
supersedes: 
seal: sha256:4353fd2eb18fdf151f0fac18c7c57dfdf003cf489504057a1b73482d83c36dd5
---

Published as an observation, not an artifact-ref: note.js refuses an artifact-ref without sha, gate_run and content_hash, and this install has no gate stamp.

CAP-005 implemented. Branch `grugops/ticket-to-pr-CAP-005`, cut from `grugops/ticket-to-pr-CAP-001` at 73fc22e (CAP-001 not merged). Commits: 71df22f (the work), 88a5da1 (a comment fix in helper.test.ts). Not pushed and no PR, as the Orchestrator asked. Worktree: /home/olger/projects/public/capbook-ai-desk/.claude/worktrees/agent-ae4707a7c34e5d292.

Files (17 new, none changed):
- src/core/model/order.ts: byCodeUnit (ADR-0002 rule 3).
- src/core/model/canonical.ts: canonicalJson and CanonicalJsonError (message plus `path` property).
- src/core/model/hash.ts: sha256(string | Uint8Array) and sha256Canonical, giving `sha256:<64 lowercase hex>`.
- src/core/model/yaml.ts: stringifyBook. Its options are one frozen object: indent 2, lineWidth 0, minContentWidth 0, collectionStyle block, aliasDuplicateObjects false.
- src/core/model/num.ts: formatAmount, formatWeight, formatQuantity and isDecimalString (rule 5).
- Tests in test/core/model/: order, canonical, hash, yaml and num (.test.ts).
- test/helpers/determinism.ts: MATRIX (12 runs), runAcrossEnvs, compareRuns and assertDeterministic.
- test/helpers/fake-clock.mjs: preloaded with NODE_OPTIONS=--import.
- test/determinism/helper.test.ts.
- Fixtures: test/fixtures/determinism/{stable,clock,tz,locale}.mjs.

Where each acceptance criterion is proven:
1. canonical.test.ts "sorts keys and drops whitespace".
2. canonical.test.ts "throws naming the path..." checks both `$.x` and `$.a[1].b`.
3. canonical.test.ts "is identical for 1000 generated shuffles" (fast-check, numRuns 1000, default seed). Ids and keys use the binary unit, so non-ASCII and astral characters occur. The shuffled copy inserts its keys in reverse order.
4. num.test.ts runs the toFixed vectors from the plan as a table for both formatAmount and formatWeight.
5. helper.test.ts covers the stable fixture (passes, 12 runs) and the clock fixture (throws, naming exactly the six now=2028 runs; the first run's stdout is 2026-01-15T12:00:00.000Z). The tz and locale fixtures each fail on their own axis.

Deviations from the plan:
- compareRuns returns `{label, streams}[]` instead of bare labels, so assertDeterministic can say which stream differed. The labels are still the first field.
- Additional tests: a timeout test (timeoutMs 200 -> ETIMEDOUT), an env-leak test (a parent's LC_TIME, TZ, NODE_OPTIONS and a probe variable do not reach the child) and an expectStatus=3 pass case.
- The golden YAML test leaves out an empty list. yaml writes it as `a:\n    []` (flow style). The library does this deterministically and no criterion asks for it.
