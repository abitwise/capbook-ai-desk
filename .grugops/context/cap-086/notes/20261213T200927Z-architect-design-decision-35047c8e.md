---
id: 20261213T200927Z-architect-design-decision-35047c8e
kind: decision
by: architect-design
at: 2026-12-13T20:09:27.216Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - R-086-2
  - NFR-15
  - ADR-0011
  - CAP-021
  - CAP-089
  - cap086-arch2
  - 20261213T200615Z-orchestrator-decision-42402cec
  - 20261213T200511Z-security-nfr-decision-875d1677
  - 20261213T200514Z-security-nfr-observation-09a5f70e
  - 20261201T215507Z-software-engineer-decision-aef65cc8
  - commit:cefeeb2b
supersedes: 
seal: sha256:6396e150e67379c5d28eaa06c3d0b566d4095d2b2a3a52a5ec38afb3db9564b5
---

# Architect (cap086-arch2): R-086-2 ruled. NFR-15 covers `ledger adopt` of the prices class. A measurement ticket is proposed, and a line for "Applies to" is drafted. CAP-086 is not changed.

Question: routing note 42402cec item 2, from Security R-086-2 (notes 875d1677, 09a5f70e). Sources: NFR-15, ADR-0011 (gf-arch52, gf-arch53, gf-arch81, cap-086-arch2), and the CAP-086 code at cefeeb2b (`src/core/book/adopt-prices.ts`, `src/core/book/adopt.ts`). Read-only: I made no runs, took no lock, edited no files and changed no code.

## Ruling: yes, NFR-15 covers it
1. **The general clause already covers it.** NFR-15 "Applies to" opens with "every command that parses a stored version, for each version it parses in one run". One `ledger adopt` run on a prices path parses two files the core wrote:
   - the master (stage 5), which `instruments set` writes;
   - for a `FILE_MODIFIED` path, HEAD's blob (stage 6), used only when its sha256 equals the ledgered hash, so its bytes are the ones the core recorded.
   The named list after that clause gives examples and does not limit it. Adopt is not named there only because CAP-086 is the first ticket to build the prices class.
2. **The file on disk is in the target at the largest size adopt accepts.** It is never a file the core wrote, but the target does not depend on who wrote it. Adopt accepts a prices file only when `prices set` could have written each of its entries (gf-arch53 principle). It also applies the same 16777216-byte bound and the same P4 budget that cap `prices set` (W1). So the in-target disk file is the largest, densest file `prices set` writes. A hand-made shape beyond that, such as flow style or comments, is the NFR-15 Known gap: owner-accepted MEDIUM, closed by P4/P4b at the budget. The Security note puts the whole disk file under the Known gap. I narrow that to the shapes `prices set` does not write.
3. **Why this needs a measurement and not an argument.** One adopt holds more at its peak than `prices set`. Reading the code at cefeeb2b:
   - Disk file: parsed, and its plain values kept (the `Close[]`/`Rate[]` arrays) until the path ends.
   - Master: parsed once, released, and its id-to-currency `Map` kept for the whole command (memoised across paths).
   - Blob: parsed while both of those are live. Then stage 7 builds two more `Map`s over the disk entries.
   - The accepted bytes of every path stay in `changes` until the write. These are Buffers outside the V8 heap, so they are not in the target, but maxRSS records them.
   - Paths run in `byCodeUnit` order and each path's entries are released before the next path, so the heap peak does not grow with the path count, apart from the master map.

   The ticket evidence for `prices set` (CAP-021 criterion 13, engineer note aef65cc8) shows how little room is left:
   - case 1 (201366 rates): maxRSS 1531 MiB;
   - case 2 (largest master, then 192841 closes): maxRSS 1419 MiB.

   The 1467 MiB that Security quoted is the gf-arch81 scratch figure. The rates shape has the least headroom, and adopt skips the master for a rates-only file. So the rates shape must be measured alongside the closes shape, not left out. Whether adopt completes under 1536 MiB is `UNKNOWN - verify`.

## The rating does not change
R-086-2 stays LOW, as the Orchestrator accepted it under delegation ecadf64c:
- Only availability is affected. A heap abort happens before any write, so the book is unchanged (NFR-10).
- Adopt is an owner-run command that needs an approval, never an unattended run.
- The in-target case is a single date holding about 190000 to 200000 entries, far beyond a one-person book.

This is not a CAP-086 fix. CAP-086 implements ADR-0011 as written, and its UAT candidate does not change.

