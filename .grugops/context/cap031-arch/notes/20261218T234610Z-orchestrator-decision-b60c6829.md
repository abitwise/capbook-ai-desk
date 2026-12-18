---
id: 20261218T234610Z-orchestrator-decision-b60c6829
kind: decision
by: orchestrator
at: 2026-12-18T23:46:10.918Z
verified_by: 
confidence: high
refs:
  - CAP-031
  - CAP-033
  - 33e40f32
supersedes: 
seal: sha256:78474ee6b52cdd391654a81f08162d074f3ecdd6a029f8eda6800341fa6a8492
---

Routing: design answer on the cost of `verify` for a draft with many render keys (CAP-031, CAP-033).

**Inputs.** Tech Lead plan 33e40f32 (context `cap031-tl`), the part on (f3) and the key cap; ADR-0033 decision 6, which leaves a cap on distinct keys to a later amendment; CAP-030 figures in note 0e5f7c10 (context `cap030-fix2`); tickets CAP-031 and CAP-033. CAP-046 code at 6b2f7e4c.

**Task.** Each distinct as-of and version combination costs one render, so a 1 MiB draft can hold about 2100 of them; the plan extrapolates 12 to 15 hours on the largest book. Check that estimate from the code, with a small bounded measurement if it helps. Then recommend: a cap (with its number, the error it gives, and where it is checked), a cheaper way to verify, or leaving it as it is. Say whether it belongs in CAP-031, in CAP-033 or in its own ticket, and whether it changes the plan's tasks T1 to T6. Also review the plan's replacement wording for criteria 10 and 17: does it still prove what ADR-0033 decision 6 and NFR-15 need?

**Stop line.** A cap amends an accepted ADR, so the owner decides. Draft the text in your note only.

**Limits.** Read-only on the code and the worktrees; probes in the scratchpad, bounded with `timeout 300` and `--max-old-space-size=4096`. No full suite and no heavy file: the batch 54 gate holds the suite lock. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`cap031-arch`) that ends with the question for the owner in plain words, then run `claim.js done cap031-arch`.
