---
id: 20261209T222952Z-orchestrator-decision-9ee91abd
kind: decision
by: orchestrator
at: 2026-12-09T22:29:52.310Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - CAP-112
  - CAP-138
supersedes: 
seal: sha256:52cb7dd38f304b35876d1c8c44108a09ba9bef4f1fb74ec5316fc1a1625a30dd
---

Owner instruction, verbatim: "is this project using vitest? make sure parallelism is 1 cpu max due to high cpu usage and temperature" (2026-12-09). This tightens ruling ae6bfbfd.
- On a local Linux host, every full-suite vitest run is pinned to one CPU core with `taskset -c 0`, as well as passing --maxWorkers=1. --maxWorkers=1 alone caps vitest's workers but not the child processes the tests start: the CLI tests spawn node children, and the heavy files spawn children with large heaps. CPU affinity is inherited, so the pin covers the whole process tree. The pin applies to the gate run, the gate's `npm test`, the CAP-112 measurement runs, and single-file alone runs. The 5400 s kill bound stands. On macOS there is no taskset, so --maxWorkers=1 is the cap there.
- Applied live at about 21:58Z: the Orchestrator pinned the running CAP-138 phase-B1 process tree (phaseB1.sh pid 2275407 and descendants) to CPU 0 with `taskset -a -p -c 0`, without restarting it. That run's single-worker base timings are therefore partly unpinned and partly pinned. Pinning can only lengthen a child-spawning case, so its under-load maxima stay conservative for the CAP-112 sum. The engineer records the switch time.
- CI is unchanged.
- Risk to watch: a test with its own short kill bound on a child process (for example the 2000 ms git and 7000 ms npm timers in test/build/package-files.test.ts) now shares one core with the worker. That risk is low, because the parent waits in execFileSync while the child runs. A failure of that kind is a finding, not a reason to drop the pin.
