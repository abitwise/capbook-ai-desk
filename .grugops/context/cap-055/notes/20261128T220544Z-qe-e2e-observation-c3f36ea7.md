---
id: 20261128T220544Z-qe-e2e-observation-c3f36ea7
kind: observation
by: qe-e2e
at: 2026-11-28T22:05:44.689Z
verified_by: 
confidence: high
refs:
  - CAP-055
  - ADR-0002
  - ADR-0007
  - NFR-01
  - NFR-14
  - grugops/ticket-to-pr-CAP-055
  - 91bfaad
  - test/cli/escape-qe.test.ts
  - test/core/model/canonical-domain-qe.test.ts
  - src/core/model/escape.ts
  - src/core/model/canonical.ts
  - src/core/model/yaml.ts
  - src/cli/main.ts
  - 20261128T215514Z-software-engineer-observation-6ea100b5
supersedes: 
seal: sha256:5fe3ff3c5db13a33348136a8c880b6cfef731775532b403f182ca5150450c056
---

QE/E2E review, CAP-055, subtask cap-055-qe, 2026-11-28 (Workflow 04 step 12, Workflow 05). Reviewed dc5ceba against main 7b2a5d2 on grugops/ticket-to-pr-CAP-055. Final head 91bfaad (one QE test commit on top of dc5ceba). Not pushed, not merged.

Notation: characters are written as U+XXXX. Nothing in this note is a raw member of the set.

VERDICT: PASS. No blocking gap. Four test gaps found by hand mutation are closed by QE commit 91bfaad (tests only, no production change). The non-blocking items below go to Security/NFR and to later tickets.

## Criteria coverage (each has a test that fails without the change)
- 1, 2, 3 (JSON vectors, the 195 members and 9 neighbours, the 1000-case property test): canonical-escape.test.ts, escape.test.ts. Rows checked against ADR-0002 rule 4 as repaired in gf-arch19: all 8 match.
- 4, 18, 19 (one copy of the set, imports, raw-character guard): escape-source.test.ts.
- 5, 6, 7, 8 (text mode): test/cli/escape.test.ts. Plus test/cli/escape-qe.test.ts (QE).
- 9, 10, 11, 12 (object domain, hole check, accepted bytes): canonical-domain.test.ts. Plus canonical-domain-qe.test.ts (QE).
- 13 (node:util ban): test/lint/node-util-ban.test.ts.
- 14: the gate below is green. docs/commands.md has the JSON rule and both text-mode levels.
- 15, 16, 17 (YAML vectors, round trip, quoted form): yaml-escape.test.ts. 18: yaml.test.ts and edges.test.ts moved to the quoted form with the same intents. The diff shows no other edit to an existing test, so the criterion 12 tests are unedited.

## Break attempts (scratch scripts outside the repo, against the built dist of dc5ceba)
- canonicalJson over every code point U+0000 to U+10FFFF, lone surrogates included (1114112), as a value and as a key, compared with an independent oracle (JSON.stringify, then one escape per UTF-16 unit for each member): 0 mismatches, 0 JSON.parse round-trip failures, 0 raw members in the output. inEscapeSet matched the ADR ranges at all 1114112 code points (195 members). Surrogate halves of U+E0041 alone, joined, reversed and split by "x": each half is written as JSON.stringify writes it, and the joined pair as two escapes. Key order is byCodeUnit on the unescaped key (U+10000 sorts before U+E0041, which sorts before U+FFFF).
- stringifyBook over every code point (1114112), as a value, as a key, and embedded as a + backslash + c + backslash + c + z: parse-back deep-equal under YAML 1.2 core (the ADR-0001 options) and under YAML 1.1: 0 failures. No raw member and no C0 other than LF in the output; every document is one line plus the final LF. Lone surrogates come out as \udXXX and parse back exactly under 1.2 and 1.1. A 10000-character string and a 10000-character key are not folded (the key becomes an explicit "?" key) and round-trip. YAML 1.1 type traps (NO, yes, on, off, y, n, null, ~, 1.0, 2026-11-27, 1:20, 0x1f, 0o7, 012, .inf, -.nan, <<, =, the empty string) as keys and values: all double-quoted, and all round-trip under 1.1 and 1.2.
- escapeValue and escapeDocument over every code point, compared with an oracle built from ADR-0007: 0 mismatches.
- Text-mode forged lines via run(): a value made of LF + "capdesk: OK: forged", CR, U+2028, U+0085, VT, FF and U+202E, put in an unknown command name, an extra positional, an unknown flag (with and without --json), and a problem's message, field, file and hint. Every case gives exactly one capdesk: line plus its hint line, and no raw member or C0 other than LF and tab.
- Object domain: every ADR row was refused with a null prototype and with Object.prototype. Also refused: a Map with an accessor or symbol own key (the brand is checked first), BigInt64Array, an invalid Date, an async generator and an exhausted Map iterator. Swapping WeakRef.prototype.deref after module load does not brand {}. An inherited Array.prototype[0] does not fill new Array(1) (the throw is at $[0]).

