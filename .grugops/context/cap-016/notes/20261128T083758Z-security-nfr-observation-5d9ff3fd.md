---
id: 20261128T083758Z-security-nfr-observation-5d9ff3fd
kind: observation
by: security-nfr
at: 2026-11-28T08:37:58.592Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - CAP-017
  - CAP-006
  - ADR-0026
  - ADR-0002
  - ADR-0006
  - NFR-14
  - NFR-10
  - NFR-01
  - NFR-08
  - src/core/positions/csv.ts
  - src/core/positions/rows.ts
  - src/core/model/num.ts
supersedes: 
seal: sha256:ab4b251624819c4d270e4459c0d62e43518ced4c19585507d01ea8b74926b19b
---

Security/NFR triggered review of CAP-016 (Workflow 04 step 13, Workflow 05), subtask cap-016-sec. Reviewed `git diff 0224a22 5946168` (src/core/positions/csv.ts and rows.ts, and the tests) plus what it calls (isDecimalString in src/core/model/num.ts, TextDecoder). Detached worktree at 5946168, Node v26.12.1, Linux, default heap limit 4192 MB. 2026-11-28. Config: lean, ASVS L1, block_on high, compliance_regime []. No gate stamp on this host, so this is an observation; this host refuses findings.

RESULT: PASS_WITH_ACCEPTED_RISKS (role vocabulary: PASS_WITH_RISKS).
- Required fixes in CAP-016: none.
- Accepted risks and later-ticket items: decision note published with this one.
- The biggest residual: the reader keeps 77-210 bytes of heap per input byte. A hostile file of about 25 MB kills the process with a fatal heap OOM. That is not catchable and gives exit 134, not exit 2. CAP-016 has 0 callers and takes bytes, not a file, so this is latent today. It becomes live in CAP-017, and a size cap there is REQUIRED (ASVS V5.2.1, L1, default high). That makes it a blocker for CAP-017's own Security/NFR gate, not for this one.

NFRs reviewed: NFR-14, NFR-10, NFR-01, NFR-08.

## Gate re-check (this worktree, at 5946168)
- npm ci: ok.
- npm run lint: exit 0.
- npm run typecheck: exit 0.
- npm run build: exit 0.
- vitest run test/core/positions: 5 files, 186 tests, all passed.
- QE's full-suite numbers (577 passed, 0 skipped) were not re-run here.

## Resource exhaustion: time (PASS)
All measured on dist/ built at 5946168, using scratch scripts outside the repository.
- Tokeniser and encoding pass: linear. countLf is now bounded to [from, to). Every other scan stops at its own segment: indexOf('"'), the unquoted loop, and isSemicolonHeader's single indexOf. The header is tokenised twice, which is linear.
- Measured readCsv times:
  - 10 MB of realistic position rows: 149 ms.
  - 10 MB wide row: 149 ms.
  - 10 MB header-only file: 44 ms.
  - 10 MB of count-mismatch records: 1.6 s. The time is allocation, not scanning, and it grows with heap pressure: 20 MB takes 5.9 s.
- QE's long-quoted-line cases are confirmed linear in its notes, and they pass here.
- Regexes. The patterns are CURRENCY, ZERO, DECIMAL_COMMA and isDecimalString's DECIMAL_STRING. Each is anchored and has no nested or ambiguous quantifier. Measured on 5,000,000-character cells:
  - digits then x: 16 ms;
  - digits, comma, digits, x: 25 ms;
  - "1," repeated: 3 ms;
  - "0." plus zeros plus x: 9 ms;
  - "-0." plus zeros: 8 ms;
  - "1." plus digits plus ".": 16 ms.
  - No ReDoS.

