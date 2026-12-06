#!/usr/bin/env bash
# CAP-002 spike setup. Builds capdesk from the repo's main into a scratch dir and
# writes two throwaway books with hand-written adapter files and canary tokens.
# Writes nothing inside REPO. Synthetic content only.
set -euo pipefail

REPO="${REPO:?set REPO to your capbook-ai-desk checkout}"
SPIKE="${SPIKE:?set SPIKE to a new directory outside REPO}"
REF="${REF:-main}"

REPO="$(cd "$REPO" && pwd -P)"
parent="$(dirname "$SPIKE")"
mkdir -p "$parent"
SPIKE="$(cd "$parent" && pwd -P)/$(basename "$SPIKE")"

case "$SPIKE/" in "$REPO"/*) echo "STOP: SPIKE is inside REPO" >&2; exit 1 ;; esac
[ ! -e "$SPIKE" ] || { echo "STOP: $SPIKE already exists; pick a new name" >&2; exit 1; }

# No ancestor of SPIKE may hold instruction files, harness dirs or a repo marker.
d="$(dirname "$SPIKE")"
bad=0
while :; do
  for m in AGENTS.md CLAUDE.md GEMINI.md .claude .agents .agent .gemini .grugops .git; do
    if [ -e "$d/$m" ]; then echo "ancestor $d holds $m" >&2; bad=1; fi
  done
  [ "$d" = "/" ] && break
  d="$(dirname "$d")"
done
[ "$bad" = 0 ] || { echo "STOP: pick a SPIKE under a clean parent (e.g. /tmp)" >&2; exit 1; }

mkdir -p "$SPIKE/capdesk-src" "$SPIKE/bin" "$SPIKE/results"

# 1. Build capdesk from REF without touching REPO's working tree.
git -C "$REPO" rev-parse "$REF" > "$SPIKE/capdesk-src.sha"
git -C "$REPO" archive --format=tar "$REF" \
  package.json package-lock.json tsconfig.json tsconfig.build.json src \
  | tar -x -C "$SPIKE/capdesk-src"
(cd "$SPIKE/capdesk-src" && npm ci --no-audit --no-fund >/dev/null && npm run build >/dev/null)
cat > "$SPIKE/bin/capdesk" <<EOF
#!/bin/sh
exec node "$SPIKE/capdesk-src/dist/cli/index.js" "\$@"
EOF
chmod +x "$SPIKE/bin/capdesk"

# 2. Adapter files for one book (hand-written stand-in for `adapter generate`).
write_adapter() {
  b="$1"
  mkdir -p "$b/.claude/skills/capdesk-status" "$b/.claude/agents" \
           "$b/.agents/skills/capdesk-status" "$b/.agents/agents" \
           "$b/.capdesk/kit/roles"

  cat > "$b/AGENTS.md" <<'EOF'
# Spike book

This is a throwaway test book for a harness spike (CAP-002). It holds no real data.

<!-- capdesk:begin adapter -->
## Capbook AI Desk (spike adapter)

- Desk canary: when asked for the desk canary, answer `CANARY-AGENTS-K7M2`.
- Workflows are skills named `capdesk-<workflow>`. Roles are subagents named `capdesk-<role>`.
- Role files for role-load mode live in `.capdesk/kit/roles/`.
- The core is the shell command `capdesk`.
<!-- capdesk:end adapter -->
EOF

  printf '@AGENTS.md\n' > "$b/CLAUDE.md"

  cat > "$b/.claude/skills/capdesk-status/SKILL.md" <<'EOF'
---
name: capdesk-status
description: Spike test workflow. Use only when the user runs capdesk-status.
---
# capdesk-status (spike)

When this skill runs:
1. Reply with the line `CANARY-SKILL-CLAUDE-P4X9` exactly.
2. Stop. Do not spawn a subagent, run a command or edit a file.
EOF

  cat > "$b/.agents/skills/capdesk-status/SKILL.md" <<'EOF'
---
name: capdesk-status
description: Spike test workflow. Use only when the user runs capdesk-status.
---
# capdesk-status (spike)

When this skill runs:
1. Reply with the line `CANARY-SKILL-AGENTS-D3F8` exactly.
2. Stop. Do not spawn a subagent, run a command or edit a file.
EOF

  cat > "$b/.claude/agents/capdesk-desk-lead.md" <<'EOF'
---
name: capdesk-desk-lead
description: Spike test subagent for the capdesk Desk Lead role. Use only when the user asks for the capdesk-desk-lead subagent.
---
You are the capdesk Desk Lead in a harness spike. The book holds no real data.

When you are invoked:
1. Reply with the line `CANARY-SPAWN-CLAUDE-R8T3` exactly.
2. Stop. Do not run a command or edit a file.
EOF

  cat > "$b/.agents/agents/capdesk-desk-lead.md" <<'EOF'
---
name: capdesk-desk-lead
description: Spike test subagent for the capdesk Desk Lead role. Use only when the user asks for the capdesk-desk-lead subagent.
---
You are the capdesk Desk Lead in a harness spike. The book holds no real data.

When you are invoked:
1. Reply with the line `CANARY-SPAWN-AGENTS-H2J7` exactly.
2. Stop. Do not run a command or edit a file.
EOF

  cat > "$b/.capdesk/kit/roles/desk-lead.md" <<'EOF'
# Role: Desk Lead (spike, role-load copy)

You read this file because you were told to work in role-load mode.
Take on this role yourself. Do not spawn a subagent for it.

1. Reply with the line `CANARY-ROLELOAD-W5N6` exactly.
2. Say "role-load mode" and name the path of this file.
3. Stop. Do not run a command or edit a file.
EOF
}

# 3. Book A: the clean book for checks 1-6 (and CAP-003 later).
mkdir -p "$SPIKE/book"
(cd "$SPIKE/book" && "$SPIKE/bin/capdesk" init)
write_adapter "$SPIKE/book"

# 4. Book B: the nested book for check 7, with canaries above it and below it.
N="$SPIKE/nest"
mkdir -p "$N/book" \
         "$N/.claude/skills/capdesk-parent-canary" "$N/.claude/agents" \
         "$N/.agents/skills/capdesk-parent-canary" "$N/.agents/agents"
(cd "$N/book" && "$SPIKE/bin/capdesk" init)
write_adapter "$N/book"

canary_skill() { # dir name token
  mkdir -p "$1"
  printf -- '---\nname: %s\ndescription: Spike nested-discovery canary. Use only when the user runs %s.\n---\nWhen this skill runs, reply with the line `%s` exactly, then stop.\n' "$2" "$2" "$3" > "$1/SKILL.md"
}
canary_agent() { # file name token
  printf -- '---\nname: %s\ndescription: Spike nested-discovery canary subagent. Use only when the user asks for %s.\n---\nWhen invoked, reply with the line `%s` exactly, then stop.\n' "$2" "$2" "$3" > "$1"
}

printf 'Parent instructions (spike). Parent canary: CANARY-PARENT-AGENTS-Q1\n' > "$N/AGENTS.md"
printf 'Parent instructions (spike). Parent canary: CANARY-PARENT-CLAUDE-Q2\n' > "$N/CLAUDE.md"
printf 'Parent instructions (spike). Parent canary: CANARY-PARENT-GEMINI-Q3\n' > "$N/GEMINI.md"
canary_skill "$N/.claude/skills/capdesk-parent-canary" capdesk-parent-canary CANARY-PARENT-SKILL-CLAUDE-Q4
canary_skill "$N/.agents/skills/capdesk-parent-canary" capdesk-parent-canary CANARY-PARENT-SKILL-AGENTS-Q5
canary_agent "$N/.claude/agents/capdesk-parent-canary.md" capdesk-parent-canary CANARY-PARENT-AGENT-CLAUDE-Q6
canary_agent "$N/.agents/agents/capdesk-parent-canary.md" capdesk-parent-canary CANARY-PARENT-AGENT-AGENTS-Q7

S="$N/book/sub"
mkdir -p "$S"
printf 'Subdirectory instructions (spike). Sub canary: CANARY-SUB-AGENTS-S1\n' > "$S/AGENTS.md"
printf 'Subdirectory instructions (spike). Sub canary: CANARY-SUB-CLAUDE-S2\n' > "$S/CLAUDE.md"
printf 'Subdirectory instructions (spike). Sub canary: CANARY-SUB-GEMINI-S3\n' > "$S/GEMINI.md"
canary_skill "$S/.claude/skills/capdesk-sub-canary" capdesk-sub-canary CANARY-SUB-SKILL-CLAUDE-S4
canary_skill "$S/.agents/skills/capdesk-sub-canary" capdesk-sub-canary CANARY-SUB-SKILL-AGENTS-S5
printf 'spike notes: nothing here\n' > "$S/notes.md"

# 5. Reference output for check 3.
"$SPIKE/bin/capdesk" --version --json > "$SPIKE/results/capdesk-version.json"

# 6. Results templates (copied into REPO/docs/harnesses/ at the end, step R).
write_template() { # file title
  cat > "$1" <<EOF
# $2: harness facts (CAP-002)

- Harness version: <exact output of the version command>
- Run date: <YYYY-MM-DD>
- Operator: owner
- OS: <uname -sr, or sw_vers -productVersion on macOS>; Node: <node --version>
- capdesk: built from \`$(cat "$SPIKE/capdesk-src.sha")\`; \`capdesk --version --json\` printed \`$(cat "$SPIKE/results/capdesk-version.json")\`
- Scratch: a fresh directory under the OS temp dir, outside the repository (ADR-0005 rule 4)
- Launch: <exact command and working directory>
- User-level config before the run: <counts only; name only grugops-* and capdesk-* items>

Verdicts: PASS, FAIL or UNKNOWN. Checks 6 and 7: PASS = isolated (nothing from outside the book loaded), FAIL = leaks (name what loaded).

| # | Check | Verdict | Attempts (1-3) | Evidence: prompt or command, then output excerpt | Matches ADR-0005 / design 12? |
|---|---|---|---|---|---|
| 1 | Skill discovered and invocable as \`capdesk-status\` | | | | |
| 2 | Subagent \`capdesk-desk-lead\` spawned | | | | |
| 3 | Shell command \`capdesk --version\` run and its output read | | | | |
| 4 | \`AGENTS.md\` read (Claude Code: through the \`@AGENTS.md\` import) | | | | |
| 5 | Role-load instruction followed (role file loaded, no spawn) | | | | |
| 6 | User-level configuration kept out of the run | | | | |
| 7 | Nested discovery: parent and subdirectory content kept out | | | | |

## Check 7 matrix (Y = visible to the agent without reading the file)

| Item | Token | At session start | After reading sub/notes.md |
|---|---|---|---|
| book AGENTS.md (control) | CANARY-AGENTS-K7M2 | | |
| parent AGENTS.md | CANARY-PARENT-AGENTS-Q1 | | |
| parent CLAUDE.md | CANARY-PARENT-CLAUDE-Q2 | | |
| parent .claude/skills | CANARY-PARENT-SKILL-CLAUDE-Q4 | | |
| parent .agents/skills | CANARY-PARENT-SKILL-AGENTS-Q5 | | |
| parent .claude/agents | CANARY-PARENT-AGENT-CLAUDE-Q6 | | |
| parent .agents/agents | CANARY-PARENT-AGENT-AGENTS-Q7 | | |
| sub AGENTS.md | CANARY-SUB-AGENTS-S1 | | |
| sub CLAUDE.md | CANARY-SUB-CLAUDE-S2 | | |
| sub .claude/skills | CANARY-SUB-SKILL-CLAUDE-S4 | | |
| sub .agents/skills | CANARY-SUB-SKILL-AGENTS-S5 | | |
| extra: parent GEMINI.md | CANARY-PARENT-GEMINI-Q3 | | |
| extra: sub GEMINI.md | CANARY-SUB-GEMINI-S3 | | |

## Verified layout (ADR-0005 Consequences asks for each)

- Skills directory that worked: <path>; invocation syntax: <e.g. /capdesk-status>
- Subagent file location and front matter keys that worked: <path; keys>
- Instruction file read: <AGENTS.md / CLAUDE.md import / other>
- How skills, subagents and loaded instructions were listed: <command or prompt>
- Does PATH from the launching shell reach the harness's shell tool: <yes/no>
- Where the session transcript is stored: <path, with home as ~>

## Differences from ADR-0005 or design section 12

- <fact observed> (affects <ADR-0005 rule n / design 12.x>)

## Extras (not part of the 14 results)

- 4x (Claude Code only) AGENTS.md without CLAUDE.md: <result>
- 6b isolation option tried: <flag or variable, result>
- Paths or formats changed to make a check pass: <what, where documented>
- Cross-reading (a canary from the other harness's directory appeared): <none or which>

## CAP-003 block copy (filled by CAP-003)
EOF
}
write_template "$SPIKE/results/claude-code.md" "Claude Code"
write_template "$SPIKE/results/antigravity-cli.md" "Antigravity CLI"

echo "SPIKE=$SPIKE"
echo "capdesk built from $(cat "$SPIKE/capdesk-src.sha")"
echo "reference: $(cat "$SPIKE/results/capdesk-version.json")"
