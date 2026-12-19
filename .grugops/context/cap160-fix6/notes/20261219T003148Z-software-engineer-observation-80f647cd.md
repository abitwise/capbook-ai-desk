---
id: 20261219T003148Z-software-engineer-observation-80f647cd
kind: observation
by: software-engineer
at: 2026-12-19T00:31:48.310Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - 421bb933
  - bacb7dda
  - test/build/gate-tier-160.test.ts
supersedes: 
seal: sha256:8a7cad2530a1df03956257e019fe3d57f02bd4a022b149e655723ef7be6284fe
---

CAP-160 test fix done. New head of `grugops/qe-CAP-160` in /tmp/capdesk-cap160-qe: `bacb7dda485d4f7413f5e41a2465fbc735cd112f` (parent 7ba7f2e7). Not pushed, not merged.

**Change.** `test/build/gate-tier-160.test.ts` line 510 only: raw U+2028 and U+2029 are now the escapes `\u2028` and `\u2029`. The guard and its list are untouched.

**Same values.** Line 510's array evaluated from 7ba7f2e7 and from the new file: both give 3 strings, code points `d 2028 2029`.

**Runs, on core 0.**
- `test/build/invisible-chars.test.ts`: 8 passed, 0 skipped. With the 7ba7f2e7 version of the file put back it fails (1 failed, 7 passed), naming line 510 for both characters and nothing else.
- `test/build/gate-tier-160.test.ts`: 54 passed, 0 skipped.
- eslint and prettier --check on the file: exit 0.

Not checked: the full light and heavy suites, typecheck, and the T2 gate on the new head.
