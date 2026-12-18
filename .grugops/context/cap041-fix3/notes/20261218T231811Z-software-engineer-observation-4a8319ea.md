---
id: 20261218T231811Z-software-engineer-observation-4a8319ea
kind: observation
by: software-engineer
at: 2026-12-18T23:18:11.640Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - ADR-0011
  - ADR-0026
  - f17b018a
  - 816fef2f
  - 57f0604c
  - c3ef30398d5cac9cc07bfaed2d7f3c7c51fb550e
supersedes: 
seal: sha256:94a676655f744f36a5b2f8262bb0a451b15e2581f856c342942eab285df4d221
---

CAP-041 S-1 and S-2 fixed. Head c3ef30398d5cac9cc07bfaed2d7f3c7c51fb550e on `grugops/ticket-to-pr-CAP-041` (parent 433c2282). Not pushed, not merged, board not moved.

## Built (option A spec of 816fef2f, no deviation)
- **S-1**, `onLocked` in `src/core/book/writer.ts`: install mode runs the same `outOfBandScan` as every write and refuses on `CHAIN_BROKEN` alone, before the config check, with lock warnings only. `recorded` now comes from the scanned chain, so the ledger is not read a second time for it.
- **S-2**, `copyMode`: the mask is `0o777`.
- `docs/commands.md`: the spec's four edits, with the ACL sentence (A-3).

## Tests, each red without its fix
`test/cli/adapter-generate.test.ts`, with the old install branch put back in `onLocked`: 9 failed, 28 passed. The 9 are exactly the new ones:
- Approval text changed with its hash recomputed, last entry removed, ledger of 0 bytes: each on a fresh book and on a generated book with `charter.md` deleted (6).
- Ledger restored from HEAD, then generate repairs the book and `doctor` is clean (1).
- Broken chain and deleted config give `CHAIN_BROKEN` (1).
- Nothing to write still gives `CHAIN_BROKEN` (1).

`test/core/book/writer-short-write.test.ts`, with the mask back at `0o7777`: 1 failed, 11 passed. The one is the new `0o4755` case.

The "a pending OWNER_EDIT does not stop it" test is unedited. No new E-line: both test files are new in this ticket, and the only earlier line changed in them is an import in `adapter-generate.test.ts`.

## Checks with the fix, Node 26.15.1
- The two files alone: 37 of 37 and 12 of 12.
- Light files that reach `writer.ts`, through helpers too (`vitest related`, light project, one core): 264 files, 4445 tests, all passed. Not a gate run.
- Lint, typecheck and build: exit 0. Prettier is clean on the three `.ts` files. `docs/commands.md` fails its check, as it did at 433c2282.

## Work left
- Architect: the ADR-0011 and ADR-0026 text. BA/PM: the scope lines. I edited neither.
- Security re-checks S-1 and S-2, then QE.

Not checked: full suite, T1, heavy files, macOS, running as root. The spec's "does not depend on `git.autocommit`" has no test of its own; the check runs before the config is read. The ACL sentence rests on Security's probe.
