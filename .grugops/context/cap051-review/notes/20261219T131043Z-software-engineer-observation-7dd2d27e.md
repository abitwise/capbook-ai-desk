---
id: 20261219T131043Z-software-engineer-observation-7dd2d27e
kind: observation
by: software-engineer
at: 2026-12-19T13:10:43.441Z
verified_by: 
confidence: high
refs:
  - CAP-051
  - 489342c0d8c20ed08136bed3b75df511d680e568
  - f0d6f132
  - 47bef408
  - 9c22f19e
  - b62223a7
  - ADR-0021
  - ADR-0026
supersedes: 
seal: sha256:36464f69a6d64c67d419d3ee9fe9eb6c1aa618f77e39abaeccb80cc4b65366d4
---

Review: pass

Commit: 489342c0d8c20ed08136bed3b75df511d680e568

**CAP-051, code review of the whole ticket.** No blocking finding. It may go on to QE/E2E; the Security review and the E-051-5 memory probe are separate and still open.

**What I reviewed.** Local `main` 836023dc holds CAP-168 and CAP-050. A trial merge of the head into it is clean (tree 8bf13525). The ticket's own diff is that tree against `main`: 14 files (6 in `src/`, `docs/commands.md`, 7 test files).

## Findings

1. **Docs, not blocking.** In `docs/commands.md`, the `FILE_MODIFIED` row of the code table names the commands that read `runs` and the run manifest, but not the three gated commands. A gated apply can now return it for `runs` or `runs/<id>/manifest.yaml`. The new "Run checks" section does say so. Fix it with the next edit of that table.

No lean finding.

## Checklist

- **Scope:** only the ticket. No refactor, dependency, `vitest.config.ts` or `.grugops` change. No test skip added.
- **Criteria:** all 14 have a CLI test in `test/cli/run-gate.test.ts` that asserts what the criterion says. Each refusal compares the files, the ledger and HEAD. Proposals come from the real dry run.
- **Order of the checks** in `onLocked`: lock, scan, config, run state, head check, approval, build, the change set's own faults, verdicts. This matches ADR-0026 groups 2 to 6. `NO_CHANGE` returns before the verdict check.
- **Under the lock:** both checks use one manifest read made after the lock is taken. The three race tests cover a run start, an abandon and a late `FAIL`.
- **Exemption:** only `ledger adopt` skips the checks, by the mode test. The three other gated commands in `src/cli/commands.ts` all pass an approval to the writer.
- **Match:** by kind and content hash, last entry wins, a path never counts (S25-2). A fault in finding the run refuses; it is never read as "no run".
- **Errors:** messages hold no argument text; values in the text lines go through `escapeValue`.
- **E-051-1:** the set-up changed as planned; every assertion stays, with a real run id.
- **E-051-2:** removing the test is right. It pinned the refusal this ticket replaces, and criteria 1, 2 and 5 cover `--run` on the apply for all three commands. The empty `--run=` test stays.
- **Deviations:** both accepted. One "Run checks" section avoids three copies; the F1 case is sound in `run-gate.test.ts`.
- **The plan's three choices** (all items listed in `data.items`, the text lines, the wording): accepted.

## What I ran

On a scratch copy of the trial merge, on core 2, without the suite lock:

- Typecheck: clean.
- The 6 new or changed test files: 139 of 139 passed.
- 24 neighbouring light files (CAP-050, CAP-168 and CAP-046 QE, approval, contract, docs, codes and others): 472 of 472 passed.
- Five temporary mutations, each caught by `writer-run-gate.test.ts`: run state after the head check; run state after the approval; one `PASS` enough for all items; path faults no longer first; an open run ignored without `--run`.

**Not checked:** the memory probe (the item map is kept during the build, as note b62223a7 says), heavy files, the full light suite, lint, the T1 gate, the CI-mode check, macOS.
