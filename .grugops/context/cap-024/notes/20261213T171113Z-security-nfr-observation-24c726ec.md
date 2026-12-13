---
id: 20261213T171113Z-security-nfr-observation-24c726ec
kind: observation
by: security-nfr
at: 2026-12-13T17:11:13.759Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - NFR-10
  - NFR-14
  - NFR-15
  - ADR-0030
  - ADR-0007
  - branch:grugops/ticket-to-pr-CAP-024
  - branch:grugops/qe-CAP-024
  - cd26d704
  - 39b243cc
  - 20261213T170500Z-orchestrator-decision-dd5b827b
  - 20261213T170313Z-qe-e2e-claim-7f421c75
supersedes: 
seal: sha256:bc42917f843edfc87c031626ba6fb7f2c760ceecab8dffd9c0ccd1c3525c8a1f
---

# Security/NFR: CAP-024 probes and evidence at cd26d704 (cap024-sec)

Code read with `cat`/`git diff 19c8c671 HEAD` in `/tmp/capdesk-cap024` (head cd26d704, clean; `dist/` rebuilt by the vitest globalSetup at 16:53Z, so it matches src). QE branch `grugops/qe-CAP-024` 39b243cc read from the QE notes, not re-run. Probes were scratch scripts in the session scratchpad that import `dist/` and use books in the scratchpad. No repository file was edited, nothing was committed on either branch, and no vitest ran. Node v26.14.0, Linux. Every probe is light: an in-process `run()` or one CLI process, about 1 s each.

## Probes (all reproducible from the scripts described)
- **P1 (QE gap 1, confirmed).** In-process `run()` with `--harness "a" + U+D800 + "b"`: `run start` exits 0 and the manifest holds `"harness": "a\ud800b"`. `run finish 0001-status` and `run status 0001-status` each exit 2 with one `FILE_MODIFIED`, `the run manifest is not valid YAML`. The hint is the stock FILE_MODIFIED one, `restore the file from git; ...`. That cannot help here, because git holds the same bytes the core committed. A second `run start` still exits 0 (`0002-status`), because CAP-024 has no one-open-run rule yet.
- **P2 (reach through real argv).** A real `node dist/cli/index.js run start ... --harness $'a\xed\xa0\x80b\xffc'` exits 0. The manifest holds U+FFFD for each bad byte, and `run finish 0001-status` exits 0. So Linux argv decoding cannot carry a lone surrogate. macOS was not probed: `UNKNOWN - verify` (ADR-0007 says decoded input holds none). Side fact: the host's `taskset` and `timeout` are a uutils build that refuses non-UTF-8 argv (exit 125), so this probe ran plain `node`.
- **P3 (library `startRun`, CLI check bypassed).** `startRun(..., { workflow: "a/b" })` exits ok and writes `runs/0001-a/b/manifest.yaml`. That is inside the book, but not in the run-id form, so no reader accepts it. `workflow: "../../x"` is refused by the guarded writer: nothing is written and nothing outside the book is touched. The core trusts its typed `workflow`; only the CLI's step 1 check (criterion 17) enforces the list. The reach is library-only: `src/index.ts` is `export {}` and the package is private.
- **P3b (QE gap 2, confirmed).** `addToRun(... "verdicts", { gate: "Bad Gate", ... })` returns ok and writes one ledger entry. Then `finishRun` refuses with `the run manifest does not fit the manifest schema`. CAP-024 has no caller of `addToRun`.
- **P4.** An id of 300 digits plus `-status` on `run status` and `run finish` gives exactly 1 `RUN_NOT_FOUND`, `field: id`. No ENAMETOOLONG leaks.
- **P5 (`runs` is a symlink to a directory outside the book that holds a valid `0001-status/manifest.yaml`).** `run status 0001-status` gives `RUN_NOT_FOUND`: the read does not follow the link (`readBookFile` requires a real directory by lstat at every component, plus O_NOFOLLOW). `run status` with no id gives `{runs: []}`. `run finish` and `run start` are refused by step 2a (`FILE_UNTRACKED` for `runs`). The outside manifest is byte-unchanged, and nothing new appears outside the book.
- **P6 (hostile id in the output).** `run finish "\u001b[2J\r0001-status"` in text mode writes one `capdesk: RUN_NOT_FOUND` line and no raw ESC or CR. With `--json`, `data.run` holds `\u001b` and `‮` as escapes (canonicalJson), never raw. The CLI escapes every value centrally (`escapeValue`, `escapeDocument`, `canonicalJson`).
- **P7 (NFR-10).** Each of `../0001-status`, `0001-status/../0001-status`, `"0001-status\n"` and `"0001-status\u0000"` on `run finish` gives 1 `RUN_NOT_FOUND`. Git HEAD and the ledger line count are unchanged after each.

## Code read (no run)
- `readManifest` checks the id against `RUN_ID` (`^[0-9]{4,}-(setup|update|status)$`, no `m` flag) before it builds a path. Then: the 16777216-byte bounded read, fatal UTF-8, `parseBook` (P4, aliases, surrogates), and the strict zod schema with `run` equal to the folder name.
- `checkManifestWrite`: the byte check first, then parse work only if the bytes pass. At-limit passes. One error with no `file`/`line`/`field`/`data`, and the limit in the message comes from the constant. Reserve = constant minus 1/16: 15728640 bytes and 135168000 parse work, with no second literal. It is called last, inside the `applyChanges` build: in `startRun` after the listing, heads and selection; in `changeRun` after `readManifest`. `finishRun` uses the full tier; `startRun` and `addToRun` use the reserve.
- `readSelectionId`: the policy is reduced to `base_currency`, and the positions to the `held` and `cashCurrencies` arrays, before the prices files are parsed. Each prices file is dropped inside `readLatestPrices`. So one large document is alive at a time, as the plan names.
- No new dependency (`package.json` and the lockfile are unchanged) and no new `child_process`, `eval` or `new Function` in src.
- `docs/commands.md` states every validation rule: the `--workflow` list, the id form, the listing rule, the tier limits and the messages.

## Not run, and why
- **NFR-15 old-space headroom measurement: blocked.** The plan was to rebuild the c19 book from the test's own BUILDER text and run `run start` with `--trace-gc` at 1536 MiB and once at 1280 MiB. The suite lock `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` was held (created 17:06Z; a `--maxWorkers=1` full run from `/tmp/capdesk-cap086` was live). Per the routing limits I reported it and did not wait. The ruling (decision note) does not depend on it.
- No heavy file, no full suite and no hosted CI was run by Security.
