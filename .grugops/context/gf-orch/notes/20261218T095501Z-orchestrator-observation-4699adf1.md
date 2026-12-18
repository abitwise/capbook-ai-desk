---
id: 20261218T095501Z-orchestrator-observation-4699adf1
kind: observation
by: orchestrator
at: 2026-12-18T09:55:01.414Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - CAP-026
  - batch-52
supersedes: 
seal: sha256:bb8f425892482168abfa01b2797b1d062c7ab54426a0b0378da3273985f411ac
---

Hosted run 50262995325 on `main` at cdd9b57e (holds batch 52, 3b73ece3) is green on both legs.

- ubuntu-latest: 413/413 files, 10303/10303 tests. Survey parse exit 0 (1397 case rows); join: 35 light rows at 7500 ms or more, all declared, UNDECLARED 0, UNJOINED 0, AMBIGUOUS 0. No timeout line.
- macos-latest: 413/413 files, 10303/10303 tests. Parse exit 0 (2492 case rows); join: 22 light rows at 7500 ms or more, UNDECLARED 0, UNJOINED 0, AMBIGUOUS 0. No timeout line.
- `run-heap.test.ts` passed on both legs (92 s and 79 s for its 3 heavy tests); the criterion 20 hook (10 s against 15 s by the CAP-112 rule) did not time out. It stays on the follow-up list, not urgent.

The run for 9c066022 (same code plus the editor lock file, removed in cdd9b57e) is superseded by this one.

With the owner's acceptance (note fdf0002a), CAP-025 and CAP-026 go to Done.
