---
id: 20261129T110902Z-security-nfr-decision-022d9228
kind: decision
by: security-nfr
at: 2026-11-29T11:09:02.263Z
verified_by: 
confidence: high
refs:
  - CAP-052
  - NFR-08
  - NFR-01
  - CAP-063
supersedes: 
seal: sha256:5cc71e83a271f90dc2b857efe293c8a4447b22209c62aceec898e5ae169c36b0
---

CAP-052 Security/NFR review (subtask cap-052-sec), 2026-11-29. Branch grugops/ticket-to-pr-CAP-052, head f7fd48a. Config: mode lean, ASVS L1, security.block_on high, compliance_regime []. Node v26.12.1, ESLint 10.16.0, typescript-eslint 8.74.0, Linux. NFRs reviewed: NFR-01, NFR-08 and ASVS V1.3.2.

RESULT: PASS_WITH_RISKS. No fix is required on CAP-052. CAP-052 can move In Security/NFR -> Ready for UAT. One condition applies before merge: the N1 acceptance (MEDIUM, below) is recorded, either by the owner or by the Orchestrator under the owner's delegation, since N1 is medium.

## Method (read-only; nothing committed)
- Read: ADR-0002 (gf-arch15, gf-arch23, gf-arch26, gf-arch27 lines), CAP-052, CAP-063, Architect note 9d9cd3a8, Tech Lead plan 30bfe2f1, engineer note a48f5d37, QE notes 5b7d6970 and abe16bd3, and Orchestrator note 05e06623. Code read with git show and git diff (0baa688..f7fd48a).
- Probes ran in a detached scratch worktree at f7fd48a with npm ci there. The probe files were deleted afterwards and the worktree was removed.
- At f7fd48a, run in the scratch worktree: `npm run lint` exit 0, `npm run typecheck` exit 0, and 5 targeted test files (core-imports-allow, core-imports-allow-qe, src-layout, core-routes, core-routes-qe) with 382/382 passed. QE's full gate at f7fd48a (1409 passed, skip 0, merge with main clean) is cited, not re-run.

## 1. The gf-arch26 additions as built: they hold (confirmed)
- G1, the node:process allow-list (tier (a), `allowImportNames: ["default"]`): holds.
  - A named import (`hrtime` and others) gives no-restricted-imports with the gf-arch26 tag, and so does `export * from "process"` in src/core/positions.
  - The default import stays allowed, as the CAP-001 pin requires.
  - `import { default as p } from "node:process"; p.hrtime()` passes. That is an alias under accepted risk A1, as ruled, and I confirm that placement.
  - Tiers (b) and (c) keep the whole-module ban: dataOnlyImports does not spread processNamedImports.
- G2, the node:crypto allow-list (every tier, through coreImportsBase and dataOnlyImports): holds.
  - `createHash` alone is allowed. `createHash` together with `randomBytes` is refused.
  - A namespace import of bare `crypto` in context is refused.
  - I confirm the class-wide refusals beyond QE's names: randomUUIDv7, randomFill*, generateKey*, subtle, DH/ECDH, and default, namespace and type imports. An allow-list is the right shape, because the hand-kept list already fell behind Node's exports.
  - I confirm "no `crypto.webcrypto` property ban". With default and namespace imports refused, no src/core binding carries `webcrypto`.
  - A side-effect `import "node:crypto"` binds nothing. Accepted.
- G3, the perf_hooks whole-module ban (every tier): holds. `timerify as t` in artifacts is refused, and so is the side-effect `import "perf_hooks"` in model, both with the tag. The M2 provider exception never lifts it (ADR-0002 gf-arch14 list); I confirm.
- B3, the `%` refusal: holds for all 7 criterion 22 spellings, and the 8 accepted specifiers still pass. Refusing without decoding is the right call.
- The gf-arch14 Architect additions (http2, inspector, vm and worker_threads with their bare twins, the `module` global, process.binding, process.dlopen, crypto.getRandomValues): confirmed. Criteria 12 to 15 pass in core-routes.test.ts at f7fd48a.
- src/cli gets none of the core bans (checked by probe).
- QE gaps 7 and 8 stay under A1, rated LOW. I confirm that placement, so no ticket.
  - Gap 7: `(process satisfies NodeJS.Process).uptime()` in src/core/book passes the full type-aware lint. It is a wrapper, the same class as an alias.
  - Gap 8: `globalThis.Function("return 1")` in src/cli IS refused at the gate by `@typescript-eslint/no-implied-eval` in the type-aware run (measured: exit 1). Only the disableTypeChecked test harness misses it.

