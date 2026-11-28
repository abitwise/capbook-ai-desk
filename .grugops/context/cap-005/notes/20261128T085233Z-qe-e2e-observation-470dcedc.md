---
id: 20261128T085233Z-qe-e2e-observation-470dcedc
kind: observation
by: qe-e2e
at: 2026-11-28T08:52:33.804Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - test/core/model/escalation-qe.test.ts
  - src/core/model/canonical.ts
  - src/core/model/num.ts
supersedes: 
seal: sha256:22f9bfd8ccc0d4dd6e463cd1adb87228fc8a284bb976ab19e89ea98d21488f3f
---

CAP-005 QE re-review: tests added (subtask cap-005-qe3). Recorded as an observation, because this host refuses an artifact-ref without a gate stamp.

Commit 16a2b42 on branch grugops/ticket-to-pr-CAP-005, on top of 9bef2b1: "test(model): CAP-005 QE re-review cases for R5 and R6". Not pushed, no PR. The commit is test code only. No product code, config or engineer test was changed.

New file test/core/model/escalation-qe.test.ts, 26 tests:
- R5, array keys at and around 2^32-1:
  - Sparse array of length 2^32-1 plus the key "4294967295": refused at $["4294967295"], not reported as the hole at $[0]. It runs in under 1000 ms. This kills the `<=` mutant that the engineer's tests let through.
  - Keys "4294967293" and "4294967294" are real indices: they grow length and show up as a hole at $[1], not as a drop.
  - A non-enumerable "4294967295" is refused at its own path.
  - Integer-like keys that are not in canonical index form are refused at their own path: "4294967295.0", "1e3", "+1", "00", " 1", "1 ", "-1", "0x1" and 2^64.
  - The deep path $.x[0].y["4294967295"].
  - sha256Canonical refuses the collision case.
  - Arrays with a non-writable length, frozen arrays and nested empty arrays still serialise.
- The object branch is unchanged by R5:
  - Numeric-looking keys are sorted by code unit, giving "01","1","10","2","4294967295". This also holds for Object.create(null).
  - A refused value under a numeric key gets a bracket path, $["4294967295"] or $["0"].
  - Typed arrays, ArrayBuffer, Map, Set and Date with their normal prototype are refused at $.
- R6:
  - Object.create(null), new Number(0.5), Proxy([]), NaN and +/-Infinity keep a RangeError, with the names "an object", "an array", "NaN", "Infinity" and "-Infinity".
  - A refused object's valueOf and toString are never called on any of the three formatters.

QE did not add tests that pin the behaviour behind the non-blocking gaps in the verdict note. Pinning those behaviours would fix defects in place, and failing tests are not committed.
