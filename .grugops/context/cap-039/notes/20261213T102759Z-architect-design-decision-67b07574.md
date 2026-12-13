---
id: 20261213T102759Z-architect-design-decision-67b07574
kind: decision
by: architect-design
at: 2026-12-13T10:27:59.852Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-042
  - ADR-0031
  - ADR-0005
  - ADR-0028
  - ADR-0012
  - ADR-0020
  - NFR-01
  - NFR-02
  - NFR-09
  - 20261213T101958Z-ba-pm-decision-48dae442
  - 20261213T105500Z-orchestrator-decision-39321b58
  - memory-bank/50-decisions/ADR-0031-claude-code-adapter-content-m0.md
supersedes: 
seal: sha256:e06d7d7bbbb13feae7aa7b7104e2899e7d27b6dd60a2d9789827874c165d0d48
---

# Architect: CAP-039 open items answered in ADR-0031 (A-039-1..4, V-039-1)

Routed by Orchestrator note 39321b58; items from BA/PM note 48dae442. Full text: memory-bank/50-decisions/ADR-0031-claude-code-adapter-content-m0.md. ADR-0005 (rule 5) and ADR-0028 (decision 2) each gain one amendment line pointing there. No owner question: nothing here is one-way, every file is generated and recorded in install.json.

## A-039-1 capability statement
- Where: inside the `AGENTS.md` adapter section (between the markers), plain text. No separate file.
- Form: heading text `Capability statement`, then exactly `- Can spawn subagents: yes` and `- Can run headless: yes` (CAP-002 verified both on 2.1.332).
- Only verified capabilities are written. "Can limit tools per role" and "Has a web tool" are not in M0: no reader (no generated limits; all roles `web: false`) and unverified. Added later by amendment after a harness check.
- Desk Lead: line says `yes` -> `--dispatch spawn`; `no` or absent -> `--dispatch role-load`. Wording in desk-lead.md section 2 step 1 is CAP-042's (its scope).
- Tradeoff: in-context with no tool call, harness-neutral, vs a machine-readable file nobody reads in M0.

## A-039-2 subagent content
- `.claude/agents/capdesk-<name>.md`, front matter exactly `name: "capdesk-<name>"`, `description: "<job verbatim>"`, via stringifyBook.
- Body: fixed pointer, "You are the capdesk <name> role. Before anything else, read the file `.capdesk/kit/roles/<name>.md` in full and take on that role. Follow its procedure, its bar and its stop conditions exactly." Tech Lead may reword, golden fixes bytes.
- Why pointer: spawn and role-load read the same bytes through the same tool; avoids losing portfolio-analyst.md's 3 HTML-comment placeholders in a system prompt (comment handling unverified); a kit edit changes only the kit copy.
- BA/PM cut of `tools` and `model` STANDS (also Claude Code's own `effort` key): unverified keys, limits are not a boundary, a wrong `tools` can remove Bash; unset model = what CAP-002 tested.
- Constraint: subagents load the same project instructions, so the `AGENTS.md` section must say a capdesk subagent follows its own role file and only the main conversation acts as the Desk Lead.
- Residual: `description` = job may invite auto-delegation; first remedy is a fixed suffix if CAP-043 sees unprompted spawns.

## A-039-3 ask-rule
- One rule, bytes `JSON.stringify({permissions:{ask:["Bash(capdesk *--approval*)"]}}, null, 2) + "\n"`. No allow, no deny.
- Covers every gated apply (core refuses a gated write without the approval flag, ADR-0012), both flags, `=` form, quoted form, global flags first, env prefix, compound lines. Never asks on a `--dry-run`, `prices set`, `run *`, `context`, `doctor`, status-pack/compliance-verdict submits.
- Over-asking only on a file name containing `--approval`; accepted. Prefix-per-command rules rejected (ask twice per item, ask on every status-pack submit, block unattended status, miss global-flag-first).
- Merge into an existing `.claude/settings.json`: CAP-041's writer; open (O-1). Fresh M0 books have none.

## A-039-4 (G7)
Refused. Front matter ends at the first LF `---` LF at or after offset 3; none -> "front matter not closed". Matches the shipped CAP-034 checker, so no merged test changes. A role file needs a body anyway (design 6.4).

## V-039-1
- Docs reading (2026-12-13, installed 2.1.346) is enough for CAP-039 readiness: criterion 3's "matches" = documented semantics (`*` any text, rest literal, whole line, leading env assignments skipped), unit-tested.
- Effect needs a QE/E2E harness check before CAP-043 (silent failure mode; Security R-S1 (a), CAP-034 R1 rely on it). H1 apply with approval not run under `--allowedTools "Bash(capdesk *)"`; H2 dry run runs; H3 quoted form and `FOO=1` prefix not run; H4 no settings warning; one interactive prompt check. Vehicle (spike ticket or CAP-043 preflight) is BA/PM's and the Orchestrator's.

## Hand-offs
- BA/PM: fold into CAP-039 criteria 3, 7, 8, add a capability-statement criterion and the subagent sentence in the section; re-check DoR. Note CAP-042 step 2.1 wording; FEAT-008 lists design 12.2 item 6 in full, M0 writes two capabilities.
- QE/E2E (NFR-02 owner): under `claude -p` a gated apply likely cannot run (ask before allow); acceptance runs that reach gates need a session that can answer prompts.
- Tech Lead (NFR-01, NFR-09 owner): all new bytes are pure functions of the kit; no new dependency.
- Open O-1 (CAP-041): merge rule for an owner's existing `.claude/settings.json`.
- Antigravity (CAP-040): same statement form and pointer body once CAP-110 verifies keys and values; printed rule syntax `UNKNOWN - verify`.
