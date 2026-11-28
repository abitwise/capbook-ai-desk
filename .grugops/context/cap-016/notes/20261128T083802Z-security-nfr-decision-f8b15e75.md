---
id: 20261128T083802Z-security-nfr-decision-f8b15e75
kind: decision
by: security-nfr
at: 2026-11-28T08:38:02.798Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - CAP-017
  - CAP-006
  - ADR-0026
  - ADR-0002
  - ADR-0007
  - NFR-14
  - NFR-10
  - NFR-08
  - src/core/positions/csv.ts
  - src/core/positions/rows.ts
  - src/cli/main.ts
supersedes: 
seal: sha256:3f85785a083525c1b9e79692f6c750c4cbc5b034ed056d9db212ec9ed8aa0664
---

Security/NFR decision for CAP-016, subtask cap-016-sec. These are the accepted risks and later-ticket items behind the result PASS_WITH_ACCEPTED_RISKS. The result and the measurements are in the observation note published with this one; they are not restated here.
- Each risk names a role owner.
- The human owner confirms them at the merge decision. This note does not claim that confirmation.
- No severity override is made.
- ASVS V5.2.1 (L1) is marked not applicable to CAP-016, which is a scoping call, not a downgrade. The reason: readCsv receives bytes and accepts no file, and it has 0 callers. The control moves whole to CAP-017 at its default severity, high (L1 below).

## Accepted risks (CAP-016 as merged)
AR1. Heap amplification. Retained heap is 77-210 bytes per input byte. A hostile file of about 25-40 MB gives a fatal heap OOM (exit 134), and an error list from about 3 MB of input cannot be serialised as JSON.
- Latent: 0 callers.
- Closed by L1, and by L2 if the cap is set above 2 MiB.
- Owner: tech-lead (carries L1 and L2 into the CAP-017 plan). Code and limit: architect-design.

AR2. QE O1 / S5. A valid file over about 512 MB is reported as CSV_ENCODING_UNSUPPORTED line 1. It never throws.
- Unreachable once L1 exists. Keep the bare catch: narrowing it would let the RangeError throw.
- Owner: tech-lead.

AR3. Plan question (a). The COLUMN_UNKNOWN field echoes a header name of any length and content, as written (ADR-0026).
- LOW in CAP-016.
- Bounded by L1. A display cap is in L2.
- Owner: architect-design.

AR4. Control, bidi, zero-width and line-separator characters stay raw in COLUMN_UNKNOWN.field and in CsvRow values (ADR-0026, NFR-14 design).
- Escaping is the output layer's job: N1/N2, already placed as REQUIRED BEFORE CAP-017 in CAP-006 Security/NFR note 20261128T001206Z-security-nfr-observation-6fc7d2c5.
- Owner: architect-design (canonical-bytes ruling), as that note sets.

## Later-ticket items
L1. REQUIRED in CAP-017: an input size cap. ASVS V5.2.1, L1, default severity high, so it blocks CAP-017's Security/NFR gate under block_on high.
- Read the import file with a bounded read of at most cap + 1 bytes. Refuse anything that is not a regular file.
- Do not rely on stat size alone. A FIFO or a character device reports size 0. Measured: fs.statSync('/dev/zero').size is 0, and fs.readFileSync('/dev/zero') was still running after 20 s at 17.5 GB peak RSS when the timeout killed it.
- Refuse before readCsv runs, with a code the Architect ratifies in ADR-0026: exit 2, `file` set, a hint naming the limit, and the book unchanged.
- Measured worst cases at 5946168 (wide header, count mismatch):
  - 1 MiB: 212 MB heap, 833 MB peak RSS, 178 MB error JSON.
  - 2 MiB: 429 MB heap, 1.56 GB peak RSS, 356 MB error JSON. It still serialises.
  - 3 MiB: the error JSON exceeds V8's string limit.
- So a cap alone must be at most 2 MiB. 1 MiB is recommended (about 15,000-20,000 rows) unless BA/PM knows of a larger real export. A larger cap needs L2.
- G/W/T:
  - Given a positions file of cap + 1 bytes, when `positions import` runs (dry run or apply), then it exits 2 with exactly one error carrying the new code and `file`. There is no CSV_* error, the book's file hashes and ledger are equal before and after, and readCsv is not called.
  - Given a FIFO, or /dev/zero, as the file argument, when the import runs, then it is refused with exit 2 within the default test timeout, and RSS stays under 200 MB.
  - Given a valid file of exactly cap bytes, then it is processed normally.
- Owners: architect-design (code and limit), ba-pm (CAP-017 criterion), tech-lead (plan).

L2. RECOMMENDED for CAP-017 (Architect ruling): bound the listed errors and the length of echoed untrusted strings in the CLI result.
- Severity: MEDIUM if the L1 cap is above 2 MiB, LOW otherwise.
- Even under a 1 MiB cap, a hostile file yields 1.05 million errors and 178 MB of JSON that an agent would read.
- Options:
  - list the first N errors plus a total count;
  - truncate field and value text over K code units for display in the output layer, with a marker, while the library stays exact.
- The first option changes ADR-0026's "every record is listed".
- Owner: architect-design.

L3. REQUIRED in CAP-017 (LOW): keep untrusted text in data slots.
- When CAP-017 maps CsvProblem to Problem, it never interpolates a field, cell or header text into `message` or `hint`. `file` is the caller's own argument.
- G/W/T: Given a CSV whose header holds an unknown name with `"`, `;`, a backtick, U+202E and LF, when the import is refused, then every message and hint matches ^[\x20-\x7E]+$. The error's field equals the name exactly before output escaping.
- Owner: tech-lead.

L4. REQUIRED BEFORE CAP-017 (LOW), in the same later ticket as N1/N2, so one escape set is chosen once.
- Problem: text mode's clean() in src/cli/main.ts keeps LF and tab. A CSV header name or cell holding an LF would therefore start a forged `capdesk: ...` line on stderr.
- Fix: escape LF, CR and tab inside interpolated values (field, file, data-derived text) as `\x0a`, `\x0d` and `\x09`. Keep the structural newline between problem lines.
- G/W/T: Given a refused import whose COLUMN_UNKNOWN field is `x\ncapdesk: ok`, when text mode renders it, then stderr holds exactly one `capdesk:` line for that problem plus its hint line, and the field shows `\x0a`.
- Owner: architect-design, with the same constant as the N1/N2 set.

L5. Carried, not new. These are placed in the CAP-006 Security/NFR note named above:
- N1/N2, REQUIRED BEFORE CAP-017;
- POSIX shell quoting of add_command, map_command and retry_command, required in CAP-017;
- Architect question 3, on markdown and YAML escaping of CSV-sourced identifiers in book files and packs.
Added here, under NFR-14: any later feature that writes book data back out as CSV neutralises cells that start with =, +, -, @, tab or CR. Owner: architect-design.

L6. Compliance hand-off decision. compliance_regime is [], but the security-nfr role's stop rule names financial data, and a positions file holds the owner's holdings. CAP-016 keeps it in memory only.
- The Orchestrator queues compliance-officer, or records why not, before CAP-016 goes to Ready for UAT.
- Owner: orchestrator.

## For BA/PM
CAP-017 has no criterion today for L1, L3 or L4. Add them when CAP-017 is next refined. L1 is a gate condition for CAP-017.
