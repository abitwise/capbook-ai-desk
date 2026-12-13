---
id: 20261213T102759Z-architect-design-observation-c2a2e5e4
kind: observation
by: architect-design
at: 2026-12-13T10:27:59.804Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-002
  - CAP-034
  - ADR-0005
  - ADR-0007
  - ADR-0012
  - ADR-0028
  - ADR-0031
supersedes: 
seal: sha256:413e23d0d3f18ee42d62dbd0eb6a108602a60ced12ca9980878ce5c2f93d5e67
---

# Architect: facts behind ADR-0031 (CAP-039 A-039-1..4, V-039-1), read 2026-12-13

## Vendor docs reading (V-039-1 input)
Claude Code "Configure permissions" and "Subagents" pages at code.claude.com/docs, fetched 2026-12-13. The pages carry no version stamp; they cite changes up to v2.1.345. Installed locally: `claude --version` = 2.1.346. CAP-002 tested 2.1.332. Nothing below was run on a harness; every effect is `UNKNOWN - verify` until the ADR-0031 decision 5 H-checks.
- `.claude/settings.json` `permissions` holds `allow`, `ask`, `deny`. Order: deny, then ask, then allow; a matching ask prompts even when an allow also matches. Ask and deny rules apply without workspace trust (only `allow` waits for trust).
- Bash rule `*` matches any text, spaces included, anywhere in the pattern; the rest is literal. `:*` is only a trailing form. Ask/deny rules match each subcommand of a compound line (also inside subshells and command substitution), and match past any leading env assignment and wrappers (`timeout`, `time`, `nice`, `nohup`, `stdbuf`, `command`, `builtin`). Not matched: path-qualified program, `sh -c '...'`, runners such as `npx`. Docs: "isn't a security boundary".
- Not stated in the docs read: what `claude -p` does with an ask it cannot show. CAP-002 ran `-p` with `--allowedTools` and no ask-rules.
- Subagents: only `name` and `description` required; body "becomes the system prompt"; `description` is used "to decide when to delegate" ("use proactively" invites it). A subagent loads the same CLAUDE.md hierarchy as the main conversation unless `omitClaudeMd: true`. `tools` omitted = inherit; background subagents (the default) keep `Read` and `Bash`. `model` omitted = the conversation's model. Unknown front-matter keys are ignored silently.

## Repository facts (local, branch grugops/planning, 2026-12-13)
- ADR-0012: every M0 gated write needs `--approval` or `--approval-file`; without it `APPROVAL_REQUIRED`; with it on an ungated command or a `--dry-run`, `APPROVAL_NOT_APPLICABLE`.
- ADR-0007 (cap-017-arch2): valued options in exact commands are one quoted argument, e.g. `'--approval-file=<path>'`. kit/roles/desk-lead.md section 5 writes `--approval-file '<approval>'`.
- kit/roles/portfolio-analyst.md lines 53, 56, 59 hold HTML-comment placeholders in its output template. ADR-0005 (gf-arch74) leaves comment handling in subagent bodies and the read tool `UNKNOWN - verify`.
- test/kit/role-files.test.ts `frontMatter`: start `---\n`, end at first `\n---\n` from offset 3, else "front matter not closed". All five role files end with LF.
- All five role files carry `web: false`; desk-lead `effort: "high"`.
