---
id: 20261214T082714Z-qe-e2e-observation-9ba272df
kind: observation
by: qe-e2e
at: 2026-12-14T08:27:14.011Z
verified_by: 
confidence: high
refs:
  - CAP-112
  - cap112-qe
  - branch:grugops/qe-CAP-112@ba614b1c
  - test/scripts/survey-timeouts-qe.test.ts
  - 20261214T082703Z-qe-e2e-observation-2309f1d0
supersedes: 
seal: sha256:defc572e465bd609f974a2dab7be554c9c84383e58b59a20774e40a41a21c0b8
---

CAP-112 QE test (task cap112-qe), recorded as an observation because an artifact-ref needs a gate run and no gate has run with this file yet. Branch `grugops/qe-CAP-112` at ba614b1c (one commit on candidate 11c566aa). Added: `test/scripts/survey-timeouts-qe.test.ts`, 15 cases, light project, sha256 d23701dabdf233824c3d309a0a73a27127a6b180382623d29ac2982de0d08c33. Synthetic logs and sources go into a mkdtemp directory, so no `.ts` source is planted under test/. It starts no child process and makes no network call. The no-skip and empty-registration guards pass with it (the `concurrent` chain name is built at run time).

Cases, by criterion:
- Criterion 10, fail closed (R-112-1): a case line deeper than the describe stack (its suite line missing) is unplaced, and `parse` exits 1 naming line 3; a case line before any file line is unplaced; a `(node:N) Warning:` line that ends in `<n>ms` fails the check, named.
- Criterion 10, describe paths: sibling suites at depth 1, a return to depth 0 and a second file starting clean; a title holding `300ms` and `(2)` is a case, and a suite named `budget 5000ms (1)` is a suite; a BOM before the first timestamp, a heavy label and a failed glyph.
- Criteria 11 and 12, R-140-2 inside one describe: a literal call with a timeout and an undeclared `.each` that expands to its title are AMBIGUOUS, not `ok`; a bare "%s" `.each` beside a declared literal call (the manifest.test.ts:134,179 shape) is AMBIGUOUS with both lines; the hidden row in template-literal form is UNDECLARED; "%s" in a plain `it` title is literal text; a call registered from a helper outside the describe is UNJOINED.
- Criterion 11, threshold and totals: a light row at exactly 2500 is joined and 2499 is not, a heavy row at 2500 is counted (exact stdout); a leg with no row at the threshold still prints an all-zero totals line; rows that are JSON but not row objects give exit 2.
- Criterion 11, call and timeout forms: `suite`, `test.concurrent`, `test.concurrent.each`, `it.for`, `describe.each` with `$name`, a shorthand `{ timeout }`, a keyed `{ "timeout": N }`, a parenthesised title and a describe's trailing number.

The mutations M5 (placeholders as patterns in plain titles) and M6 (a deep case placed anyway) turn only this file red (runs note 2309f1d0).
