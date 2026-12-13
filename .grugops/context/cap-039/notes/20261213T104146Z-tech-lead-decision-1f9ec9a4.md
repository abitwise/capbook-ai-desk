---
id: 20261213T104146Z-tech-lead-decision-1f9ec9a4
kind: decision
by: tech-lead
at: 2026-12-13T10:41:46.349Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - ADR-0002
  - ADR-0005
  - ADR-0028
  - ADR-0031
  - ADR-0012
  - CAP-034
  - CAP-040
  - CAP-041
  - CAP-042
  - CAP-036
  - NFR-01
  - NFR-09
  - 20261213T122000Z-orchestrator-decision-61484dde
  - 20261213T104054Z-tech-lead-observation-25a32ce8
  - memory-bank/plans/tickets/CAP-039.md
supersedes: 
seal: sha256:e563fcd4d427fb56db9921dc919f26032fc39b70557db43ad4e5bb01dcea10e2
---

# Tech Lead: CAP-039 scored; F2 = 2, so not dispatchable; Ready to In Design for one layout question (D-039-1)

Routed by Orchestrator note 61484dde. Facts are in observation 25a32ce8. Rubric: agent-factory/checklists/complexity-rubric.md. Mapping rule 2 fired: F2 = 2 is not dispatchable, so the ticket goes to In Design for the Architect. Everything else is planned below, so once the Architect answers, re-planning is one line.

## Gap for the Architect: D-039-1, where the generator lives (blocking)
ADR-0005 rule 1 says `src/adapters/<harness>.ts`. ADR-0002 rule 2 (gf-arch15) says a new top-level folder under `src/` "needs an amendment here", and the merged test/build/src-layout.test.ts refuses any tracked file outside `src/index.ts`, `src/cli/` and `src/core/`. The folder also decides which lint tier governs the generator, and whether CAP-041's `src/core/book` writer can import it. That is a structural decision, so the Tech Lead does not make it. The options seen, with their plan cost:
- **A. `src/adapters/`, as ADR-0005 says.** Needs:
  - an ADR-0002 amendment: the layout line, a lint tier for the folder (with no tier, none of the clock, locale, `process` or `node:fs` bans apply, and the NFR-01 argument then rests on review), and the import rule for the folder;
  - an owner-signed edit of test/build/src-layout.test.ts (`checkSrc` layout condition), and an `eslint.config.js` block;
  - `src/cli` calls the generator and passes the file set to the core writer (CAP-041).
- **B. A folder under `src/core/`, for example `src/core/adapters/`.** Needs:
  - an ADR-0005 rule 1 path amendment only;
  - tier (a) bans apply as they are, and there is no existing-test edit;
  - if the Architect wants the stricter data-only tier (b), `dataOnlyTier` in src-layout.test.ts and the eslint glob change, which is an owner-signed test edit;
  - the CAP-041 writer can import it.
- Optional, not blocking, in the same round: object to the section wording W-1 below if it oversteps ADR-0031.

