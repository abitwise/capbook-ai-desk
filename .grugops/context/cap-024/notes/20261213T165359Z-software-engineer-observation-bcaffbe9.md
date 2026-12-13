---
id: 20261213T165359Z-software-engineer-observation-bcaffbe9
kind: observation
by: software-engineer
at: 2026-12-13T16:53:59.791Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - branch:grugops/ticket-to-pr-CAP-024
  - 20261213T165136Z-tech-lead-decision-f3937f49
  - 20261213T165300Z-orchestrator-decision-88245e46
  - ADR-0001
  - test/cli/run-heap.test.ts
supersedes: 
seal: sha256:d85552a1c07f21e49b488b45a9f267b2b082c784b49f39f11cad7749a5b80ee5
---

# Engineer: CAP-024 cap024-dev3 heavy-child timeout edit done at cd26d704; single-file run-heap green 2/2

Branch `grugops/ticket-to-pr-CAP-024`, worktree `/tmp/capdesk-cap024`, head **cd26d704** (one commit on dd42f2d3). Not pushed, not merged. Observation, not artifact-ref: no factory gate-run id exists for a local single-file run.

## Edit (exactly ruling f3937f49 section 2, `test/cli/run-heap.test.ts`)
- Comment line added above `const spawn`: `// Each hook or test that spawns children declares children x 240_000 + 60_000 (ADR-0001 heavy-child rule 4; compute-heap precedent).`
- c19 `beforeAll` 60_000 to 300_000; c19 `it` 60_000 to 300_000; c20 `it` 20_000 to 780_000. (Line numbers shift by 1 after the comment: now :223, :260, :373.)
- Unchanged: kill timer 240_000; c20 `beforeAll` 10_000; no `expect`, fixture, title or src line. Diff: 1 file, +4 -3.
- Commit cd26d704 `test(CAP-024): run-heap child-bearing timeouts per ADR-0001 heavy-child rule 4 (cap-024-tl3)`.

## Runs
- `npx eslint` and `npx prettier --check` on the file: clean.
- Suite lock `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` free; taken by mkdir with EXIT trap (owner "context cap-024 (cap024-dev3)"), no foreign vitest before. `taskset -c 0 timeout 300 npx vitest run test/cli/run-heap.test.ts` (16:52:59Z to 16:53:44Z): **exit 0, 1 file, 2/2 passed, 44.78 s**. `dist/` present, no build. Lock released, no background process left.
- No full run (budget spent, per ruling).

Not checked: per-child maxRSS and wall lines for this run were not read out (annotations are not in the default reporter); no full suite at cd26d704 and no hosted CI. The owner still signs E-1..E-3 by name before merge.
