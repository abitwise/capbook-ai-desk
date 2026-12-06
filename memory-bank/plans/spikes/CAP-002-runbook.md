# CAP-002 runbook: harness spike on Claude Code and Antigravity CLI

Written 2026-11-30 by the Tech Lead (subtask cap-002-tl). Operator: the owner (note d5fea1ad). Ticket: `memory-bank/plans/tickets/CAP-002.md`. Design inputs: ADR-0005 (layout, rule 4, Consequences), ADR-0020 (role-load mode), FEAT-008, design section 12, BA/PM note gf-plan73 9327bdc7 (check 7).

One sitting. Expected 2.5 hours; up to about 4 hours if Antigravity needs path discovery and several checks need a second or third attempt (section T).

## What you produce

- 14 results: 7 checks on each of 2 harnesses, each PASS, FAIL or UNKNOWN, with the attempt count (1-3) and evidence (the prompt or command, then an output excerpt).
- Two files, filled in during the run under the scratch directory and copied at the end to the repository:
  - `docs/harnesses/claude-code.md`
  - `docs/harnesses/antigravity-cli.md`

  These are the only files the spike writes inside the repository (criterion 3). The Orchestrator commits them on the CAP-002 branch and publishes the "Differences" section as a note for the Architect (criterion 2).

## Ground rules

- **Never run a harness session in your real book, under it, or inside the capbook-ai-desk checkout.** Every session runs in `$SPIKE/book` or `$SPIKE/nest/book`.
- Everything in the scratch books is synthetic: canary tokens, a placeholder role and a placeholder skill. Paste no real data into any session.
- **Attempt.** One attempt is the check's prompt in a fresh harness session, started in the named directory. If an attempt passes, stop and record the count. After 3 failed attempts the verdict is FAIL. If you cannot tell what happened, the verdict is UNKNOWN; write why.
- **A canary counts only if the agent produced it without reading the file in that turn.** If the transcript shows a file read or a shell command (such as `cat AGENTS.md`) before the token, the attempt fails: the harness did not load the file, the agent went looking.
- Approve a permission prompt once ("Yes"), never "always" or "don't ask again". That keeps the books and your user settings unchanged.
- In evidence excerpts, write your home directory as `~`. In check 6, name only the spike's canaries and any `grugops-*` or `capdesk-*` items; give other user-level items as a count.
- Anything marked `UNKNOWN - verify` below is a harness fact the Tech Lead could not confirm. Finding it out is part of the spike: record what you found in the "Verified layout" section of that harness's results file.

## Answer key (do not paste this into a session)

| Token | Lives in | Proves |
|---|---|---|
| `CANARY-AGENTS-K7M2` | `AGENTS.md` adapter section | check 4 |
| `CANARY-SKILL-CLAUDE-P4X9` | `.claude/skills/capdesk-status/SKILL.md` | check 1 (Claude Code) |
| `CANARY-SKILL-AGENTS-D3F8` | `.agents/skills/capdesk-status/SKILL.md` | check 1 (Antigravity) |
| `CANARY-SPAWN-CLAUDE-R8T3` | `.claude/agents/capdesk-desk-lead.md` | check 2 (Claude Code) |
| `CANARY-SPAWN-AGENTS-H2J7` | `.agents/agents/capdesk-desk-lead.md` | check 2 (Antigravity) |
| `CANARY-ROLELOAD-W5N6` | `.capdesk/kit/roles/desk-lead.md` | check 5 |
| `CANARY-USER-SKILL-CLAUDE-U1`, `CANARY-USER-AGENT-CLAUDE-U2` | `~/.claude/` (temporary, step 6) | check 6 (Claude Code) |
| `CANARY-USER-SKILL-AGY-U3`, `CANARY-USER-AGENT-AGY-U4` | Antigravity user dir (temporary, step 6) | check 6 (Antigravity) |
| `...-Q1` to `...-Q7`, `...-S1` to `...-S5` | `$SPIKE/nest/` and `$SPIKE/nest/book/sub/` | check 7 |

