---
id: 20261129T170733Z-orchestrator-observation-4052152b
kind: observation
by: orchestrator
at: 2026-11-29T17:07:33.241Z
verified_by: 
confidence: high
refs:
  - CAP-063
  - ea866ed
supersedes: 
seal: sha256:ecbbad7a304727c13c1039bf254c970b4d398f9743605ada5849cef70016e085
---

CAP-063 Orchestrator clean-room re-check, 2026-11-29. Head ea866ed on grugops/ticket-to-pr-CAP-063: 4 commits on local main 28face5. The engineer note is 20261129T170631Z-software-engineer-decision-efb49171.
Files changed: M eslint.config.js (3 coreGlobals entries, no lines removed); M test/build/src-layout.test.ts (the checker, the declared criterion 18 change, 33 appended cases); A test/lint/core-globals.test.ts.
Results in a fresh detached scratchpad worktree: npm ci ok; lint ok; typecheck ok; build ok. vitest with coverage: 1929/1929 passed (base 1878 + 18 + 33), 0 failed, 0 skipped. Coverage: statements 97.74%, branches 94%, functions 100%, lines 98.3%. check-licences ok. skip-integrity: no findings. prettier clean on the three files.
Code read: the checker's first branch is the gf-arch30 character rule (`^(?:node:)?[A-Za-z0-9._/-]+$`). The node: specifiers then go through the per-tier lists: tier (a) has 7 entries, including node:fs/promises (gf-arch27); the data-only tier (model, context, artifacts) has node:crypto and node:util/types. The yaml/zod rule is unchanged. The T4 change moves only the node:fs/promises line to src/core/book/x.ts, as declared.
Moved In Development -> In Review. QE subtask cap-063-qe. Security/NFR review follows QE (MEDIUM, N1).
