---
id: 20261129T102319Z-architect-design-decision-b00e3826
kind: decision
by: architect-design
at: 2026-11-29T10:23:19.372Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-063
supersedes: 
seal: sha256:36297b1f692b1ce2bf143692be66a2e48c7c7780b23e02b8b3f0ac4a39a80e10
---

Architect/Design, subtask gf-arch27, 2026-11-29. Answers the BA/PM open question in note 20261129T102023Z-ba-pm-decision-e0638af0 (context gf-plan21; ticket CAP-063, Dependencies "Missing input"), on the gf-arch26 ruling in note 20261129T101321Z-architect-design-decision-9d9cd3a8. ADR line added: memory-bank/50-decisions/ADR-0002-determinism-enforcement.md, rule 2, under the gf-arch26 "Node built-ins (gap 5)" bullet, marked "(gf-arch27)". Nothing else edited, nothing committed.

## Ruling
- `node:fs/promises` joins the tier (a) `node:` allow-list (src/core outside the data-only tiers). The list now has node:fs, node:fs/promises, node:path, node:child_process, node:crypto, node:process and node:util/types.
- The tiers (b) and (c) list stays node:crypto and node:util/types.
- No bare twin on either checker list. The checker already refuses every bare built-in: its bare regex lets only yaml and zod through (main test "rejects import { readFile } from "fs";"). The lint deny lists keep both twins (nodeAndBare) as they are.

## Reasons (measured or read 2026-11-29)
- Measured on Node v26.12.1: `require("node:fs").promises === require("node:fs/promises")` gives true, and in ESM `import { promises } from "node:fs"` is the default export of `node:fs/promises`. Leaving the specifier out closes no route while node:fs is allowed.
- Determinism: async fs reads the same disk as sync fs and adds no clock, locale or randomness read (rule 1). The extra risk is the write order of concurrent promises. It is open through node:fs (`promises` and the callback APIs) too, so no specifier list closes it. Review of src/core/book owns it.
- git grep over every local branch: no src/core file imports node:fs/promises. src/core uses node:fs only (input-file.ts on main and others; CAP-007 and CAP-015 book files).
- The lint tiers already split it this way: eslint.config.js `dataOnlyImports` bans fs/promises in tier (b), and test/lint/determinism-breadth.test.ts pins "src/core/artifacts: flags node:fs/promises" and "src/core/book: allows node:fs/promises".

## Effect on existing checker cases
- CAP-056 "accepts the allowed imports and TypeScript file types" (main, and the same at 0baa688): passes unedited. Correction to the BA/PM note: the `node:fs/promises` line is only in src/core/book/x.ts; the three src/core/model files read `export {};`.
- CAP-052 criterion 18 "accepts the named subpaths, bare and relative specifiers" (0baa688, test/build/src-layout.test.ts l.277): `import e from "node:fs/promises"` in src/core/model/x.ts fails under the tier (b)/(c) list, and lint already refuses that import in that file. This is a planned change in CAP-063: the case changes so it still tests the specifier shape, and the Tech Lead picks how (for example, that line moves to a src/core/book file). CAP-063 criterion 7's "every existing test passes unedited" excludes that one case. CAP-052's footprint does not change (gf-arch26 Consequences).

## Rejected
- Keep node:fs/promises out of tier (a) and change the CAP-056 case. That edits an accepted test for no gain, because node:fs exposes the same API.
- Add node:fs/promises to the data-only list so criterion 18 passes unedited. That allows disk access rule 2 bans in tiers (b)/(c), and it contradicts the lint ban.

## For BA/PM (CAP-063 re-check; BA/PM words it)
- Tier (a) list in Scope gains node:fs/promises. Criterion 6 gains one accepted tier (a) case, src/core/book/x.ts importing node:fs/promises. Criterion 5 may gain a tier (b) case refusing node:fs/promises in src/core/model/x.ts.
- Criterion 7 names the one planned change to the CAP-052 criterion 18 case.
- Not a Fundamental: change. It allows a specifier that has the same API surface as an allowed one and relaxes no lint rule.

## Still UNKNOWN - verify
- Whether the Node 24.11.0 floor has node:fs/promises with the same identity. Only v26.12.1 is installed. The checker reads the specifier text only.
