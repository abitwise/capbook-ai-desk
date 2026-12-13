---
id: 20261213T102609Z-ba-pm-observation-330c65fe
kind: observation
by: ba-pm
at: 2026-12-13T10:26:09.564Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0030
  - ADR-0011
  - CAP-082
  - memory-bank/plans/tickets/CAP-024.md
supersedes: 
seal: sha256:950e711f4701c9c015f1dc58fd38170430cb126a5db115d5aae60bde4d888a5d
---

# BA/PM: step 2a refuses before ADR-0030's group 5 faults on a real folder or a hand edit (read at 9cfb405f, not run)

- `src/core/book/scan.ts` `untracked()`: a walk entry with an errno and kind `dir` gives `FILE_UNTRACKED`, `the directory cannot be listed (<ERRNO>)`. `blocks()` makes it blocking for every core dir, `prices` and `runs` included (`CORE_DIRS`).
- `run start`, `run finish` and the library additions are writes, so the ADR-0011 step 2a scan refuses such a book with `OUT_OF_BAND_PENDING` before any group 2 or group 5 check.
- Effect on ADR-0030 Consequences: "a fresh book whose `prices/` cannot be listed still exits 0" holds only when the fault is at the selection read's listing (seam), not for a real unlistable folder. The same holds for an unlistable `runs/` (decision 4), a hand-damaged prices file (decision 3) and a hand-edited manifest on `run finish` (decision 6).
- Decisions 2 to 6 are not contradicted: they say what the group 5 and reader checks do once reached. CAP-024's criteria test them with fixtures that leave step 2a clean (a file written with its ledger entry by a test helper, as criterion 9's second fixture; faults injected at the listing or read seam, as CAP-082's tests), and criterion 14 pins the hand-edit case to `OUT_OF_BAND_PENDING`.
- Not blocking Ready. The Architect may add a pointer line to ADR-0030; BA/PM did not edit the ADR.
- `listDir` (src/core/book/read.ts) and `walkBook` both call `readdirSync`; whether a seam can target one without the other is a Tech Lead plan detail, `UNKNOWN - verify`.
