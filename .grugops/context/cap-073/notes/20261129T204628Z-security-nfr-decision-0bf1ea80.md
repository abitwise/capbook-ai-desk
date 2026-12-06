---
id: 20261129T204628Z-security-nfr-decision-0bf1ea80
kind: decision
by: security-nfr
at: 2026-11-29T20:46:28.050Z
verified_by: 
confidence: high
refs:
  - CAP-073
  - ADR-0002
supersedes: 
seal: sha256:cf5e1e08c6ed3e9cf2798e85f009c02f1367f5592d4ea98e1213c15cad86f09b
---

CAP-073 Security/NFR review (subtask cap-073-sec). Branch grugops/ticket-to-pr-CAP-073 at 5dec026 (9 commits on 46df4f9). Inputs: AGENTS.md, the ticket, ADR-0002 gf-arch40 lines, Tech Lead 66f7ab76 (10-item list), engineer 10b202db, Orchestrator 6ed94ade, QE 954e1b19. Config: lean, asvs L1, block_on high. Read-only. Probes ran in git-archive copies in the session scratchpad (removed afterwards), with the repo's node_modules, ESLint lintText harness (disableTypeChecked) plus type-aware `eslint src`, Node v26.12.1, Linux. Nothing written to the repository.

## Result: PASS_WITH_RISKS
No required fix in this ticket. Nothing found is HIGH or MEDIUM, and every risk below was there before this ticket. CAP-073 widens nothing: it adds three bans, the folder rule, the data-only import rule and the no-undef allow-list. CAP-073 may move In Security/NFR -> Ready for UAT once the owner (delegation applied by the Orchestrator) accepts R1 and R2 with the follow-up below. The owner veto point on the allow-list before merge is unchanged. The veto revert is `git revert 5dec026 8755ff4 da1951a` (QE G2, checked clean).

## Verified (evidence)
- `git diff --stat 46df4f9 5dec026 -- src` is empty. In test/build/src-layout.test.ts the only removed lines are the checker code and the two declared importer lines (criterion 6). Test integrity holds.
- TL items 1-6 and 9: confirmed by QE 954e1b19 probes and my reading of the checker. `dataOnlyTier` is `/^src\/core\/(?:model|context|artifacts)\//`, anchored with a trailing `/`, so `../models/y.js` is not a data-only target. The contract targets are compared after `path.normalize`. The gf-arch30 character branch is still first.
- TL item 7: no-undef is on only for `src/core/**/*.{ts,mts,cts}`. The globals are exactly the four, readonly. The process ban holds in tiers (b) and (c) (probe: 11 process forms in model all give no-restricted-globals). src/cli and src/index.ts are unaffected.
- TL item 10 (macOS case-only rename): `UNKNOWN - verify`, unchanged, local lint only.

## Rulings
### R1 = QE G1: ambient declarations silence the global bans. LOW, accept with a follow-up
- Measured on 5dec026: in book and model, `declare const|let|var`, `declare function`, `declare class`, `declare enum`, `declare module "node:http"`, `export declare const|function` give 0 no-undef and 0 no-restricted-globals reports for File, console, queueMicrotask, fetch, process, setTimeout, Event and Intl. `declare namespace` is caught only incidentally (@typescript-eslint/no-namespace). This has been there since CAP-001 for every named ban (fetch, Intl), not only for the new allow-list.
- Why LOW, not higher: it needs a deliberate `declare` line that a diff shows. There are 0 uses: `git grep` finds no `declare` in src/core on any of the 101 local branches, and no src .d.ts. Impact if used: NFR-01 or NFR-08 (clock or network in core). This is the same class and rating as CAP-063 S1 (LOW). block_on is high, so it does not block.
- Why not fix it in this ticket: the lint message needs an ADR tag. The gf-arch40 text does not name ambient declarations, so tagging the entry gf-arch40 would cite a ruling for something it did not say.
- Candidate fix, measured in a scratch copy: one entry appended to `coreSyntax`. Every tier inherits it, because modelSyntax spreads coreSyntax.
  `{ selector: ":matches(VariableDeclaration, TSDeclareFunction, ClassDeclaration, TSEnumDeclaration, TSModuleDeclaration)[declare=true]", message: "No ambient declarations in src/core; ... (ADR-0002 rule 2, <new tag>)." }`
  - 14 of 14 bypass forms are refused, including `declare global` and `export declare`.
  - Clean controls: function overload signatures (TSDeclareFunction without declare), class `declare x: number` fields, interfaces and const enums.
  - It works in book, model, context .mts, artifacts .cts, tier (a) root and a deep tier (a) path. src/cli and src/index.ts are untouched.
  - Type-aware `eslint src/core src/cli src/index.ts` exits 0 on main 8b499be, CAP-073 5dec026, CAP-008 448af4a, CAP-010 dddab88, CAP-074 3458b91 and CAP-075 54d18ea.
  - test/lint plus test/build: 1104 passed. The 2 failures are git ls-files cases that fail only because the copy is not a git checkout ("fatal: not a git repository"), the same artefact QE recorded.
