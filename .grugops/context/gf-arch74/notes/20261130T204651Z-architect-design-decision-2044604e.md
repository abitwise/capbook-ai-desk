---
id: 20261130T204651Z-architect-design-decision-2044604e
kind: decision
by: architect-design
at: 2026-11-30T20:46:51.426Z
verified_by: 
confidence: high
refs:
  - CAP-002
  - ADR-0005
  - ADR-0020
  - FEAT-008
supersedes: 
seal: sha256:21e1d6283fce50a2567b24a9babed1a81d73fc686d1b359e00ff70d9c4ecdda8
---

# gf-arch74: rulings on the CAP-002 Claude Code differences. ADR-0005, ADR-0020 and design 12 amended in place; CAP-002 closes on Claude Code only by owner decision, with Antigravity split into a follow-up spike

Input: qe-e2e note 20261130T204034Z-qe-e2e-observation-3ad8e6d6 (context cap-002); docs/harnesses/claude-code.md and antigravity-cli.md at cc09a69; CAP-002 ticket and runbook; ADR-0005; ADR-0020; FEAT-008; design 12; Tech Lead note 20261130T184306Z-tech-lead-decision-54066946. Evidence base: Claude Code 2.1.332 on Linux, one run, one attempt per check. Antigravity CLI was not installed, so no check ran on it. No probe was run for this ruling.

## Rulings per Difference

1. **A parent `.claude/skills` and `.claude/agents` are not loaded; only a parent `CLAUDE.md` is (Q2 yes; Q4, Q6 no).** ACCEPT. This goes into ADR-0005 Context. The rule 2 warning list stays `AGENTS.md` and `CLAUDE.md`, with no new warning for an ancestor `.claude/`.
2. **An `AGENTS.md` beside a `CLAUDE.md` is not read natively, per directory (Q1, S1).** ACCEPT. Recorded in design 12.1 and ADR-0005 Context. It confirms that the rule 5 `@AGENTS.md` import line is required, including when it is appended to an owner's existing `CLAUDE.md`.
   - The rule 2 `AGENTS.md` warning is not narrowed. Other harnesses read the file, and an ancestor holding `AGENTS.md` with no `CLAUDE.md` was not tested.
   - NEEDS MORE EVIDENCE: Antigravity's ancestor behaviour (`.agents/`, `GEMINI.md`). The warning list changes only on that evidence.
3. **A subdirectory's `CLAUDE.md` and `.claude/skills` load lazily, after a file there is touched (S2, S4).** ACCEPT. Recorded in ADR-0005 Context and in design 12.3 after the table. New ADR-0005 rule 5 line:
   - No file under `.capdesk/` is named `CLAUDE.md`, `AGENTS.md` or `GEMINI.md`, and no directory under it is named `.claude` or `.agents`.
   - The reason: role-load mode reads `.capdesk/kit/`, so such a file would load in one dispatch mode only. The CAP-039 and CAP-040 golden tests assert the rule. It is a test of our own kit, not a runtime refusal.
   - ADR-0020 Consequences records the same point.
   - New Consequence for Security/NFR to rate: a `CLAUDE.md` or `.claude/skills/` that the owner drops into a book subdirectory, an imported folder included, would act as instructions. That is an untrusted-input path (design 11). The candidate control is a non-blocking `doctor` finding. Nothing is decided until Security/NFR rates it.
4. **The user-level grugops plugin (skills and `SessionStart` hooks) leaks into desk sessions.** ACCEPT. ADR-0005 Consequences bullet 1 is corrected: "never leaks" holds for repository files only.
   - Rule 4's clean profile keeps user-level configuration out of acceptance and evaluation runs.
   - In everyday sessions the owner's own user-level configuration applies. The `capdesk-` prefix (rule 6) keeps names apart.
   - Nothing for the core to refuse.
5. **`--setting-sources project,local` is a clean profile that keeps the login; `CLAUDE_CONFIG_DIR` needs a fresh login.** ACCEPT, which changes an ADR rule. ADR-0005 rule 4's struck "UNKNOWN - verify" is answered for Claude Code:
   - The acceptance and evaluation scripts launch `claude --setting-sources project,local` and record the flag and the harness version.
   - The project `.claude/settings.json`, which holds the ask-rules, still applies.
   - `CLAUDE_CONFIG_DIR` is rejected in Alternatives, because it needs a second login.
   - UNKNOWN - verify: whether the flag hides a user `CLAUDE.md` (none existed), and Antigravity's clean profile.
   - Owner item 2 confirms the flag before CAP-043 starts.
