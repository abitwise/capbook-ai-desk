---
id: 20261216T170849Z-software-engineer-decision-3ea0ea2a
kind: decision
by: software-engineer
at: 2026-12-16T17:08:49.867Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - d9d56161
supersedes: 
seal: sha256:5897d35e25090fe3ed05d2c39b8f70732e4796bfc9acde64e13d240ffded0a81
---

Review: pass
Commit: d9d5616119e5500cecf1680450e7ada1aaaed811

Changes asked for: none.

What I checked
- Read the whole helper, its guard, ADR-0035 section 1 and the ticket. I did not write this code. The diff is two new files and no skip-registry row.
- Key: the nine inputs match ADR-0035 section 1.3. Each is computed before the build. The import scanner refused the odd forms I tried, or returned a spelling that names no readable module (remark 6).
- Cache errors: every cache-side step (housekeep, restore, discard, store, evict, last-used) is caught and falls back to a build. Only contract, leak and type errors throw, as designed.
- Two-process races (scratch probe on the real helper): 6 processes, 400 calls each, 4 keys, a cache cap small enough to force eviction, and random damage to stored files. 2400 calls, 0 wrong bytes or results, 0 throws, one log line per call, nothing left in tmp/.
- Escapes: manifest paths are used only after they equal an lstat walk of the entry, so `..` cannot get in. Symlinks in an entry make it corrupt. Writes go only to the caller's dest and the cache directory.
- Light run in /tmp/capdesk-cap153, core 6: 163 of 163 passed, 0 skipped, 0 todo, 4.8 s for the whole command, slowest test 13 ms.
- Merged tree 304adbdd, by reading: both files are byte-identical to d9d56161. `T1_GATED_FILES` is exported there with the same 5 names the guard pins, so G3 takes its "equal" branch and should pass. A changed list would turn G3 red. `gate-tier.test.ts` pins the same list. No other file imports the helper.
- 5000 ms default: no test in this file uses the time limit as a speed check, so none needs a declared `5_000`.

LOW remarks (none blocks; all line numbers are test/helpers/fixture-cache.ts unless named)
1. test/build/fixture-cache.test.ts:1030 pins the importer list to empty. This matches criterion 8 today, but the first consumer (CAP-155) turns it red and must edit this line. CAP-155 plans 4 E-lines, one per heavy file; this is a further one to plan and have signed. The rule on line 1036 stays and is the real guard.
2. Lines 569 and 612-621: the key is taken before the build and not checked again. Probe: dist changed between the key and the child's read; the new bytes were stored under the old key, and a later call with the old dist got a hit with the wrong bytes. It needs an edit in the short window before the child loads its modules. Only a dev loop or a warm T1 could see it; T2 and CI are cold. Fix for the hardening list: recompute the key before the store, and do not store if it differs.
3. Lines 332-345: the leak scan looks for the destination, as the ADR says, but not for the checkout root. Probe: a fixture that holds its checkout's path was served as a hit to another checkout sharing the cache, which T1 does. Fix before or with CAP-155: also refuse `opts.root`.
4. Lines 466-487: housekeeping trusts the configured directory. If CAPDESK_FIXTURE_CACHE_DIR names a directory that is not a cache, its own `trash/*` and its `tmp/*` older than 1 hour are deleted; if `trash` is a symlink, the files it points to are deleted (both probed). The default path and the ADR's T1 and T2 paths are not affected. Fix: clean only a directory with a marker file, and lstat `tmp` and `trash`.
5. Lines 427-447: one stray file in `entries/`, or an entry that another process removes during the size walk, makes evict() give up for that store. A stray file that stays means the cap is never applied (probed). Fix: skip an entry that cannot be measured.
6. Inputs the contract does not cover: a builder may read a repository file through node:fs (for example `new URL("./data.json", import.meta.url)`), and that file is not in the key. `dist` itself reads the `version` in package.json (src/cli/commands.ts:985), which the key covers only if the lockfile changes too. Reviewers of CAP-155 to CAP-157 should check that builders read neither. Also, an escaped specifier such as `node:module` passes the scanner; that takes deliberate effort.

Not covered
- QE's re-check of F1 and F2, which runs separately. F3, F4 and F5 were not reopened.
- No test run on the merged tree: the batch gate at 304adbdd is the proof for it.
- macOS, a full disk, a power loss during a store, and real heavy builders (none exist yet).
- The timeouts of the other batch tickets' tests.
