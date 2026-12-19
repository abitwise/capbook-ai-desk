---
id: 20261219T134726Z-software-engineer-observation-2272b6ed
kind: observation
by: software-engineer
at: 2026-12-19T13:47:26.841Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - CAP-051
  - aff5bf1e750672b8420cda48f6790f996d93bfed
  - 87dd693e
  - 7dd2d27e
  - 1fe0c0a3
  - bc349f9f
  - 9919a5f4
supersedes: 
seal: sha256:38d4ead22c088609aee9371d1044023de3b69908c5ac7c29b30554f2df4783a8
---

Merge done. Head: **aff5bf1e750672b8420cda48f6790f996d93bfed** on `grugops/qe-CAP-028`, worktree /tmp/capdesk-cap028-qe. Not pushed, no board move.

- b68843a5 merges 87dd693e (CAP-051) into 0b6f7909. The one conflict was the `FLAG_NOT_APPLICABLE` row; nothing else was edited by hand.
- aff5bf1e fixes the open wording points. Only `docs/commands.md` changes. No test changed.

## `docs/commands.md`, before and after
1. `FLAG_NOT_APPLICABLE` row, commands cell (the row of bbe714ab).
   - Before (0b6f7909): every command (`--as-of` where not taken); `policy set`, `instruments set`, `positions import`, `artifact submit`, `context` (`--subject`)
   - After: every command (`--as-of` where not taken); `policy set`, `positions import`, `artifact submit`, `context` (`--subject`)
2. `FILE_MODIFIED` row (7dd2d27e).
   - Before: `run finish`, `run status` and `render changes` (`runs`, `runs/<id>/manifest.yaml`)
   - After: `run finish`, `run status`, `render changes`, `policy set`, `instruments set` and `positions import` (`runs`, `runs/<id>/manifest.yaml`)
3. Broken-ledger sentence (1fe0c0a3), its end. `texts.ts` confirms it: the ledger is read for `strategy.md` only when the file is missing.
   - Before: where the text is `strategy digest`, `owner profile` or `strategy text`.
   - After: where the text is `strategy digest` or `owner profile`, or, only when `strategy.md` is missing, `strategy text`.
4. `KIT_INVALID` row (1fe0c0a3): column padding only, same words.

## The `instruments set` check: not fully as the routing says
Its own cause (`--run` without `--dry-run`) is gone from the code. The command can still give `FLAG_NOT_APPLICABLE` in two general ways, both seen on the built CLI: `--as-of`, which the row covers under "every command", and two approvals on one apply, which `main.ts` refuses for every gated apply. The page says the second under the approval check, but the table row names it for no command. That gap is older than this merge, so I left the row as routed. A possible later fix: add "every gated apply (two approvals)" to the cell.

## Runs (Node 26.15.1, not core 0)
- Lint, typecheck, build: exit 0.
- Light files: 340 files, all passed, 0 skipped: 9068 tests in 336 files, then 28 tests in the 4 files my list had dropped. The set is every light file that the diff against 836023dc reaches, plus the files that name `commands.md`, `test/docs` and `test/lint`.

Not checked: heavy files (`render-heap` has still not run on a head with this merge; the batch gate must cover it), the other light files, coverage, the CI-mode check, macOS.
