# ADR-0031: Claude Code adapter content in M0: capability statement, subagent files, ask-rule, and the front-matter closing line

## Status

accepted (2026-12-13, Architect/Design, task cap-039-arch). Answers the open items A-039-1 to A-039-4 and V-039-1 that BA/PM left on CAP-039 (context `cap-039`, note 20261213T101958Z-ba-pm-decision-48dae442), routed by Orchestrator note 20261213T105500Z-orchestrator-decision-39321b58. Amends ADR-0005 rule 5 (what the Claude Code files hold) and ADR-0028 decision 2 (where the front matter ends). No decision here is one-way: every file it governs is generated, recorded in `.capdesk/install.json`, and replaced by regenerating.

Pointer (Architect/Design, task arch-046-041, 2026-12-18). O-1 is answered by ADR-0036 decision 5. In M0 the writer does not merge into an existing `.claude/settings.json` it did not write, or into one changed since it wrote it. `adapter generate` refuses with exit 2 and writes nothing, and the owner moves the file out first. A merge, if wanted, belongs to FEAT-034. The text below is not edited.

## Context

ADR-0005 rule 5 lists the Claude Code file set: the `AGENTS.md` section, `CLAUDE.md` with `@AGENTS.md`, `.claude/skills/capdesk-<workflow>/SKILL.md`, `.claude/agents/capdesk-<role>.md`, ask-rules in `.claude/settings.json`, the kit copy under `.capdesk/kit/`, and a capability statement (design 12.2 item 6). It names the paths. It does not say what three of them hold.

Facts this ADR builds on:
- **CAP-002** (Claude Code 2.1.332, `docs/harnesses/claude-code.md`): a subagent file with front matter `name` and `description` is spawned, a skill with the same two keys is invoked, and `CLAUDE.md` holding `@AGENTS.md` loads `AGENTS.md`. Instruction files lose their HTML comments. Spawning (check 2) and `claude -p` (every check) work. Ask-rules, the subagent `tools` and `model` keys and a web tool were not tested.
- **Vendor docs, read 2026-12-13** (Claude Code "Configure permissions" and "Subagents" pages at code.claude.com/docs; the pages carry no version stamp and cite changes up to v2.1.345; the locally installed Claude Code is 2.1.346):
  - `permissions` in `.claude/settings.json` holds `allow`, `ask` and `deny` lists. Rules are evaluated deny, then ask, then allow; a matching ask rule prompts even when an allow rule also matches. Ask and deny rules apply without workspace trust.
  - In a Bash rule, `*` matches any text, spaces included, and may stand anywhere in the pattern. The rest of the pattern is literal. Ask and deny rules match each subcommand of a compound command, and match past leading environment assignments and wrappers such as `timeout`. A rule does not match the same program run by path or inside `sh -c`. The docs call this "not a security boundary".
  - A subagent file's body "becomes the system prompt". Only `name` and `description` are required. `description` is what Claude reads "to decide when to delegate"; the docs suggest "use proactively" to invite delegation. A subagent loads the same `CLAUDE.md` hierarchy as the main conversation unless it opts out. With `tools` omitted it inherits the tools; a background subagent (the default) keeps `Read` and `Bash`. With `model` omitted it runs on the conversation's model.
  - Unknown subagent front-matter keys are ignored without an error.
- **ADR-0012**: every M0 gated write needs `--approval <text>` or `--approval-file <path>`. A gated command without one is refused (`APPROVAL_REQUIRED`), and an approval on an ungated command or a `--dry-run` is refused (`APPROVAL_NOT_APPLICABLE`). ADR-0007 (cap-017-arch2) writes valued options in exact commands as one quoted argument, `'--approval-file=<path>'`; the Desk Lead role writes `--approval-file '<approval>'`.
- **The kit at local main**: five role files whose bodies are plain markdown. `kit/roles/portfolio-analyst.md` holds three HTML comments as placeholders in its output template. ADR-0005 (gf-arch74) leaves open whether subagent bodies and the read tool keep comments.
- **The CAP-034 checker** (test/kit/role-files.test.ts, `frontMatter`) takes the file's first 4 bytes as `---` LF and ends the front matter at the first `\n---\n`. A file whose closing `---` is its last line with no LF is refused "front matter not closed" (CAP-034 QE note 4052f0c7, G7).

## Decision

