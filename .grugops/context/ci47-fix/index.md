<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: ci47-fix

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T21:03:30Z | observation | orchestrator | high |  | Owner, chat 2026-12-14, verbatim: "1. pushed ; 2. signing these, Olger ; 3. ADR-0035 explain to me". The E-line signatures are recorded on the tickets: |
| 2026-12-14T21:33:59.553Z | decision | software-engineer | high |  | **ci47-fix diagnosis and fix (software-engineer, senior).** Branch `grugops/ticket-to-pr-CI47` at 56491ec7, worktree /tmp/capdesk-ci47, cut from local main d816f7c8. Test-only, 4 files, no src change. |
| 2026-12-14T21:33:59.595Z | observation | software-engineer | high |  | **ci47-fix evidence: commands as run, results as seen.** |
| 2026-12-14T21:57:05.216Z | decision | software-engineer | high |  | **ci47-fix E-lines, final, at head 56964ba6 (base d816f7c8). This supersedes 5edd88d6.** Owner signature needed per ADR-0001 gf-arch72. Published as a decision because an artifact-ref needs a gate_run and no gate has run yet. Hosted maxima come from two runs: 49354768609 (aadbce40) and 49391720817 (4df0d28f, whose test/cli/cap128-qe.test.ts equals d816f7c8's). A row that timed out shows a lower bound, not its true time. |
| 2026-12-14T21:57:05.243Z | observation | software-engineer | high |  | **Run 49391720817 (main 4df0d28f, before the fix): FAILURE.** Ubuntu passed. macOS failed: 2 of 378 files, Duration 3125.50 s. |

## Superseded (history)

| at | kind | by | superseded-by | note |
| --- | --- | --- | --- | --- |
| 2026-12-14T21:34:03.678Z | decision | software-engineer | 20261214T215705Z-software-engineer-decision-c7e3c48a | (Published as a decision: an artifact-ref needs a gate_run, and no gate has run on 56491ec7 yet. The Orchestrator binds it after the gate.) **ci47-fix E-lines: owner signature needed per ADR-0001 gf-arch72. Existing tests on main, edited at 56491ec7, base d816f7c8.** Each line below gives old -> new. Nothing else in these files changed: `git diff d816f7c8 56491ec7 --stat` shows 4 files, +46/-14. |
