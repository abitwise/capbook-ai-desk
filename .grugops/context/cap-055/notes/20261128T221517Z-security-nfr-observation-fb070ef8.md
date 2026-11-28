---
id: 20261128T221517Z-security-nfr-observation-fb070ef8
kind: observation
by: security-nfr
at: 2026-11-28T22:15:17.697Z
verified_by: 
confidence: high
refs:
  - CAP-055
  - CAP-006
  - ADR-0002
  - ADR-0007
  - NFR-01
  - NFR-10
  - NFR-13
  - NFR-14
  - ASVS-V1.2.1
  - ASVS-V1.2.3
  - ASVS-V1.3.2
  - ASVS-V2.1.1
  - ASVS-V15.1.1
  - 91bfaad
  - grugops/ticket-to-pr-CAP-055
  - 20261128T220544Z-qe-e2e-observation-c3f36ea7
  - 20261128T215514Z-software-engineer-observation-6ea100b5
  - 20261128T175814Z-security-nfr-decision-beeb88c4
  - src/core/model/escape.ts
  - src/core/model/canonical.ts
  - src/core/model/yaml.ts
  - src/cli/main.ts
  - eslint.config.js
  - docs/commands.md
supersedes: 
seal: sha256:1ed5573272ddff1b3d86dc8afa89fa11968468a455e888ceec75897d5326373c
---

Security/NFR review, CAP-055, subtask cap-055-sec, 2026-11-28 (Workflow 04 step 13). Reviewed 91bfaad against main 7b2a5d2 on grugops/ticket-to-pr-CAP-055. Config: asvs_level L1, block_on high, compliance_regime empty. Review only: no code or test changed, nothing pushed or merged.

Notation: characters are written as U+XXXX. "JSON escape" means ASCII text: a backslash, the letter u, and 4 lowercase hex digits. Nothing in this note is a raw member of the set.

RESULT: PASS_WITH_RISKS.
- Blocking fixes: 0. No ASVS L1 failure was found, so nothing reaches block_on high.
- Non-blocking fixes: 1 (F1, LOW).
- Accepted risks: R1 to R7, each with a named owner, in the decision note published with this one.
- CAP-006 A1 is CLOSED at 91bfaad (evidence below).

