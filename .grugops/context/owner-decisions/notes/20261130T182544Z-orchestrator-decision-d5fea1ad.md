---
id: 20261130T182544Z-orchestrator-decision-d5fea1ad
kind: decision
by: orchestrator
at: 2026-11-30T18:25:44.508Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - CAP-002
  - CAP-003
  - CAP-096
  - CAP-093
  - CAP-098
  - CAP-100
  - CAP-094
  - CAP-099
  - CAP-097
  - CAP-101
supersedes: 
seal: sha256:7c68f6613bf6bb42003c1207880a76a8756569d5939f6c215ab26d2baa9f8d0f
---

Owner decisions, 2026-11-30, recorded verbatim: "pushed; B-3 yes; lift hold, I'll run spikes".

1. **Push.** origin/main is 3b1fe93 (batches 24-26). CAP-096, CAP-093, CAP-098 and CAP-100 are on origin and move from In UAT to Done. Batch 27 may now merge to local main: CAP-094, CAP-099, CAP-097 and CAP-101.
2. **B-3: yes.** This is the owner's sign-off by name for CAP-103 `test/core/model/parse-work.test.ts:378-393`, the property "every byte adds at most 110 weight points". It becomes `110 * byteLength + FIXED`, with FIXED = 15 + (55 + 65 - 110) = 25 written out; the seed, run count and alphabet are unchanged. The change sits alone in commit ce32f65 and stays.
3. **Hold 6C is lifted** for CAP-002 (harness spike) and CAP-003 (block-copy spike). It was set in note 20261127T224416Z-orchestrator-decision-1ca3a5ae ("hold for now; do not pull them into development"). The owner runs both spikes himself, with Claude Code and Antigravity CLI installed and logged in. Both may move to Ready. CAP-003 still follows CAP-002, which supplies the scratch setup.
