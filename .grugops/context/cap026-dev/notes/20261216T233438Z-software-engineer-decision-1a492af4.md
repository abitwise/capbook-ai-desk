---
id: 20261216T233438Z-software-engineer-decision-1a492af4
kind: decision
by: software-engineer
at: 2026-12-16T23:34:38.423Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - cap026-dev
  - ADR-0032
  - ADR-0008
  - 7fc52845
  - 20261215T075844Z-tech-lead-decision-a6305e8f
supersedes: 
seal: sha256:aa005cbaacb8384b5a03adb03d15575ee4e68388d89deb293c8e49b9ee509052
---

# Software engineer (cap026-dev): CAP-026 choices and deviations from the Tech Lead plan (a6305e8f)

Head 7fc52845 on grugops/ticket-to-pr-CAP-026, cut from fdc9d3db.

The plan's four open choices:
1. Builder interface (`src/core/context/builders.ts`). A builder owns its record kinds (`kinds`), so there is one registry, `BUILDERS`, and no separate `KINDS`. `showCommand` takes builders. ADR-0032 says "no registered builder declares the kind"; a second list could drift from the first. `sections(input)` and `prices(input)` return a value or a refusal, so a builder's read fault passes through with its own code. A section is a list of parts, each naming the heads it needs, so the fixed "Not available" lines replace only that part.
2. `--subject`: the flag type is widened to one exported `FlagValues` (string, boolean, string[] or undefined) in `src/cli/commands.ts`, used by `main.ts`. No call site outside those two files changed.
3. Run library: `storePack(root, asOf, ctx, id, build, opts)` beside `addToRun`. `addToRun` and `changeRun` are unchanged. `build` takes no manifest argument: no builder needs one yet (CAP-027 may).
4. `show` text mode prints the section alone.

Deviations:
- Case (c), A then B then A: the plan decides from an earlier `roles[]` entry. The code reads the file at the path, bounded by the pack's size, and leaves it out of the change set when its hash is the pack id. ADR-0032 decision 4b and the ticket both state the rule that way ("a file with exactly the built bytes is already at its path"). The two differ only when a ledgered file exists with no entry; a test covers it.
- `packFile` sits beside `manifestFile` in `src/core/run/manifest.ts`, so the E-5 comment cites that line, not `src/core/context/`.
- T3: no work. `mdInline` and `mdFence` are CAP-030's, unedited.
- The guard also refuses a section whose kind its builder does not declare, or whose argument that kind refuses: `show` could never resolve such a record.
- `PACK_UNDEFINED` carries role, workflow and workflows in `data` with a fixed message (NFR-14), so text mode does not show the list. The plan rules out `refusalText`.
- The `FILE_MODIFIED` row of docs/commands.md is unchanged: "every command that reads a head" already covers `context`, and its manifest fault is in the new section. A longer cell there would re-pad the whole table and collide with CAP-025.