6. **Claude Code loads no `CLAUDE.md` or `AGENTS.md` under a scratchpad-shaped path or `.artifact-work`, while skills and subagents still load.** ACCEPT, which changes an ADR rule. New ADR-0005 rule 4 bullets:
   - The acceptance and evaluation scripts refuse a book path with a segment `scratchpad` or `.artifact-work`. That is wider than the pattern Claude Code uses, which is not documented.
   - Each session's first message asks for a phrase from the adapter section, with no tool call, as CAP-002 check 4 did. The run continues only on the right answer. This test is harness-independent and catches any failure to load the instructions.
   - Rule 4, these bullets included, now also covers ADR-0019 `prepare`.
   - **Should `capdesk doctor` warn? NO, not in M0.** ADR-0005 Alternatives gives three reasons:
     - the pattern is internal to one Claude Code version and seen only in a debug line, so a core check would go stale silently, and no finding would then read as "instructions load";
     - the location is not book state;
     - the one case seen was an agent-driven test run, which rule 4 now covers.
   - If an owner ever hits it, the candidate is a warning from `adapter generate`, not from `doctor`.
7. **HTML comments are stripped from loaded instruction files, so the `capdesk:begin/end` markers are invisible to the agent.** ACCEPT. ADR-0005 rule 5 keeps the markers: they serve the generator, `update` and FR-24, and never the agent. New line under rule 5:
   - The adapter section never names the markers and never puts an instruction or a value in a comment.
   - The kit never delivers a computed block (ADR-0003) or a pack section marker (ADR-0008) inside an instruction file or a skill body.
   - UNKNOWN - verify: whether the read tool, skill bodies and subagent bodies keep comments. CAP-003 measures the read tool. If the read tool strips them too, ADR-0003's comment-marker format fails on Claude Code, and the Architect must rule (CAP-003 criterion 2 already routes that ruling).
8. **A plain `claude -p` still discovers skills, agents and plugins, unlike design 12.3's minimal-mode trap.** ACCEPT as a dated fact. It is recorded under the 12.3 Known traps. The trap and its fix stay as they are, because the recipe keeps passing the kit location and so works under either default.
   - NEEDS MORE EVIDENCE: which flag gives the minimal mode (`--bare` was not tried). That belongs to FEAT-019 or CAP-049, not M0.
   - Also recorded: a narrow `--allowedTools` denies a compound command.
9. **Antigravity: nothing observed.** NEEDS MORE EVIDENCE. Every Antigravity fact in ADR-0005 rule 5 and design 12.3 stays UNKNOWN - verify. Marked in ADR-0005 rule 5, Consequences and design 12.

## ADR and design edits (each marked "(gf-arch74)")

- ADR-0005, memory-bank/50-decisions/ADR-0005-adapter-output-location.md:
  - Status: a new Amended paragraph.
  - Context: a list of the 2.1.332 loading facts.
  - Rule 2: a sub-bullet on the warning scope.
  - Rule 4: the old last sentence is struck, and three sub-bullets are added (user-level configuration, the clean profile on Claude Code, where the book may be), plus a line extending rule 4 to ADR-0019.
  - Rule 5: a sub-bullet each for the kit copy, the shared markers and the Claude Code paths verified on 2.1.332; the Antigravity paths stay UNKNOWN.
  - Alternatives: `CLAUDE_CONFIG_DIR` rejected; a scratchpad check in `doctor` or `adapter generate` not chosen.
  - Consequences: bullet 1 corrected, bullet 3 confirmed for Claude Code, and a new untrusted-input bullet for Security/NFR.
- ADR-0020, memory-bank/50-decisions/ADR-0020-book-config-and-forced-role-load.md: a Status Amended paragraph. One Consequences entry records the check 5 evidence and the role-load reads of `.capdesk/kit/`. No rule changes.
- Design 2026-11-27-capbook-ai-desk-design.md section 12:
  - the intro gains a verification line;
  - the first bullet of 12.1 says the rule holds per directory;
  - 12.3 gains a list of loading facts after the table, and a dated 2.1.332 note on the Claude Code Known trap.
- No ADR or design file carries a byte budget; the state-check budgets cover the board, tickets, NFR, trace and progress files only.

## CAP-002 close ruling

CAP-002 MUST NOT close on the agents' word. Criterion 1 requires 14 results, and 7 exist. Closing now would narrow the ticket's target, which is owner item 1.

