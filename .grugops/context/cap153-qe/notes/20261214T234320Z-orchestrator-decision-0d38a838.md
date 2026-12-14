---
id: 20261214T234320Z-orchestrator-decision-0d38a838
kind: decision
by: orchestrator
at: 2026-12-14T23:43:20Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - ADR-0035
  - 655180f1
supersedes: 
seal: sha256:977491801b4377b98a9da3e6ba0ef6533d5414b9dc64ce06f08fb1e63f7bc611
---

gate-cap153 PASS at 655180f1 (9612/9612, 379 files, N=0). CAP-153 to In Review. Route QE to break the fixture-cache helper (test/helpers/fixture-cache.ts, test/build/fixture-cache.test.ts): key coverage (every ADR-0035 input changes the key), stale/corrupt/partial entries, concurrent writers, location precedence, fallback when the cache dir is unwritable, the leak guard, calibration files never using the cache, and behaviour with GITHUB_ACTIONS=true (lesson from CAP-154 F1). Single-file runs on core 0 only (owner keep-1-core ruling).