## Proposed measurement (BA/PM to cut; no ticket is created here)
- **Ticket:** a new ticket, "NFR-15 for `ledger adopt`, prices class", size S, test only.
  - It depends on CAP-086 merged (it runs the CAP-086 code from `dist`).
  - It should sit on the M0 exit path, because NFR-15's milestone is "M0 onward" and adopt is an M0 command.
  - It does not block CAP-086's merge. The owner may instead fold it into CAP-086 before merge, but that changes the UAT candidate, so I do not recommend it.
  - NFR owner: tech-lead (the plan names the test). Security checks it at the gate.
- **What:** one new heavy file, for example `test/cli/adopt-heap.test.ts`, added to `HEAVY_TEST_FILES` in `vitest.config.ts`.
  - It follows the CAP-021 harness in `test/cli/prices-heap.test.ts` (ADR-0001 heavy-child harness, gf-arch72): run() from `dist` in a child `node --max-old-space-size=1536`, one at a time, with a 120 s SIGKILL safety timer.
  - Fixtures are built at test time with the core builders (`buildPricesFile`, the master written as the writer writes it, as in `masterText`). The recorded files are ledgered with the test write helpers (`recordHandEdit`), and their counts are asserted before the run.
  - Adopt is called with `--approval <text>`.
- **Case 1 (closes, with the master):**
  - The master holds N+1 entries, as in CAP-021 case 2 (192841 entries).
  - The recorded `prices/<date>.yaml` holds N = 192840 closes.
  - The disk file is the same file plus one close (16777188 bytes, the largest `prices set` writes), so the path is `FILE_MODIFIED`.
  - Expected: exit 0, `data.adopted` = [that path], one new ledger entry, and the file's sha256 unchanged. This runs stages 2 to 7 with the largest master.
- **Case 2 (rates, with the master map live):** two paths in one adopt.
  - The first path in `byCodeUnit` order is an untracked date file with one close. It loads the case 1 master.
  - The second path is `FILE_MODIFIED`: its recorded file holds 201365 rates, and the disk file holds 201366 rates (15303837 bytes, parse work 144178491, at the budget as in CAP-021 case 1).
  - Expected: exit 0 with both paths adopted.
  - This is the in-target peak: the master map, the disk rates, the blob parse and the stage 7 maps are live together. A rates-only single-path case would hold strictly less, so it is not needed.
- **Pass:** each child exits 0 with the expected result, not a heap abort. Record maxRSS and wall time; do not assert them. Never skip the test.
- **Local runs:** under the suite lock and `taskset -c 0`, per AGENTS.md (it is a heavy file).
- **If a case aborts:** that is an NFR-15 finding for the Architect, never a test edit. The fix is expected to be code-only with no behaviour change: keep less live between stage 4 and stage 7, for example compact the disk entries to key and field strings before the blob parse. The stage order, codes and texts of ADR-0011 stay as they are. If a fix would change any of them, it comes back as an ADR-0011 amendment.

## Draft line for NFR-15 "Applies to" (not applied; it waits for the owner's approval)
This line changes no target, bound or test rule. It names a command the general clause already covers, as cap-024-arch did for `run start`. NFR-15 is owner-approved text, and the routing says not to edit an accepted decision without the owner. So it is drafted here and not applied. It can be applied when the measurement ticket is cut, with the ticket id filled in.

> (cap086-arch2) `ledger adopt` (CAP-086) for each prices path it checks: the file on disk (stage 3), then the master (stage 5; once per command, only for a file with a close, and not read while a finding is pending at `instruments.yaml`), then HEAD's blob for a `FILE_MODIFIED` path (stage 6), one after the other (ADR-0011 gf-arch53). The disk file is taken at the largest size and densest shape `prices set` writes, because adopt accepts only entries `prices set` could have written. A hand-made shape beyond that is the Known gap. The disk file's plain values and the master's id-to-currency map stay live during the later parses. <ticket> measures it. The config class parses `.capdesk/config.yaml` at 65536 bytes, which the target already lists. CAP-089 adds its own line for the mappings class when it is built.

## For CAP-089 (mappings class)
CAP-089 has the same pattern: the disk file, then the master, with no stage 6. Its plan names its NFR-15 line and its heavy case at the bound its reader names (ADR-0011 gf-arch53, "The mappings ticket names its bound"). The Architect confirms both at that plan.

## Not verified
- No run was made. Both peaks are `UNKNOWN - verify` until the ticket's test runs.
- The 1531 MiB and 1419 MiB figures come from note aef65cc8 (CAP-021, at its own commit), not from a run of mine.
- Node 24 and the macOS leg are `UNKNOWN - verify`, as for every NFR-15 measurement.

## Board
No move. CAP-086 stays where the UAT Planner moves it. board.md and CAP-086.md are not edited.
