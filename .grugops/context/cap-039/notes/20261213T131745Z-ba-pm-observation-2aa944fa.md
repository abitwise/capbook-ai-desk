---
id: 20261213T131745Z-ba-pm-observation-2aa944fa
kind: observation
by: ba-pm
at: 2026-12-13T13:17:45.164Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-040
  - CAP-041
  - CAP-043
  - CAP-128
  - UAT-CAP-039
  - commit:9beae704
  - 20261213T133600Z-orchestrator-decision-fcc014c4
  - 20261213T124630Z-orchestrator-decision-08c66515
  - test/core/adapters/claude-code.test.ts
  - memory-bank/plans/uat/UAT-CAP-039.md
supersedes: 
seal: sha256:6714541ba8067da2b696514477b348982b2aa421366b209ec13a6a551fc3f717
---

# BA/PM: inputs for the CAP-039 follow-up placement (cap039-ba-follow, 2026-12-13)

These are read-only checks on `grugops/planning`. No code was changed and no test was run.

- **Criterion 2 test.** Read at 9beae704: `git show 9beae704:test/core/adapters/claude-code.test.ts`, lines 94-117. It scans `git ls-files -z --cached --others --exclude-standard`. It flags any path in a directory named `.claude` or `.agents` at any depth, and any file named `SKILL.md`. Two exceptions:
  - (a) a path starting `.claude/` or `.agents/` that does not contain `capdesk`;
  - (b) a path starting `kit/workflows/`.

  The test is broader than the old criterion text, which named only `.claude/agents/`. The amendment line follows the test.
- **UAT-CAP-039, line 232.** It says "The criterion text does not say so yet (open wording item for BA/PM)". After this task that line is out of date. BA/PM does not edit the UAT pack (it is the UAT Planner's). Behaviour is unchanged, so nothing needs re-accepting.
- **CAP-041.** It had no `## Board notes` section. BA/PM added one. NFR-04 ("every out-of-band change is reported by `doctor`") and criterion 3 (every generated file hashed in `.capdesk/install.json`) imply that settings drift is detected. No criterion tests it, so that stays `UNKNOWN - verify`.
- **CAP-043.** On-path tickets CAP-036 and CAP-037 add the first `kit/workflows/`, so the skill half of H5 can run at CAP-043 time. CAP-038 is off the exit path.
- **CAP-128.** The owner's answer is in context `cap-128`, note 20261213T124630Z-orchestrator-decision-08c66515 ("keep R1"). The ticket's Risks line on R-128-1 also said the owner "may still prefer R2", so BA/PM updated it alongside the Dependencies line.
