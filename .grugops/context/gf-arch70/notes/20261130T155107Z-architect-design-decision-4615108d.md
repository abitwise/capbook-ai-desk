---
id: 20261130T155107Z-architect-design-decision-4615108d
kind: decision
by: architect-design
at: 2026-11-30T15:51:07.614Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-106
  - NFR-01
supersedes: 
seal: sha256:2ec6178667330ee78e71c920a41c0115794b789155fc8bd2c875cdeaa8918770
---

gf-arch70: ADR-0002 amendment on the CAP-106 Security/NFR follow-ups (context cap-106, note 20261130T154321Z-security-nfr-decision-b5e2e39a M1, M2, N1, A1 items 1-4; QE note 20261130T153505Z-qe-e2e-decision-e37692d9). Edited text in memory-bank/50-decisions/ADR-0002-determinism-enforcement.md is marked "(gf-arch70)". It adds no check and relaxes nothing. Within the rules (stopping rule gf-arch68); not a Fundamental: change; no owner decision needed.

## Rulings
1. M1 LOW (node:timers, node:timers/promises, bare timers) and M2 INFO (node:buffer File/Blob, node:url URL): NO lint change, NO ticket. They are already refused in every src/core tier at the gate by the import-boundary checker's node: list in test/build/src-layout.test.ts (gf-arch26 gap 5, landed by CAP-063; on main 3b1fe93 and at 62eb7e7). coreBuiltins = node:fs, node:fs/promises, node:path, node:child_process, node:crypto, node:process, node:util/types; data-only list node:crypto, node:util/types; every bare built-in refused (only yaml and zod pass). Security's "passes every policy rule" measured lint only. New stopping-rule sentence: a form that rule 2 already refuses at the gate (checker) is not a new direct form; probes of module forms run the checker as well as lint. Security's interim module grep ends. Security's candidate "only Buffer importable from node:buffer" rejected: it contradicts the checker (lint pass, gate fail); core uses the Buffer global.
2. N1 LOW (Buffer.allocUnsafe / allocUnsafeSlow): accepted with a review rule and grep, no ban in any tier. Outside the stopping-rule classes (not clock/randomness/locale/TZ by name). Review rule: a src/core buffer from either call is read only in the bytes a read wrote (subarray(0, n) / copy(dst, 0, 0, total) with n/total from the read's return); otherwise Buffer.alloc. Grep `allocUnsafe`: 2 hits on main 3b1fe93 and 62eb7e7 (src/core/book/input-file.ts:95, read.ts:287); 53 of 122 local branches carry a use, all in src/core/book (older branches also config.ts). Rule 6 matrix (separate child processes) would see leaked bytes. Ban in tiers (b)/(c) rejected (LOW, outside classes, ticket cost).
3. R4 corrected (A1 list, R3 part 2 sentence, gf-arch68 Alternatives): only ISO date-only forms YYYY-MM-DD, YYYY-MM, YYYY are UTC; every other string with no offset is local, non-ISO included. Review rule added: core parses a string to a Date only when ISO date-only, or ISO date-time with Z or an offset. Grep limit stated: d.toString()/String(d)/`${d}` match no grep; caught today only because a Date token appears in the diff; once src/core gains Date code (CAP-106 QE G3), or a Date from node:fs (statSync(p).mtime; grep `\.(m|a|c|birth)time(Ms|Ns)?\b`, 0 hits in src/core on every local branch), the reviewer reads by hand every line that turns a Date-typed value into a string; rule 6 matrix is the control.
4. QE R3-name shapes added as examples under A1-a (quoted-name and bare built-in greps), A1-b (expression-key grep), A1-c (reflection grep). No new grep. Each re-checked with grep -P: 12 of 12 caught by the grep named.

## Measurements (2026-11-30, Node v26.12.1, ESLint 10.16.0, typescript-eslint 8.74.0; every command under timeout 300 and --max-old-space-size=4096)
Detached scratch worktree of grugops/ticket-to-pr-CAP-106 at 62eb7e7 in scratchpad/arch70/wt with this checkout's node_modules; removed (git worktree remove), node_modules symlink removed first.
- 16 forms (node:timers named/default/re-export; node:timers/promises sleep/scheduler/dynamic import(); timers; timers/promises namespace; node:buffer File/Buffer/export */type Blob; buffer Blob; node:url URL/fileURLToPath; url namespace). Lint at 62eb7e7: 0 messages in src/core/book, src/core, src/core/context, src/core/model for all 15 static forms; dynamic import() refused by the existing gf-arch14 ImportExpression selector; src/cli 0.
- Checker red: the 16 forms as tracked (git add -N, scratch index only) files src/core/book/zzp.ts, src/core/zzp.ts, src/core/model/zzp.ts: 48 of 48 import-boundary lines, real-run case fails (1 failed / 150 passed). Files removed: 151 of 151 pass.
- Optional lint entry measured for the Alternatives record only (not adopted): `...banModules(["timers", "timers/promises", "buffer", "url"], <message>)` after perf_hooks in coreImportsBase, Prettier-clean: 60 of 60 static forms x 4 core places refused with no-restricted-imports, 0 double reports, src/cli 0; scan of all 121 distinct src blobs (98 src/core) on 121 local branches: 0 policy messages, 0 fatal, same as the 62eb7e7 config.
- Use: 0 src files on 122 local branches import node:timers/timers/promises/buffer/url or their bare twins (src/cli included); 0 fileURLToPath/pathToFileURL in src.
- R4: re-measured Date.parse under UTC, America/St_Johns, Pacific/Kiritimati: "2020-01-01", "2020-01", "2020", "2020-01-01T00:00Z" UTC everywhere; "2020-01-01T00:00", "2020-01-01 00:00", "2020/01/01", "Jan 1 2020", "01/01/2020" give 00:00Z / 03:30Z / 2019-12-31T10:00Z.

## Ticket shape
None. No P2 ticket and nothing folded into CAP-106: nothing lands in code. CAP-106 keeps its scope and its Security PASS_WITH_RISKS. No deadline (no ticket). Review items owner: reviewers of each src/core diff; Architect for the text.

## Existing-test pins that move
None. No test, config or src change; no owner sign-off needed.

## Open
Node 24.11.0 floor and macOS for the parsing measurements: UNKNOWN - verify (CI matrix).
