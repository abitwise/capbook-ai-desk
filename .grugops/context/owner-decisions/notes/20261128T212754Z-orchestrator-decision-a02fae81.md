---
id: 20261128T212754Z-orchestrator-decision-a02fae81
kind: decision
by: orchestrator
at: 2026-11-28T21:27:54.478Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - .grugops/factory.config.json
supersedes: 
seal: sha256:744cdc9a812ed49f8be61b719bb42875e4329b88967e2b71e14709a53097ba80
---

Owner decisions (eighth set), 2026-11-28. Human: Olger Oeselg (owner), 2026-11-28. Owner's words, verbatim: "change current rules so you can merge directly to main in local". Earlier in the same exchange he asked "how can i allow you to merge to main?", then merged and pushed integration batch 1 himself (origin/main 7b2a5d2).

1. `.grugops/factory.config.json` `checkpoints.protected_branch_merge`: block -> **notify** (a floor-tier cell; the kit documents that floors are set in this file and that lowering one takes the configuration edit, recorded in git). At notify the action proceeds and is recorded in a note per Workflow 16.
2. Scope of the exception, as written into AGENTS.md § Safety rules: the Orchestrator may merge a branch into the LOCAL `main` only when the ticket passed its gates (engineer gate, QE, Security/NFR where triggered) and the owner accepted it, after a trial merge with the full gate green; each merge is recorded in an observation note. Agents never push, never force-push and never rewrite `main` history; the owner pushes (the Claude Code `git push` ask rule stays). Deploy stays human (production_requires_human_confirmation unchanged, block). open_pr stays block; integration mode stays local merge plus owner push (seventh set).
3. Known limits, stated plainly: the grugops kit role text and the installer-generated adapter text still read "never merge to a protected branch"; this repo's config and AGENTS.md now carry the owner's exception, and this note is the record. The git host is the hard floor: if branch protection is turned on later, pushes to main follow its rules. Re-running the installer may rewrite generated files; it does not touch .grugops/factory.config.json.
