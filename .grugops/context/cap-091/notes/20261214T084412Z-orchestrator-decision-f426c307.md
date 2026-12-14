---
id: 20261214T084412Z-orchestrator-decision-f426c307
kind: decision
by: orchestrator
at: 2026-12-14T08:44:12Z
verified_by: 
confidence: high
refs:
  - CAP-091
  - cap091-dev
  - 51525715
supersedes: 
seal: sha256:0183275c867349643af2182d781546180c35e4211bf70bd21b2f39af919c8c7d
---

Tech Lead plan 51525715 accepted (mid, sum 4; 3 files: src/core/book/init.ts, docs/commands.md, new test/cli/cap091-init-target.test.ts). The plan's test-note correction stands: the "CAP-008 skipIf(root)" preamble is outdated (CAP-095 no-root guard, CAP-099 skip guard); tests use no skip. The BA rewording of the preamble is not a blocker and is left as a planning tidy-up. Ready -> Ready for Dev -> In Development (Ready for Dev has room). Overlap check: CAP-060 (In Review) does not touch init.ts. Routing cap091-dev -> grugops-software-engineer-mid: implement on `grugops/ticket-to-pr-CAP-091` cut from local main in /tmp/capdesk-cap091. Single-file vitest under `taskset -c 0` for the new and directly affected non-heavy test files is allowed (not a heavy file, no lock). The suite lock is held until about 14:30Z (chain, batch 47, CAP-023 probe, CAP-144 runs): do NOT take it; leave both full runs to the Orchestrator and report lock-blocked with the run list. Record `git merge-tree` against CAP-060 d6952244 and grugops/integration-batch-47. Never `git stash`, push, or touch main. Board lines; stage only your own files; leave queue files to the Orchestrator.
