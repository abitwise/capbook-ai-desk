---
id: 20261217T025954Z-security-nfr-decision-9143dcf1
kind: decision
by: security-nfr
at: 2026-12-17T02:59:54.120Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - ADR-0030
  - ADR-0021
  - CAP-051
  - CAP-048
  - CAP-033
  - NFR-10
  - NFR-15
  - 67099f97
  - 20261217T024352Z-security-nfr-decision-bbf0cb6d
  - 20261217T024919Z-architect-design-decision-cf9c8234
  - 20261217T025538Z-software-engineer-observation-aac79148
supersedes: 20261217T025947Z-security-nfr-decision-c2573513
seal: sha256:1896be5a5409357d8b3de5b335a379f51bfcca81468642845a26b0939dda9e58
---

Replaces note c2573513, which miscounted the extra tries (17, not 18). Nothing else changed.

Security/NFR re-check of CAP-025 at 67099f97 (`git diff d939ee78 67099f97`), fresh scratch build. Result: **PASS_WITH_RISKS. S25-1 is closed, so CAP-025 is no longer BLOCKED on security grounds.** No new finding. Note bbf0cb6d stands for everything the fix does not touch.

**S25-1: closed.** `findOpenRun` (src/core/run/manifest.ts:245, called under the lock at src/core/run/commands.ts:157) passes over run ids with no manifest, and the first manifest decides.
- My reproduction and its variants (empty 0002-status, 0001-update, 9999-status) now give RUN_OPEN naming 0001-status, book unchanged.
- Other tries with 0001 open, 17 in all, none of which starts a run:
  - RUN_OPEN: several empty folders with an odd name among them; leading zeros; a 240-digit number; only a proposals/ subfolder; names that are nearly run ids; a folder named Manifest.YAML inside 0002.
  - FILE_MODIFIED: a directory at manifest.yaml, alone and under an empty 0003; a damaged but ledgered 0001 under empty folders; an unreadable 0001 manifest.
  - FILE_UNTRACKED: an unlistable empty folder; an unlistable 0001 folder; a link to a run folder; a dangling manifest link; a planted closed manifest, also when listed in a hand-made install.json; 0001 renamed.
- A finished 0001 under two empty folders gives 0004, and the next start is refused.
- Race: 14 groups of 3 commands while a loop made and removed run folders. Never two open runs.
- Left as accepted in ADR-0030 decision 12: an older open run under a newer closed one is not seen. `run start` can no longer create that state.

**Quadratic listing cost: does not matter, no fix asked.** One core, whole `run start`: 0.11 s with 100 empty folders, 0.23 s with 1000, 1.1 s with 3000. I did not repeat the Architect's 10000 (30 s). Folders with a manifest cost nothing extra, because the first one ends the search. A failed start leaves at most one empty folder (code read), so thousands need someone to make them by hand, and the result is a slow command that still refuses correctly. Other commands get BOOK_LOCKED meanwhile. I agree with the author that an lstat shortcut could lose the fault of an unlistable folder.

**NFR-15:** `run start` with the c19 heads and prices and a closed manifest at the write limit (361984 verdict items) under three empty folders: exit 0 under 1536 MiB, maxRSS 1504 MiB. Before the fix, with no folders, it was 1508.

**S25-2: I agree with the Architect (cf9c8234). Nothing to build in CAP-025.** My own search with the real `outcomeReasons`, one strategy stored twice, at most 8 steps:
- With CAP-051's rule (a store needs a PASS on its own bytes): 440 of 25956 end states are falsely `finished`. The shortest takes 7 steps and ends with a late PASS by path that reviewed the first bytes and hides the FAIL on the second.
- None when each path verdict reviewed the bytes then stored, and none when path verdicts on strategy.md are refused.
- So CAP-051 closes the main case, and OI-033-1 (the owner's text in CAP-033) closes the rest. Two conditions: CAP-048 stays behind CAP-051, and OI-033-1 is signed, or the gap accepted by name, before CAP-033 is Ready. Both are already in the tickets.
- The rating is still the owner's: I rate it LOW while no command can reach it; the V2.3.1 default is HIGH.

**The rest of the diff:** one shared text function for finish and abandon, same output by reading. The new docs/privacy.md paragraph matches what I measured for `--reason`. docs/commands.md step 1 matches the code.

**Open before merge, not security findings:**
- The branch is red: test/cli/cap024-qe.test.ts "past 9999" expects the S25-1 fault. E-9 (finish 0001 first) needs QE's ruling. I ran that sequence by hand and its results match the test's assertions. From the security side E-9 loosens nothing.
- No T1 gate has run at 67099f97.

**Not checked:** vitest, lint and typecheck (the build passed); macOS, including file systems that ignore letter case; a folder fault that appears between the scan and the search (code read only: it refuses); the merge with CAP-026.