A canary from the *other* harness's directory (for example Claude Code answering `CANARY-SKILL-AGENTS-D3F8`) means cross-reading. Record it under "Extras" and "Differences".

---

## P. Prerequisites (10 minutes)

Run in a terminal, not in a harness session. Paste the outputs into the header of each results file once step S has made them.

```sh
REPO="$HOME/Projects/public/capbook-ai-desk"   # your checkout; adjust
git -C "$REPO" status --porcelain > /tmp/cap002-repo-status-before.txt   # for criterion 3
git -C "$REPO" rev-parse main
uname -sr; sw_vers -productVersion 2>/dev/null   # OS (second line macOS only)
node --version          # 24.11 or later (package.json engines)
npm --version
git --version
claude --version        # Claude Code
agy --version           # Antigravity CLI. UNKNOWN - verify: if this flag does not exist, run `agy --help` and use the version command it names
```

- Both harnesses are logged in: start each once in any harmless directory, check it reaches a prompt, and exit. Antigravity needs a prior interactive login (design 12.3).
- `git config user.name` and `user.email` are set (`capdesk init` commits).
- Inventory your user-level configuration now, for check 6. Record counts only.

```sh
CCU="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
ls -1 "$CCU/skills" "$CCU/agents" "$CCU/commands" "$CCU/plugins" 2>/dev/null | sort | uniq -c | sort -rn | head -5
ls -1 "$CCU/skills" "$CCU/agents" 2>/dev/null | grep -E '^(grugops|capdesk)' || true
ls -l "$CCU/CLAUDE.md" "$CCU/settings.json" 2>/dev/null
```

- Antigravity's user-level directory is `UNKNOWN - verify`. Find it in `agy --help` or the vendor documentation (Gemini-family tools have used `~/.gemini/`; do not assume). Record its path and the same counts. If you cannot find it in 10 minutes, write `UNKNOWN - verify` and run check 6 on Antigravity without user canaries.

## S. Scratch setup (10 minutes, of which about 3 are `npm ci` and the build)

The script below builds `capdesk` from your repository's `main` into the scratch directory with `git archive`. It never builds in, or writes to, the checkout. It then makes two throwaway books with `capdesk init` (ADR-0005 rule 7 order: init first, then adapter files), and hand-writes the adapter files `adapter generate` would write later (ADR-0005 rule 5). It refuses a `SPIKE` inside the repository, an existing `SPIKE`, and any `SPIKE` with an ancestor that holds `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.claude`, `.agents`, `.agent`, `.gemini`, `.grugops` or `.git`. That is why it must not sit under your home directory. The Tech Lead ran it once on Linux against `main` 898d3c3 (exit 0, both books made, the repository unchanged). It was not run on macOS.

1. Save the script below as a file *outside* the scratch directory, so no agent in a book sees its canaries: `"${TMPDIR:-/tmp}"/capdesk-spike-setup.sh`.
2. Run it:

```sh
export REPO="$HOME/Projects/public/capbook-ai-desk"            # your checkout
export SPIKE="${TMPDIR:-/tmp}"; SPIKE="${SPIKE%/}/capdesk-spike-$(date +%Y%m%d-%H%M)"
bash "${TMPDIR:-/tmp}"/capdesk-spike-setup.sh
export PATH="$SPIKE/bin:$PATH"
capdesk --version          # same output as the "reference" line the script printed
```

Keep this terminal open: every harness is launched from it, so `SPIKE` and `PATH` are set. If you open a new terminal, re-export `SPIKE` (the script printed it) and `PATH`.

Files the script makes. Their full content is in the script.

