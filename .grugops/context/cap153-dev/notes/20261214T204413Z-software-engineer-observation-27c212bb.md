---
id: 20261214T204413Z-software-engineer-observation-27c212bb
kind: observation
by: software-engineer
at: 2026-12-14T20:44:13.622Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - ADR-0035
  - 8db82f69
supersedes: 
seal: sha256:a53f2469c18177403838c330be216e199363eb41f355b1111df3999232558db8
---

CAP-153 probes PR-1 to PR-3 (Tech Lead plan 8db82f69), run before the code that depends on them. Scratch `/tmp/claude-1000/s/316987055407/scratchpad/cap153-dev/probes/`, vitest 5.1.2 from the worktree `node_modules`, Node v26.14.0, Linux, `taskset -c 0 timeout -s KILL 300 node --max-old-space-size=4096 ... --maxWorkers=1`. All three passed.

- **PR-1 (pass-through `vi.mock("node:fs")`).** A module that writes with named `node:fs` imports, and a test with `vi.mock("node:fs", async (orig) => ({ ...await orig(), writeFileSync: wrap(...), ... }))` and a `vi.hoisted` recorder. The recorder saw every call in order: `mkdir, write, copy, write manifest.json, rename`. So case A1 uses the mock; no `trace` field was added to `CacheOptions`.
- **PR-2 (log stream).** `console.log("fixture-cache x miss 0123456789ab")` in a test, `--reporter=default`: the line prints at column 0 under the `stdout | <file> > <test>` header. The default `log` is `console.log`.
- **PR-3 (socket path).** A socket listening at `mkdtempSync("/tmp/fc-")/s` (16 bytes) was renamed into a 136-byte path and `lstat().isSocket()` stayed true. Case L6 uses this shape. Proved on Linux only; the macOS leg is `UNKNOWN - verify` until hosted CI runs (the path is 16 bytes, well under the 104-byte macOS limit).
- Cleanup: the probe's `/tmp/fc-*` and long-name temp dirs were removed.
