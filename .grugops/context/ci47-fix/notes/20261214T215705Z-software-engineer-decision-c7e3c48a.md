---
id: 20261214T215705Z-software-engineer-decision-c7e3c48a
kind: decision
by: software-engineer
at: 2026-12-14T21:57:05.216Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - CAP-128
  - CAP-112
  - branch grugops/ticket-to-pr-CI47
supersedes: 20261214T213403Z-software-engineer-decision-5edd88d6
seal: sha256:380c1eee243f02a67a1b63fdc4fda4a05d29a87026a519b90823ab3d63055a04
---

**ci47-fix E-lines, final, at head 56964ba6 (base d816f7c8). This supersedes 5edd88d6.** Owner signature needed per ADR-0001 gf-arch72. Published as a decision because an artifact-ref needs a gate_run and no gate has run yet. Hosted maxima come from two runs: 49354768609 (aadbce40) and 49391720817 (4df0d28f, whose test/cli/cap128-qe.test.ts equals d816f7c8's). A row that timed out shows a lower bound, not its true time.

- **CI47 E-1** `test/core/positions/cap133-master-lifetime.test.ts` `exposeGc()`. Old line 105 `  return gc as () => void;` becomes lines 105-117: a 5-line comment, then `v8.setFlagsFromString("--allow-natives-syntax");`, then `const settle = vm.runInNewContext("(function () { %FinalizeOptimization(); })") as () => void;`, then `return () => { settle(); (gc as () => void)(); };`. **Why the guarded meaning holds:** the probe still runs gc() and then queryObjects at the same point, planScoped's head read, with the same markers and assertions. Only roots that V8's compiler holds while it compiles are removed. The mutations still fail: (a) globalThis, (c) module scope and (h) a live local.
- **CI47 E-2** `test/core/positions/cap133-qe-entry-lifetime.test.ts` `exposeGc()`. Old line 94 becomes lines 94-106, the same edit for the same reason. (a), (c), (d) a copy and (h) still fail.
- **CI47 E-3** `test/cli/cap128-qe.test.ts` it.each "%s: M3 and M4 byte-equal, M5 the same refusal" (base call line 206). Adds `    15_000,` (new line 220). macOS max is 6592 (timed out) or 6058, alone 1029. max(4116, 13184) gives 15000.
- **CI47 E-4** same file, it.each "%s: exit 2, stdout and stderr byte-equal, the message shown, no pick" (base 224). Adds `    10_000,` (new 237). mac 4037, alone 1116, so max(4464, 8074) gives 10000.
- **CI47 E-5** same file, `it("over M1, M2 and M6: the read refusal, M1 and M2 byte-equal")` (base 240). Close at base 257 `  });` becomes `  }, 15_000);` (new 259). mac 6836 (timed out in run 2) or 4036, alone 827. max(3308, 13672) gives 15000.
- **CI47 E-6** same file, it.each in "QE criterion 3(d)" (base 315). Adds `    10_000,` (new 342). mac 3112, alone 708, so 10000.
- **CI47 E-7** `test/cli/cap128-repeated-id.test.ts` it.each<[Master, Master]> "%s against %s: equal bytes, exit 2, JSON and text" (base 208). The close `  });` becomes `    },\n    10_000,\n  );`, with Prettier's reflow of that call at new lines 211-225: the title and body move to their own lines and the body is re-indented by 2. mac 3194, alone 663, so 10000.
- **CI47 E-8** same file, it.each(cases) "%s: the read refusal over M1, M2 and M6; M1 and M2 byte-equal" (base 303). Adds `    15_000,` (new 319). mac 5335, alone 1447. max(5788, 10670) gives 15000.
- **CI47 E-9** `test/cli/cap128-qe.test.ts` it.each "policy set <file> --dry-run with an %s fault over M1: that fault first" (base 259). Adds `    10_000,` (new 279). mac 3417 (run 2), alone 297, so 10000.

E-3 to E-9 add a timeout only, with no other change. Each was checked alone after the edit: cap128-qe passed 50/50 and cap128-repeated-id 26/26. A hang check fired at 15041 ms (E-3) and 10009 ms (E-5, when it was still 10_000). At 56964ba6, lint, typecheck and build all exit 0.
