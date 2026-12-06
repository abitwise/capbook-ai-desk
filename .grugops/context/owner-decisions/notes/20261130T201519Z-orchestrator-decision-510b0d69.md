---
id: 20261130T201519Z-orchestrator-decision-510b0d69
kind: decision
by: orchestrator
at: 2026-11-30T20:15:19.172Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - CAP-102
  - CAP-002
  - NFR-15
supersedes: 
seal: sha256:35f4bafcbacf2ebca1983261dd1c11e9248f7102f37e56becc3c896732840b0c
---

Owner decisions, 2026-11-30 (verbatim reply: "1. pushed ; 2. yes ; 3. yes ; 4. not yet ; 5. run it"):

1. Pushed: origin/main = 898d3c3 (batch 27: CAP-094, CAP-099, CAP-097, CAP-101) - verified with git ls-remote.
2. CAP-103 P4b part g APPROVED (gf-arch73, note 1a570400): a flow-mode close weighs 60, not 10. Signed by the owner by name: the three merged lines test/core/model/parse-work.test.ts:16 `CLOSE = [6, 10]` -> `[6, 60]`, :121 row title "(flow 10)" -> "(flow 60)", :323 literal 366 -> 416 (line numbers at 20b7fc6). NFR-15 takes the Architect's path-A text. The C4 MEDIUM fallback re-confirmation is not needed.
3. CAP-102 E-1..E-4 SIGNED (ci.yml test lines at 2657e1d).
4. Branch protection ruleset on main (Security note 21c07b81, S1): NOT YET. S1 stays open with the owner.
5. CAP-002 spike: the owner asks the Orchestrator to run it (reverses "I'll run spikes" in d5fea1ad for CAP-002).