- ADR question: in substance it enforces existing bans (rule 1's boundary and the gf-arch40 allow-list). It adds a ban, relaxes nothing and refuses no tracked file, so it is not `Fundamental:`. Procedurally it needs one Architect amendment line and tag. ADR-0002 is the record of every src/core lint entry, and the closest precedent is gf-arch15 "No inline lint config in src/core", another closure of a route around the linter.
- Follow-up: one ticket (BA/PM) plus one Architect line, P2. Deadline: before EPIC-001 closes, before the M2 provider exception lands (fetch, NFR-08), and before the first `declare` in src/core, whichever comes first. Until then, each src/core review greps the diff for `declare`.

### R2: the tier (a) `process` property surface is a deny list. LOW, new from this review and pre-existing; accept with the same follow-up
- Measured on 5dec026 in src/core/book: all of these pass lint. CAP-073 neither adds nor removes any of them.
  - `process.report.getReport()` returns `environmentVariables` and a dump timestamp, an env and clock read past the `process.env` ban (rule 1). On this host it held 51 env entries. Values were not printed.
  - `process.stdin`: rule 1 says only src/cli reads stdin.
  - `process.cpuUsage()` and `process.resourceUsage()` are clock-like reads, like the banned hrtime and uptime.
  - `process.pid`, `process.execve`, `process.loadEnvFile`, `process.chdir`, `process.exit`, `process.exitCode = 1` and `process.nextTick`.
- The only process property any src/core file uses on the 101 local branches is `process.kill` (20 occurrences; book/lock.ts).
- Accepted risk A1 (aliases) already defeats the property deny list, so this is tripwire-grade. Rated LOW, same reasoning as R1.
- Follow-up, in the same ticket as R1: a property allow-list for process in tier (a) (`kill` only), with the same gf-arch26 "a list of banned names falls behind" reasoning. It needs an Architect line.

### G8: `process.exitCode = 1` in tier (a). INFO, covered by R2
It is not a determinism or network route. It breaks the ADR-0007 split (core returns results, src/cli decides the exit), which review catches. The R2 allow-list closes it.

### G7: WeakRef, FinalizationRegistry, SharedArrayBuffer, Atomics. INFO, the ADR-0002 accepted residual; accept
- WeakRef and FinalizationRegistry make GC timing observable. `Atomics.waitAsync` with a timeout is a timer. SharedArrayBuffer has no second thread, because worker_threads is banned.
- A whole-name ban would refuse tracked code: src/core/model/canonical.ts uses `WeakRef.prototype` and `FinalizationRegistry.prototype` for brand checks.
- The R1/R2 ticket may add a construction-only ban (`new WeakRef`, `new FinalizationRegistry`, `Atomics.waitAsync`). Optional.

### G5: type-only imports refused. INFO; fails closed, no security cost. Accept.
### G4: `.` and `../model` refused while `./` and `../model/` are accepted. INFO; both resolve inside the data-only tier, and the refusals fail closed. Accept.
### G6: `/// <reference path>` and `import.meta.resolve`. INFO; neither loads code
`import.meta.dirname`, `import.meta.filename` and `import.meta.url` pass lint in every tier. They read the install location, an environment value like cwd. There are 0 uses on the 101 branches. The R1/R2 ticket may add them. Optional.

## The allow-list
The four names are the right minimal set. Each is used on main today: Buffer, TextDecoder and TextEncoder in book and positions, and process in book/lock.ts:92 (`process.kill`). Dropping any of them refuses tracked code. Readonly blocks only rebinding of the name; property writes stay open (see R2). The owner may still veto it before merge, and the three named bans do not depend on it.

## Import rule escape cases
I found none beyond QE's probes.
- A tracked symlink is judged by its own path's tier, the stricter one, and an extensionless symlinked dir fails the file-type rule.
- `#` subpath imports and a package self-reference fail the character class or the bare list.
- `../models/` is not data-only, because of the trailing `/` anchor.
- One INFO gap: codes.ts and result.ts are lint tier (a), so the `process` global is allowed in the contract modules, which data-only files import. "Data-only holds through imports" covers imports, not that global. Neither file uses process on any branch. The R1/R2 ticket may put the two files under the data-only globals list. Optional.

## Buffer.allocUnsafe (TL item 8). INFO; no ban
- All uses read only the bytes they fill: book/config.ts:171, input-file.ts:95, read.ts:195, and CAP-008 read.ts:273.
- input-file.ts and read.ts copy those bytes exactly (Buffer.alloc plus copy, or concat). CAP-008 hashes subarray(0, n).
- config.ts keeps `buf.subarray(0, total)`. Its `.buffer` holds uninitialised tail bytes, but the view is used only locally by TextDecoder and never leaves.
- A ban would refuse 4 tracked uses for no measured exposure. Review keeps the rule "bounded by bytes read, no .buffer escape".

## For the Orchestrator
- Risks for the owner: R1 LOW and R2 LOW, both accepted with one follow-up ticket (BA/PM) and one Architect line, deadline as in R1. G4-G8, the contract-module process gap and Buffer.allocUnsafe are INFO.
- Named owner of the accepted risks: the owner, under the delegation the Orchestrator applies to LOW and INFO.
- No board, ticket or queue edits made.
