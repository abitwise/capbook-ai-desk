---
id: 20261130T154321Z-security-nfr-decision-b5e2e39a
kind: decision
by: security-nfr
at: 2026-11-30T15:43:21.116Z
verified_by: 
confidence: high
refs:
  - CAP-106
  - ADR-0002
  - NFR-01
supersedes: 
seal: sha256:e4302cc67ab12e36e0e62894e0e29c5a5d67d6727a9e76a597a56614cdbf5e23
---

CAP-106 Security/NFR review (subtask cap-106-sec). Branch grugops/ticket-to-pr-CAP-106 at 62eb7e7 (b32e4e3 red, 24639da green, 62eb7e7 QE tests), stacked on CAP-101 5f200fe; local main 3b1fe93. Config: lean, asvs L1, block_on high, compliance_regime empty. NFR reviewed: NFR-01. Inputs: the ticket; ADR-0002 "(gf-arch68)" lines including the stopping rule and "Accepted risk A1, the full list"; CAP-101 Security/NFR e4cb0fe1; TL 12a5c2cb, engineer a6651868, QE e37692d9.

Probes ran in a detached scratch worktree of 62eb7e7 with this checkout's node_modules: Node v26.12.1, ESLint 10.16.0, typescript-eslint 8.74.0. Every command was bounded (timeout 300, --max-old-space-size=4096). The worktree is removed. Nothing was written to the repository except this note. No board, ticket or ADR edit.

## Result: PASS_WITH_RISKS. CAP-106 has no required fix. It may move In Security/NFR -> Ready for UAT.
- Config equals ADR-0002 gf-arch68. Every added line of `git diff 5f200fe 62eb7e7 -- eslint.config.js` (two locale names, the 18 names in ADR order, both comment lines, the M-TZ message, the new gf-arch66 selector, the R1 selector and message, the new Date selector and message) is found with `grep -F` in ADR-0002; each selector, message and comment exactly once. The only removed line is the old gf-arch66 selector; its message is unchanged. Placement as ruled.
- Existing-test change: exactly the owner-signed line (f620ae8d item 7). `git diff 5f200fe 62eb7e7 -- src` is empty.
- My runs: the three lint files (core-final-batch, core-final-batch-qe, core-type-wrapped-keys) give 1951 of 1951 at 62eb7e7. Red re-run with the 5f200fe config: core-final-batch 364 failed / 268 passed of 632, core-final-batch-qe 189 failed / 234 passed of 423, matching the engineer and QE. Type-aware `npx eslint src eslint.config.js` at 62eb7e7 exits 0.
- Not re-run by me: the full gate (QE: 7189 of 7189, 0 skipped; lint, typecheck, build exit 0) and the 35-tree sweep.
- Checklist L1: the web, auth, session, data and API items do not apply to a lint-config change. No new data exposure (no src change). A violation fails `npm run lint` in CI with a tagged message.
- No Compliance Officer hand-off: no personal, financial, health or payment data.
- Not checked: the Node 24.11.0 floor and macOS (`UNKNOWN - verify`, CI matrix).

