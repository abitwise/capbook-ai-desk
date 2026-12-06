---
id: 20261130T183231Z-agents-md-scribe-decision-1039a440
kind: decision
by: agents-md-scribe
at: 2026-11-30T18:32:31.357Z
verified_by: 
confidence: high
refs:
  - CAP-099
  - CAP-102
supersedes: 
seal: sha256:71694efde95202848b41973736ecabcd0b54af305dcf0a1078d612e93f7ff46d
---

AGENTS.md scribe, subtask agents-md-r1: R-1 applied (owner note f620ae8d item 10; CAP-099 Security note fe3a2acf, "Recommended clean-room / gate command").

Changed AGENTS.md (planning branch grugops/bootstrap-greenfield-capdesk, working tree only; the Orchestrator commits):
- Test (all, with coverage): `npm test` now notes that vitest.config.ts's reporter list adds the CAP-099 skip guard, and that the gate also runs `npm test` on its own (exit 0) for CI parity.
- Test integrity: the old `npx vitest run --reporter=json --outputFile=<file>` capture (which dropped the guard) is replaced by the CAP-099 gate run `timeout -s KILL 600 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/vitest.json` (gtimeout on macOS); N = numPendingTests + numTodoTests from that JSON (missing or unparseable is UNKNOWN - verify, never 0); `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"`. Rules carried: no -t, file, file:line, --project or --config filter; `--reporter=default` alone drops the guard; pass needs vitest exit 0, N 0 with no guard line, skip-integrity exit 0 and `npm test` exit 0; a pre-CAP-099 tree drops the one skip-guard flag.
- The c4deb3b safety bullet, section order and the 12 rules are unchanged. Size about 16.8 KB, well under the 32 KiB cap.

Verification (read-only, suite not run): local main is 898d3c3. At 898d3c3, package.json (`"test": "vitest run --coverage"`), test/helpers/skip-guard.ts, vitest.config.ts (reporters = configDefaults.reporters + skip-guard.ts), .grugops/test-skips.md and tools/grugops/skip-integrity.js all exist; node_modules/vitest/vitest.mjs exists in the main checkout. The command form was executed by Security as probe R4 on 171d76b; it has not been re-run at 898d3c3, and AGENTS.md says so.

Main vs planning AGENTS.md: before this edit, `git show 898d3c3:AGENTS.md` differed from the planning branch only by the c4deb3b safety bullet (bound exploratory commands under timeout 300; stop background commands before handback), which is absent on main. After this edit, main also lacks the R-1 Test and Test-integrity lines. The Orchestrator decides how main's copy follows.