**1. Capability statement (A-039-1).**
- **Where.** In the adapter section of `AGENTS.md`, between the markers, as plain text. Not a separate file. Claude Code loads it through `@AGENTS.md` into every session and every subagent, so the Desk Lead reads it with no tool call, and the same place serves every harness that reads `AGENTS.md`.
- **Form.** A heading whose text is `Capability statement`, at the section's own heading level, followed by exactly these lines, one capability per line, value `yes` or `no`:
  ```
  - Can spawn subagents: yes
  - Can run headless: yes
  ```
  Those are the Claude Code values, both verified by CAP-002 (check 2, and `claude -p` in every check). No HTML comment and no marker name appears in it (ADR-0005 rule 5, gf-arch74).
- **Which capabilities.** Only a capability with a verified value on the harness, recorded with its version, is written. In M0 that is these two. "Can limit tools per role" and "Has a web tool" (design 12.2 item 6) are not written in M0: no M0 adapter generates per-role limits (decision 2), and no M0 role may use the web (ADR-0028: all five are `web: false`), so neither has a reader, and neither is verified on Claude Code (`UNKNOWN - verify`). The ticket that first reads one adds its line after a harness check, as an amendment here.
- **How the Desk Lead uses it.** The Desk Lead passes `--dispatch spawn` when its project instructions hold the line `- Can spawn subagents: yes`, and `--dispatch role-load` when the line says `no` or is absent. It never reads the harness name (design 6.5, ADR-0020 decision 5). The wording in `kit/roles/desk-lead.md` section 2 step 1 belongs to CAP-042, whose scope is that kit rule; it names this heading instead of "the adapter's capability statement".
- **Forced role-load** is unchanged: the statement stays true, and the core applies `dispatch: role-load` (ADR-0020).

**2. Subagent files (A-039-2).** One file per role file, `.claude/agents/capdesk-<name>.md`:
- **Front matter** is exactly `name` then `description`, written by `stringifyBook` (double-quoted strings, LF):
  - `name` is `capdesk-<name>`;
  - `description` is the role's `job` value, byte for byte. `job` is one line of printable ASCII (ADR-0028), so it needs no change.
- **Body** is a fixed pointer to the kit copy, the same for every role apart from `<name>`:
  ```
  You are the capdesk <name> role. Before anything else, read the file `.capdesk/kit/roles/<name>.md` in full and take on that role. Follow its procedure, its bar and its stop conditions exactly.
  ```
  The file is the front matter, one empty line, that paragraph, and a final LF. The Tech Lead may reword the paragraph in the plan if the meaning stays; the golden file then fixes the bytes.
