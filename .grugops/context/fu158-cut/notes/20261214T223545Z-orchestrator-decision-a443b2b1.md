---
id: 20261214T223545Z-orchestrator-decision-a443b2b1
kind: decision
by: orchestrator
at: 2026-12-14T22:35:45Z
verified_by: 
confidence: high
refs:
  - FU-158-1
  - CAP-158
  - CAP-112
  - c763e2c3
  - 337497c3
supersedes: 
seal: sha256:93ecbb908bc71b38feeb624b9b237250d3d572c46ff7b81e65f3582cec0fb460
---

Route BA/PM to cut FU-158-1 as its own ticket (next id, CAP-159): scripts/survey-timeouts.mjs fails its parse-count check (exit 1) because the it.each title at test/cli/cap086-qe.test.ts:223 spans several log lines; fix the parse so a multi-line title is counted, plus a fixture under test/fixtures/survey/ and a case in test/scripts/survey-parse.test.ts. Tech Lead sizing (note 337497c3): S, P2, no src change, likely mid; any change to an existing survey test assertion is an E-line.