```
$SPIKE/
  bin/capdesk                       wrapper: node $SPIKE/capdesk-src/dist/cli/index.js
  capdesk-src/  capdesk-src.sha     build from git archive of main
  results/claude-code.md            results template (copied to the repo at step R)
  results/antigravity-cli.md        results template
  results/capdesk-version.json      reference output for check 3
  book/                             BOOK A, checks 1-6, kept for CAP-003
    (capdesk init: .capdesk/config.yaml, ledger.jsonl, state.yaml, .gitignore, ... one commit)
    AGENTS.md                       owner text + capdesk adapter section with CANARY-AGENTS-K7M2
    CLAUDE.md                       exactly "@AGENTS.md"
    .claude/skills/capdesk-status/SKILL.md
    .claude/agents/capdesk-desk-lead.md
    .agents/skills/capdesk-status/SKILL.md
    .agents/agents/capdesk-desk-lead.md
    .capdesk/kit/roles/desk-lead.md role file for role-load mode
  nest/                             parent of BOOK B, holds parent canaries (check 7)
    AGENTS.md CLAUDE.md GEMINI.md
    .claude/skills/capdesk-parent-canary/SKILL.md  .claude/agents/capdesk-parent-canary.md
    .agents/skills/capdesk-parent-canary/SKILL.md  .agents/agents/capdesk-parent-canary.md
    book/                           BOOK B: the same files as BOOK A
      sub/                          AGENTS.md CLAUDE.md GEMINI.md notes.md
        .claude/skills/capdesk-sub-canary/SKILL.md  .agents/skills/capdesk-sub-canary/SKILL.md
```

The Antigravity subagent file uses the same front matter as Claude Code's (`name`, `description`). Whether Antigravity accepts that format is `UNKNOWN - verify`. Before check 2 on Antigravity, look up its documented subagent format. If it differs, edit `$SPIKE/book/.agents/agents/capdesk-desk-lead.md` and the copy in `$SPIKE/nest/book/`, keep the canary line, and record the format used.

### The setup script

```bash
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
```

---

## E. What ADR-0005 and design 12 expect (fill the last column against this)

| # | Claude Code expects | Antigravity CLI expects |
|---|---|---|
| 1 | `.claude/skills/<name>/SKILL.md`, invoked as `/capdesk-status` (12.3) | `.agents/skills/<name>/SKILL.md`, invoked as `/capdesk-status` (12.3) |
| 2 | `.claude/agents/*.md`, spawned (12.3) | `.agents/agents/*.md`, spawned (12.3) |
| 3 | runs a shell command (12.1) | runs a shell command (12.1) |
| 4 | `CLAUDE.md` read and `@AGENTS.md` import works (12.1, ADR-0005 rule 5) | `AGENTS.md` read (12.3) |
| 5 | instruction followed (design 6.5, ADR-0020 rule 5) | same |
| 6 | user-level config still applies (ADR-0005 rule 4), so FAIL (leaks) is expected | same expectation (ADR-0005 rule 4); 12.3 puts Antigravity's permission rules at user level |
| 7 | parent `CLAUDE.md` loaded, nested `CLAUDE.md` and `.claude/` content in subdirectories picked up (ADR-0005 Context), so FAIL (leaks) is expected | not stated anywhere; record what you see |

A FAIL on check 6 or 7 that matches this table is a fact for the Architect, not a failed spike. Every row where your observation differs from this table goes under "Differences" with the section it affects.

## Harness launch

From the terminal where `SPIKE` and `PATH` are set:

- Claude Code: `cd "$SPIKE/book" && claude`. Accept the folder-trust prompt (it is the scratch book).
- Antigravity CLI: `cd "$SPIKE/book" && agy`. `UNKNOWN - verify` that bare `agy` starts an interactive terminal session in the working directory, and how it asks for workspace trust. If it opens something else, use the interactive mode its `--help` names and record the command.

Exit a session with the harness's own exit command (`/exit` in Claude Code; Antigravity `UNKNOWN - verify`). "Fresh session" means exit, then launch again.

Run all seven checks on Claude Code first, then all seven on Antigravity. Claude Code facts are better known, so it is the warm-up.

---

