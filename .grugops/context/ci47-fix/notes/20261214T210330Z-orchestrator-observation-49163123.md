---
id: 20261214T210330Z-orchestrator-observation-49163123
kind: observation
by: orchestrator
at: 2026-12-14T21:03:30Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - CAP-128
  - CAP-144
  - CAP-151
  - CAP-154
  - ci run 49354768609
supersedes: 
seal: sha256:01307b601a23b2df36f694fdb84e3bdc2cf8efcd1d6f1a0d2185c6146ce1378a
---

Owner, chat 2026-12-14, verbatim: "1. pushed ; 2. signing these, Olger ; 3. ADR-0035 explain to me". The E-line signatures are recorded on the tickets:
- CAP-151: A-E1..A-E4;
- CAP-154: E-1;
- CAP-144: E-1..E-6.

**Hosted CI FAILED on the batch 47 push** (run 49354768609, 18:00Z, main aadbce40), on both legs. So batch 47's tickets do NOT go to Done. A new run (49391720817, at 4df0d28f) is in progress.

Ubuntu: 1 failed of 365 files.
- `test/core/positions/cap133-master-lifetime.test.ts`, the dry-run case: "master (or its entries) is reachable at planScoped's head read: expected [ { master: 0, entries: 1 } ] to deeply equal [ { master: 0, entries: 0 } ]".

macOS: 4 failed.
- cap133-master-lifetime, the apply case: the same message.
- `test/core/positions/cap133-qe-entry-lifetime.test.ts`, the dry-run case: "expected [ 1200 ] to deeply equal [ 0 ]".
- `test/cli/cap128-qe.test.ts`, "policy set <file> --dry-run: M3 and M4 byte-equal, M5 the same refusal": timed out at 5000 ms (6058 ms).
- `test/cli/cap128-repeated-id.test.ts` criterion 3(a), "policy validate ... --instruments": timed out at 5000 ms (5335 ms).

Reading:
- The CAP-133 tests check GC reachability. They passed every local gate (one core) and fail on hosted runners, which suggests the test depends on GC timing. It could also be a real retention that only shows under other heap conditions, so it needs investigation.
- The cap128 failures fit the CAP-112 macOS timeout rule, which is CAP-144's domain.

Routed to cap154-adjacent? No. Routed as ci47-fix, to a senior engineer.

Both sets of failing tests are now EXISTING tests on main, so any edit to them is an owner E-line.