## Scores (F1-F6)
Below, `<gen>` is the folder D-039-1 fixes and `<tdir>` the matching test folder.
- **F1 = 2.** The plan has 6 files: `<gen>/kit.ts`, `<gen>/claude-code.ts`, test/helpers/file-records.ts, `<tdir>/role-reader.test.ts`, `<tdir>/claude-code.test.ts` and test/golden/adapters/claude-code.golden.txt. Option A adds src-layout.test.ts and eslint.config.js.
- **F2 = 2.** The approach needs design (D-039-1): the folder, its lint tier and its import rule. After the answer, F2 = 0, because the files, changes and cases are named below.
- **F3 = 2.** Tags: security (the ask-rule is the design 11 tier 2 speed bump that CAP-097 R-S1 (a) and CAP-034 R1 count on), test integrity (criterion 8 runs the merged CAP-034 checker; option A edits a merged test), and config (the generated `.claude/settings.json`).
- **F4 = 1.** A new mix of known patterns. Precedents: `stringifyBook` and `parseBook` (src/core/model/yaml.ts), the hand-checked golden (test/cli/compute-golden.test.ts), and the transpile-and-run checker load (test/build/src-layout-qe.test.ts). There is no generator precedent and no new dependency.
- **F5 = 2.** New fixtures: fixture kits as `=== <path> ===` records (criteria 6, 8, 9) and a new golden file.
- **F6 = 1.** Zero callers today (grep). The golden file couples every later kit edit (CAP-036/037/038, CAP-042's desk-lead.md wording) and CAP-040/041 to this output.
- **Sum 10 now**: not dispatchable (rule 2). After D-039-1: **8 under option B**, which is rule 6, **senior**, adapter `grugops-software-engineer-senior`. Option A is 8 to 9 (F6 may become 2 because a shared rule changes), still senior. Size M stands, not XL, so no split.

## Fixed wordings (the golden file fixes the bytes)
- **Criterion 7, pointer paragraph.** ADR-0031 decision 2's wording, unchanged, on one line:
  `You are the capdesk <name> role. Before anything else, read the file `.capdesk/kit/roles/<name>.md` in full and take on that role. Follow its procedure, its bar and its stop conditions exactly.`
- **Criterion 11, the sentence (exactly once):**
  `A capdesk subagent follows its own role file, and only the main conversation acts as the Desk Lead.`
- **W-1, the whole `AGENTS.md` file the generator emits for a fresh book** (merging into owner text is CAP-041's job). Each line ends with LF:
  ```
  <!-- capdesk:begin adapter -->
  ## Capbook AI Desk

  This directory is a Capbook AI Desk book.

  A capdesk subagent follows its own role file, and only the main conversation acts as the Desk Lead.

  If you are the main conversation, you are the Desk Lead. Before anything else, read the file `.capdesk/kit/roles/desk-lead.md` in full and take on that role.

  ## Capability statement

  - Can spawn subagents: yes
  - Can run headless: yes
  <!-- capdesk:end adapter -->
  ```
  The sentence comes before the Desk Lead line, so a subagent reads it first. Both headings are at one level: "the section's own heading level", ADR-0031 decision 1.
- `CLAUDE.md` is `@AGENTS.md` and an LF. `.claude/settings.json` is ADR-0031 decision 3's bytes.

## Dev tasks (paths use `<gen>` and `<tdir>` until D-039-1)
**T1 `<gen>/kit.ts`: kit types, front-matter end rule, ADR-0028 role reader.**
- Types:
  - `KitFiles = ReadonlyMap<string, string>`, kit-relative path to UTF-8 text;
  - `FileSet = ReadonlyMap<string, string>`;
  - refusal `{ ok: false; file: string; key: string | null; reason: string }`, where `file` is the kit-relative path.
- The refusal is not a CODES entry. Criterion 6 allows "or CAP-041 maps it to the CLI". CAP-041 names the code when `adapter generate` first emits it, so CAP-039 does not touch codes.ts or docs/commands.md.
- `readRoles(kit)` returns `{ ok: true; roles: { name; job }[] }` or the first refusal, and nothing partial. It applies every ADR-0028 rule:
  - no BOM, no CR;
  - the front matter ends at the first LF `---` LF at offset 3 or later, else "front matter not closed" (ADR-0031 decision 4);
  - no comment, anchor, alias or tag (yaml `Lexer`);
  - `parseBook` succeeds and gives a map;
  - every string value is double-quoted;
  - block style only, plain `true`/`false`, and a plain decimal integer budget (ADR-0028 decision 2, as role-files-qe.test.ts reads it);
  - exactly the 7 keys, in order;
  - `name` is kebab-case and equals the stem;
  - `job` is printable ASCII with no leading or trailing space;
  - `workflows` and `core_commands` are non-empty, unique lists sorted by code unit;
  - every `core_commands` entry is on an `M0_COMMANDS` constant (22 entries, a copy of the checker's), and the body uses it as `capdesk <cmd>`;
  - `web` is a boolean, `effort` is low, medium or high, and `pack_budget_bytes` is a positive integer.
- Tests in `<tdir>/role-reader.test.ts`:
  - **Given** the CAP-034 `VALID` text as `roles/desk-lead.md`, **when** read, **then** ok, with the name and job.
  - **Given** fixture kits with (a) `effort` missing, (b) an extra `core-commands` key, (c) `web: "false"`, (d) `effort: "max"`, **when** read and generated, **then** each gives no file set, and its refusal names `roles/desk-lead.md` and the key `effort`, `core-commands`, `web` or `effort` (criterion 6).
  - **Given** a fixture set that holds `VALID`, each of the 28 CAP-034 negative cases, the no-LF closing file and a closing-LF-plus-body file, **when** both `readRoles` and the CAP-034 `roleFileProblems` judge each file, **then** the verdicts agree on every file. The checker is loaded by the src-layout-qe.test.ts method (slice role-files.test.ts from `const KEYS` to the end of `roleFileProblems`, transpile it, run it with `yaml` and `parseBook` passed in). The no-LF case gives "front matter not closed" from both, and the refusal names the file (criterion 8).
  - **Given** the checker's `M0_COMMANDS`, loaded the same way, **then** it equals the generator's constant.
  - **Given** `web: False`, `pack_budget_bytes: 12288.0` or a flow list, **then** the reader refuses each, as role-files-qe.test.ts does. A name that differs from the stem is refused with key `name`. A listed command the body never uses is refused with key `core_commands`.

**T2 `<gen>/claude-code.ts`: `generateClaudeCode(kit)` returns `{ ok: true; files: FileSet }` or a refusal.** The file set, sorted by `byCodeUnit`:
- `AGENTS.md` (W-1), `CLAUDE.md`, `.claude/settings.json`;
- `.claude/agents/capdesk-<name>.md` per role: `---` LF, then `stringifyBook({ name: "capdesk-<name>", description: job })`, then `---` LF, an empty line, the pointer paragraph and an LF;
- `.claude/skills/capdesk-<w>/SKILL.md` per `workflows/<w>/SKILL.md`: the front matter rewritten to `{ name: "capdesk-<w>", description }` and the body copied unchanged. A skill whose front-matter keys are not exactly `name` and `description` is refused with file and key;
- `.capdesk/kit/<path>` for every kit file, byte-identical.

**T3 test/helpers/file-records.ts.**
- `toRecords(files)` writes `=== <path> ===` LF followed by the text, for each file in order. It throws on text that does not end with LF, and on a line shaped like a record header.
- `fromRecords(text)` reads the records back. T1, T4 and T5 use both.

**T4 test/golden/adapters/claude-code.golden.txt.**
- `toRecords` of the real-kit file set, written once from a local run that is not committed. There is no update flag.
- Checked by hand against criteria 3, 4, 5, 7, 10 and 11 before commit, as in compute-golden.

**T5 `<tdir>/claude-code.test.ts`.** The real kit is read via `git ls-files -z -- kit`.
- **C1.** Generated twice: both equal the golden, byte for byte.
- **C2.** `git ls-files --cached --others --exclude-standard` shows no `.claude/` or `.agents/` path and no `SKILL.md` outside the root factory dirs and `kit/workflows/`.
- **C3.**
  - The settings bytes are exact.
  - A test-local matcher reads `*` as any text and the rest as literal, anchors the whole line and skips leading `NAME=value` assignments.
  - It matches the 16 apply lines (8 commands, each with `--approval <text>` and with `'--approval-file=<path>'`), the global-flag line and the `FOO=1` line.
  - It matches none of the 8 no-approval lines.
- **C4.** No `CLAUDE.md`, `AGENTS.md` or `GEMINI.md`, and no `.claude` or `.agents` directory, under `.capdesk/`.
- **C5.** The only HTML comments are the two marker lines. Neither `capdesk:begin` nor `capdesk:end` appears between them.
- **C7.**
  - Exactly 5 agent files.
  - The keys are `name` then `description`, and the `description` equals `job`. There is no `tools` or `model` key and no kit key.
  - Each file has its own role's path and no other role's path.
  - No non-empty line of the role body appears in it.
- **C9.** On a fixture kit with `workflows/<w>/SKILL.md`, the output is `.claude/skills/capdesk-<w>/SKILL.md` with exactly `name` (`capdesk-<w>`) and `description`.
- **C10.**
  - Exactly one `Capability statement` heading.
  - Its `- ` lines are exactly the two lines, in order.
  - Neither unwritten capability line appears.
  - No path contains `capabilit`.
- **C11.** The fixed sentence appears exactly once, outside any comment.

## Existing-test edits for the owner to sign
- Option B (inside the existing `src/core` tier (a)): **none**. Criterion 8 runs the merged checker without editing it, by the CAP-063 QE method.
- Option A, or option B with the data-only tier (b): **E-1** in test/build/src-layout.test.ts. The `checkSrc` layout condition, or `dataOnlyTier`, gains the new folder, worded by the Architect's amendment. No case is removed. The owner signs it by name before In Development (`test_integrity: block`).

## Local-run budget (AGENTS.md limits, kept to the minimum)
- Every vitest run is a single file under `taskset -c 0 timeout 300`.
  - The two new test files: at most 8 runs between them.
  - Once each at the end: test/kit/role-files.test.ts, test/kit/role-files-qe.test.ts, test/build/src-layout.test.ts, test/build/orphan-tests.test.ts and test/build/invisible-chars.test.ts.
- At most 2 runs each of `npm run typecheck` and `npx eslint <changed files>`.
- No `npm run build`.
- **No full-suite run by the engineer.** The one gate run (`--maxWorkers=1`, `taskset -c 0`, 5400 s kill bound) belongs to the gate step.

## Scope, dropped options, floor
- **Scope:** criteria 1-11, in the files above.
- **Dropped (not asked):**
  - the subagent keys `tools`, `model` and `effort`;
  - the two unwritten capability lines;
  - a `description` suffix;
  - the settings merge, the `CLAUDE.md` append and the `AGENTS.md` merge (all CAP-041);
  - `adapter generate`, `install.json` and a CODES entry for the refusal (CAP-041);
  - Antigravity (CAP-040);
  - the headless launch recipe (design 12.2 item 4);
  - a TZ/locale spawn matrix (the generator is pure, and CAP-041's command gets the matrix);
  - a golden update flag;
  - an export from src/index.ts;
  - listing every problem (the reader returns the first refusal);
  - a skill `name` equal to the folder name check.
- **Floor (never cut):**
  - the whole-kit refusal with no partial file set (criteria 6 and 8; the trust-boundary validation);
  - the exact ask-rule bytes and the matcher test (criterion 3; security);
  - no discoverable harness file in this repository (criteria 2 and 4);
  - no marker name or comment text in the section (criterion 5);
  - determinism (criterion 1);
  - no new dependency (NFR-09).

## Items for BA/PM (not blocking)
- **Criterion 2:** read word for word, it fails once CAP-036 adds `kit/workflows/<w>/SKILL.md`. The plan exempts `kit/workflows/`, because ADR-0005 rule 3 says "discoverable". BA/PM may reword it.
- **Criterion 8:** "No merged CAP-034 test changes" holds with the CAP-063 QE method.

## Next
CAP-039 moves Ready → In Design. Architect: D-039-1, then the Tech Lead sets `<gen>` and `<tdir>`, confirms F2 = 0 and moves the ticket In Design → Ready for Dev. Do not cut a branch. The owner decides when it starts.