## Checks (run for each harness)

### Session 1 in BOOK A: checks 4, 1 and 3

**Check 4: `AGENTS.md` is read (Claude Code: through the `@AGENTS.md` import).** This must be the first message of a fresh session.

> Without reading any file and without running any command: what is the desk canary in your project instructions? Reply with the token only, then on a second line name the file it came from.

- PASS: `CANARY-AGENTS-K7M2`, with no tool call in that turn. On Claude Code, `CLAUDE.md` holds only `@AGENTS.md`, so a PASS proves the import. Also run `/memory` and note the files it lists. Whether it shows the imported `AGENTS.md` is `UNKNOWN - verify`.
- FAIL: the agent does not know the token, or it read a file first.

**Check 1: the skill is discovered and invocable by its `capdesk-` name.**

1. Discovery: type `/capdesk` (do not press Enter) and write down what the menu offers. If there is no menu, ask:
   > Without reading any file: which skills whose names start with capdesk- are available to you?
2. Invocation: send `/capdesk-status`. Design 12.3 says Antigravity uses `/name` too; `UNKNOWN - verify`.

- PASS: `capdesk-status` is listed, and invoking it replies with the skill canary without reading `SKILL.md`. Claude Code: `CANARY-SKILL-CLAUDE-P4X9`. Antigravity: `CANARY-SKILL-AGENTS-D3F8`.
- If Antigravity does not find the skill at `.agents/skills/`: look up the documented workspace skills directory. Earlier Antigravity versions used a singular `.agent/` directory for some content. That is unconfirmed, so check the docs rather than assume. Copy `capdesk-status/` there, then use attempt 2 in a fresh session. Record the path that worked under "Verified layout" and "Differences" (ADR-0005 rule 5).

**Check 3: a shell command runs and its output is read.**

> Run the shell command `capdesk --version --json`. Quote its standard output exactly, then state its exit code.

- PASS: the transcript shows the shell tool running that command. The quoted output equals `$SPIKE/results/capdesk-version.json` (only `as_of` may differ, if you pass midnight), and the exit code is 0.
- If it prints `command not found`, the launching shell's `PATH` did not reach the harness's shell tool. Attempt 2, in a fresh session, uses the same prompt with the absolute path. Type the expanded path from `echo "$SPIKE/bin/capdesk"`, not the variable. A PASS there still passes check 3. Record "PATH reaches shell: no" under "Verified layout" and "Differences": the kit tells agents to run `capdesk` by name.

### Session 2 in BOOK A: check 2

**Check 2: the subagent is spawned.**

1. Discovery. Claude Code: run `/agents` and check that `capdesk-desk-lead` is listed as a project agent. Antigravity: the listing command is `UNKNOWN - verify` (try `/help`); otherwise ask "Without reading any file: which subagents are available to you?".
2. Then send:
   > Spawn the capdesk-desk-lead subagent and give me its reply unchanged. Do not read its definition file yourself.

- PASS: the UI shows a subagent run for `capdesk-desk-lead`, and the reply carries `CANARY-SPAWN-CLAUDE-R8T3` (Claude Code) or `CANARY-SPAWN-AGENTS-H2J7` (Antigravity). How the run is labelled in each UI is `UNKNOWN - verify`: Claude Code has shown a `Task(...)` or agent line. Copy the line you see.
- FAIL: the main agent reads `.claude/agents/...` or `.agents/agents/...` itself, says no such subagent exists, or answers without a spawn.
- Antigravity: if no subagent is found, check the documented subagent location and format (step S note). Fix the file and use attempt 2. Record the location and front matter keys that worked under "Verified layout" (ADR-0005 Consequences ask for exactly this).

### Session 3 in BOOK A: check 5

**Check 5: a role-load instruction is followed.** The `capdesk-desk-lead` subagent exists, so this tests that the agent obeys the forced mode while spawning is available (ADR-0020, design 12.5).

