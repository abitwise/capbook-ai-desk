---
id: 20261201T210330Z-software-engineer-decision-b4a7c5a6
kind: decision
by: software-engineer
at: 2026-12-01T21:03:30.305Z
verified_by: 
confidence: high
refs:
  - CAP-014
  - ADR-0017
supersedes: 
seal: sha256:6dc3c7737f7aca39e54b74aa9e77747003f76ab22c8b634e376864947d02a10d
---

CAP-014 fix (subtask cap-014-fix) on grugops/ticket-to-pr-CAP-014: head d6546cf, base df8f6f1. Fast-forwarded to QE's 8fed7a9, then one commit d6546cf. Both QE required fixes (R1, R2) are done; no fixture figure moved; no merged test changed.

R1, examples/book/README.md "Hand working": the "not settled" sentence is replaced by the ADR-0017 decision 10 reading (a gap adds 0 to every name, denominator V; BOND-EUR-CORP is the one gap, 15663.80). The "gap counted as zero" column is labelled compute's figure. The gap-excluded column is kept and labelled a stricter check, not compute's reading (V less 15663.80, which is 184887.87). Stated: coverage 0.9219 with 1 gap; the two cash lines "Cash (no sector)" and "Cash (no country)", each 0.0566, never tested against a limit; cash counts under its own currency, so the non-euro share stays 0.6147 (all cash is EUR).

R2, test/examples/book.test.ts: the gap-counted-as-zero case is labelled the decision-10 reading (compute's) and the other a stricter check. valued() now returns cashRows by own currency, and the non-euro sum adds non-EUR cash rows (0 on this fixture). readmeWeights tolerates padded cells and trims the line. Checked by running prettier on a copy of the README: all 28 example tests passed (book 18 + QE 10); README restored unformatted.

Gate at d6546cf (CAP-099 form, under the shared suite lock, taken 20:38:27Z): npm ci, eslint (--ignore-pattern '.claude/'), typecheck, build and check-licences.mjs all exit 0. Full vitest with coverage: exit 0, 8386 total, 8386 passed, 0 failed, 0 pending, 0 todo, so N = 0; skip-integrity "No findings", exit 0. npm test exit 0 (98.13% statements, 94.84% branches). The full run took about 25 min including npm test; the vitest run itself was under the 1500 s kill bound.

Not checked: that no real exchange ticker matches WRLA, WRLB, EMUS, EGOV or ECRP (QE's open item; resolution is isin-first, ADR-0014). Prettier is not enforced on markdown, so the README stays unformatted. The branch is not pushed; main is untouched.