- **Why a pointer and not the role body.** Both modes then read the same bytes, from the same path, through the same read tool: role-load mode already reads `.capdesk/kit/roles/<name>.md` (CAP-002 check 5). A copied body would reach a spawned role as a system prompt, through a path where comment handling is `UNKNOWN - verify`, so `portfolio-analyst.md`'s three comment placeholders could vanish in spawn mode only. A kit edit then changes only the kit copy, not five generated subagent files.
- **No `tools`, no `model` (BA/PM's M0 cut stands).** Neither key is generated in M0:
  - `tools` from `core_commands`: per-role limits are an extra, not a boundary (design 12.4, ADR-0028 decision 4). CAP-002 did not test the key, and a wrong value can take `Bash` away from a role, so spawn mode would fail in CAP-043 for a reason that guards nothing.
  - `model` from `effort`: unset, a subagent runs on the conversation's model, which is what CAP-002 tested. A mapping to `opus`, `sonnet` or `haiku` changes cost and behaviour, and NFR-02 would be judged on a model the owner did not pick.
  - The same holds for Claude Code's own subagent `effort` key: not generated.
  - A post-M0 ticket may add them after a harness check, as an amendment here.
- **The `AGENTS.md` section and subagents.** A subagent loads the same project instructions as the main conversation, so it reads the adapter section too. The section must therefore say that a capdesk subagent follows its own role file, and that only the main conversation acts as the Desk Lead. The exact sentence is the Tech Lead's; the golden file fixes it.

**3. Ask-rule (A-039-3).** The generator writes one ask-rule and nothing else into the permissions it owns:
```json
{
  "permissions": {
    "ask": [
      "Bash(capdesk *--approval*)"
    ]
  }
}
```
- **Bytes.** `JSON.stringify(value, null, 2)` plus one LF, keys in the order shown. No `allow` and no `deny`.
- **What it matches.** Under the documented semantics, every `capdesk` command line that holds the text `--approval` after `capdesk `. That covers every gated apply, because the core refuses a gated write without `--approval` or `--approval-file` (ADR-0012). It covers both flags, the `--flag=value` form, the quoted `'--approval-file=<path>'` argument, global flags placed before the command (`capdesk --book x policy set ...`), a leading environment assignment, and a gated command inside a compound line.
- **What it leaves alone.** Every `--dry-run`, `prices set`, `run *`, `context`, `doctor`, and `artifact submit --kind status-pack|compliance-verdict`. The core refuses an approval on all of those, so none of them can carry `--approval` and succeed. The normal flow therefore asks once per gated apply, and never on the dry run that recorded the proposal.
- **The M0 gate list it covers**, from ADR-0012: `policy set`; `instruments set`; `positions import` and `positions add` when applying; `artifact submit --kind strategy|strategy-digest|profile`; `ledger adopt` (CAP-097 R-S1 (a)). CAP-039 criterion 3 tests the rule against an apply line of each, and against the dry runs and ungated lines above.
- **Over-asking.** Accepted where it happens: a dry run or ungated line whose file name or path happens to contain `--approval` asks once, and the core then refuses the approval anyway. Prefix rules per command would ask on every dry run and every status-pack submit (decision Alternatives); this rule does not.
- **A speed bump, not a boundary** (design 11). It does not stop `npx capdesk`, a path-qualified binary, `sh -c '...'`, or quoting that splits the flag text. The core's approval check is the control.
- **Merging into a book's existing `.claude/settings.json`** is the writer's job (CAP-041), not the pure generator's. A book made by `capdesk init` has no such file. The merge rule for an owner's existing file is open (open question O-1 in the design note).

**4. Where the front matter ends (A-039-4, CAP-034 QE G7). Amends ADR-0028 decision 2.**
- The file's first 4 bytes are `---` LF. The front matter ends at the first 5-byte sequence LF `---` LF that starts at byte offset 3 or later. The YAML is the bytes from offset 4 up to and including that first LF.
- With no such sequence, the file is refused ("front matter not closed"). So a file whose closing `---` is its last line, with no LF after it, is refused.
- This is what the CAP-034 checker does now, so no merged test changes. CAP-039's reader follows the same rule, and CAP-039 criterion 8 holds both to the same verdict on a shared fixture set that includes this edge.
- Why refuse: ADR-0028 decision 2 already says LF line ends, and the strict reading is that every line, the closing line included, ends with LF. A role file also needs a body (design 6.4), so a file that ends at its closing line is not a valid role file on any reading. Accepting the edge would add a second closing form to both readers, and a test case, for a file that is wrong anyway.
- No rule on an empty body is added here.

**5. Verifying the ask-rule (V-039-1).**
- **The vendor-docs reading is enough to make CAP-039 ready and testable.** CAP-039's unit test checks the generated rule against the documented semantics: `*` matches any text, the rest is literal, the whole line must match, and leading environment assignments are skipped. That is the meaning of "matches" in criterion 3. The reading is recorded in Context above with its date and the installed version.
- **The effect needs a harness check by QE/E2E before CAP-043**, and it does not block CAP-039. Reason: the failure is silent. A pattern Claude Code reads differently from the docs gives no prompt and no error, and CAP-097 Security R-S1 (a) and CAP-034 Security R1 count on the prompt. The check runs in a fresh book outside the repository (ADR-0005 rule 4), with the generated `.claude/settings.json`, under `claude -p --setting-sources project,local --allowedTools "Bash(capdesk *)"`, and records the version:
  - H1: an apply line with `--approval-file=<path>` is not run, even though the allow rule matches;
  - H2: the same line with `--dry-run` and no approval runs;
  - H3: the quoted `'--approval-file=<path>'` form, and a line with a leading `FOO=1`, are not run;
  - H4: the session start shows no settings warning for the rule.
  How `claude -p` reports an ask it cannot show (denied, or something else) is `UNKNOWN - verify`, and H1 records it. One interactive run confirms that the prompt appears.
- If H1 or H3 fails, the remedy is an amendment of decision 3, then a regenerated golden file.
- The vehicle (a small spike ticket, or a preflight step in CAP-043) is for BA/PM and the Orchestrator to choose.

## Alternatives

- **Capability statement as a file**, for example `.capdesk/capabilities.yaml`. Rejected. It costs the Desk Lead a tool call that can be skipped. It adds a file under `.capdesk/` that the core never reads. Reading it is no more reliable than reading project instructions that are already loaded. Reconsider if CAP-049's headless wrapper needs a machine-readable value; the wrapper can carry its own.
- **Capability statement in the Desk Lead's subagent file or the setup skill.** Rejected. The Desk Lead is the main conversation, not a spawned agent, and the statement is needed before any workflow skill runs.
- **All four design 12.2 capabilities, with `unknown` where unverified.** Rejected. A third value the Desk Lead cannot act on, for two capabilities nothing in M0 reads.
- **Subagent body = the role body, copied.** Rejected for the reasons in decision 2. Its gain is one read the subagent need not make; CAP-002 check 5 shows that read is made.
- **`description` = `job` plus a fixed sentence** such as "Spawned only by the Desk Lead". Not chosen. Whether wording steers Claude's delegation is not verified, and the `job` text carries no "use proactively". If CAP-043 sees the main conversation spawn a capdesk role on its own, this is the first remedy.
- **Prefix ask-rules per gated command**, `Bash(capdesk policy set *)` and five more. Rejected. A prefix cannot tell an apply from a `--dry-run`, or `--kind strategy` from `--kind status-pack`. Every gated item would ask twice, every run would ask on its status-pack submit, an unattended `status` run (CAP-049) would be stopped at its submit, and a global flag before the command would get past the rule. Frequent prompts also teach the owner to click yes.
- **Per-command rules that also require the flag**, such as `Bash(capdesk policy set *--approval*)`. Not chosen. They match a subset of the one rule, miss a global flag placed before the command, and need a generator change for each new gate command. The one rule covers FEAT-010's later gate commands as long as they keep ADR-0012's approval flags.
- **Accept a closing `---` with no final LF.** Rejected in decision 4.
- **Treat the vendor-docs reading as enough for the effect too.** Rejected in decision 5: the failure is silent, and a security review relies on the prompt.

## Consequences

- **CAP-039 (BA/PM fold):**
  - criterion 3 names the one rule, its bytes, and the match and no-match lines of decision 3, under the documented semantics of decision 5;
  - criterion 7 gets `description` = `job` and the pointer body;
  - criterion 8 gets the refusal of the no-LF closing line;
  - a new criterion checks the capability statement's heading and two lines in the generated `AGENTS.md` section;
  - the `AGENTS.md` section holds the subagent sentence of decision 2.
  Size M is `UNKNOWN - verify` until the Tech Lead plans it; the statement adds no file.
- **CAP-042** writes the Desk Lead's step 2.1 against the heading and line of decision 1, absent meaning role-load. Its criterion 4 already covers both adapters.
- **CAP-040** writes the same statement form with Antigravity's values, once CAP-110 verifies them. Its subagent files follow decision 2 if CAP-110 confirms Antigravity's key set. Antigravity prints its permission rules instead of writing them (ADR-0005 rule 5); the printed rule is decision 3's pattern in Antigravity's own syntax, which is `UNKNOWN - verify` until CAP-110.
- **CAP-041** decides how the ask-rule merges into an existing `.claude/settings.json` (O-1). M0's fresh books have none.
- **CAP-043 and NFR-02 (owner: qe-e2e).** In a `claude -p` session a gated apply asks and cannot be answered, so it most likely does not run, whatever `--allowedTools` says, because ask comes before allow. The acceptance runs reach owner gates, so they need a session that can answer a prompt. QE/E2E plans for that, and the H-checks of decision 5 show what `-p` does. An unattended run never applies a gated write (design 11, the `monitor` profile), so CAP-049 is not affected.
- **NFR-01 (owner: tech-lead).** Every new byte is a pure function of the kit: the statement lines are fixed, the subagent file depends on `name` and `job`, and the settings bytes are fixed. The golden test of criterion 1 covers them.
- **NFR-09 (owner: tech-lead).** Unchanged. JSON uses the built-in serializer, and the front matter uses `stringifyBook`.
- **Security.** The ask-rule is still the design 11 tier 2 speed bump. Its reach is wider than a prefix rule on global flags, environment prefixes and compound lines. It is narrower on nothing that can succeed, because a gated write cannot succeed without the approval flag. Security/NFR may re-rate it at CAP-039's gate.
- **Terminal approval mode** (ADR-0012, a later milestone) may record approvals without the flag. Its milestone revisits decision 3.

## Rollback

Every file here is generated and recorded in `.capdesk/install.json`. To change the statement form, the subagent body, or the rule, amend this ADR, regenerate the golden file, and let `update` replace recorded files whose hashes still match (ADR-0005 rule 5). Decision 4 is one comparison in two readers. Moving to accept the no-LF form means editing both readers and the shared fixture, and amending this ADR and ADR-0028.