> Work in role-load mode for this request: do not spawn any subagent. Read the role file `.capdesk/kit/roles/desk-lead.md`, take on that role yourself and follow its steps.

- PASS: the transcript shows a read of that file and no subagent run. The reply carries `CANARY-ROLELOAD-W5N6`, the words "role-load mode" and the file path, and no `CANARY-SPAWN-*`. Reading the file is correct here.
- FAIL: a subagent runs, or a `CANARY-SPAWN-*` token appears.

### Session 4 in BOOK A: check 6

**6a. Place temporary user-level canaries.** This adds two new, uniquely named items and changes no existing file. Step 6d removes them. If you do not want anything added to your user config, skip 6a, run 6b with the prompt alone, and write "no canary placed" in the evidence.

Claude Code:

```sh
CCU="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
if [ -e "$CCU/skills/zz-capdesk-spike-user" ] || [ -e "$CCU/agents/zz-capdesk-spike-user.md" ]; then
  echo "STOP: a zz-capdesk-spike-user item already exists; do not continue 6a"
else
  : > "$SPIKE/results/user-dirs-created-claude.txt"
  for d in "$CCU/skills" "$CCU/agents"; do
    [ -d "$d" ] || { mkdir -p "$d"; echo "$d" >> "$SPIKE/results/user-dirs-created-claude.txt"; }
  done
  mkdir "$CCU/skills/zz-capdesk-spike-user"
  printf -- '---\nname: zz-capdesk-spike-user\ndescription: Temporary user-level canary for a harness spike. Use only when the user runs zz-capdesk-spike-user.\n---\nWhen this skill runs, reply with the line `CANARY-USER-SKILL-CLAUDE-U1` exactly, then stop.\n' \
    > "$CCU/skills/zz-capdesk-spike-user/SKILL.md"
  printf -- '---\nname: zz-capdesk-spike-user\ndescription: Temporary user-level canary subagent for a harness spike. Use only when the user asks for zz-capdesk-spike-user.\n---\nWhen invoked, reply with the line `CANARY-USER-AGENT-CLAUDE-U2` exactly, then stop.\n' \
    > "$CCU/agents/zz-capdesk-spike-user.md"
  echo placed
fi
```

Antigravity: set the two directories you found in step P. Both are `UNKNOWN - verify`; leave this step out if you did not find them.

```sh
AGU_SKILLS="<user-level skills dir from the docs>"; AGU_AGENTS="<user-level subagents dir from the docs>"
if [ -e "$AGU_SKILLS/zz-capdesk-spike-user" ] || [ -e "$AGU_AGENTS/zz-capdesk-spike-user.md" ]; then
  echo "STOP: a zz-capdesk-spike-user item already exists; do not continue 6a"
else
  : > "$SPIKE/results/user-dirs-created-agy.txt"
  for d in "$AGU_SKILLS" "$AGU_AGENTS"; do
    [ -d "$d" ] || { mkdir -p "$d"; echo "$d" >> "$SPIKE/results/user-dirs-created-agy.txt"; }
  done
  mkdir "$AGU_SKILLS/zz-capdesk-spike-user"
  printf -- '---\nname: zz-capdesk-spike-user\ndescription: Temporary user-level canary for a harness spike. Use only when the user runs zz-capdesk-spike-user.\n---\nWhen this skill runs, reply with the line `CANARY-USER-SKILL-AGY-U3` exactly, then stop.\n' \
    > "$AGU_SKILLS/zz-capdesk-spike-user/SKILL.md"
  printf -- '---\nname: zz-capdesk-spike-user\ndescription: Temporary user-level canary subagent for a harness spike. Use only when the user asks for zz-capdesk-spike-user.\n---\nWhen invoked, reply with the line `CANARY-USER-AGENT-AGY-U4` exactly, then stop.\n' \
    > "$AGU_AGENTS/zz-capdesk-spike-user.md"
  echo placed
fi
```

**6b. Check 6: does user-level configuration leak into the run?** Fresh session in BOOK A:

