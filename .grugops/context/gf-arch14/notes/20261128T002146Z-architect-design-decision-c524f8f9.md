---
id: 20261128T002146Z-architect-design-decision-c524f8f9
kind: decision
by: architect-design
at: 2026-11-28T00:21:46.637Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - ADR-0016
  - CAP-052
  - CAP-001
  - CAP-020
  - EPIC-001
  - NFR-01
  - NFR-08
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - eslint.config.js
supersedes: 
seal: sha256:0cc666112892a661ce740e73c0da50bb497924ead0ba7f07dd4175386bd2ddc6
---

Architect/Design, gf-arch14: the ADR-0002 rule 2 amendment for the CAP-052 bans (Security/NFR L1 to L4, context cap-001, notes 20261127T232715Z-security-nfr-observation-96aaf0e7 and 20261127T232719Z-security-nfr-decision-3a508e9c). ADR-0002 is amended in place, marked "(gf-arch14)", with the history kept: the status, a rule 2 bullet, the M2 provider sub-bullet, the gf-arch13 Temporal UNKNOWN struck through as measured, the gf-arch11 recommendation marked ruled, Consequences and Rollback. Each ban adds and relaxes nothing. This unblocks the CAP-052 Definition of Ready.

Tiers: (a) all of src/core, (b) src/core/{model,context,artifacts}, (c) src/core/model.

L1, routes to a module, tier (a), inherited by every tier. Ratified, plus Architect additions in the same class, which Security/NFR confirms in the CAP-052 review:
- no-restricted-imports: node:module/module. Additions: node:http2 and node:inspector (both reach the network), and node:vm and node:worker_threads (both run code built at run time). Each comes with its bare twin.
- no-restricted-syntax: an ImportExpression selector in coreSyntax, so modelSyntax inherits it.
- no-restricted-globals: require. Addition: module, which reaches module.require in a .cts file.
- no-restricted-properties: process.getBuiltinModule. Additions: process.binding and process.dlopen.

L2. Ratified:
- The `process` global is banned in tiers (b) and (c).
- Tier (a) keeps the `process` global for src/core/book, with the named property bans.
- Mechanism: tier() gains a globals parameter that defaults to coreGlobals; tiers (b) and (c) pass [...coreGlobals, process]. Flat config replaces options, so that list holds all of coreGlobals.

L3. Ratified:
- performance in coreGlobals;
- process.hrtime (which also catches process.hrtime.bigint(), measured) and process.uptime as properties in tier (a). The L2 ban covers tiers (b) and (c).
- Addition: crypto.getRandomValues as a property, the Web Crypto twin of the banned crypto.randomBytes.
- Temporal stays as ruled in gf-arch13.

L4. Ratified: no-eval and no-new-func at error for src/**, src/cli included.

Measured on 2026-11-28. The probe was read-only and wrote nothing to the repository:
- It used ESLint 10.16.0 and typescript-eslint 8.74.0, with the CAP-005 eslint.config.js at 0224a22 plus a probe block and disableTypeChecked, as the lint tests run. Text was linted as src/core/book/x.ts.
- no-restricted-globals flags undeclared Temporal, require, module, performance, process and fetch. So the gf-arch13 "UNKNOWN - verify" on Temporal is closed.
- no-restricted-properties flags process.getBuiltinModule, process.hrtime.bigint(), process.uptime() and process.binding.
- no-restricted-syntax flags a dynamic import().
- no-restricted-imports flags node:module and node:http2.
- no-eval flags eval, and no-new-func flags new Function.
- On Node v26.12.1, process.getBuiltinModule, process.binding and process.dlopen are functions. On the 24.11.0 floor this is UNKNOWN - verify; a ban on an absent property costs nothing.
- A grep of src/core at 0224a22, 0d5541a (CAP-016) and a412cf8 (CAP-006) finds none of these names, so the clean tree stays green.

Not closed by lint, left to review and the rule 6 test:
- accepted risk A1;
- node:child_process in tier (a) (book runs git, and a child process can reach the network);
- other process reads in tier (a), such as pid and cpuUsage.

Interaction with the M2 provider exception (src/core/prices/providers/):
- It covers that directory only, with {ts,mts,cts}.
- It lifts only the network bans it needs: named network modules and/or fetch.
- It never lifts:
  - the L1 module routes: node:module, require, module, process.getBuiltinModule, process.binding, process.dlopen, node:vm, node:worker_threads;
  - L3;
  - L4.
- A provider that needs a dynamic import() must get the M2 ADR to name why, and lifts the ImportExpression selector for that directory only.
- Flat config replaces options, so the exception block re-lists every other entry of each rule it touches (all of coreGlobals except fetch, and every other banned module), as the decimal.ts exception does. A lint test proves the rest still fires there.
- CAP-052 lands first (Security/NFR), so the exception is drawn against the full list.

Not decided here:
- the CAP-001 R1 hand-off (src/core TypeScript only, and the build-config JS guard), which waits on the owner;
- the CAP-006 N1/N2 output escaping.

Follow-ups (not edited here):
- BA/PM: re-align CAP-052.
  - Scope L1 and L3 gain the Architect additions.
  - Criteria need one case each for node:http2, node:inspector, node:vm, node:worker_threads, the module global, process.binding, process.dlopen and crypto.getRandomValues in a src/core tier, plus the src/cli "no error" case for each.
  - Drop the Temporal "UNKNOWN - verify" test note; criterion 11 stays as the regression proof.
  - Size likely stays M: about eight more array entries and cases.
  - Then re-check the Definition of Ready.
- Security/NFR: confirm the Architect additions in the CAP-052 review.