## Gate (worktree, head 91bfaad, Node 26.12.1, Linux, rm -rf dist coverage, node_modules from npm ci)
- npm run -s lint exit 0; npm run -s typecheck exit 0; npm run -s build exit 0.
- npm test: 44 files, 987 tests passed, exit 0. Coverage: lines 98.83%, branches 96.49%.
- node scripts/check-licences.mjs: ok, exit 0. npm audit --omit=dev: 0 vulnerabilities. No new dependency.
- Criterion 19 guard (the ticket's grep -P over the 195 code points) on the 4 production files, eslint.config.js, docs/commands.md, test/cli/escape*.test.ts, test/core/model/*.test.ts and test/lint/node-util-ban.test.ts: 0 lines (grep exit 1).

## Probes (my own scratch scripts outside the repo, against dist at 91bfaad)
P1. Text mode, run() with a test command: 10 hostile values in message, field, file and hint (40 cases). Values: LF + "capdesk: OK: forged", CR, ESC + "[31m", U+009B, U+202E, U+2028, U+0085, VT + FF, U+E0041, U+200B. Every case gave exactly 1 capdesk: line, and stdout and stderr held 0 raw set members and 0 C0 other than LF and tab.
P2. A thrown Error whose message holds LF + "capdesk: OK: forged" + ESC + U+202E (QE gap 2).
- Text mode: exit 1, 2 lines start "capdesk:". One is the stack's forged line. The other is the INTERNAL_ERROR line, whose message is escaped correctly (LF shown as \x0a).
- --json: the stack's forged line is on stderr too.
- Both modes: ESC and U+202E are escaped (0 raw).
- A thrown plain string and an object with a hostile toString give the same result. This is R1.
P3. --json serialise-failure path. A handler returns data with a symbol key whose description holds LF + "capdesk: OK: forged". The stderr line "result could not be serialised: ..." then puts "capdesk: OK: forged) has no JSON form at $.data" on a line of its own. That stderr line gets only the document pass, not the value escape. A data key holding LF does not reach this, because keyPath JSON-quotes the key. This is F1.
P4. A text renderer that copies a value holding LF + "capdesk:" + ESC writes a forged capdesk: line to stdout (QE gap 3). ESC is escaped. No registered renderer copies untrusted text today: only --version and help exist, and both print code literals. This is R2.
P5. CAP-006 A1 re-probe (argv echo).
- --json --as-of=U+009B "31m" U+202E U+200B. stdout holds 0 raw members, and the parsed as_of equals the exact argument. The as_of member bytes are all ASCII: 22 61 73 5f 6f 66 22 3a 22 5c 75 30 30 39 62 33 31 6d 5c 75 32 30 32 65 5c 75 32 30 30 62 22. At 970eb0f they were c2 9b ... e2 80 ae e2 80 8b.
- Text mode, same argument: the AS_OF_INVALID line shows \x9b31m followed by the backslash-u-brace escapes of U+202E and U+200B, with 0 raw.
- Unknown command "frob" + LF + "capdesk: OK: forged": exactly 1 capdesk: line ("unknown command: frob\x0acapdesk: OK: forged").
- Unknown flag with the same tail: 1 capdesk: line, in the message and in the field.
P6. NFR-01 determinism. One sha256 over a hostile corpus: every code point in U+0000-U+02FF, U+0600-U+06FF, U+1800-U+18FF, U+2000-U+20FF, U+D7F0-U+E000 (lone surrogates included), U+FE00-U+FFFF, U+1D170-U+1D17F and U+E0000-U+E01FF, as keys and as values, plus 22 YAML trap words.
- It was run under 6 process environments: TZ UTC, Pacific/Kiritimati, America/St_Johns and Asia/Kathmandu; LANG/LC_ALL C, tr_TR, ar_SA and de_DE; an env -i run; and --jitless.
- All 6 gave the same canonicalJson hash (e691e949006d7d0b, 93753 chars) and the same stringifyBook hash (812657826727a39a, 97872 chars).
- The set is 11 numeric ranges. Hex is from Number.prototype.toString(16), and key order is byCodeUnit on the unescaped key. No Intl, locale or Unicode-table dependence.
P7. YAML type traps. 52 values were written by stringifyBook as key, list item and value, beside a nested "<<" key. They include NO, no, Yes, on, OFF, y, n, null, ~, the empty string, 1.0, 1e3, 0x1f, 0o7, 012, 1_000, .inf, -.nan, a date, a timestamp, 1:20, <<, =, ---, ..., %YAML, !!binary, !x, &a, *a, #c, "- x", "? x", "a: b", a leading and a trailing space, quotes, a flow map, |, >, LF, a backslash, U+202E, U+E0041, U+0085 and U+2028.
- Each output was parsed back under YAML 1.2 core (the ADR-0001 options), under YAML 1.1, and under YAML 1.1 with merge keys on.
- 156 parses, 0 mismatches, 0 block scalars. A quoted "<<" is not taken as a merge key.
- Numbers, booleans and null stay plain. A bigint is written as a plain integer, and a Date as a quoted ISO string. Neither can carry a set member.
P8. Performance against main. Main's canonical.ts was run by type-stripping, and the branch from dist, on Node 26.12.1, 2 runs each.
- 1 MB string: 1-2 ms on main, 409-477 ms on the branch.
- 50k-row array: 47-72 ms on main, 1020-1093 ms on the branch.
- 100k empty objects: 18-26 ms on main, 442-460 ms on the branch. The two receiver probes throw on each of them.
- Maximum nesting depth before RangeError: arrays 6250 on both; objects 2343 on main and 2282 on the branch (2.6% less). This is R5.
P9. Lint, against the real eslint.config.js with lintText.
- In src/core/model, the following give no-restricted-imports: import { inspect } from "node:util", export { inspect } from "node:util", export * from "util", and import type from "node:util".
- `await import("node:util")` gives no finding. `await import("node:fs")` and `await import("node:os")` give none either, so the gap predates this change (main has no ImportExpression selector). This is R6.
- import * from "node:util/types" is allowed, as the ticket requires.
P10. Invisible or blank code points outside the 195 set are written raw in JSON and in text: U+034F, U+115F, U+1160, U+17B4, U+17B5, U+2800, U+3164, U+FE0F, U+FFA0, U+1D173, U+E0100 and U+E01EF. This is R4.

## Non-blocking fix
F1 (LOW, not an L1 failure; default map not applied because no ASVS L1 requirement fails). src/cli/main.ts, the --json catch around canonicalJson.
- The line `stderr += message` interpolates readThrown(err).message into a stderr text line. That line then gets only escapeDocument, which keeps LF.
- ADR-0007 Output (gf-arch15) and the ticket scope put the value escape on "an error's ... message" interpolated into a text line.
- Reach today is code only. The carrier is a symbol key's description (probe P3) or a throwing getter in handler data. No parser produces either, so no untrusted input reaches it.
- Fix: one call, escapeValue on that message in the stderr line only (the JSON stdout copy is already escaped by canonicalJson), plus one test.
- Owner: tech-lead. Fix it in this PR before merge, or in the next ticket that edits src/cli/main.ts (CAP-012 or CAP-017). It does not block.

## ASVS L1 (filtered checklist, items the change touches)
- V1.2.3 output encoding for JSON: PASS.
  - Evidence: canonicalJson is JSON.stringify, then a post-pass over members, which are never JSON syntax.
  - QE swept all 1114112 code points with 0 round-trip failures. P5 shows the exact as_of round trip.
- V1.2.1 (output encoding relevant to the document context, read here for the terminal and YAML contexts): PASS for problem lines and YAML.
  - Problem lines: P1 has 40 cases, 0 forged lines, 0 raw controls.
  - YAML: P7 found 0 type confusions, and every string is double-quoted.
  - The residual line-structure paths (R1, F1) are code-only today and are rated below. They are not L1 failures: no untrusted value reaches them in this change.
- V1.2.5 OS command injection: N/A. There are no OS calls. Shell quoting of the exact commands is CAP-017.
- V1.3.2 no eval or dynamic code: PASS. The diff adds no eval, Function, globalThis or process use. The probes use Reflect.apply on two methods read once at load.
- V2.1.1 the documented data format: PASS. docs/commands.md has a new Escaping section with the JSON rule, the two text levels, the line structure, and "text output is not reversible".
- V2.2.1 and V2.2.2: N/A. The change adds no new input. NFR-14 keeps cells exact, and refusing them is out of scope.
- V15.1.1 and V15.2.1 components: PASS. No new dependency, licences ok, npm audit 0.
- Every other L1 item (auth, session, tokens, TLS, HTTP, cookies, files, crypto): N/A. This is a local CLI and pure functions.

## NFRs reviewed
- NFR-01 (determinism): MET on Linux and Node 26.12.1 (P6). The set is enumerated, with no property class: escape.ts has 0 occurrences of the 3 characters backslash, p, brace, which the escape-source test proves. JSON and YAML use the same set.
- NFR-13 (Node 24.11.0 floor, macOS): UNKNOWN - verify. The node:util/types predicates used here have been in Node since v10, and Float16Array is guarded in the test. The ADR-0016 CI matrix proves this (R7).
- NFR-14 (output side, as extended by ADR-0002 rule 4 and ADR-0007):
  - 0 raw set members in --json, text stdout, stderr and stringifyBook output (P1, P2, P5, P7; QE sweeps).
  - 0 forged capdesk: lines from a value on the problem-line path (P1, P5).
  - Not yet 0 on two code-only paths: the stack trace (R1) and F1.
  - Not yet 0 for future renderers, which carry the obligation (R2).
- NFR-10 (validation failure leaves the book unchanged): unchanged. The new refusals are CanonicalJsonError, a programming fault. Every value that is still accepted keeps its bytes, which criterion 12's hard-coded main bytes show.

## Data integrity (object domain, hole check)
- Every ADR row is refused with a null prototype and with Object.prototype, so no swapped built-in hashes as sha256Canonical({}). QE measured this; the domain tests assert the class and the path.
- An inherited index no longer fills a hole: Object.hasOwn replaces `in`.
- The probes change no state. One small side effect: WeakRef.prototype.deref on a real WeakRef keeps its target alive until the end of the current job. That is benign.
- The residuals (R3) are reachable only by code that builds such objects, never by parsed input.

## CAP-006 A1 (20261128T175814Z-security-nfr-decision-beeb88c4): CLOSED
Each part of A1 is fixed at 91bfaad:
- JSON raw C1, DEL, bidi, zero-width and tag characters: now JSON escapes (P5 bytes).
- Text-mode raw bidi, zero-width and tag characters: now backslash-u-brace escapes (P5).
- The text-mode LF forged line from argv (L4): now 1 capdesk: line (P5: unknown command, unknown flag, as-of).
The forged-line paths that remain carry no argv echo. The stack-trace path continues CAP-006 A2 and is re-rated here as R1. F1 is code-only.

## Informational (no action)
Text output is display only, as ADR-0007 designed it. A literal backslash, x, 0, a in a value prints the same as an escaped real LF. It can never produce a real line break, and docs/commands.md states that text output is not reversible.

## Hand-off
- No compliance_regime is set, and the change handles no personal, financial, health or payment data, so there is no Compliance Officer hand-off.
- On PASS_WITH_RISKS the ticket may move In Security/NFR to Ready for UAT once the owner confirms R1 to R7. F1 is the tech-lead's call.
- I did not edit the board or the ticket.
