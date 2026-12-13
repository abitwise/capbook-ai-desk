---
id: 20261213T130256Z-qe-e2e-observation-c257ac3f
kind: observation
by: qe-e2e
at: 2026-12-13T13:02:56.081Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - ADR-0031
  - ADR-0005
  - ADR-0028
  - branch:grugops/qe-CAP-039
  - commit:1e36a425
  - branch:grugops/ticket-to-pr-CAP-039
  - commit:9beae704
  - 20261213T130300Z-orchestrator-decision-d1745330
  - test/core/adapters/claude-code-qe.test.ts
  - NFR-01
supersedes: 
seal: sha256:4b0fd0d06df77143860de34a8efc19b3b9128e82c3807a925cb9719a619a2cc1
---

# QE/E2E: CAP-039 QE tests added on grugops/qe-CAP-039 (commit 1e36a425)

(Published as an observation: on this host the note writer refuses an artifact-ref without a gate run. The gate step publishes the artifact-ref.)

Branch `grugops/qe-CAP-039`, cut from the ticket branch head 9beae704, worktree `/tmp/capdesk-cap039-qe` (node_modules is a symlink to the dev worktree's, untracked, not committed). One commit, 1e36a425, one new file. No merged test edited, no production code touched. Not merged, not pushed.

## test/core/adapters/claude-code-qe.test.ts (38 tests)
It loads both merged checkers as text and runs them as they are: `roleFileProblems`/`unusedCommands` from test/kit/role-files.test.ts, and `strictFormProblems` with its VALID and cases from test/kit/role-files-qe.test.ts. Same transpile method as CAP-063 QE.
- **Criteria 6, 8 (ADR-0028 d2).** All 9 strict-form cases from role-files-qe (web False/FALSE/TRUE, float, exponent, hex, signed budget, flow workflows, flow core_commands) refuse the whole kit with no file set. Each refusal names `roles/desk-lead.md` and the right key. The strict VALID and `web: true` are accepted.
- **Criterion 8, the direction that matters.** On 15 forms outside both fixture tables, a file the reader accepts must pass both merged checkers: quoted, single-quoted and `?` keys, duplicate key, `%YAML` directive, `...` marker, leading-zero and octal budgets, null entry, tab indent, all lines indented, and `A`, `é`, `\t` and quote/backslash escapes in `job`. The reader refuses leading-zero and octal budgets by form, which the CAP-034 checker reads as valid.
- **Criterion 7.** `description` parses back to `job` byte for byte for 3 jobs full of YAML-significant characters (`"`, `\`, `: `, `#`, `'`, `{}`, `[]`, `&`, `*`, `|`, `!`, `?`, `>`, `@`, backtick).
- **Criterion 1 / NFR-01.** With the real kit Map reversed and rotated, the output equals the golden byte for byte, and the input Map is not mutated.
- **Criterion 9 / ADR-0031 d4 on skills.** A skill closing `---` with no LF is refused "front matter not closed". So are a skill with no front matter and a non-string description. Each refusal names the skill file. The skill body is kept byte for byte, HTML comment included, and an escaped description round-trips.
- **ADR-0005 rule 1 import rule** (review-enforced; tier (a) does not check it). kit.ts and claude-code.ts import only `yaml`, `../model/*.js`, `../codes.js`, `../result.js` and the sibling adapter files. No dynamic import, no require.