## 2. QE N1: the checker reads a path, Node reads a URL. Rated MEDIUM, not blocking; accepted with a deadline, carried by CAP-063 after an Architect rule line
Reproduced at f7fd48a in the scratch worktree.
- Files: src/core/model/zzs_q.ts held `export { where } from "../../cli/zzs_target.js?/../../core/model/zzs_decoy.js";`. Siblings used `#`, `?x=` and a tab escape, the tab one under `// @ts-expect-error -- probe`. A core decoy exported `where`.
- `tsc --noEmit` exit 0. Type-aware `npx eslint` on the probe files exit 0: ban-ts-comment allows a described `@ts-expect-error`. `npm run build` exit 0.
- Running the built code printed "src/cli reached" for all 4 routes.
- The extracted checkSrc ran on the real files: 0 failures.
- Battery against the checker. ACCEPTED, and Node reaches dist/cli: `?`, `#`, tab, LF and CR. ACCEPTED, but no route, because the URL parser percent-encodes rather than strips them: VT, FF, NUL, space, U+2028 and fullwidth dot. REFUSED: `%` and a leading tab. So the set of characters on which the two readings disagree is exactly `?`, `#`, TAB, LF and CR.
- Wider than QE stated: the `?` form reaches any file by relative path, not only src/cli. `../../../node_modules/yaml/dist/index.js?/../../../../src/core/model/y.js` normalises to src/core/model/y.js for the checker, and Node loads node_modules/yaml/dist/index.js. So it also skips the yaml/zod subpath rule, and it can reach any installed JS file, so a network-capable one too.
- Pre-existing: the same battery against main afbe11c's checker ACCEPTS `?`, `#`, tab, LF and CR, and also `%`. N1 came in with CAP-056. CAP-052 does not introduce it and does not widen it, and CAP-052 strictly tightens the checker (B1 to B3).
- Rating: MEDIUM. QE proposed HIGH; no ASVS L1 requirement maps to this control, so this is a severity set with a stated reason, not an override of the default map. Severity owner: security-nfr. Reasons:
  - (a) It is deliberate construction only. A typecheck-clean `?`/`#` route needs a decoy module in src/core with matching exports. The tab, LF and CR forms need a `@ts-expect-error`. No natural spelling hits it.
  - (b) It is unused. All 29 distinct src/core specifiers on all 87 local branches use only `[A-Za-z0-9._/-]` plus a leading `node:`. The grep below gives 0 hits across them.
  - (c) Review sees it: a `?`, `#` or escape inside an import line, next to `cli` or `node_modules`.
  - (d) It belongs to the same class as accepted risk A1 (deliberate indirection; ADR-0002 gf-arch11: a tripwire for direct use, not a containment boundary).
  - (e) Blocking CAP-052 would keep N1 open on main and also keep QE gaps 1 to 3 and 6 open. Blocking raises exposure; it does not lower it.
  - What keeps it above LOW: it makes the ADR-0002 rule 2 sentence "a relative specifier must resolve inside src/core" false at every automated gate, and its reach includes network-capable code (NFR-08).
- Decision: CAP-052's merge is NOT blocked. Accept N1 as a risk with a carrier and a deadline. The owner accepts it, or the Orchestrator applies the owner's delegation (medium).
  - Carrier: CAP-063, which edits the same `ok` expression.
  - Deadline: CAP-063 merged before EPIC-001 closes and before the M2 provider exception, the same sequencing CAP-052 had.
  - Interim control until CAP-063 merges: every src/core ticket review (QE and Security/NFR; CAP-007 next) runs this command and expects 0 lines: `git grep -n -P "(from|import|require)\s*\(?\s*['\"][^'\"]*[?#%\\\\\x00-\x1f]" <ref> -- 'src/core/**'`. Measured: 0 hits on all 87 local branches. It flags all three probe forms (`?`, the backslash-t escape and a raw tab).
- It needs an Architect rule line. B3 names only `%`, so the engineer may not widen it. Suggested shape (the Architect decides): a new rule 2 bullet in the form of the gf-arch26 B3 bullet, titled "A src/core specifier uses only plain characters".
  - Rule: the import-boundary check refuses every import or export specifier of a src/core file unless it matches `^(?:node:)?[A-Za-z0-9._/-]+$`, that is, ASCII letters, digits, `.`, `_`, `-` and `/`, plus the `:` of a leading `node:`. Refuse, never decode. The failure has the B1/B3 form, one line per specifier.
  - Why: Node resolves a relative specifier as a WHATWG URL. It drops TAB, LF and CR anywhere, ends the path at `?` or `#`, and decodes `%2e`. The checker reads a posix path. A character allow-list makes the two readings agree by construction, and it also covers any character the URL parser treats specially that is not yet named. This is the same "class, not list" reasoning as gf-arch26.
  - It subsumes B1 (backslash) and B3 (`%`). They can stay as named cases. One condition in the first branch of the ternary keeps the existing one-failure-per-specifier assertions true, including criterion 22's `node:fs%2fpromises`, which is the CAP-063 hazard the engineer named.
  - Minimal alternative if the Architect prefers a deny list: `[\\%?#]` plus every C0 control, space and DEL.
  - Cases for the carrier: the `?` and `#` forms above, `../.<TAB>./cli/x.js`, the LF and CR forms, the node_modules `?` form, and one accepted control (`../model/hash.js`). The real run stays at 0 failures.
  - An editor-time twin (a no-restricted-imports `patterns` regex) is optional and not required.

