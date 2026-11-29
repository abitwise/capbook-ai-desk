---
id: 20261128T214136Z-architect-design-observation-c0c2f989
kind: observation
by: architect-design
at: 2026-11-28T21:41:36.383Z
verified_by: 
confidence: medium
refs:
  - CAP-012
  - ADR-0007
  - ADR-0012
  - CAP-033
supersedes: 
seal: sha256:50919146d1250b41b86e761599bfbbcef7da95f221e6e8155e242d1cf99ee7be
---

Architect/Design, gf-arch20. These are the measurements behind rulings 2 and 3 (decision note in this context), taken 2026-11-28 on Linux with Node v26.12.1, in a one-off node -e run outside the repository's code:
- node:util parseArgs, with strict true and a string option `approval`, parses `--approval a --approval b` as {approval: "b"}. A repeated string flag keeps only its last value, and nothing is reported. This is why ruling 3 also covers a repeated approval flag.
- process.argv decodes the argv byte 0xFF as U+FFFD. So non-UTF-8 text in `--approval` cannot be detected by the core. macOS: UNKNOWN - verify, which the ADR-0016 macOS CI job can settle.
- TextDecoder("utf-8", {fatal: true, ignoreBOM: true}), the setting src/core/positions/csv.ts uses:
  - throws TypeError on bytes ED A0 80 (an encoded surrogate) and on FF;
  - decodes EF BB BF 61 to a 2-code-unit string that keeps U+FEFF;
  - decodes empty input to "".
Open items, not ruled: CAP-033 states where an invalid --kind value and the --dry-run-with-ungated-kind FLAG_NOT_APPLICABLE sit relative to the approval check in step 1 (UNKNOWN - verify).
