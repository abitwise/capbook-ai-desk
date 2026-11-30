# ADR-0005: Where generated harness adapter output goes (O-14)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). Every per-harness path below is a design §12 fact dated 2026-11-27 and stays `UNKNOWN - verify` until the harness spike (greenfield plan §7 slice 1) checks it against the vendor docs and `--help`.

Amended 2026-11-27 (subtask gf-arch4). Rule 4 is corrected for owner decision 9 (context `owner-decisions`: the example ships inputs, and setup builds the book) and for `init` refusing a non-empty directory (CAP-007). Rule 7, the install order, is added. ADR-0020 adds `init --dispatch`. The edited text is marked "(gf-arch4)".

Amended 2026-11-27 (Architect/Design, subtask gf-arch13), answering System Analyst SA-Q47 (context `gf-analysis6`): rule 2 is brought in line with the ADR-0026 refusal order. A non-book target is `NOT_A_BOOK`, a book with a missing config is `CONFIG_INVALID`, and `ADAPTER_TARGET_REFUSED` is narrowed to a target inside a grugops-governed repository, checked first in step 3 after the config check. The marker is narrowed too: `.grugops/` alone matched the grugops kit home `~/.grugops/` and so refused every book under the home directory. Rule 7's first bullet follows. The edited text is marked "(gf-arch13)".

Amended 2026-11-29 (Architect/Design, subtask gf-arch26). Confirms CAP-008 reading R2 (context `cap-008`, note 20261129T000235Z-tech-lead-decision-6bcd448b), the shape doctor reads in `.capdesk/install.json`, with two clauses taken from the ledger's `files` rule. The line is under rule 5, marked "(gf-arch26)".

Amended 2026-11-30 (Architect/Design, subtask gf-arch71). The generator reads the kit role files' front matter under ADR-0028: seven keys, all required, no others. It refuses a kit that breaks them and writes nothing. Rule 1 gains one line marked "(gf-arch71)".

## Context