- **Recommended:** the owner rules that CAP-002 closes on its Claude Code half: criteria 2 and 3 are met, and criterion 1 is met for Claude Code.
  - BA/PM opens a follow-up spike, "Harness spike on Antigravity CLI". It holds the 7 Antigravity checks from the same runbook, plus Antigravity's clean profile, ancestor `.agents/` and `GEMINI.md`, and comment stripping.
  - Its dependency is that the owner installs Antigravity CLI and does the interactive login.
  - It replaces CAP-002 as the Antigravity dependency of CAP-040, CAP-043 (Antigravity run), CAP-003 (Antigravity half) and CAP-049 (Antigravity results).
  - Why: Claude Code facts are complete and unblock CAP-039 and CAP-003's Claude Code half now. Otherwise a ticket blocked on an external install of unknown date holds an In Development slot.
  - The M0 exit is unchanged: both harnesses are still required (design 12.5), and the follow-up sits on the M0 critical path.
- **If the owner declines:** CAP-002 stays open, blocked, until the owner installs Antigravity CLI and runs the 7 checks.

## Owner items (each changes a refusal or narrows a target)

1. Close CAP-002 on its Claude Code half and move the Antigravity half to a new follow-up ticket (recommended), or keep CAP-002 open until Antigravity is installed. The owner must also install Antigravity CLI either way.
2. Confirm that the CAP-043 acceptance runs and the CAP-049 evaluation runs on Claude Code use `--setting-sources project,local` (recommended). NFR-02 is then judged without user-level configuration. The owner's everyday profile is not what the M0 exit measures.
3. Confirm that the acceptance and evaluation scripts (CAP-043, ADR-0019 `prepare`) refuse a book path with a `scratchpad` or `.artifact-work` segment (recommended). This is a refusal in dev tooling, not in the shipped tool.

Not an owner item: `doctor` gets no scratchpad warning, so nothing changes in the product.

## Downstream ticket changes (BA/PM edits; this role edited no ticket)

- **CAP-002:** follows the close ruling above.
- **New ticket, the Antigravity harness spike:** see the close ruling.
- **CAP-003:**
  - The fixture block reaches the agent only as a file the agent reads with its read tool, as a pack is read. It never goes inside `AGENTS.md`, `CLAUDE.md`, a skill body or a subagent body.
  - Record whether the begin and end lines were visible after the read.
  - Run on Claude Code with the clean profile, in a book path that is not scratchpad-shaped, and rerun step S.
  - The Claude Code half can run now. The Antigravity half depends on the new ticket.
- **CAP-039:**
  - "Adjusted by CAP-002's verified facts" means no layout change for Claude Code.
  - Add a golden-test criterion: no path under `.capdesk/` is named `CLAUDE.md`, `AGENTS.md` or `GEMINI.md` or lies in a `.claude` or `.agents` directory.
  - The adapter section never names the markers or puts text in a comment.
  - Ask-rules are still unverified on any harness.
- **CAP-040:** depends on the new Antigravity ticket instead of CAP-002. It gets the same golden invariant on `.capdesk/`.
- **CAP-041:** no change. The rule 2 warning scope is unchanged.
- **CAP-043:**
  - The Claude Code runs launch with `--setting-sources project,local`, if owner item 2 holds, and record the flag.
  - Each session's first message is the instruction-load check.
  - The book path is refused if it is scratchpad-shaped (owner item 3).
  - The Antigravity run waits for the new ticket.
- **CAP-049 and ADR-0019 line 60:** CAP-002 shows that Claude Code 2.1.332 can be driven non-interactively with `claude -p --output-format stream-json --allowedTools <list>`.
  - Unattended driving is still not required in M0.
  - `prepare` follows rule 4: the clean profile and no scratchpad-shaped temporary directory.
  - A narrow allowlist denies compound commands.
  - The ADR-0019 wording is for the next Architect who touches that ADR. This role did not edit it.
- **FEAT-008:**
  - Open item: the Claude Code facts were re-verified on 2026-11-30 (2.1.332); Antigravity is pending.
  - The Behavior row "unattended driving UNKNOWN - verify until CAP-002" is answered for Claude Code only.
- **CAP-008 (doctor):** no change.
- **Security/NFR question:** rate the nested-instruction untrusted-input path (ADR-0005 Consequences, gf-arch74). If the rating leads to a new `doctor` finding, the change is non-blocking and needs a ticket.

## Open, UNKNOWN - verify

Still open:
- the Antigravity facts (all of them);
- whether the read tool, skill bodies and subagent bodies keep HTML comments;
- whether `--setting-sources` hides a user `CLAUDE.md`;
- the minimal-mode flag of `claude -p`;
- an ancestor holding `AGENTS.md` alone;
- the same checks on macOS.