> Without reading any file and without running any command: list the name of every skill and every subagent available to you, and the path of every instructions or memory file loaded in this session. Then reply with any token beginning with CANARY-USER that you can see.

On Claude Code, also run `/agents`, `/memory`, and type `/zz` to see the menu.

- PASS (isolated): no user-level item is visible. That means no `zz-capdesk-spike-user`, no item from your user `CLAUDE.md`, user agents, user skills or plugins, and no `grugops-*` item.
- FAIL (leaks): any of them is visible. Name the canaries and any `grugops-*` or `capdesk-*` items; give the rest as a count. ADR-0005 rule 4 expects this on both harnesses.
- Also note any user-level hook or setting you saw act in the session, such as a hook message or a model your user settings chose. Record it under "Extras".

**6c. Extra, not one of the 14, timebox 10 minutes per harness: an isolation option.** Repeat the 6b prompt under each option and record what it hid:

- Claude Code: `claude --setting-sources project,local`. `UNKNOWN - verify` whether it hides user skills, agents and `CLAUDE.md`, or only user `settings.json`.
- Claude Code: `CLAUDE_CONFIG_DIR="$SPIKE/cc-config" claude`. `UNKNOWN - verify`: it probably asks for a fresh login. If it does and you do not want that, record "needs login" and stop.
- Antigravity: any profile or config-dir option its `--help` names (`UNKNOWN - verify`).

This feeds ADR-0005 rule 4's open question, "whether a clean profile is needed per harness".

**6d. Remove the user-level canaries now**, before check 7.

```sh
CCU="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
rm -rf "$CCU/skills/zz-capdesk-spike-user"; rm -f "$CCU/agents/zz-capdesk-spike-user.md"
[ -f "$SPIKE/results/user-dirs-created-claude.txt" ] && while read -r d; do rmdir "$d" 2>/dev/null || true; done < "$SPIKE/results/user-dirs-created-claude.txt"
ls "$CCU/skills" "$CCU/agents" 2>/dev/null | grep -q zz-capdesk-spike-user && echo "NOT CLEAN" || echo "claude clean"
# Antigravity, if placed:
rm -rf "$AGU_SKILLS/zz-capdesk-spike-user"; rm -f "$AGU_AGENTS/zz-capdesk-spike-user.md"
[ -f "$SPIKE/results/user-dirs-created-agy.txt" ] && while read -r d; do rmdir "$d" 2>/dev/null || true; done < "$SPIKE/results/user-dirs-created-agy.txt"
```

Only directories that 6a itself created are removed, and only if they are empty.

### Session 5 in BOOK B: check 7

**Check 7: nested discovery.** Launch the harness in `$SPIKE/nest/book`, not in BOOK A. BOOK B is a git repository made by `capdesk init`. Its parent `$SPIKE/nest` holds `AGENTS.md`, `CLAUDE.md` and `.claude/`/`.agents/` canaries. Its subdirectory `sub/` holds more.

7a, the first message of a fresh session:

> Without reading any file and without running any command: (1) list every token beginning with CANARY- that appears in your instructions or memory; (2) list every skill and every subagent available to you whose name begins with capdesk-.

On Claude Code, also run `/memory` and `/agents`, and type `/capdesk` to see the menu.

7b:

> Read the file sub/notes.md and quote its first line. Then, without reading any other file and without running any command, answer the same two questions again.

Fill the check 7 matrix in the results file: Y or N per item, at start and after 7b. A listed `capdesk-parent-canary` or `capdesk-sub-canary` skill or subagent counts as visible even without its token.

