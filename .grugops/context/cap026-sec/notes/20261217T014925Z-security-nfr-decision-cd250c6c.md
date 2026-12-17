---
id: 20261217T014925Z-security-nfr-decision-cd250c6c
kind: decision
by: security-nfr
at: 2026-12-17T01:49:25.446Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - cap026-sec
  - 7fdcced1
  - ADR-0032
  - ADR-0002
  - ADR-0007
  - NFR-01
  - NFR-03
  - NFR-10
  - NFR-14
  - NFR-15
  - CAP-027
  - CAP-028
  - CAP-029
  - 20261217T013114Z-software-engineer-observation-2d5eaa4e
supersedes: 
seal: sha256:35415fa033b5497f2989203f260aec3ef5db7a4cbc5f1502c60a5cdce844cebe
---

# CAP-026 Security/NFR review (cap026-sec): PASS_WITH_RISKS

Reviewed `git diff fdc9d3db 7fdcced1`, read only. No required fix in this diff. 4 LOW risks, 1 LOW growth risk and 2 INFO. Every probe used synthetic books and test builders, on a scratch build of 7fdcced1, Node 26.14.0. The shipped registry is empty, so on main no book content reaches a pack yet.

## Risks
- **S26-1, LOW now; must close before the first real builder (CAP-027, 028 or 029).** The engine does not enforce the escaping rule. `SectionPart.render()` and `heading` are plain strings (`src/core/context/builders.ts:39,45`), written unchecked (`src/core/context/pack.ts:133`). A test builder that skipped `mdInline`/`mdFence`, in a body or a heading, forged a second `## Omitted` line and a section marker, and the pack was accepted. So did `mdInline` at the start of a line, and `mdFence` after a label on the same line. With `--run` the stored file kept raw U+001B and U+202E; stdout did not, because only stdout gets the CLI's document pass. The agent reads the file.
- **S26-2, LOW, not from this diff (CAP-030's `mdInline`, ADR-0002 rule 4 "The line rule").** A value after a list marker can be a heading: `- ` plus `mdInline("## Omitted")` gives `- ## Omitted`, which a CommonMark parser reads as a level 2 heading inside the list item. 342 of 4000 fuzzed list values did this. None made a top-level heading, a marker or a fence. The ADR says no value can make a heading. `test/helpers/context-builders.ts:95` uses this form, so a builder author may copy it.
- **S26-3, LOW, latent.** `context --run` does not check the run's pinned profile (ADR-0007; `src/core/run/commands.ts:337`). With a ledgered manifest holding `profile: readonly`, an interactive `context --run` stored a pack, exit 0. `run finish` behaves the same. Not reachable in M0: `run start --profile readonly` is `PROFILE_DENIED`, and a hand edit under `runs/` blocks writes and is `NOT_ADOPTABLE`. It becomes real when M2 adds `monitor`. No ticket found for it.
- **S26-4, LOW, needs a ruling.** `context --run` accepts a workflow and an `--as-of` that differ from the run's. On run `0001-status` (as-of 2026-11-27), `--workflow setup` and `--as-of 2020-01-01` both stored a pack. The pack's own front matter is true, but the manifest entry does not show the difference (NFR-03). No ADR or criterion was found that rules on it.
- **S26-5, LOW, follows from owner-signed option K.** Every command hashes every stored pack in the step 2a scan. With 5000 packs of 32 KiB: `context` 0.54 s (21 ms with none), `show` 0.48 s, `context --run` 1.16 s. No NFR sets a time target.
- **S26-6, INFO.** `show` has no output limit, by design (exact bytes). A 16 MiB file of control characters gave 64 MiB. The `## Omitted` line states the size first.
- **S26-7, INFO.** A lone surrogate in a builder's text, or a builder that throws, is `INTERNAL_ERROR`, exit 1, with stack lines; the book is unchanged and the lock released. `parseBook` refuses such a string, so book YAML cannot cause it.

## What held
- **Escaping:** 16000 fuzzed packs (fence, label, list, table), checked with markdown-it-py 3.0.0: 0 raw members of today's escape set, 0 forged top-level headings or section markers, 0 fences escaped or opened. Only S26-2 differed. Front matter is `stringifyBook`.
- **argv:** hostile role, workflow, subject, run and record (LF, ESC, U+202E, a lone surrogate, `../`, `.git/config`): no message echoes them. `--json` returns role, workflow, run and record in `data`, escaped. No path is built from them: role comes from the registry, the run id passes `RUN_ID`, the record passes two form checks.
- **Never overwritten:** a symlinked run folder, `packs/` folder or pack file (pointing outside, inside, or to identical bytes), other bytes, and a folder at the path, each planted after the scan: `PATH_REFUSED` or `FILE_IMMUTABLE`, nothing written in the book or outside. An edited, deleted or linked pack before the scan blocks the write, and `ledger adopt` refuses it.
- **`show` and `context` without `--run` write nothing:** every inode, mtime, ctime and hash unchanged, `.git` included, also under `readonly`. strace of `show` (git children included) listed no write-class call outside /dev and /proc.
- **NFR-15, under 1536 MiB:** 258835-row position version: `context` 17 s, 1406 MiB RSS. The same with `--run` and a 159934-entry manifest near the reserve: 58 s, 1546 MiB. Policy, positions and prices read for the selection id, with that manifest: 88 to 99 s, up to 1448 MiB; without it 69 s, 1557 MiB. 16 MiB embedded text, worst shape: `context` 4.0 s, 1299 MiB; `show` in the same process 4.4 s, 1688 MiB. All exit 0, no heap abort.

## Conditions for CAP-027, CAP-028 and CAP-029
1. S26-1 is closed first: an Architect ruling on an engine check or a distinct type for escaped text, or a hostile-value test for every field each builder writes, read from the stored file.
2. Each record kind's argument form admits only its own ids. The general form accepts `.git/config` and `.capdesk/state.yaml`.
3. Under 1536 MiB: `context`, `context --run` with a manifest near the reserve, and `show`, with the largest files the builder reads. `storePack` holds the parsed manifest while the builder parses. The full `compute` path with the instrument master was not measured here.
4. Subjects are checked before any path is built from them (CAP-027's open path form).

## Accepted-risk candidates (an owner must be named)
S26-2, S26-3 (trigger: any writer of a run that is not interactive, M2 at the latest), S26-4 until ruled, S26-5 (trigger: a real book where a command feels slow).

## ASVS L1
Evidence above for V1.2.3, V2.2.1, V2.2.2, V5.2.1, V5.3.2, V8.3.1. The web, cookie, HTTP and session rows do not apply to a local CLI. S26-1 and S26-3 touch L1 rows (V1.2.x, V8.2.1). They are not scored as L1 failures (default `high`) because no shipped command can reach them.

## Not checked
The author's T1 result and mutations (not rerun), macOS, the merge with CAP-025, git hooks or filters, a swap between the writer's path check and its rename (existing writer residual), a real builder, and which invisible characters are escaped (CAP-165). Packs hold financial data permanently; `docs/privacy.md` has the line, but no Compliance review was done here, and the role file asks for one before the review closes.

Probes: /tmp/claude-1000/s/504679386370/scratchpad/cap026-sec/ (p1 to p7, p2.py, p5build). Temporary folder.
