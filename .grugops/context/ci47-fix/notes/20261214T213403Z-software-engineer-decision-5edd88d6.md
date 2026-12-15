---
id: 20261214T213403Z-software-engineer-decision-5edd88d6
kind: decision
by: software-engineer
at: 2026-12-14T21:34:03.678Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - CAP-128
  - CAP-112
  - branch grugops/ticket-to-pr-CI47
supersedes: 
seal: sha256:a0f4cb42749c3943749bee1515a6de754b36b7480690b73017bcdd446c4f1de7
---

(Published as a decision: an artifact-ref needs a gate_run, and no gate has run on 56491ec7 yet. The Orchestrator binds it after the gate.) **ci47-fix E-lines: owner signature needed per ADR-0001 gf-arch72. Existing tests on main, edited at 56491ec7, base d816f7c8.** Each line below gives old -> new. Nothing else in these files changed: `git diff d816f7c8 56491ec7 --stat` shows 4 files, +46/-14.

- **CI47 E-1** `test/core/positions/cap133-master-lifetime.test.ts` `exposeGc()`, old line 105 `  return gc as () => void;`, now lines 105-117. Inserts a comment (5 lines), plus `v8.setFlagsFromString("--allow-natives-syntax");`, `const settle = vm.runInNewContext("(function () { %FinalizeOptimization(); })") as () => void;`, and `return () => { settle(); (gc as () => void)(); };`. **Why the guarded meaning holds:** the probe still runs a full gc() and then v8.queryObjects at the same point, planScoped's head read, with the same markers and the same `toEqual(0s)`. Draining V8's compile queue removes only roots that the engine holds while it compiles code. Every program reference still counts. Re-checked at 56491ec7 on Node 26.15: mutations (a) globalThis -> `{master:1,entries:1}`, (c) module-scope entries -> `{master:0,entries:1}` and (h) a live stack local -> `{master:1,entries:1}` all still fail.
- **CI47 E-2** `test/core/positions/cap133-qe-entry-lifetime.test.ts` `exposeGc()`, old line 94, now lines 94-106. The same edit, with the same reason. (a), (c), (d) a `[...entries]` copy and (h) each still fail with `[1200]`.
- **CI47 E-3** `test/cli/cap128-qe.test.ts` `it.each(READERS)` "%s: M3 and M4 byte-equal, M5 the same refusal" (call line 206). Adds `    15_000,` after the `    },` that closed at line 219, so the new line is 220. Hosted macOS max 6058 ms (9 rows), Ubuntu 1258, alone max 1029 (taskset -c 0, 3 runs): T = max(4116, 12116) -> 15000.
- **CI47 E-4** `test/cli/cap128-qe.test.ts` `it.each(READERS)` "%s: exit 2, stdout and stderr byte-equal, the message shown, no pick" (call line 224). Adds `    10_000,` at new line 237. mac 2713, ubu 891, alone 1116 -> max(4464, 5426) -> 10000.
- **CI47 E-5** `test/cli/cap128-qe.test.ts` `it("over M1, M2 and M6: the read refusal, M1 and M2 byte-equal")` (call line 240). Close line 257 `  });` -> `  }, 10_000);` (new line 259). mac 4036, ubu 1160, alone 827 -> max(3308, 8072) -> 10000.
- **CI47 E-6** `test/cli/cap128-qe.test.ts` `it.each` in "QE criterion 3(d)" (call line 315). Adds `    10_000,` at new line 341. mac 3112, ubu 1060, alone 708 -> max(2832, 6224) -> 10000.
- **CI47 E-7** `test/cli/cap128-repeated-id.test.ts` `it.each<[Master, Master]>` "%s against %s: equal bytes, exit 2, JSON and text" (call line 208). Close `  });` -> `    },\n    10_000,\n  );`. The Prettier reflow of that call (title and body move to their own lines, body re-indented by 2) is lines 211-225. `git diff -w` shows only the reflow and the timeout. mac 3194, ubu 856, alone 663 -> max(2652, 6388) -> 10000.
- **CI47 E-8** `test/cli/cap128-repeated-id.test.ts` `it.each(cases)` "%s: the read refusal over M1, M2 and M6; M1 and M2 byte-equal" (call line 303). Adds `    15_000,` at new line 319. mac 5335 (7 rows), ubu 1440, alone 1447 -> max(5788, 10670) -> 15000.

E-3 to E-8 add a timeout only. No expect, literal, fixture, title or describe changes. Hosted times come from run 49354768609 only, because these files first ran there (batch 47). Run 49391720817 had not finished when T was set.
