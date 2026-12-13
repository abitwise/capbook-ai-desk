---
id: 20261213T104707Z-architect-design-decision-f6c437ad
kind: decision
by: architect-design
at: 2026-12-13T10:47:07.597Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-040
  - CAP-041
  - ADR-0005
  - ADR-0002
  - ADR-0031
  - NFR-01
  - NFR-09
  - 20261213T104146Z-tech-lead-decision-1f9ec9a4
  - 20261213T131500Z-orchestrator-decision-9ee2f7f9
  - memory-bank/50-decisions/ADR-0005-adapter-output-location.md
supersedes: 
seal: sha256:e13d0d5ef925dfe7283ed338e2619c8da2cfc1097b6d5d3e6e6fa74965ff8c12
---

# Architect: D-039-1 ruled. The generator lives in `src/core/adapters/`, tier (a) as it stands; no existing-test edit (option B)

Routed by Orchestrator note 9ee2f7f9; gap from Tech Lead decision 1f9ec9a4. Full text: ADR-0005 rule 1 and Alternatives, marked "(cap-039-arch2)". ADR-0002 does not change. Nothing here is one-way: no code exists yet, and a folder or tier move later is a rename plus one amendment. No owner question.

## Ruling
- **Folder:** `src/core/adapters/`. Files: `kit.ts` (kit types, the ADR-0031 decision 4 end rule, the ADR-0028 role reader shared by every harness) and `claude-code.ts` (CAP-039); `antigravity.ts` later (CAP-040).
- **Tests:** `test/core/adapters/role-reader.test.ts` and `test/core/adapters/claude-code.test.ts`. The golden stays `test/golden/adapters/claude-code.golden.txt` (ADR-0005 rule 3). So the plan's `<gen>` = `src/core/adapters`, `<tdir>` = `test/core/adapters`.
- **Lint and checker tier:** tier (a), the existing `src/core/**` blocks. No new eslint block, no edit to `dataOnlyTier` or `checkSrc`. **Existing-test edits for the owner: none** (the Tech Lead's E-1 does not arise).
- **Import rule (review-enforced, tier (a) does not check it):** `kit.ts` and each `<harness>.ts` import only each other, `src/core/model/` (`parseBook`, `stringifyBook`, `byCodeUnit`), `src/core/codes.ts` and `src/core/result.ts`, and bare `yaml` (`Lexer`). No `node:` specifier. No other `src/core` folder, `src/core/book` included. Direction: `src/core/book` (CAP-041 writer) imports the generator, never the reverse.
- **CAP-041 command module:** may sit in `src/core/adapters/` like `src/core/compute/command.ts`; the import rule binds the generator files by name, and the command does disk/git work through `src/core/book`.

## Tradeoff
- **Chosen (B, tier (a)).** Zero test edits, the CAP-041 writer can import it, and rule 1's clock/env/argv/cwd/randomness/host-global bans apply as they stand, which is what NFR-01 needs. Cost: "no I/O" (disk, git, `process`) rests on review plus the Map-in/Map-out signature, as for the CSV reader and positions diff in tier (a).
- **Rejected A (`src/adapters/`).** Outside every rule 2 tier, so no determinism ban until a new lint block; ADR-0002 layout amendment and an owner-signed `checkSrc` edit; and `src/core/book` could not import it, so the thin CLI would carry the glue (ADR-0007).
- **Not chosen now: tier (b) for the folder.** Makes "no I/O" mechanical. Costs an ADR-0002 amendment, an owner-signed `dataOnlyTier` edit plus the tier (b) eslint glob, and keeping any command module out of the folder. **Trigger to move:** a generator file needs an import outside the rule above, or Security/NFR asks at the CAP-039 gate.
- **Rejected: inside `src/core/model/`.** Wrong domain; tier (c) Math bans guard nothing here.

## W-1 (the Tech Lead's AGENTS.md section text)
No objection; accepted as written. It keeps both headings at one level (ADR-0031 decision 1), puts the subagent sentence before the Desk Lead line, holds no comment besides the two marker lines and never names them (ADR-0005 rule 5, gf-arch74), and its first line gives the ADR-0005 rule 4 session check a phrase to ask for. The golden fixes the bytes.

## NFR
- NFR-01 (owner: tech-lead): determinism bans apply mechanically through tier (a); purity by review and the tests' no-disk calls. Criterion 1's golden is unchanged.
- NFR-09 (owner: tech-lead): unchanged; no new dependency.

## Hand-offs
- **Tech Lead:** set `<gen>` = `src/core/adapters`, `<tdir>` = `test/core/adapters`; E-1 none. F2 = 0 and your option B sum of 8 (senior) should stand; re-score and move In Design → Ready for Dev. The CAP-039 ticket's scope line 20 still says `src/adapters/`; fix it in the re-plan (or route to BA/PM).
- **Docs corrected here:** memory-bank/30-architecture.md module list and memory-bank/greenfield-plan.md section 4 tree now show `src/core/adapters/`.
- **CAP-040, CAP-041:** follow ADR-0005 rule 1 (cap-039-arch2).
