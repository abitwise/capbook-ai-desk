---
id: 20261201T174440Z-software-engineer-decision-cfd8f0fb
kind: decision
by: software-engineer
at: 2026-12-01T17:44:40.033Z
verified_by: 
confidence: high
refs:
  - CAP-011
  - NFR-15
  - NFR-10
supersedes: 
seal: sha256:658fdc8918cb45fdc0825e73a0c4d19a5924366bdb0554a25f5f24fd403c2e4b
---

Software Engineer (senior), subtask cap-011-fix, 2026-12-01. CAP-011 back from review: Security F1 and F2 required, R1-R3 accepted (owner, in session); QE R1 (adopt 6a4466a). Branch grugops/ticket-to-pr-CAP-011 rebuilt on base 2f28161, from 104bf51, with the owner commit kept last. Head: 8da22d8.

## Commits on 104bf51 (the 12 feature commits bfa1243..104bf51 unchanged)
- ceee59f QE cases (cherry-pick -x of grugops/qe-CAP-011 6a4466a). It applied cleanly without the owner commit's lines; the "(cherry picked from ...)" line sits before the Co-Authored-By trailer.
- dd459bd F1 red: test/cli/instruments-exposure-stored.test.ts.
- 0964f1a F1 green: src/core/instruments/master.ts, src/core/instruments/set.ts, docs/commands.md, plus the message test.
- 8da22d8 the owner commit, 57131e9's content and message unchanged. Its diff is byte-identical to 57131e9's (codes.test.ts :147/:157/:158-171/:294-300 base lines, book.test.ts :155-170/:212-217), and so are both files at the head. Still needs the owner's sign-off by name.

## F1 decision (Security F1): exposure maps are checked in their stored form
- `master.ts` now exports the reader's `shares` schema and `storedShares(m)`. storedShares sorts the entries by code unit and applies Object.fromEntries, so it gives the object readMaster will get.
- `checkInstrumentsInput` (the set.ts cross-entry rule, in file order, at the same place) runs `shares` on that form. A failure is VALUE_INVALID at `[i].exposures.<map>`, with hint "correct the value". The message is "the key __proto__ is not allowed in an exposure map" when the stored map holds that key, and otherwise the existing "the shares of this map do not sum to 1 within 1e-9".
- The input-order sum (sumsToOne in set.ts) is removed, because the stored form is what the reader checks. As a result, an input whose sum fails only in input order but passes in stored order is now accepted. Before, it was refused even though the written master would read back fine. No existing assertion pinned such an input: all tests pass.
- The self-parse throw in plan() stays as the last guard.
- `policy validate --instruments` and `policy set --dry-run --instruments` reach the same function through check.ts masterRows, so both commands agree by construction. check.ts itself needed no change.
- Red at dd459bd: 4 of 5 failed. `instruments set` (dry run and apply) exited 1 (INTERNAL_ERROR), and `policy validate --instruments` exited 0, for both (a) `{"__proto__": 1}` and (b) the Security sorted-order example. Green at 0964f1a: 6/6, with the control and the message test included.
- QE cosmetic fixed: parseBook's generic reason is no longer appended twice. The message now reads "the instruments file is not valid YAML". No merged assertion pinned the old text (grep: only set.ts held it). A mutant that restores the old text fails the new test.

## F2 measurement (NFR-15, measure only, not a permanent test)
The fixture was built at test time from the final src dist (scratch fix011-f2-build.mjs; no YAML parse in the builder):
- instruments.yaml: 13379999 bytes, with 23538 four-gap entries and 64321 gap-free entries, all on the shortest ids (lengths 1-4, R3). Its count is 144177338 of 144179200 (the count binds).
- unknowns.yaml: 16777122 bytes (94152 entries; one more instrument would pass 16777216).
- The policy head: exactly 6291456 bytes, with 192134 sleeves ("growth" with target 1, then the shortest ids).
- state.yaml and config.yaml: 65536 bytes each.
- p.yaml: a 1048561-byte JSON-flow policy with 43733 sleeves (growth plus the shortest ids).
- one.yaml: one gap-free entry (H4U) with a same-length name.
Each command ran once, one at a time, in a child under --max-old-space-size=1536 with a 120 s SIGKILL, while holding the suite lock (17:16:10Z to 17:17:28Z). maxRSS is from process.resourceUsage, and /usr/bin/time agrees.

| command | exit | maxRSS | run time |
|---|---|---|---|
| policy validate (no file) | 0 | 1353 MiB | 11.0 s |
| policy validate p.yaml --instruments one.yaml | 0 | 1355 MiB | 8.4 s |
| policy set p.yaml --dry-run --instruments one.yaml | 0 | 1472 MiB | 10.2 s |
| instruments set one.yaml --dry-run (with the head) | 0 | 1494 MiB | 28.5 s |

- No heap abort and no kill. Each command returned its expected exit with no errors, so NFR-15 passes as written ("completes" under 1536 MiB).
- Each run also warned OUT_OF_BAND_PENDING three times: the head, state and config were placed by hand without a ledger record, as in CAP-010 policy-heap.
- maxRSS is evidence only. The thinnest margin is `instruments set --dry-run` with the head, at 1494 of 1536 MiB (R2; owner tech-lead).

## Gate at 8da22d8 (CAP-099 form)
PASS at 8da22d8 on Linux with Node 26.12.1.
- Step 1: `npm ci`, `eslint . --ignore-pattern '.claude/'`, typecheck, build and check-licences each exit 0.
- Step 2: the gate vitest run, under the suite lock from 17:18:11Z to 17:31:14Z, exit 0. 293 files and 8324/8324 tests passed: 8304 before, plus 14 from QE and 6 from F1. No guard line.
- In that run, criterion 18 exits 0 at 1498 MiB maxRSS (it was 1496 before).
- Step 3: N = 0 (numPendingTests 0 + numTodoTests 0); skip-integrity exits 0 with "No findings".
- Step 4: `npm test` alone, under the lock from 17:31:14Z to 17:44:29Z, exit 0, 8324/8324.
- No existing assertion changed outside the owner commit.

Not checked: Node 24 and macOS (the CI legs); F2 runs once on Linux and Node 26.12.1, and is not repeated; the apply form of `instruments set` with a policy head at the bound (F2 measured the dry run, as asked).