## Direct names the caller asked about (lintText, disableTypeChecked, at src/core/book/x.ts, src/core/x.ts, src/core/model/x.ts, src/cli/x.ts)
- Refused in all three core places, 0 in src/cli: `Intl.DateTimeFormat().resolvedOptions().timeZone` (globals); `Date.prototype.toLocaleDateString.call(new Date(0))`, `new Date(0).toLocaleString()`, `[1.5].toLocaleString()` (locale name ban, any object); `d.getYear()` and `setYear` (gf-arch68 names); `process.hrtime.bigint()` (properties plus processSyntax in tier a, globals in b/c: the R5 double report, INFO); `import { hrtime } from "node:process"` (imports); `crypto.getRandomValues(...)` (crypto global); `import { randomUUID } from "node:crypto"`, `webcrypto`, `getRandomValues` from bare `crypto`, `randomFillSync`, the namespace and default imports (createHash allow-list); `Temporal.Now.instant()`, `navigator.language`, `performance.timeOrigin` (globals); `setTimeout(...)`, `AbortSignal.timeout(1)` (no-undef allow-list); nested, for-of, array-element, parameter and assignment destructuring of an R3 name; a wrapped key in a nested pattern (R1).
- Passes lint but is not a gap: `new Date(0).toGMTString()` gives `Thu, 01 Jan 1970 00:00:00 GMT` under TZ=UTC, America/St_Johns and Pacific/Kiritimati, equal to toUTCString. `d.toTemporalInstant()` exists on Node v26.12.1 and gives `1970-01-01T00:00:00Z` under all three.
- `Date.parse("2020-01-01 00:00")` reads the host time zone (measured below), but it is the R4 form ADR-0002 already ruled (new Date(string) and Date.parse, gf-arch68 Alternatives). It is not a new name; it stays R4/A1 with the `\bDate\b` grep.

## New direct forms found (pass every policy rule in every tier; 0 uses in src/core on 122 local refs)
These are module routes to host globals that gf-arch40 already refuses. The stopping rule names "module" among direct forms, and gf-arch26 treated `node:perf_hooks` and `node:crypto` the same way, so I class them as direct names, eligible for one batched lint change. None is a CAP-106 fix: CAP-106 meets its ratified scope.
- **M1 LOW. `node:timers` and `node:timers/promises`.** `import { setTimeout as sleep } from "node:timers/promises"` (a common retry idiom), `scheduler.wait`, `import { setTimeout } from "node:timers"`: 0 messages in book, core and model. The globals are refused by no-undef (gf-arch40, "the timers setTimeout, setInterval, setImmediate and queueMicrotask"). Candidate: `...banModules(["timers", "timers/promises"], <timer message>)` in coreImportsBase. Cost 0 (no src/core import of either on any ref).
- **M2 INFO. `node:buffer` File and Blob, `node:url` URL.** `import { File } from "node:buffer"; new File([], "x").lastModified` reads the clock (1796053262229 then 1796053262255 on two runs) and `import { URL } from "node:url"; URL.createObjectURL(new Blob(["a"]))` (Blob from node:buffer) gives a random `blob:nodedata:<uuid>` (three runs, three values). Both pass lint in every tier; the File and URL globals are banned for exactly these reads (gf-arch40). Unlikely by accident. Candidate: an allow-list import entry for `buffer` (Buffer only) and a ban of `url`; 0 src/core imports of either on any ref.
- Interim review grep, baseline 0 in src/core at 62eb7e7 and on main 3b1fe93: `from\s+["'](node:)?(timers(/promises)?|buffer|url)["']`.

## Outside the stopping-rule categories (accept with a grep; no name ban)
- **N1 LOW. `Buffer.allocUnsafe` and `Buffer.allocUnsafeSlow` return uninitialised bytes.** In a deterministic program, `Buffer.allocUnsafe(64)` had 32 non-zero bytes and a different sha256 on each of three runs; `allocUnsafeSlow(65536)` likewise (20783 to 24888 non-zero bytes). Buffer is on the host allow-list, so both pass. It is not a clock, randomness, locale or time-zone read by name, and it is in legitimate use: `src/core/book/input-file.ts:95` and `src/core/book/read.ts:287` at 62eb7e7 and on main (53 of 122 refs carry uses, all in src/core/book). Both current uses read only the bytes `readSync` wrote (`buf.copy(bytes, 0, 0, total)`, `buf.subarray(0, n)`), so they are deterministic. A name ban would refuse them. Recommendation for the Architect: list it with the A1 greps, rule "only the bytes a read wrote are read"; optionally ban it in tiers (b) and (c), which have 0 uses. Grep: `allocUnsafe` (2 hits in src/core at 62eb7e7 and main).
- INFO. `new Error().stack` (install path) and `path.resolve` / `pathToFileURL` with a relative path (cwd) pass lint; 0 uses in src/core on any ref. Not in the stopping-rule list (clock, randomness, locale, time zone); noted for the Architect only.

