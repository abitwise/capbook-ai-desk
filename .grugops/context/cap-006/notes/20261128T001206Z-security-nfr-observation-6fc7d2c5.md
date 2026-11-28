---
id: 20261128T001206Z-security-nfr-observation-6fc7d2c5
kind: observation
by: security-nfr
at: 2026-11-28T00:12:06.661Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - CAP-005
  - CAP-007
  - CAP-016
  - CAP-017
  - ADR-0002
  - ADR-0004
  - ADR-0007
  - ADR-0026
  - NFR-01
  - NFR-04
  - NFR-08
  - NFR-10
  - NFR-14
  - src/cli/main.ts
  - src/core/model/canonical.ts
  - docs/commands.md
supersedes: 
seal: sha256:dde99d9e552208f8d46377a399dc9550a748ccbb94845f8e70856177bb016a7f
---

Security/NFR EARLY, ADVISORY read of CAP-006 (subtask cap-006-sec-pre). This is not the Workflow 04 step 13 result. The full review still runs after the fix and the QE re-pass. Reviewed read-only: 0224a22..a412cf8 (grugops/ticket-to-pr-CAP-006), in an isolated worktree, detached. 2026-11-28, Node v26.12.1, Linux. Config: lean, ASVS L1, block_on high, compliance_regime []. No personal, financial or payment data is touched, so there is no Compliance Officer hand-off. Recorded as an observation: this host refuses findings.

Inputs: Tech Lead plan 20261127T233058Z-tech-lead-decision-f324b7dc, engineer notes, QE verdict 20261128T000043Z-qe-e2e-observation-7027811d, re-plan 20261128T000516Z-tech-lead-decision-ad311be7.

## Summary
- No ASVS L1 failure in CAP-006's scope, so no finding at default severity high. Nothing here blocks the gate by severity on its own.
- Required in the CAP-006 fix round: S1, which widens R2's spec (below). Low severity. It is needed because R2 exists to close the floor "with --json, stdout is exactly one JSON document on every path, and ok:false always carries an error", and R2 as planned leaves verified holes in that floor.
- Required before CAP-007: S2, a repeated `--profile` where the last value wins. It is a usage-stage change in src/cli/main.ts. The cheapest place is this round, but it needs a semantics ruling first.
- N1 and N2: not CAP-006. They need one Architect ruling on canonical bytes before CAP-007 merges, and the fix must land before CAP-017. CAP-016 itself does not need to wait.

## Probes run here (scratch scripts, against the built dist/ and probe-bin.mjs)
- JSON mode, `probe --as-of=<U+009B>31m<U+007F> --json`: stdout carries the raw bytes `c2 9b 33 31 6d 7f`. The same input in text mode gives `\x9b31m\x7f` on stderr. ESC is `\u001b` in JSON. N1 is confirmed.
- U+202E, U+2028, U+200B, U+E0041 (tag) and U+FEFF are written raw in BOTH modes: `e2 80 ae`, `e2 80 a8`, `e2 80 8b`, `f3 a0 81 81`, `ef bb bf`. N2 is confirmed, and it is wider than QE listed: zero-width and tag characters too.
- `probe --profile readonly --profile interactive --json`: exit 0, and the profile is interactive (the last value wins). S2.
- `--__proto__=1`, `--toString`, `--hasOwnProperty=x`, `--constructor`: each gives FLAG_UNKNOWN, field set, exit 2. PASS.
- `boom --json`: stdout is one document with INTERNAL_ERROR and the message only. The stack goes to stderr only. PASS.
- In-process handler results (dist/cli/main.js, test registry). Each row says what happens at a412cf8 and what R2 as planned does with it.

| Handler result or behaviour | At a412cf8 | Under R2 as planned |
|---|---|---|
| `text()` returns undefined, text mode | run() REJECTS ("s is not iterable") | still open: R2 checks the result, not text() |
| `data: null` / `data: [1]` | exit 0, envelope carries `"data":null` / `[1]` | still open |
| `command: "other"`, `as_of: "1999-01-01"` | emitted as given | still open: R2 checks only that both are strings |
| extra top-level key `secret` | emitted in the envelope | still open |
| error with no `message` | JSON omits it; text prints `undefined` | still open |
| getter `ok` that changes between reads | exit 2 with `"ok":true` and `"errors":[]` | still open: the guard reads once, the serialiser reads again |
| error code `toString` / `__proto__` | exit 2, unregistered code emitted | closed only if the lookup uses `Object.hasOwn` |
| error code that is an object coercing to "INTERNAL_ERROR" | text mode prints INTERNAL_ERROR | closed only with a `typeof code === "string"` check |

- A thrown `Object.create(null)` does not reject: the outer catch saves it, but `command` becomes "". Cosmetic, accepted.

