---
id: 20261129T172109Z-orchestrator-observation-b1fcd12d
kind: observation
by: orchestrator
at: 2026-11-29T17:21:09.175Z
verified_by: 
confidence: high
refs:
  - CAP-072
  - 98d30fd
supersedes: 
seal: sha256:e50420d143662dab22e563df570900973fd4518b5e42b5ba043917ca47b760e0
---

CAP-072 Orchestrator clean-room re-check, 2026-11-29. Head 98d30fd on grugops/ticket-to-pr-CAP-072: 9f4e760 is the fix with its new tests, and 98d30fd is T6 alone, on local main 58227f0. Engineer note: 20261129T171939Z-software-engineer-decision-1ccdf9e2.
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2084/2084 passed, 0 failed, 0 skipped. Coverage: statements 97.63%, branches 93.78%, functions 100%, lines 98.35%. check-licences ok. skip-integrity: no findings. The only existing test file changed against 58227f0 is test/core/positions/version.test.ts, the declared T6 change (acknowledged in note 1f6ed03f).
Code read:
- yaml.ts: a second visit() pass over Scalar nodes, keys included, runs after the tag and merge-key checks. It gives the fixed reason and the line from the scalar's range. A scalar with no range drops the line, the same defensive shape as the existing branches.
- ledger.ts: a JSON.parse reviver checks every key and every string value with isWellFormed. A bad one sets the existing "not an entry" throw. The edit is inside parseLedger only, with no new import.
Moved In Development -> In Review. QE subtask cap-072-qe.