## 3. QE N2: allowImportNames does not see `import p = require(...)`. Rated LOW, accepted, no ticket
- It is still refused at the gate by `@typescript-eslint/no-require-imports` (recommendedTypeChecked; not type-aware, so it also runs under disableTypeChecked). `noInlineConfig` in src/core stops an inline disable.
- It works only in a .cts file. It is no regression, because the old importNames entries missed it too.
- QE pins it: 5 cases in test/lint/core-imports-allow-qe.test.ts. If a later config change drops that rule for src/core, the pin fails.
- Owner of the accepted risk: tech-lead (lint config owner). The Orchestrator may apply the owner's delegation, since it is LOW.

## 4. CAP-063 rating: MEDIUM, so priority P1 (raised from P2 provisional)
- Gap 4, `new WebSocket(...)`, is direct use of a network client that passes every gate with no indirection (NFR-08). That is exactly the route the tripwire exists for, the same class as `fetch`.
- Gap 5, the deny-list import lists: `node:sqlite` in the data-only tiers, and repl, cluster, wasi, diagnostics_channel and trace_events everywhere. A deny list fails open on every module Node adds.
- With N1 added, CAP-063 becomes the carrier of a MEDIUM accepted risk with a deadline.
- No src/core code uses any of these today (verified for the specifiers), and review sees a new use. That keeps it out of CAP-052, but not low.
- P1, with the deadline above: before EPIC-001 closes and before the M2 provider exception. It starts right after CAP-052 merges.
- Additions confirmed:
  - `navigator`: CONFIRMED (NFR-01). Measured on Node v26.12.1: `navigator.language` is en-US with LC_ALL=C, de-DE with LC_ALL=de_DE.UTF-8, and `und` with only LANG=fr_FR.UTF-8. `hardwareConcurrency` gives 24, a host read. It is the same class as Intl and process.env.
  - `crypto`, the Web Crypto global: CONFIRMED (NFR-01). `crypto.subtle.generateKey` is a function and makes random keys past the two property bans. src/core hashes through the `createHash` import and needs no global. The property bans stay.
- Scope addition for BA/PM: N1 as above, once the Architect line exists. `node:` specifiers with trailing junk (`node:crypto?x`, `node:fs/`) pass the checker's `node:.+` today. Node refuses them, so they are no route, and the CAP-063 whole-specifier allow-list closes them anyway.

## 5. Anything new
- LOW, observation only, no fix: a described `@ts-expect-error` is allowed in src/core, and it is the only visible sign of the gap 6 and N1 tab/CR forms. The N1 rule closes those routes, so I add no control. If another route through it appears, the Architect may tighten ban-ts-comment for src/core.
- No other new exposure. CAP-052 adds no src/ code, no dependency and no data path. It touches no personal or financial data and compliance_regime is empty, so there is no Compliance Officer hand-off.
- ASVS L1 walk: only V1.3.2 applies. L4 holds: `no-eval` and `no-new-func` at error for src/** (criterion 7, core-routes tests pass), plus `@typescript-eslint/no-implied-eval` in the type-aware run. The other L1 items (auth, session, HTTP, files, OAuth, components) do not apply to a lint and test-only change.
- UNKNOWN - verify, unchanged: the Node 24.11.0 floor and macOS were not run. The rules read only specifier text and names, so the floor costs nothing.

## Risks (severity, owner)
- N1, specifier path/URL disagreement (`?`, `#`, TAB, LF, CR): MEDIUM. Accepted, pending the owner or the delegation. Carrier CAP-063 after an Architect rule line; deadline EPIC-001 close and before the M2 provider exception; interim grep in every src/core review. Rating owner security-nfr; rule owner architect-design.
- N2, import-equals past allowImportNames: LOW. Accepted; tripwire no-require-imports, pinned. Owner tech-lead.
- QE gaps 7 and 8: LOW. Stay under A1 (confirmed).
- CAP-063 scope (WebSocket, navigator and crypto globals; node: allow-list): MEDIUM, so CAP-063 is P1.
- ts-expect-error visibility: LOW, observation, no action.

## Required fixes on CAP-052
None.
