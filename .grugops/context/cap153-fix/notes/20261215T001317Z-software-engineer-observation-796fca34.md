---
id: 20261215T001317Z-software-engineer-observation-796fca34
kind: observation
by: software-engineer
at: 2026-12-15T00:13:17.448Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - ADR-0035
  - d9d56161
supersedes: 
seal: sha256:6c9906d6d66ec344198efeb906ec49dc2a5adf1085704a57da90c883de2738fd
---

CAP-153 fix runs, 2026-12-15 00:00Z to 00:13Z, in /tmp/capdesk-cap153. Every vitest run was one file: `taskset -c 0 timeout -s KILL 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --maxWorkers=1`, with no coverage. No full suite ran and the suite lock was not touched.
- Red, at d8917473 plus the appended cases: 16 failed, 147 passed (163). That is 145 existing passes plus 2 new F2 rows that the old scanner also caught (kept as guards).
- Green at d9d56161: 163/163. With GITHUB_ACTIONS=true: 163/163.
- QE scratch red file (fixture-cache-qe-red.test.ts, copied into test/build/, run, removed): 7 passed, 1 failed. The failure is F3, accepted LOW, not fixed.
- Mutants on d9d56161, each restored by `git checkout HEAD --` (no stash), all red:
  - the leftover check disabled: 6 failed;
  - comments not allowed in a name list: 2 failed;
  - node:module allowed: 1 failed;
  - discard rethrows: 3 failed;
  - import.meta not exempt: 2 failed.
- eslint, prettier --check (both files) and `npm run typecheck`: exit 0. Both files are ASCII.
- Six guards, each alone, unedited: heavy-files 4, heavy-files-qe 3, orphan-tests 26, no-skip 61, invisible-chars 8, root-guard 9. 111/111.
- Gate count delta: +18 tests in one light file (9675 -> 9693 if nothing else changes).

Not checked: the scanner is a regex, not a JS parser. A deliberately hostile source (for example a template literal that fakes an import list holding a // comment) can still hide a form; the threat it closes is accidental formatting. The macOS leg of the chmod cases is UNKNOWN - verify until hosted CI runs. Re-gate is the Orchestrator's.