## A1 greps checked (the ADR-0002 gf-arch68 list, PCRE, sample by grep)
- Baselines in src/core at 62eb7e7 and on main 3b1fe93, equal to the ADR's: bare built-in 0, computed member 0, quoted name 0, A1-b expression key 1, A1-c reflection 7, R4 `\bDate\b` 2.
- Every QE A1 shape is caught: `d["getHours" as const]()`, `d?.["getHours"!]()`, `const k = "getHours" as const; d[k]()`, `d[k as "getHours"]()` (quoted name); `const { ["get" + "Hours"]: h } = d`, `` const { [`get${"Hours"}`]: h } = d `` (A1-b); `Reflect.construct(Date, [y, m])`, `Reflect.get(d, "getTimezoneOffset")`, `Object.getOwnPropertyDescriptor(Date.prototype, "getHours")?.value.call(d)` (A1-c); `new (c ? Date : Date)(y, m)`, `const D = Date; new D(y, m)`, `new [Date][0](y, m)` (bare built-in). All 11 ADR A1 samples are caught, except as below.
- INFO. R4's `d.toString()`, `String(d)` and `` `${d}` `` match no grep by themselves. They are caught only because a `Date` token appears elsewhere in the diff, which holds while src/core has no Date code (baseline 2, both non-code). Once Date code lands (QE G3), or for a Date from node:fs (`statSync(p).mtime`, no `Date` token; `\.(m|a|c|birth)time(Ms|Ns)?\b` baseline 0), the reviewer reads every diff that touches a Date-typed value by hand.
- R4 text is wrong for non-ISO date-only strings. ADR-0002 says "a date-only string is read as UTC"; that holds only for ISO `YYYY-MM-DD`. Measured: `new Date("2020/01/01")`, `new Date("Jan 1 2020")`, `Date.parse("2020/01/01")` and `Date.parse("2020-01-01 00:00")` give 2020-01-01T00:00:00.000Z under UTC, 2020-01-01T03:30:00.000Z under America/St_Johns and 2019-12-31T10:00:00.000Z under Pacific/Kiritimati; `new Date("2020-01-01")` gives 00:00Z under all three. All pass lint; `\bDate\b` catches them.

## ADR-0002 A1 list: needs one amendment line (the Architect edits)
Per the stopping rule ("the next ADR-0002 amendment adds it to the A1 list"):
1. Add the QE R3-name shapes above as examples under A1-a, A1-b and A1-c (existing greps cover them; no new grep).
2. Correct the R4 and the gf-arch68 Alternatives wording: only an ISO date-only string is read as UTC; non-ISO date strings are local (measured above).
3. Rule on M1 and M2 (direct, batched lint line; or A1 with the module grep above), and record N1 with the `allocUnsafe` grep.
4. Note the R4 grep limit once src/core gains Date code.

## Risks for the owner
- **CAP-106: none open.** It meets its ticket. Merge after CAP-101 (stacked base 5f200fe).
- **M1 LOW, M2 INFO.** Owner: the Architect (classification and the one batched line), then BA/PM for at most one ticket at P2/P3. Deadline as gf-arch68: before EPIC-001 closes or at the first such import in src/core. Interim: reviewers of each src/core diff run the module grep.
- **N1 LOW.** Owner: the Architect for the A1 text; reviewers of src/core/book diffs for the `allocUnsafe` grep.
- **R4 wording and grep limit: INFO.** Owner: the Architect.
- **Unchanged:** A1-a to A1-c, R4, R5, R6 accepted (reviewers of each src/core diff, Architect for the text); rule 6 locale gap LOW (Tech Lead, CAP-022); Node 24.11.0 floor and macOS `UNKNOWN - verify`.
