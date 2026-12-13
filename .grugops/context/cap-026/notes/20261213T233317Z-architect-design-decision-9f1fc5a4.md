---
id: 20261213T233317Z-architect-design-decision-9f1fc5a4
kind: decision
by: architect-design
at: 2026-12-13T23:33:17.053Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - CAP-025
  - ADR-0030
  - ADR-0026
  - NFR-10
  - NFR-14
  - NFR-15
  - cap025-026-arch
  - 4b40eea0
  - 0368ac79
  - fc850568
supersedes: 
seal: sha256:fd307b8d139c8ead7081d60b53d67e7ab30abf218d4dc36f1b5adbe16d8770c0
---

Architect/Design ruling for CAP-026 D-26-1 (BA/PM note 4b40eea0; routing 0368ac79). Recorded as ADR-0030 decision 15 "(cap025-026-arch)", with a pointer in ADR-0026 Status. No owner item and no new code.

- Place: the check runs in the shared `checkedWrite`, for every writer (`startRun`, `addToRun`, `finishRun`, and CAP-025's `run abandon`), before the bytes are built.
  - The built manifest object must pass the reader's strict schema object (`RUN_ID` on `run`, plus the decision 1 and 10 refinements).
  - Every string in it, key or value, must be well-formed.
  - Then `stringifyBook` builds the bytes, and the decision 7 byte and parse-work checks run. Decision 7 stays the last check before the write.
- No full self-parse of the built text: it adds a parse peak near 16 MiB (NFR-15) and only catches a `stringifyBook` round-trip fault, which CAP-055's tests own.
- The refusal is exactly 1 error, `INTERNAL_ERROR` (exit 1, the existing registry entry), with no file, line, field, data or hint. The message is `the core built a run manifest that its own reader would refuse`. It is returned, not thrown, through the `VERSION_TOO_LARGE` path, so the lock is released, nothing is written (NFR-10), and there are no stack lines.
- Why `INTERNAL_ERROR`: no input reaches this check.
  - A POSIX argv is well-formed (Security P2, fc850568).
  - `--harness`, `--reason` and `--workflow` have step 1 checks.
  - Strings from files pass the fatal UTF-8 decode and `parseBook`'s unpaired-surrogate refusal (`src/core/model/yaml.ts`).
  - So the check fires only on a core bug or a direct library call. Exit 2 would tell the user to change the input, which is wrong.
- Rejected: a new exit 2 code (no user remedy), `FLAG_VALUE_INVALID` or `VERSION_TOO_LARGE` (wrong meaning), and a throw (library callers get an exception, and criterion 17 asserts a returned error).

Applied to the ticket: criterion 17 is pinned, the S24-1 scope sub-bullet is added, and the Readiness D-26-1 entry is marked answered, with a Board note. Size, column and other criteria are unchanged. CAP-026 builds against the schema on main. The new keys and `hash` from CAP-025's decisions 10 and 11 come with CAP-025 or CAP-033.