## N1: raw C1 (U+0080..U+009F) and DEL in --json output
- Severity now: LOW. Only the caller's own argv is echoed, and the caller already controls the process.
- Severity once non-argv content is echoed: MEDIUM. Two points correct the QE note:
  - The first such echo is CAP-007, not CAP-016. INIT_TARGET_NOT_EMPTY lists directory entry names, and on Linux a file name may hold any byte except `/` and NUL.
  - The untrusted sources that matter most are CAP-017 (broker CSV cells in messages and in `data.unmapped[]`) and agent-submitted artifacts. CAP-016 is a library with no CLI output.
- Impact: a human who views raw --json in a terminal that acts on UTF-8-encoded C1 sees screen spoofing. On terminals that also honour OSC 52 (U+009D), the clipboard can be written. Which terminals act on 8-bit C1 inside UTF-8 is UNKNOWN - verify per terminal; the xterm family is the known case. The main --json consumer is an agent, and text mode is already safe, so this is not High.
- Must a fix land before CAP-016? No. Nothing in CAP-016's code changes, because the fix belongs in the serialiser.
  - The canonical-bytes ruling is needed before CAP-007 merges. CAP-007 starts persisting canonical JSON in the hash-chained ledger (ADR-0004), which includes `files[]` paths and `command` strings. After that, a change to string escaping changes stored bytes and hashes.
  - Pre-release it costs only golden files; after the first real book it is a migration.
  - The fix itself must land before CAP-017 exposes CSV content through --json, and in any case before M0 exit.
- Placement: REQUIRED BEFORE CAP-017 (ruling before CAP-007 merges). Later ticket (BA/PM), after the Architect ruling.

## N2: bidi, line-separator, zero-width and tag characters, both modes
- Severity now: LOW, for the same reason as N1.
- Severity once CAP-017 echoes CSV content: MEDIUM. Three concrete harms:
  1. Visual spoofing of error text and of the "exact commands" ADR-0007 tells the owner to copy and run (`add_command`, `map_command`, `retry_command`). This is a Trojan-Source-style copy-paste hazard.
  2. Zero-width and tag characters (U+E0000..U+E007F) carry hidden text into the --json an agent reads. That is a prompt-injection carrier, which NFR-14's agent-evaluation injection cases are about.
  3. U+2028/U+2029 break line-oriented readers of text output.
- Placement: REQUIRED BEFORE CAP-017, in the same later ticket as N1, so one escape set is chosen once. The text-mode half is CAP-006's own clean(), but it should not be decided apart from the JSON half.

## Recommended escaping (for the Architect; the canonical-bytes constraint applies)
- One fixed, ENUMERATED set of code points. Never `\p{Cf}` or another Unicode-property regex: the property tables follow the Unicode version of the Node build, which differs across the 24.11 floor, 24.x and 26.x. That would break NFR-01 byte identity. Proposed set:
  - U+007F..U+009F;
  - U+00AD, U+061C, U+180E;
  - U+200B..U+200F, U+2028..U+202E, U+2060..U+2064, U+2066..U+206F;
  - U+FEFF, U+FFF9..U+FFFB;
  - U+E0000..U+E007F.
  - U+0000..U+001F is already escaped by JSON.stringify (ECMA-262 QuoteJSONString).
- JSON mode: amend the canonical form itself, so ADR-0002 rule 4 keeps ONE canonical form. Each code point of the set inside a string is written as a lowercase `\uXXXX` escape (astral code points as a surrogate-pair escape). The output stays valid RFC 8259 JSON, and JSON.parse returns identical strings. Parsed values seen by agents do not change; only bytes and hashes change.
  - Implementation note: every structural JSON character is ASCII, so a post-pass inside canonicalJson that replaces those code points is safe.
  - Not recommended: a CLI-only post-escape over canonicalJson's output. It creates a second JSON form, which rule 4 forbids unless amended.
- Text mode: extend clean() with the same set. Keep `\xNN` for C0, DEL and C1. Use `\u{XXXX}` for the others.
- Keep the set in one constant that both the serialiser and clean() import.
- Literal backslashes are not escaped, so text output is not reversible. That is accepted; nothing parses it back.

## S1: R2's guard as planned is NOT sufficient. REQUIRED IN THE CAP-006 FIX ROUND (low)
Extend R2's spec (same commit, same files) to: snapshot, validate, rebuild.
1. Read each top-level field ONCE into locals. Validate the locals. Build the emitted envelope from those six locals only. This drops extra keys and closes the read-twice getter case.
2. `data` is a plain object: non-null, not an array, prototype Object.prototype or null.
3. `command === spec.name` and `as_of === <the asOf the CLI resolved>`. A mismatch is INTERNAL_ERROR. ADR-0007 says as_of is resolved in src/cli and echoed, so a handler-set as_of would break that and NFR-01. Failing is better than silently overwriting, so the bug surfaces.
4. Each error and warning entry:
   - is a plain object;
   - `typeof code === "string"` and `Object.hasOwn(CODES, code)` with the right kind (never `in` or a bare index);
   - `message` is a string;
   - `file`, `field` and `hint`, when present, are strings, and `line` is a safe integer;
   - no other keys (the ADR-0007 error shape).
