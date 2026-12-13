---
id: 20261213T130917Z-security-nfr-observation-ad8cd6fe
kind: observation
by: security-nfr
at: 2026-12-13T13:09:17.970Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-041
  - CAP-043
  - ADR-0031
  - ADR-0012
  - ADR-0005
  - ADR-0028
  - NFR-01
  - NFR-02
  - NFR-09
  - NFR-14
  - branch:grugops/ticket-to-pr-CAP-039
  - commit:9beae704
  - branch:grugops/qe-CAP-039
  - commit:1e36a425
  - 20261213T132000Z-orchestrator-decision-18805a45
  - 20261213T130256Z-qe-e2e-claim-6ca38025
  - src/core/adapters/kit.ts
  - src/core/adapters/claude-code.ts
supersedes: 
seal: sha256:a54f13dfb3826b66beeefd3f3f3b1bd697735ea5d3183c218a695f421f5403fb
---

# Security/NFR: CAP-039 evidence, L1 checklist, NFRs reviewed, accepted risks (cap039-sec, 2026-12-13)

Reviewed dev 9beae704 (worktree /tmp/capdesk-cap039) plus QE 1e36a425 (/tmp/capdesk-cap039-qe). Config: lean, ASVS L1, `block_on: high`, `compliance_regime: []`. No code edited. One probe run (below); no full suite.

## Evidence
- **Diff scope.** 6 files, exactly the plan's list. No package.json change, no new dependency. src has no eval. vm/transpile and `execFileSync` (argv array, no shell) appear only in tests, on the repository's own text (CAP-063 precedent).
- **Generator inputs are allowlisted.** `name` must match the kebab regex and equal the file stem, so agent paths and the pointer text are safe. `job` must be one line of printable ASCII. The `capdesk <cmd>` RegExp is built only after the command passes the `M0_COMMANDS` allowlist, so there is no regex injection or ReDoS. YAML output goes through `stringifyBook`, JSON through `JSON.stringify` of a constant. QE round-trips `description` for YAML-significant characters.
- **The ask-rule's premise holds in the CLI.** `--approval` and `--approval-file` are long-only `parseArgs` options (src/cli/main.ts lines 54-55). There is no short alias, Node parseArgs does not abbreviate, and no env or config approval exists. So every gated write that succeeds carries the literal `--approval` (ADR-0012 `APPROVAL_REQUIRED` otherwise). The kit writes only bare `capdesk ... --approval-file '<approval>'` (kit/roles/desk-lead.md lines 77-81), the form the rule matches.
- **Vendor docs, read 2026-12-13** (code.claude.com/docs permissions and permission-modes; installed 2.1.346; not run on a harness):
  - "Tools matched by an explicit ask rule" are on the list of actions no mode auto-approves, `bypassPermissions` included. In auto mode, content-matched ask rules "fall back to a permission prompt".
  - `dontAsk` and `-p` runs deny an ask-matched call instead of prompting. That fails closed.
  - Ask rules apply to any subcommand of a compound line, e.g. `cd /tmp && git clean -f`, "even in auto mode".
  - `.claude` is a protected path: writes prompt in default/acceptEdits, go to the classifier in auto, and are allowed in `bypassPermissions`.
  - The docs say a deny or ask rule "isn't a security boundary around the program".
- **G3 probe** (scratch vitest file in the dev worktree, run once under taskset/timeout, then deleted; worktree clean). The generator's output paths were fed to the guarded writer's `spellingFault` (src/core/book/paths.ts):
  - refused: `../escape.md`, `../../.claude/settings.json`, `/etc/x` (each `..`/empty segment); `a\..\b.md` (backslash); `.git/hooks/pre-commit` (inside .git); `roles/../x.md`.
  - accepted: `.claude/skills/capdesk-../SKILL.md` and `.../capdesk-Bad Name/SKILL.md`. Each is one segment inside `.claude/skills/`, so nothing escapes the book.
  - `diskFault` also refuses any symlink on the path.

