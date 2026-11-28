---
id: 20261128T085401Z-agents-md-scribe-decision-01257f54
kind: decision
by: agents-md-scribe
at: 2026-11-28T08:54:01.116Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - CAP-001
  - ADR-0001
supersedes: 
seal: sha256:57d2fdc42c674fa75f49d56ed67e5dd9ad5297ef30f98dee47e9baad742309ce
---

AGENTS.md Scribe, subtask gf-agentsmd2, 2026-11-28: I filled the AGENTS.md Commands slots from the CAP-001 toolchain scaffold. Only AGENTS.md was edited. Nothing was committed.

## Decision: can a command proven on an unmerged ticket branch fill a slot?
Yes, with one visible marker. The hard limit forbids invented or unverified commands. These commands are verified: they were measured on branch grugops/ticket-to-pr-CAP-001, head 8b99e6a, which passed QE (20261128T083435Z-qe-e2e-observation-3508f177) and Security/NFR (20261128T083933Z-security-nfr-observation-885b7544). Leaving them `UNKNOWN - verify` would hide real evidence from every later role.

The risk: this branch and main have no package.json, so a reader could run a command that fails. One bold line at the top of Commands handles that: "Proven on CAP-001 branch, lands when merged". It names the branch and head, says the commands fail until a human merges, and states the run platform (Node 26.12.1, Linux; Node 24.11 and macOS not checked, CAP-004). I used one header line, not a tag on every line, to keep the file short.

Follow-up: once CAP-001 merges to main, re-activate the Scribe to drop the "lands when merged" wording. If CAP-001 is abandoned or its scripts change before merge, the filled slots must go back to `UNKNOWN - verify`.

## Slots filled (evidence)
- Install: `npm ci`. Gate runs by engineer d0a3bb2c, QE 3ef48949 and Security 885b7544, all exit 0.
- Dev / run: `npm run build && node dist/cli/index.js --version`. Engineer 20261127T222626Z-software-engineer-observation-8d02aead: prints 0.0.0, exit 0; `--help` prints usage.
- Test (all, with coverage): `npm test` (vitest run --coverage, lines >= 80 in vitest.config.ts). 228/228 passed, lines 93.65% (QE 3ef48949).
- Test (single file): `npx vitest run <file>`. Engineer 8d02aead ran test/cli/main.test.ts, exit 0.
- Skip-count capture: `npx vitest run --reporter=json --outputFile=<file>`, N = numPendingTests + numTodoTests. Engineer 8d02aead and the r2 gate table. QE 3ef48949 used the stdout form. I did not add a jq pipe, because none was run.
- Skip registry check: `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`. Exit 0, "No findings." (d0a3bb2c, 3ef48949). This is a factory tool and works on this branch now.
- Lint (all): `npm run lint`. Exit 0 in all three gate runs.
- Lint (single file, autofix): `npx eslint <file> --fix`. Engineer 8d02aead ran src/cli/main.ts, exit 0.
- Format (single file): `npx prettier --write <file>` and `npx prettier --check <file>`. Engineer 8d02aead, both exit 0.
- Typecheck (all): `npm run typecheck`. Exit 0 in all three gate runs.
- Build: `npm run build`. Exit 0, 6 files in dist.
- Licence check: `node scripts/check-licences.mjs`. Exit 0, "check-licences: ok (package-lock.json)". The gpl fixture exits 1 and names the package (8d02aead).
- Clean / reset: `rm -rf dist coverage` exits 0 (8d02aead). The gate runs started from `rm -rf node_modules dist coverage` followed by `npm ci`.

## Slots left `UNKNOWN - verify`, and why
- Typecheck (single file): never tried. `tsc <file>` ignores tsconfig.json (engineer 8d02aead), so use `npm run typecheck`.
- Format (all): `npx prettier --check .` fails on 500+ kit and memory-bank files because there is no .prettierignore. CAP-004 decides.
- Acceptance / BDD: no acceptance runner is scaffolded.
- E2E: the CLI golden-file suite does not exist yet.
- Docs build / link-check: no docs build exists.

## Not changed, flagged for the Orchestrator
- The Mission line "no code, package or CI exists yet" is still true on this branch and on main. Change it when CAP-001 merges.
- ADR-0001 Consequences says the slots stay `UNKNOWN - verify` until the scaffold slice proves them. That condition is now met on the branch. The Architect owns any ADR wording change.

All 11 claim markers (C-28-010..C-28-020) and the generated guarantees-pointer section are intact. AGENTS.md is 14345 bytes, under the 32 KiB cap.
