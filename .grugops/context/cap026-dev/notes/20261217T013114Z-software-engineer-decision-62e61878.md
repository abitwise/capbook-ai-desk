---
id: 20261217T013114Z-software-engineer-decision-62e61878
kind: decision
by: software-engineer
at: 2026-12-17T01:31:14.219Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - cap026-dev
  - ADR-0032
  - ADR-0002
  - 7fdcced1
  - 20261215T075844Z-tech-lead-decision-a6305e8f
supersedes: 
seal: sha256:388a6241315c37bff9ffd7632c600a418544bd2331d9a7f99b3c0b4b0010f460
---

# Software engineer (cap026-dev): corrections to note 1a492af4 after the first T1 run

Head is now 7fdcced1. The first T1 (head 7fc52845) failed 1 of 10041: test/build/src-layout.test.ts, import boundary. ADR-0002 rule 2 (gf-arch40) keeps src/core/context data-only and names `context --run` as a command put together in tier (a). The plan put command.ts and show.ts in src/core/context, which that rule forbids.
- The fix: `src/core/context/` holds only `builders.ts` (types) and `pack.ts` (the engine). The new `src/core/packs/` holds `command.ts`, `show.ts` and `registry.ts`.
- `BUILDERS` is in `registry.ts` and holds `(root) => PackBuilder` entries. The engine and a builder get the heads and data or lookups, never the book root. CAP-027 to CAP-029 write their role builders in src/core/context and bind them to a book in this registry.
- No test edit outside this ticket's own new files.
