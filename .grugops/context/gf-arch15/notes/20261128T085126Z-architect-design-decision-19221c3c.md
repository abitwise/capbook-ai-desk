---
id: 20261128T085126Z-architect-design-decision-19221c3c
kind: decision
by: architect-design
at: 2026-11-28T08:51:26.973Z
verified_by: 
confidence: medium
refs:
  - ADR-0007
  - ADR-0026
  - CAP-017
  - CAP-016
  - NFR-10
  - NFR-14
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
supersedes: 
seal: sha256:8f52fef9259e589b4e3d1a4c9e521a331e2d44ffad78c94cf0490cdc1af52489
---

Architect/Design, gf-arch15, ruling 4 of 6: Security/NFR L2, whether to cap the number of listed errors and the length of echoed text (context cap-016, note 20261128T083802Z-security-nfr-decision-f8b15e75). ADR-0007 Output is amended in place and marked (gf-arch15).

Ruling:
- Error count: NO cap in M0. Every failing row stays listed, as owner decision 8 and the ADR-0007 refused-import contract require.
  - With the 1 MiB input cap (ruling 3), the worst hostile file Security measured (a wide header) gives 1.05 million errors, 178 MB of error JSON, 212 MB heap and 833 MB peak RSS, and still serialises.
  - Security rates this LOW when the cap is 2 MiB or less. Accepted residual, owner architect-design.
  - CAP-017 tests the two 1 MiB worst-case shapes in --json and in text mode: exit 2 with the specific codes, not INTERNAL_ERROR, and no crash. Security marked text mode at that size UNKNOWN - verify. If it fails, the cap is lowered by amendment before release.
- Echo length: a command that copies text from an input file into an error's or warning's field keeps the first 64 code points plus "...". The message says it was cut, as fixed text.
  - The cut is made in the command result (the library), not in the CLI output layer. A cut changes the value, and ADR-0007 library parity needs --json and the library to agree. Escaping (ruling 1) changes only bytes.
  - The CAP-016 reader stays exact.
  - data values that feed exact commands (data.unmapped[].identifiers, map_command) are not cut. The input cap bounds them.

Landing: CAP-017 (the cut on COLUMN_UNKNOWN, and the worst-case tests).

Rejected:
- a cut in the output layer (breaks library parity);
- cutting identifiers (gives a wrong map_command).

OWNER QUESTION (only if the owner wants it): "Should a refused import list only its first 1000 errors plus a total count, instead of every failing row (this changes owner decision 8)?" Until the owner answers, every row is listed. CAP-017 can be planned now. A yes adds one amendment and one CAP-017 criterion.
