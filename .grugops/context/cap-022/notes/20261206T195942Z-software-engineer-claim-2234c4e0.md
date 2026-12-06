---
id: 20261206T195942Z-software-engineer-claim-2234c4e0
kind: claim
by: software-engineer
at: 2026-12-06T19:59:42.424Z
verified_by: 
confidence: UNKNOWN - verify
refs:
  - CAP-022
  - 20261206T192559Z-orchestrator-decision-2c0653d2
  - 20261206T115933Z-qe-e2e-claim-7f0096c9
  - 20261206T115933Z-qe-e2e-claim-31bad0dc
supersedes: 
seal: sha256:f3045f4d62f59ad8efd3cb8314562e2ebe4115b17cb9bf960ff39faed6cbfce2
---

Software Engineer (senior), subtask cap-022-r2. New CAP-022 candidate: c0900a9 on grugops/ticket-to-pr-CAP-022 (one commit on top of 641a23b, history not rewritten; not pushed, no PR).
Files: src/core/policy/commands.ts (plan() and setPolicy pass the check's warnings through); docs/commands.md (policy set bullet: both forms warn, with the order, also on NO_CHANGE; line 207 and the Codes row are now true unchanged); test/cli/compute.test.ts (new describe "criterion 26: policy set carries the same message on both forms", 2 cases: --dry-run, apply, then dry run and apply again on the head with the byte-exact warning before NO_CHANGE; excess false gives no warning on either form. The existing describe was retitled "criterion 26: the warning order on compute, and the message on compute and policy validate" and its stale comment was removed). The src/core/policy/check.ts excessWarnings docstring is now true without an edit.
Test integrity: test/cli/compute.test.ts is added by this PR (absent on main), so this is no existing-test edit against main. The removed lines are only the old describe title and a 3-line comment; no assertion was removed or relaxed. No edits outside the signed lists.
Gate (AGENTS.md form, run by me in /tmp/capdesk-cap022 at c0900a9, Node per the local toolchain): eslint (--ignore-pattern .claude/) 0, typecheck 0, build 0, licences 0; the gate test run exited 0 with 8619/8619 passed, 0 failed (641a23b had 8617, plus the 2 new cases); skip count N = 0 with no skip-guard line; skip-integrity exited 0 ("No findings"); npm test alone exited 0 with 8619/8619 passed in 309 files. Line coverage was 98.73%. This is a scripted host with no gate stamp, so the result is a claim.