## ASVS L1 (filtered), evidence for each applicable item
- V1.2.3 output encoding (JSON/YAML): PASS. Constant JSON plus `stringifyBook`; QE criterion 7 escape tests.
- V1.2.5 OS command injection: PASS. The generator runs nothing, and tests use argv arrays.
- V1.3.2 no eval: PASS. None in src; tier (a) lint applies (ADR-0005 rule 1, cap-039-arch2).
- V2.1.1 / V2.2.1 input validation: PASS for role and skill front matter (ADR-0028 rules, whole-kit refusal, nothing partial; 52+47+38 tests). Kit paths are not validated (G3; see R2).
- V5.3.2 file paths from trusted data: PASS for CAP-039. There is no file operation; the kit comes from `git ls-files -- kit` of this repository. Holding this on disk is CAP-041's job (R2).
- V8.2.1 / V8.3.1 authorization: no new gap. The core enforces that an approval is present at the trusted layer (ADR-0012). Whether the owner really wrote it cannot be enforced (ADR-0012 "the record is the Desk Lead's declaration"). The ask-rule adds a speed bump on top of that and replaces no control (R1).
- V15.1.1 / V15.2.1 components: PASS, no new dependency (NFR-09).
- All other L1 items (HTTP, cookies, CORS, sessions, passwords, tokens, OAuth, crypto, TLS, uploads, SQL, XML): N/A, because the change has no such surface.

## NFRs reviewed
- **NFR-01: PASS.** Tier (a) determinism bans, the golden file, and QE's reversed/rotated input Map giving identical bytes with no input mutation.
- **NFR-09: PASS.** No new dependency.
- **NFR-02: not decidable here, `UNKNOWN - verify`.** Two live-harness silent failure modes remain: the ask-rule effect (H1-H4) and double-quoted front-matter keys (G4/H5). Both are routed to the CAP-043 preflight. `-p` denying a gated apply is an operability point, already handed to QE by the Architect (67b07574).
- **NFR-14: no CAP-039 exposure,** since there are no writes. It applies at CAP-041 (R2).
- **Failure signals.** A generator failure is a structured refusal `{file, key, reason}`; CAP-041 maps it to a code. The live-harness failures leave no log by nature, which is why the preflight exists.
- **Performance and availability:** n/a in config. The kit is a bounded first-party input.

## Accepted risks (each with a named owner)
- **R1 (LOW; owner architect-design, ADR-0012 / ADR-0031 d3).** The ask-rule is a speed bump. The forms that slip past it are not the forms the kit writes; reaching them takes a deliberate evasion:
  - other invocations: `npx capdesk`, a path-qualified binary, `sh -c '...'`, `node dist/cli/index.js`;
  - a flag the shell assembles: `--appro''val`, or `$VAR` holding the flag;
  - an agent in `bypassPermissions` (or auto, if its classifier allows) editing `.claude/settings.json` to drop the rule.
  The control remains the core approval check plus after-the-fact detection: ledger approval record, hash chain, git, and `doctor` drift once CAP-041 records the settings hash. Whether `doctor` reports a changed `.claude/settings.json` is `UNKNOWN - verify` at CAP-041.
- **R2 (G3, LOW; owner tech-lead for the CAP-041 plan).** Kit paths and workflow folder names are not validated in the generator. Default L1 V5.3.2 would be high if they reached a write unchecked. Overridden to LOW because CAP-039 has no write and its only kit source is this repository's tracked `kit/`; the probe shows the guarded writer refuses every escaping form. **Condition on CAP-041:** every generated path goes through the guarded writer's `pathProblems` (PATH_REFUSED, nothing written), with a test that feeds a `../` kit key and asserts the refusal. A generator-side check is not required.
- **R3 (compound line untested in unit, INFO; owner qe-e2e for the CAP-043 preflight).** A unit test here could only test our own model of Claude Code's command splitter. The docs state the behavior explicitly. Ask: add one compound line, e.g. `cd <book> && capdesk policy set <file> --run <id> '--approval-file=<path>'`, to the H3 live check. That is the form an agent is likely to use. In the interactive check, also note whether a "don't ask again" answer stops the next prompt (docs: ask outranks allow, so it should not; `UNKNOWN - verify`).
- **R4 (INFO; owner architect-design, ADR-0031 d2).** Subagents inherit every tool (`tools` cut). This creates no new exposure, because they hold the same tools as the main conversation, and the ask-rule applies to their Bash calls too (`UNKNOWN - verify` live).
