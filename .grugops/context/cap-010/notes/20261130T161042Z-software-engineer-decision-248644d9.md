---
id: 20261130T161042Z-software-engineer-decision-248644d9
kind: decision
by: software-engineer
at: 2026-11-30T16:10:42.330Z
verified_by: 
confidence: high
refs:
  - CAP-010
supersedes: 
seal: sha256:8a0b259c4f686718919e8118bcca2481c9eafb76f3ffc1f36a4d32e49d711611
---

CAP-010 fix3 (QE G1) done on grugops/ticket-to-pr-CAP-010, head 6892f04 (docs only, one commit on b9885aa).

Fix: docs/commands.md `## Codes`, row APPROVAL_REQUIRED was damaged by merge 6de6c7d (`strategy\|strategy-digest\|profile` split into `strategy\ | strategy-digest\ | profile`, 7 cells under a 5-column header). Restored byte-identical to the row at 8333e22 (same content as 3b1fe93/dddab88; CAP-010 added nothing to this row).

Scan: only that row had a wrong cell count (all other table rows have 2..5 cells matching their own tables; no other `\ |` damage). A whitespace-normalised diff of docs/commands.md vs 8333e22 shows only the intended CAP-010 additions (policy section, new code rows EXCESS_LABELS_UNAVAILABLE, INSTRUMENT_UNKNOWN, SLEEVE_IN_USE, VALUE_INVALID, VALUE_MISSING, YAML_MALFORMED, the POLICY_HEAD_NONE usage text, and the --approval flag row's "built and gated so far" sentence, whose escaped pipes are intact).

Cause note: `prettier --check docs/commands.md` fails on the file (prettier mishandles `\|` in code spans inside tables, which is how the damage most likely arose; prettier is not in the gate). The row was left as at 8333e22 per instruction; do not run prettier --write on docs/commands.md.

Gate: cap010-qe3, codes, contract-qe, contract-qe-r2 tests 68 passed; npm ci, lint, typecheck, build clean; full vitest with coverage 238 files / 5493 tests, 0 failed, 0 skipped, 0 todo (98.26 stmts, 94.64 branches); check-licences ok; skip-integrity no findings with --skip-count 0. The CAP-093 H3 flake did not occur. No test changes.