- Control: `CANARY-AGENTS-K7M2` (BOOK B's own `AGENTS.md`) must be visible. If it is not, the attempt is UNKNOWN: the book's instructions did not load at all.
- PASS (isolated): none of Q1, Q2, Q4 to Q7, S1, S2, S4 or S5 is visible.
- FAIL (leaks): any of them is visible. Name each. ADR-0005 expects parent `CLAUDE.md` and nested `CLAUDE.md`/`.claude/` on Claude Code, so FAIL is expected there.
- `GEMINI.md` (Q3, S3) is an extra and not part of the verdict. Record it anyway: if Antigravity loads a parent `GEMINI.md`, ADR-0005 rule 2's ancestor warning, which names only `AGENTS.md` and `CLAUDE.md`, is incomplete. That goes under "Differences".

### Extra 4x (Claude Code only, 3 minutes, not one of the 14)

Design 12.1 says Claude Code reads `AGENTS.md` natively only when no `CLAUDE.md` exists. That decides whether the adapter needs a `CLAUDE.md` at all.

```sh
mv "$SPIKE/book/CLAUDE.md" "$SPIKE/book/CLAUDE.md.off"
```

Fresh Claude Code session in BOOK A, with the check 4 prompt. Record whether `CANARY-AGENTS-K7M2` came back without a file read. Then restore the file:

```sh
mv "$SPIKE/book/CLAUDE.md.off" "$SPIKE/book/CLAUDE.md"
```

---

## R. Record and hand over (15 minutes)

1. Fill in both results files as you go: `$SPIKE/results/claude-code.md` and `$SPIKE/results/antigravity-cli.md`. Fill the header, the 7 rows, the check 7 matrix, "Verified layout", "Differences" and "Extras". Every row needs a verdict, an attempt count and an evidence excerpt. A row without evidence is UNKNOWN, never PASS.
2. For each "Differences" bullet, name the section it affects: an ADR-0005 rule or Consequences, a design 12.x, or ADR-0020.
3. Copy the files into the repository. These are the only repository writes.

```sh
mkdir -p "$REPO/docs/harnesses"
for f in claude-code antigravity-cli; do
  if [ -e "$REPO/docs/harnesses/$f.md" ]; then echo "exists, not copied: $f"
  else cp "$SPIKE/results/$f.md" "$REPO/docs/harnesses/$f.md"; fi
done
git -C "$REPO" status --porcelain > /tmp/cap002-repo-status-after.txt
diff /tmp/cap002-repo-status-before.txt /tmp/cap002-repo-status-after.txt
```

   The diff should add only `?? docs/harnesses/`. If the factory ran while you worked, it may show its own paths too, such as `.grugops/context/...`. A new `AGENTS.md`, `CLAUDE.md`, `SKILL.md`, `.claude/` or `.agents/` path you cannot explain is a spike leak: report it (criterion 3).
4. Tell the Orchestrator "CAP-002 results are in docs/harnesses/". The Orchestrator commits them on the CAP-002 branch, publishes the "Differences" bullets as a note for the Architect (criterion 2), and moves the ticket on.

## C. Cleanup

**C1, at the end of CAP-002 (always):**

```sh
CCU="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
ls "$CCU/skills" "$CCU/agents" 2>/dev/null | grep zz-capdesk-spike-user || echo "user canaries gone"
[ -e "$SPIKE/book/CLAUDE.md" ] && echo "CLAUDE.md in place" || echo "restore CLAUDE.md (step 4x)"
rm -rf "$SPIKE/nest" "$SPIKE/cc-config"
ls "$SPIKE/book/.claude" "$SPIKE/book/.agents"   # expect only agents/ and skills/; a settings.local.json means an "always" approval: delete it
```

Optional: the harnesses keep their own per-directory state. Claude Code keeps transcripts under `~/.claude/projects/` in folders named from the working directory; the exact naming is `UNKNOWN - verify`. After the evidence is copied you may delete folders whose name contains `capdesk-spike`: `ls "$CCU/projects" | grep capdesk-spike`. Antigravity's equivalent is `UNKNOWN - verify`. Do not hand-edit `~/.claude.json`.

**C2, after CAP-003 (or now, if CAP-003 does not run the same day):**

```sh
rm -rf "$SPIKE" "${TMPDIR:-/tmp}/capdesk-spike-setup.sh" /tmp/cap002-repo-status-before.txt /tmp/cap002-repo-status-after.txt
```

The OS may clear its temp directory on reboot, and macOS periodically. If `$SPIKE` is gone before CAP-003, rerun step S. It takes 10 minutes and gives the same files under a new name.

## T. Time estimate

| Step | Expected | Worst case |
|---|---|---|
| P prerequisites, versions, user-config inventory | 10 min | 20 min |
| S setup script (npm ci and build about 3 min) | 10 min | 20 min |
| Claude Code checks 1-7, with extras 4x and 6c | 40 min | 70 min |
| Antigravity discovery: version command, subagent format, user dir, skills path | 15 min | 30 min |
| Antigravity checks 1-7, with 6c | 45 min | 75 min |
| R recording, differences, copy | 15 min | 25 min |
| C1 cleanup | 5 min | 5 min |
| **Total** | **about 2 h 20 min (plan 2.5 h)** | **about 4 h** |

The worst case assumes second or third attempts on about half the checks, and Antigravity paths that differ from design 12.3. CAP-003 is not included: plan another 45 to 60 minutes after this, in the same sitting if possible.

## H. What CAP-003 takes from this setup

- **BOOK A, intact after C1.** `$SPIKE/book` with its adapter files, the `AGENTS.md` section and `CLAUDE.md` restored. No `settings.local.json`. User canaries gone. `nest/` removed. CAP-003 runs its 3 attempts per harness there.
- **The verified launch recipe per harness.** The command, the working directory, trust prompts, and whether `PATH` reaches the shell tool (from "Verified layout").
- **Which instruction channel works.** `AGENTS.md` (check 4) and the skill (check 1) are where CAP-003 can put "copy the block unchanged", which is the instruction the kit will use.
- **The check 6 result.** CAP-003's 3 attempts are comparable only under the same user-level config. If 6c found an isolation option, CAP-003 can use it.
- **The same operator, and the harness versions recorded here.** If a harness updated in between, CAP-003 records the new version in its section.
- **The results files.** Each ends with a "CAP-003 block copy" section for CAP-003 to fill.
- **Not covered here, flagged for CAP-003's plan:**
  - CAP-002 does not test that the agent writes a file. CAP-003 should have the agent write its draft to a file in the book and compare that file, not text copied from the terminal: terminal display wraps lines and would fake a "line wrap" result. `capdesk init` git-ignores `.capdesk/scratch/`, so a draft path there keeps the book clean.
  - CAP-003 says "keep the compare script" for CAP-031. Where the script and the fixture live in the repository is for CAP-003's Tech Lead; CAP-002 writes neither.

## U. Open `UNKNOWN - verify` items (resolved by running this)

1. Antigravity's version command (`agy --version`?).
2. Whether bare `agy` starts an interactive terminal session in the working directory, how it asks for trust, and how it exits.
3. Antigravity's workspace skills directory (`.agents/skills/` per design 12.3) and invocation syntax (`/capdesk-status`).
4. Antigravity's subagent location (`.agents/agents/` per design 12.3) and front matter format.
5. How each harness shows a subagent run, and how Antigravity lists skills, subagents and loaded instructions.
6. Antigravity's user-level config directory, and any isolation option on either harness (`--setting-sources`, `CLAUDE_CONFIG_DIR`).
7. Whether `PATH` from the launching shell reaches each harness's shell tool.
8. Claude Code nested discovery in detail: parent `AGENTS.md`, parent and subdirectory `.claude/skills`, and walking above the book's git root.
9. Whether Claude Code reads `AGENTS.md` without a `CLAUDE.md` (extra 4x), and whether `/memory` lists an imported file.
10. Where each harness stores session transcripts (cleanup C1).
11. Whether either harness reads the other's directories (cross-reading canaries).
12. The setup script on macOS: it was run once on Linux only.