5. After `spec.text(result)`, check `typeof text === "string"`; otherwise INTERNAL_ERROR. Today run() rejects there in text mode, and index.ts then exits through an unhandled rejection.
6. `ok === (errors.length === 0)`, as planned. Warnings on ok:false stay allowed (ADR-0026: a read's config refusal keeps scan warnings).

G/W/T to add beside R2's own: one in-process case each for `data: null`, extra key, as_of mismatch, missing message, code "toString", object code, the getter flip, and text() returning undefined. Each gives exit 1, errors exactly [INTERNAL_ERROR], one JSON document in JSON mode, and `capdesk: INTERNAL_ERROR:` on stderr in text mode. run() resolves in every case.

## S2: repeated --profile, last value wins. REQUIRED BEFORE CAP-007 (low now, medium from CAP-007)
- Verified above: readonly followed by interactive gives interactive.
- `--profile readonly` is the NFR-04 control from CAP-007 on ("100% of mutating commands refused under readonly"). A wrapper or alias that prepends `--profile readonly` is silently overridden by a later `--profile interactive`.
- Within a run, the pinned profile still applies, because the effective profile is the most restrictive of the two (ADR-0007). Outside a run, the flag is the only control.
- The plan's "Dropped: refusing repeated single-value flags" was a Tech Lead default, not an ADR rule.
- Fix: in stage 4, refuse `--profile` given more than once with different values (PROFILE_INVALID, field profile). The alternative is to take the most restrictive value. Either way, docs/commands.md records it, with one in-process test.
- It is about 10 lines in the same file. Recommended to ride in this round, because CAP-007's readonly tests build on this parse.
- Accepted for the other repeated flags (`--book`, `--as-of`, command flags), with the last value winning. They are not safety controls. Owner: tech-lead.

## Other checks (no fix)
- argv parsing PASS:
  - strict parseArgs over declared options only;
  - `Object.hasOwn` in parseFailure;
  - the `--json` scan stops at `--`;
  - empty values refused;
  - FLAG_MISSING runs before any handler;
  - ASVS V2.2.1: allow-list for profile, calendar check for as-of.
- Prototype-pollution keys PASS: the probes above. `flags` comes from strict values through Object.fromEntries (own data properties).
- env PASS:
  - index.ts passes process.env as io.env, and main.ts never reads io.env (read in full);
  - CommandArgs carries no env, so no handler and no result can leak it (NFR-08);
  - later tickets must pass named keys only, never the whole env.
  - A grep of src/ for env reads was refused by a host secret-read hook, because the pattern contains ".env". It was not worked around; the full-file reads stand in for it.
- clock PASS:
  - io.now is read once in index.ts;
  - localDate uses local getters in src/cli only;
  - src/core reads no clock;
  - the T8 fake-clock preload lives under test/ and is not in dist/ (tsconfig.build.json includes src/**/*.ts only).
- stdout/stderr PASS (QE tests 5-7 plus probes):
  - with --json, nothing goes to stderr except a stack or a serialisation message;
  - in text mode, stdout is empty on failure.
- Stack traces in --json: ACCEPTED RISK. The stack goes to stderr with absolute paths, and the INTERNAL_ERROR message on stdout is `err.message`. This is a local, single-user CLI with no remote consumer, and the stack helps diagnosis. Owner: tech-lead. Revisit if a later ticket wraps library errors whose messages quote file content.
- Exit codes PASS: only 0, 1 and 2 (QE property 1); 10 never; exit 1 exactly when INTERNAL_ERROR is present.
- ASVS V1.2.3 (JSON structure injection) PASS: every string goes through JSON.stringify inside canonicalJson. V1.2.5 (OS command output encoding) is N/A here.

## For CAP-017 (later ticket, not CAP-006)
- `add_command`, `map_command` and `retry_command` are built from CSV identifiers and the command's own arguments. Each must be POSIX-shell-quoted per argument (ASVS V1.2.5) and display-escaped with the N1/N2 set. Required in CAP-017.

## Architect questions
1. Is string escaping part of the canonical bytes under ADR-0002 rule 4? Today it is implicitly ECMA-262 JSON.stringify. If yes, adopt the enumerated escape set above inside canonicalJson, as one form for output and hashing. Rule before CAP-007 merges.
2. Confirm the set is enumerated (a fixed list in the ADR), not a Unicode-property class, for NFR-01.
3. Should the same set also govern core-written markdown and YAML (render blocks, stringifyBook)? Instrument names from CSV reach book files the owner opens in an editor. UNKNOWN - verify whether a ticket covers this. Not CAP-006.
4. S2 semantics: refuse conflicting repeats, or take the most restrictive? Either closes it.

Board: no move (advisory read). Ticket stays Blocked; the Orchestrator routes S1 and S2 into the re-plan if the owner confirms.