This repository is built by a grugops factory whose own instruction files sit at the repo root: `AGENTS.md`, `CLAUDE.md`, `.claude/agents/`, `.claude/skills/`, `.claude/settings.json`, `.agents/agents/`, `.agents/skills/`. The product generates the same kind of files for a user's book (§12.2). Harnesses load instructions by walking directories: Claude Code reads `CLAUDE.md` from the working directory and its parents and picks up nested `CLAUDE.md` and `.claude/` content in subdirectories it works in. So product adapter output anywhere under this repo would be mixed with the factory's instructions (the factory's `CLAUDE.md` tells an agent to act as the grugops Orchestrator), and factory agents working on `examples/book/` would load the desk's roles. Separately, Claude Code has built-in slash commands named `/status` and `/init`, which collide with the design's workflow names `status` and (conceptually) `setup`.

## Decision

1. **Generator is pure.** `src/adapters/<harness>.ts` maps the kit to a file set (`path → bytes`) with no I/O. One writer in `src/core/book` applies it. (gf-arch71) It reads each role file's front matter under ADR-0028. It maps those kit keys to each harness's own subagent keys, so the kit keys never appear in a harness file as they are.
2. **Output only into a book, never into this repository.** ~~The writer refuses (exit 2, `ADAPTER_TARGET_REFUSED`) unless the target directory contains `.capdesk/config.yaml`, and refuses if the target **or any ancestor up to the filesystem root** contains `.grugops/`. It warns (not refuses) when an ancestor contains `AGENTS.md` or `CLAUDE.md`, because those would also be loaded.~~ (gf-arch13) `adapter generate` follows the ADR-0026 refusal order, and three refusals together keep output out of anything that is not a book:
   - **Not a book.** A target without `.capdesk/ledger.jsonl` is `NOT_A_BOOK` (exit 2) at step 2, like every command. That covers this repository's root and every non-book directory in it.
   - **No config.** A book whose `.capdesk/config.yaml` is missing or invalid is `CONFIG_INVALID` (or the field's code) at the config check. `adapter generate` skips step 2a (ADR-0011), so the deleted file is not reported as `OUT_OF_BAND_PENDING` first.
   - **Inside a grugops-governed repository.** The writer refuses with exit 2 `ADAPTER_TARGET_REFUSED` when the target **or any ancestor up to the filesystem root** holds both a `.grugops/` directory and a version-control marker `.git` (a directory, or a file as in a git worktree). `file` names that directory. This is the first command check of step 3, right after the config check, so it runs under the lock and before anything is written.
   - A `.grugops/` with no `.git` beside it does not refuse. The grugops kit installs to `~/.grugops/` in the user's home directory, which is normally not a repository, so the old marker refused every book under the home directory (measured on the development host on 2026-11-27: `~/.grugops/` exists, and `~` holds no `.git`). This repository has both markers at its root, and `.grugops/` is tracked, so each of its worktrees has both too.
   - The same ancestor walk warns (not refuses) when an ancestor contains `AGENTS.md` or `CLAUDE.md`, because those would also be loaded. The warnings go in `warnings[]` whenever the walk runs, so they come with a success and with `ADAPTER_TARGET_REFUSED`. An earlier refusal means no walk and no warnings.
3. **The committed example book carries no adapter output.** `examples/book/` holds book data only. Golden tests of adapter output are stored as one text file per harness, `test/golden/adapters/<harness>.golden.txt` (records of `=== <path> ===` followed by the bytes), so no `SKILL.md`, `AGENTS.md` or agent file with a discoverable name exists anywhere in this repo outside the factory's own.
4. **Acceptance and conformance runs use a fresh book outside the repo.** ~~A script copies `examples/book/` to a new directory under the OS temp dir (or a path the maintainer names, checked by rule 2), runs `git init`, `capdesk init`-level checks and the adapter generator there, and launches the harness with that directory as its working directory.~~ (gf-arch4) A script creates a new empty directory under the OS temp dir, or at a path the maintainer names, checked by rule 2. It runs `capdesk init` there (with `--dispatch role-load` for the forced run, ADR-0020) and then `capdesk adapter generate --harness <h>`. Only then does it copy the example inputs (owner decision 9: the synthetic broker CSV and prices; the preset ships in the kit) into the book's `.capdesk/scratch/inputs/`. That path is git-ignored and ignored by `doctor` (ADR-0004), so the copy neither blocks writes nor makes `doctor` exit 2 at the end of setup. Inputs are copied after `init` because `init` refuses a non-empty directory (CAP-007). Prices enter the book through `prices set`, never by copying files into `prices/`, because an untracked file there blocks every write (ADR-0011). The script then launches the harness with the book as its working directory. User-level harness configuration (for example `~/.claude/`) still applies; the run records it, and whether a clean profile is needed per harness is `UNKNOWN - verify` in the spike.
5. **Layout inside a book (M0).** Command: `capdesk adapter generate --harness claude-code|antigravity [--book <dir>]` (packaging per harness is O-7, M6).
   - Kit copy: `.capdesk/kit/` (charter, roles, workflows, templates, presets), read-only by convention; role-load mode reads role files from here (§12.4 "install the kit into the book").
   - Shared: an `AGENTS.md` section between `<!-- capdesk:begin adapter -->` and `<!-- capdesk:end adapter -->`; text outside the markers is the owner's and is never touched (FR-24).
   - Claude Code: `CLAUDE.md` containing only `@AGENTS.md` when absent (an existing one gets the same line appended inside markers); `.claude/skills/capdesk-<workflow>/SKILL.md`; `.claude/agents/capdesk-<role>.md`; ask-rules merged into `.claude/settings.json` for the gate commands (§11).
   - Antigravity CLI: `.agents/skills/capdesk-<workflow>/SKILL.md`; `.agents/agents/capdesk-<role>.md`; permission rules are user-level only (§12.3), so the generator prints them instead of writing them.
   - Every generated file and its SHA-256 is recorded in `.capdesk/install.json` (kit version, core version, harness, files). `update` and uninstall touch only files whose current hash matches the record; a changed file is reported, not overwritten. `doctor` reports drift as `INSTALL_DRIFT` (ADR-0004).
     - (gf-arch26) **The `install.json` shape doctor reads (CAP-008 R2, confirmed).** A JSON object whose `files` is an array, possibly empty, sorted by `path` with `byCodeUnit`, holding no path twice, of items that are exactly `{path, sha256}`: `path` a string, `sha256` 64 lowercase hex with no prefix, as in the ledger (ADR-0004). doctor checks no other top-level key; CAP-041 names the kit version, core version and harness keys and writes exactly this `files` shape. A file that is not JSON, not an object, or has a misshapen `files` gives `INSTALL_DRIFT` naming `.capdesk/install.json` (ADR-0004, gf-arch24).
6. **Names are prefixed `capdesk-`.** Workflow skills are `capdesk-setup`, `capdesk-update`, `capdesk-status`, …; subagents are `capdesk-desk-lead`, … This avoids Claude Code's built-in `/status` and `/init` and any skill a user already has.
7. **Install order (gf-arch4).** The order is `capdesk init`, then `capdesk adapter generate --harness <h>`, then the `setup` workflow in a harness session. The first two run in a terminal, before any session.
   - `adapter generate` refuses a directory without `.capdesk/config.yaml` (rule 2), so `init` comes first. (gf-arch13) The refusal for a directory that `init` has not made a book is `NOT_A_BOOK` (rule 2).
   - The `capdesk-setup` skill exists only once the adapter is generated, so setup comes last. `init` therefore cannot be a step inside the setup workflow.
   - Setup's first core call is `run start --workflow setup`. Its precondition is a book with config and adapter in place, a clean `doctor`, and no policy head. Setup re-run on a configured book is a behaviour question already open with BA/PM (SA-Q2).
   - Both terminal commands are exempt from the ADR-0011 out-of-band scan, so nothing blocks them on a new book.
   - NFR-11's one-session target covers setup to the first status pack. The two terminal commands come before it, as installation steps in the README. Whether the timed run counts them is for uat-planner, the NFR-11 owner.

## Alternatives

- Generate into a `dist-adapters/` folder in this repo: still discoverable by nested-directory loading. Rejected.
- Store golden adapter output as a real file tree with renamed dot-dirs (`_claude/`): `SKILL.md` and `AGENTS.md` names stay discoverable. Rejected.
- Unprefixed skill names (`/status`): shorter, but collides with a built-in on the first harness. Rejected.
- Move the factory's files out of the repo root: not ours to change; the factory owns them.
- (gf-arch13) Exempt `adapter generate` from step 2 and run its target check first, so that every bad target gives `ADAPTER_TARGET_REFUSED`. Rejected: it adds a second exception to the shared order for no safety gain, because `NOT_A_BOOK` and `CONFIG_INVALID` also refuse with nothing written. It also leaves the agent two codes for "not a book".
- (gf-arch13) Run the target check right after `NOT_A_BOOK`, before the profile check, the lock and the config check. Rejected: steps 1 to 2a and the config check are shared by every write, and a command's own checks start after them. The order only decides which of two refusals shows first, and the case needs a book inside a factory repository whose config is also invalid.
- (gf-arch13) Keep `.grugops/` alone as the marker, or exclude the home directory by name. Rejected: the first refuses every book under the home directory of anyone who installed the grugops kit. The second needs the core to read `HOME`, which ADR-0002 rule 1 forbids outside `src/cli`.

## Consequences

- During development, the product's desk can never steer the factory's agents, and the factory's Orchestrator instructions never leak into a desk run, as long as books live outside this tree.
- Users type `/capdesk-status` rather than `/status`. The Desk Lead still routes plain-language requests (FR-25), so the long name is rarely typed.
- The spike must confirm per harness: skills directory, subagent file format and location, `@AGENTS.md` import in `CLAUDE.md`, nested discovery behaviour, and whether user-level configuration interferes.
- (gf-arch13) Outcomes of `capdesk adapter generate --harness claude-code --book <target>`, each exit 2 with nothing written:

  | Target | Outcome |
  |---|---|
  | this repository's root, or any non-book directory in it | `NOT_A_BOOK` |
  | any other non-book directory, or a missing one | `NOT_A_BOOK` |
  | a book (`.capdesk/ledger.jsonl` present) whose `.capdesk/config.yaml` is missing | `CONFIG_INVALID`, `file: .capdesk/config.yaml`, no `field` |
  | a book with a valid config under a directory holding `.grugops/` and `.git`, such as a book made inside this repository | `ADAPTER_TARGET_REFUSED`, `file` naming that directory, plus any `AGENTS.md`/`CLAUDE.md` ancestor warnings |
  | the same book with an invalid config | `CONFIG_INVALID` (or the field's code); the target check does not run |
  | a book with a valid config under the home directory, which holds the kit's `~/.grugops/` and no `.git` | not refused by rule 2; the adapter is generated |

  A home directory that is itself a git repository (dotfiles kept in git) and holds the kit's `.grugops/` would refuse every book under it. That refusal is loud, names the directory, and the owner can move the book. It is accepted.

- (gf-arch13) CAP-041 tests the table above. A test that needs a book under a factory repository builds it in a temporary directory with a planted `.grugops/` and `.git`, never inside this working tree.

## Rollback

The generator is pure and its output is recorded in `.capdesk/install.json`, so changing a path or name means regenerating and letting `update` remove recorded files whose hashes still match. Supersede this ADR.
