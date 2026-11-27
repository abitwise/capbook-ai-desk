---
id: 20261127T233114Z-qe-e2e-observation-52c5caf3
kind: observation
by: qe-e2e
at: 2026-11-27T23:31:14.274Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - test/core/model/replan-qe.test.ts
  - test/lint/model-syntax-qe.test.ts
supersedes: 
seal: sha256:400aa97c8cab93b5601a025c792973f9f209907a5bb5efff19c8ff7151d42ec0
---

CAP-005 QE re-review: tests added. Recorded as an observation, because this host refuses artifact-ref without a gate stamp.

Commit 0224a22 on branch grugops/ticket-to-pr-CAP-005, on top of 685848f: "test(model): CAP-005 QE re-review cases for R1-R4 and the rebase lint must-keeps". Not pushed, no PR. Test code only; no product code changed.

Files:

test/core/model/replan-qe.test.ts (new, 20 tests):
- R1 path notation:
  - object key "0" -> $["0"] vs array index $[0];
  - a quote, a newline, é and a lone surrogate in a key are JSON-quoted;
  - `$.$._` stays in dot form;
  - "1a" is bracketed;
  - array keys "01" and "-0" are refused at their own path.
- R1 kept values:
  - a non-enumerable array index is serialised;
  - a length-only array is refused as a hole at $[0];
  - a non-enumerable getter is refused at $.g.
- R2: a boxed Number, a symbol, NaN and -Infinity are refused by all three formatters.
- R3: a lone surrogate is refused at the start, middle and end of a string; sha256Canonical stays total and distinct over lone surrogates.
- R4: a top-level symbol and undefined throw; null and scalars return a string ending in exactly one newline.

test/lint/model-syntax-qe.test.ts (new, 15 tests):
- `**` and `**=` are flagged in src/core/model .ts, .mts, .cts and a nested subdirectory, BigInt included;
- they are not flagged in src/core, book, context, artifacts or src/cli;
- bare Date(), new Date(), Intl and globalThis are still flagged in src/core/model .mts and .cts.
- Mutation check: deleting `syntax: modelSyntax` from the model tier in eslint.config.js fails 5 cases. The file was restored afterwards.

No test was added for the blocking gap 1 (an array key >= 2^32-1 is dropped silently): it would fail until the fix lands. The repro is in the verdict note. The engineer adds the test with the fix.