## Resource exhaustion: memory and output amplification (ACCEPTED for CAP-016; REQUIRED in CAP-017)
Each row gives: input size, retained heap after the call, RSS, number of errors, and the size of JSON.stringify(errors). RSS is the peak from /usr/bin/time where it was measured that way (2 MB and 3 MB rows), and the end-of-run RSS otherwise.
| Input shape | Retained heap | RSS | Errors | Error JSON |
|---|---|---|---|---|
| "a,b" header, then "x\n" records (one CSV_MALFORMED per 2 bytes): 1 / 2 / 10 MB | 77 / 154 / 771 MB | - / 685 MB / 2.5 GB | 0.52M / 1.05M / 5.2M | 39 / 78 / 394 MB |
| same shape, 20 MB | 1553 MB | 4.1 GB | 10.5M | JSON.stringify throws RangeError "Invalid string length" |
| same shape, 25 MB and 30 MB | - | ~4.4 GB | - | FATAL "JavaScript heap out of memory", exit 134 (SIGABRT), after ~11 s |
| "a" header, then "x\n" records (valid records): 10 / 20 / 30 / 40 MB | 1171 / 2354 / 3529 MB / OOM | - | - | 40 MB: fatal OOM |
| header of N commas (validateRows gives one COLUMN_UNKNOWN per name): 1 / 2 / 3 / 10 / 15 MB | 212 / 429 / 643 / 2147 / 3219 MB | 833 MB / 1.56 GB / 1.71 GB / 3.5 GB / 4.2 GB | 1.05M to 15.7M | 178 / 356 MB; from 3 MB on, JSON.stringify throws RangeError |
| realistic position rows: 1 / 10 MB | 11 / 111 MB | 84 / 243 MB | 0 | - |

- Within CAP-016's own floor: neither function throws a JS exception. At about 25-40 MB, though, the process dies of heap exhaustion. No catch can see that, so NFR-10's "exit 2 with a readable error" would not hold for such a file once CAP-017 wires it in.
- At CAP-006's --json serialiser, an error list from a hostile file of about 3 MB (wide header) or about 13 MB (count mismatch) already exceeds V8's maximum string length. Per the CAP-006 code at a412cf8, run() catches that and emits INTERNAL_ERROR with exit 1, not the specific code with exit 2. In text mode, the problemLine join is not inside a try in run(). UNKNOWN - verify what text mode does at that size.
- Why this is not a CAP-016 fix:
  - ADR-0026 requires every field-count record and every row fault to be listed.
  - The plan dropped a size limit.
  - A size refusal needs a code that ADR-0026 does not have.
  - readCsv receives a Uint8Array and opens no file, so ASVS V5.2.1 ("accept files of a size it can process") applies where the file is read, which is CAP-017.
  - 0 callers exist today. Details and owners are in the decision note.

## QE O1 / S5 (valid file over V8's maximum string length) (ACCEPTED)
- Confirmed by reading the code: the bare catch at csv.ts line 202 takes the RangeError from decode as an encoding fault, and firstBadLine falls back to line 1 (line 172).
- The result is a wrong code and wrong hint (CSV_ENCODING_UNSUPPORTED, "export the file as UTF-8") for a file over about 512 MB. It never throws.
- Narrowing the catch would turn this into a throw, which is worse. A size cap in CAP-017 far below 512 MB makes this unreachable.

## Encoding (PASS)
- The fatal UTF-8 decoder rejects overlong forms, encoded surrogates and values above U+10FFFF, so decoded text holds no lone surrogate. That keeps later JSON well-formed.
- NUL is refused (gf-arch14). Exactly one BOM is stripped.
- C0 (other than NUL), DEL, C1, bidi and U+2028/2029 stay cell text, as ADR-0026 rules.
- A Buffer input (what CAP-017 will pass from fs) gives byte-identical results to a Uint8Array over a fixed corpus.
- QE's R-b, a one-line BOM-less UTF-16 file with no ASCII character, is contrived. validateRows refuses such a file anyway (COLUMN_UNKNOWN). No action.

