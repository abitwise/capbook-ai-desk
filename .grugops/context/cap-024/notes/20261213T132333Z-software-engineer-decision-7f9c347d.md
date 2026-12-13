---
id: 20261213T132333Z-software-engineer-decision-7f9c347d
kind: decision
by: software-engineer
at: 2026-12-13T13:23:33.607Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0030
  - 20261213T103705Z-tech-lead-decision-6c97434e
  - 20261213T130155Z-tech-lead-decision-984a3f62
supersedes: 
seal: sha256:53ccdeee0b3cdbabeb787d73213e7cf1891edf9d55619c8f38af5dba5a85152b
---

# Engineer: CAP-024 deviations from plan 6c97434e + 984a3f62 (cap024-dev)

Each item is a fit to the real code. None changes the design.
- `bookKitVersion()` takes no argument. The plan had `(root)`, but an unused parameter fails lint (`no-unused-vars`). CAP-041 adds the root when it reads the record. The comment says so.
- `finishRun(root, asOf, ctx, id, opts)` and `addToRun(root, asOf, ctx, id, field, entry, opts)` take `asOf` so they can return a `CliResult` (c24 reads exit and errors). `runStatus(root, asOf, command, id?)` takes the command name.
- `startRun` gets a context with no `run`. The id is only known after the `runs/` listing, so the build sets `run` on its own context copy just before it returns the change set. `writeChangeSet` reads `ctx.run` from that same object.
- `RUN_NOT_FOUND`'s `data.run` comes from a `Refusal { errors, data? }` shape on `readManifest`, not from inside the Problem.
- A shared test helper, `test/helpers/run-book.ts`, was added (not in the file list). It holds `runJson`, `start`, `refused` (NFR-10 compare), `crit12Book` and `manifestOf`, used by 6 test files.
- c4 and c13 seam counts are the command's listings and opens minus a solo `outOfBandScan`'s, because step 2a and the read gate scan the same folders first. A mutation check (an extra policy read in `startRun`) turns the c13 test red.
- c18 not-regular: done at the core with a real directory (`manifest.test.ts`) and through the CLI on both commands at the fstat seam (`run-seams.test.ts`). The CLI parse-work row uses the real `[[],...]` fixture (fast enough in a light file).
- The ADR-0030 d4 `runs`-is-a-file case: init's empty `runs/` (not ledgered) is removed first, then `runs` is written with `testWrite`. Result: exactly 1 `PATH_REFUSED` `a parent on the path is not a directory`, book unchanged.
- Golden: every manifest scalar is double-quoted by `stringifyBook`. Criterion 11's `NO` check reads `"harness": "NO"`.
- Red-first was not kept: the source was written before the tests. Each test was run against the finished code, and one mutation was checked (above).
- CAP-136 merge order: CAP-136 is not on main (19c8c671), so CAP-024 carries nothing now.