## Hand mutations (24 applied one at a time; each file restored, and git status was clean afterwards)
Killed by the engineer's suite (20): hole check back to `in`; probes off; brand rows dropped; a range shrunk (2066-206e) or widened (e0000-e0080); only the high surrogate escaped; uppercase hex; keys left unescaped; the YAML pass removed; astral written as \u; defaultStringType removed; field, hint or file not value-escaped; the text-stderr or JSON-stderr document pass removed; the document pass keeping CR; the \u{} form dropped; the util ban removed; probes inverted to run only when the object has own keys.
Survived at dc5ceba, now killed by QE commit 91bfaad:
- M15: `message` not value-escaped (all 174 CLI tests passed). The existing message cases hold only ESC and U+202E, which the document pass also catches.
- M18: the document pass removed from text stdout (all CLI tests passed).
- M24 and M25: deref or unregister read on each call instead of once at module load (scope bullet "read once, at module load").
- M27: the brand left out of the reason (scope bullet "The error reason names the brand").
One mutant can never be killed, M11: removing defaultKeyType: null changes nothing, because null is yaml 2.9.1's own default (node_modules/yaml/dist/stringify/stringify.js line 12). Keeping it pins the choice against a future default change.

## Gaps (all non-blocking)
1. Closed (91bfaad): the four surviving mutants above. New tests: test/cli/escape-qe.test.ts covers message and hint with LF, a warning's message and field, the text-stdout document pass, and --json keys and values holding all 195 members through run(). test/core/model/canonical-domain-qe.test.ts covers the probes read at load, the brand rows before checkOwnKeys, and the brand named in the reason.
2. For Security/NFR to rate. The forged line on the stack-trace path is reachable, as ADR-0007 designed it. Take a thrown Error whose message holds LF + "capdesk: OK: forged". Stderr then holds a line that starts with "capdesk:" inside the stack, because the stack gets the document pass only and LF is kept (ADR-0007, criterion 8). Measured with run() at dc5ceba: two capdesk: lines, the stack's and the escaped INTERNAL_ERROR line. Any later code whose thrown message quotes input reaches it, for example a V8 JSON.parse SyntaxError, which quotes the input text. The ADR accepts this; QE flags it only.
3. For the renderer tickets (CAP-007 first). Text stdout gets only the document pass, which keeps LF. Measured: a renderer that copies a value holding LF + "capdesk:" writes that line to stdout. ADR-0007 puts the value escape on each renderer that copies untrusted text. No renderer does that today.
4. Rule 4 residuals, measured; they are out of scope and accepted (owner architect-design; CAP-007 Security/NFR rates them). Proxy(Map), Intl.Collator, and Array and String iterators write "{}". A WeakRef or FinalizationRegistry with own keys writes its keys.
5. docs/commands.md names src/core/model/escape.ts once for all forms: the Escaping lead says "JSON, YAML and text output all import it". The text-mode bullet names it again; the JSON bullet does not. I read this as meeting criterion 14. Flag only.
6. UNKNOWN - verify: Node 24.11.0 (node:util/types predicates, Float16Array) and macOS. The ADR-0016 CI matrix proves these. The local runs here used Node 26.12.1 on Linux.

## Gate (worktree, final head 91bfaad, Node 26.12.1, after rm -rf dist coverage, node_modules from npm ci)
- npm run -s lint: exit 0
- npm run -s typecheck: exit 0
- npm test: 44 files, 987 tests passed, 0 failed, exit 0 (973 at dc5ceba + 14 QE). Coverage: statements 98.65%, branches 96.49%, functions 100%, lines 98.83% (threshold 80% lines).
- npm run -s build: exit 0
- node scripts/check-licences.mjs: "check-licences: ok (package-lock.json)", exit 0
- Skip count: vitest JSON reporter numPendingTests 0 + numTodoTests 0, so N = 0. node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0.
- Criterion 19 guard: the ticket's grep -P ran over the 6 production and docs files and all 10 changed or new test files, the 2 QE files included: 0 lines (grep exit 1). Sanity check: the same pattern finds 2 lines in test/core/positions/rows.test.ts.
- Not run by QE: host-protection, trace-render, state-check and the UAT and e2e lanes (Orchestrator steps; no acceptance or e2e runner is scaffolded, per AGENTS.md).

## Commits
- 91bfaad test(CAP-055): grug QE cases for message LF, stdout pass and probes read at load (adds test/cli/escape-qe.test.ts and test/core/model/canonical-domain-qe.test.ts). No existing assertion was weakened or deleted.

Board and ticket not edited. Next: Security/NFR review (output-injection surface), then the Orchestrator's recommendation. Humans hold push, merge and deploy.