## Injection into later outputs (PASS for CAP-016; items carried to CAP-017)
- Messages and hints are fixed printable ASCII. Only line numbers, field counts and the nine allowed column names are interpolated. Verified by reading both files, and by the engineer's and QE's properties.
- Untrusted text appears only in COLUMN_UNKNOWN.field and in CsvRow values, both by ADR-0026 and NFR-14 design. That is the right shape: data slots, never message text. CAP-017 must keep that shape when it maps CsvProblem to Problem (decision note, L3).
- Plan question (a), the uncapped COLUMN_UNKNOWN field: LOW for CAP-016, which writes no output. In CAP-017 it becomes a flood and spoofing carrier: one header name as long as the file, echoed whole (10 MB measured). The CAP-017 size cap bounds it. A display cap is the Architect's call (decision note, L2).
- Plan question (b), N1/N2 in --json: already rated MEDIUM once CSV content is echoed, and already placed as REQUIRED BEFORE CAP-017, in the CAP-006 Security/NFR note 20261128T001206Z-security-nfr-observation-6fc7d2c5. Not restated here, and confirmed unchanged by CAP-016.
- New for CAP-017 / CAP-006 text mode. clean() in src/cli/main.ts (a412cf8) keeps LF and tab. A quoted CSV header name or cell holding an LF would therefore start a new, forged `capdesk: ...` line on stderr. Verified by reading the code; there is no CAP-017 path to run yet. LOW (decision note, L4).
- NFR-14 formula cells: =, +, -, @ and =HYPERLINK(...) come back as exact text. Nothing is evaluated. No eval, no Function and no dynamic import exist in src/core/positions, and no figure goes through a number (QE static check). ASVS V1.3.2: PASS.
- Prototype pollution: header lookup uses Map and Set, and the CsvRow keys come only from fixed column lists. QE's __proto__, constructor and toString headers are covered. PASS.

## Error-message data exposure (PASS)
- No message, hint or field holds a file path, stack, byte value or environment data.
- Neither function throws, so the CAP-006 INTERNAL_ERROR path, which prints err.message and a stack, is not reached from CAP-016 code. Heap OOM is the exception (above).

## Determinism (PASS, NFR-01)
- src/core/positions holds no Date, Math, Intl, locale, environment, process, fs or network use (grep). Lint passes under the src/core tier (a) bans.
- The sort is stable (ES2019), and Map and Set iterate in insertion order.
- The same corpus (valid, refused, BOM/CRLF, C1/bidi header, invalid byte) gave the same SHA-256 under TZ=UTC with LANG=C, under TZ=Pacific/Chatham with LC_ALL=tr_TR.UTF-8, and under TZ=Asia/Kolkata with LANG=ar_EG.UTF-8 and ICU data disabled. Hash b0fbe5a87bebf05c in all three.

## Privacy (PASS, NFR-08)
- The positions file is the owner's own portfolio, which is financial data. CAP-016 holds it in memory only: no write, log, telemetry or network. Fixtures are synthetic.
- Compliance hand-off: compliance_regime is [], but the security-nfr role's stop rule names financial data. The Orchestrator decides whether to queue compliance-officer or to record why not, before Ready for UAT. This review does not close that question.

## ASVS L1 items applicable to CAP-016
- V2.1.1, validation rules documented: PASS (ADR-0026 code table, ADR-0006 columns).
- V2.2.1, positive validation: PASS (column allow-list, anchored patterns, the sign rule on strings).
- V2.2.2, trusted layer: PASS (src/core).
- V1.3.2, no eval: PASS.
- V1.2.3, JSON output encoding: N/A in CAP-016 (no output). The output layer is covered by the CAP-006 note.
- V5.2.1, file size: N/A at this layer (no file is accepted). REQUIRED in CAP-017.
- V5.2.2, file content validation: content part PASS (UTF-8 and NUL check). The extension part is CAP-017's.
- V5.3.2, file paths: N/A (no fs).
- No L1 failure in CAP-016's scope, so no high-severity finding against CAP-016.

Board: no move by this role in this subtask (the Orchestrator moves it). No gate stamp on this host: no verdict stands behind this result.
