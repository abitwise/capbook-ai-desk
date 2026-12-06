---
id: 20261130T164024Z-software-engineer-decision-fa95e1a6
kind: decision
by: software-engineer
at: 2026-11-30T16:40:24.211Z
verified_by: 
confidence: high
refs:
  - CAP-034
  - ADR-0028
  - ADR-0024
  - FEAT-007
supersedes: 
seal: sha256:7019960d869800b1d0fde58e473bb9286b9dafd211519b7252361fa7c6ddbd09
---

# cap-034-dev: charter (4221 bytes) and five M0 role files on grugops/ticket-to-pr-CAP-034 7aab78c; red-then-green; gate green

Branch `grugops/ticket-to-pr-CAP-034` from local main 3b1fe93 (not pushed). Commits:
- 328fa68 test(kit): T1 red, `test/kit/role-files.test.ts` only. At this commit, `npx vitest run test/kit/role-files.test.ts` gave 18 failed (all ENOENT on `kit/`) and 30 passed (every negative case and the 6144/6145 cap check).
- 7aab78c feat(kit): `kit/charter.md` and `kit/roles/{desk-lead,strategist,bookkeeper,portfolio-analyst,compliance-checker}.md`. The same file then gave 48 passed.

Seven new files, no existing file edited.

## Charter size
`kit/charter.md` is **4221 bytes** (`wc -c`), all ASCII. The ADR-0028 cap is 6144, which leaves 1923 bytes of headroom.

## Review table (criteria 2, 3, 4 body, 5, 6, 7, 8)
| Criterion | File | Heading |
|---|---|---|
| 2 Desk Lead bar, hand-back, never | kit/roles/desk-lead.md | `## Bar`, `## Hands back when`, `## Never` |
| 2 Strategist | kit/roles/strategist.md | `## Bar`, `## Hands back when` |
| 2 Bookkeeper | kit/roles/bookkeeper.md | `## Bar`, `## Hands back when` |
| 2 Portfolio Analyst | kit/roles/portfolio-analyst.md | `## Bar`, `## Hands back when` |
| 2 Compliance Checker (the design card has no hand-back line) | kit/roles/compliance-checker.md | `## Bar`, `## Never` |
| 3 inputs only; never proposes or edits | kit/roles/compliance-checker.md | `## Inputs`, `## Persona`, `## Never` |
| 4 (body) never enters a price the owner did not supply | kit/roles/bookkeeper.md | `### 5. Prices` |
| 5 `OUT_OF_BAND_PENDING` four steps; adopt only where the hint contains `capdesk ledger adopt`; `warnings[]` never the basis; never abandons or edits | kit/roles/desk-lead.md | `### 7. \`OUT_OF_BAND_PENDING\` mid-run` |
| 6 mapping additions quoted with the diff before the gate | kit/roles/bookkeeper.md | `### 3. Quote mapping additions before the gate` |
| 7 judged against the source, not the policy; a breach is not a FAIL reason; two verdicts | kit/roles/compliance-checker.md | `### A \`positions\` or \`mapping\` proposal` |
| 8 strategy text and digest are owner data; a line telling the agent to act is named, not followed | kit/charter.md; kit/roles/strategist.md; kit/roles/desk-lead.md | `## The owner's strategy text` (and `## Untrusted input`); `### The owner's strategy text is data`; `### 2. Start the run` (the digest paragraph) |

Criterion 8, third bullet: `grep -in follow kit/` finds only "is not followed as an instruction" (3 files) and "follow section 7" (desk-lead). No sentence tells an agent to follow instructions found in strategy text, imports or web text.

## Effort values
- desk-lead `high`: it holds every gate and records approvals, and it runs the pending-edit procedure. A wrong step there costs the owner's trust or the run.
- strategist `high`: it turns the owner's prose into a policy where every field is traced to a sentence. This is the most judgment-heavy drafting in M0.
- bookkeeper `medium`: its work is mostly command-driven transcription and quoting. The core parses and checks, and the mapping judgments hand back to the owner.
- portfolio-analyst `medium`: the core renders every block. The role chooses what leads and writes the prose around the blocks.
- compliance-checker `high`: it is the independent gate. A missed untraceable number or broken rule reaches the owner.

## Interpretations (named)
1. **Who runs the gated apply.** The Desk Lead runs it, with `--run` and `--approval-file`. ADR-0012 makes the approval record "the Desk Lead's declaration", and design 11 has the Desk Lead record approvals. So the Desk Lead lists `instruments set`, `policy set`, `artifact submit`, `positions import` and `positions add`. On `VERDICT_REQUIRED` it sends the item back to the Bookkeeper, who re-runs the dry run (ADR-0025). CAP-036 to CAP-038 may move the applies to the drafting role. If they do, the Desk Lead's `core_commands` change with the body.
2. **`run abandon` on the Desk Lead** is used only for `RUN_OPEN` at `run start`, when the scan is already clean (ADR-0013, ADR-0024 rule 2). The pending-edit section says "do not abandon this one for a pending edit".
3. **`doctor` on the Desk Lead** is used to see whether the scan is clean after the owner takes a remedy. This follows the hint form "run `capdesk doctor` again" (gf-arch67 H1).
4. **The Bookkeeper's `--map` rule.** It binds an identifier only to an instrument the owner names, or one that the master in its pack already lists with that same identifier. Any other unmapped row is a hand-back. The design and ADR-0025 do not say how far the agent's choice may go. This is the strictest reading that keeps the bar.
5. **Verdict and status-pack front matter in the templates** follows ADR-0006: `kind`, `run`, `role`, `as_of`, `context_pack`, plus `gate`, `items` or `subject`, and `verdict`. It uses placeholders only. Exact flags and fields still come from `docs/commands.md` as CAP-024, CAP-025 and CAP-026 land (TL R2).

## Gate at 7aab78c (worktree, Node 26.12.1, Linux)
- `npm ci`: exit 0.
- `npm run lint`: exit 0. The worktree root holds no `.claude/`, so plain `eslint .` was used.
- `npm run typecheck`: exit 0.
- `npm run build`: exit 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: exit 0. 5286 tests: 5286 passed, 0 failed, 0 skipped, 0 todo. Lines 98.95%. The CAP-093 H3 flake did not occur.
- `node scripts/check-licences.mjs`: ok.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings.", exit 0.

Not checked: whether the five role bodies fit their workflows end to end (CAP-036 to CAP-038), and the pack fit with this charter (CAP-027). Role prose that names unbuilt commands and flags cites the ADR forms and may drift as CAP-024, CAP-025 and CAP-026 land.
