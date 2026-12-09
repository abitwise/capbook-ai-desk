---
id: FEAT-040
kind: feature
epic: EPIC-007
title: "Native Windows support"
requirements: [FR-24, NFR-02]
source: owner decision 3 of 2026-11-27 (context `owner-decisions`); ADR-0016; NFR-13
created: 2026-11-27 by BA/PM (context `gf-plan2`)
---
# FEAT-040 Native Windows support

Epic: EPIC-007

## Value
An owner on Windows can run the core and the kit without WSL, to the same level that their coding-agent CLI supports native Windows. Until this feature ships, Windows owners use WSL 2 (owner decision 3, ADR-0016).

## Placement and priority
- Priority P3, below every macOS and Linux feature. Native Windows is not in the first release (owner decision 3). The first release supports Linux and macOS, plus Windows through WSL 2.
- This feature is NOT part of the EPIC-007 exit criterion or the M7 public-release exit. It starts after the first release ships. It sits under EPIC-007 because that epic owns harness portability. ADR-0016 names EPIC-007 as the likely home.
- What the core already does in M0 to keep this feature cheap comes from ADR-0016 rules 1 to 5: POSIX stored paths, Windows-safe file names, git through `execFile`, no symlinks or mode bits, and LF line endings with a book `.gitattributes`. This feature builds on those rules and does not repeat them.

## Scope
- The core (`capdesk` CLI and library) installs and runs on native Windows, on the Node versions ADR-0016 supports.
- A native Windows job in the GitHub Actions matrix.
- Native Windows adapters and installation for each supported harness whose own CLI supports native Windows when this feature is cut into tickets.
- Windows paths in commands: a drive letter, `\` separators and spaces are accepted in `--book` and file arguments. They are never stored (ADR-0016 rule 1).
- User docs for native Windows: what is supported per harness, and what still needs WSL.

## Out of scope
- Windows support beyond what each coding-agent CLI supports natively. Parity is the bar, not more.
- Windows versions that the supported Node LTS lines do not support.
- A book stored under a WSL `/mnt/c` path is not native Windows and is not cut into this feature. The owner accepted it as a first-release gap on 2026-12-09 and moved it to this epic's milestone (EPIC-007; decision a8403e92, NFR-13).
- Anything in the first release.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a native Windows CI runner (`windows-latest`) on each Node line in the ADR-0016 matrix, **when** `npm ci`, lint, typecheck, unit tests with coverage, build and the licence gate run, **then** every step exits 0. The CI shows one status per Windows job.
- **Given** the example book inputs (CAP-014) and the same commands with the same as-of, **when** the book is built on native Windows and on Linux, **then** every computed output, context pack and ledger entry is byte-identical across the two (0 differing bytes, NFR-01). Every stored path has `/` separators and no drive letter.
- **Given** `--book` given as a Windows path with a drive letter and a space (for example `C:\Users\Owner\My Book`), **when** any read command runs, **then** it exits 0 and reads that book. Its output is byte-identical to the same command on a copy of the book on Linux.
- **Given** each harness whose CLI documents native Windows support on the date the feature is cut, **when** the conformance scenarios (FEAT-035) run on native Windows with up to 3 attempts each, **then** every scenario that passes for that harness on Linux also passes on Windows, judged on book state, and the attempt count is recorded.
- **Given** a harness whose CLI does not support native Windows on that date, **when** the support table is published, **then** that harness is listed as "WSL only". No native adapter is generated for it.

## Requirements
- Functional: FR-24 (install, update and uninstall per supported harness)
- Non-functional: NFR-02 (conformance on every supported harness); NFR file NFR-13 (platform support), whose native Windows clause this feature delivers

## Dependencies
- FEAT-033 and FEAT-034 (adapters and installer for the remaining harnesses).
- FEAT-035 (conformance suite), whose scenarios are rerun on Windows.
- The first release (EPIC-008), which ships before this feature starts.

## Open items
- Which harnesses support native Windows, and how well: `UNKNOWN - verify` when the feature is cut. Harness facts change monthly (design section 12). Record the date each fact was read.
- Whether native Windows CI needs every Node line or only the floor and the latest LTS: Architect/Design, when the feature is cut (a change to the ADR-0016 matrix rule).
- Locking (`O_EXCL`, ADR-0004) and rename behaviour on NTFS while another process holds a file open: the Architect confirms this before the tickets are ready.
