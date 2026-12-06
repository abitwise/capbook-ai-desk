---
id: 20261129T173056Z-qe-e2e-observation-dcc32f91
kind: observation
by: qe-e2e
at: 2026-11-29T17:30:56.615Z
verified_by: 
confidence: high
refs:
  - CAP-072
  - ADR-0001
supersedes: 
seal: sha256:538d497f824985d53f276bf5bf2e9ab01138cb00169b4387def5973df79bcc30
---

QE/E2E, subtask cap-072-qe. CAP-072 on grugops/ticket-to-pr-CAP-072, reviewed at 98d30fd (on local main 58227f0). QE head b12c8e9: one test-only commit that adds 3 new files and changes no existing file. Inputs: Tech Lead note 20261129T170745Z-tech-lead-decision-d9a59990, Orchestrator note 20261129T170836Z-orchestrator-decision-1f6ed03f (T6 acknowledged), engineer note 20261129T171939Z-software-engineer-decision-1ccdf9e2, Orchestrator re-check 20261129T172109Z-orchestrator-observation-b1fcd12d. Rules: ADR-0001 "YAML strings" and the ADR-0007 gf-arch15 bullet (gf-arch37, owner-instructed 2026-11-29).

RESULT: PASS. 0 blocking gaps. 8 INFO items below; item 1 is for the Security/NFR re-check.

## Criteria against their tests
- C1: yaml-surrogate.test.ts covers the 4 probe texts on line 1 and nested in a list-item map on line 3, with toEqual on the reason and line. Holds.
- C2: raw U+1F600, \U0001F600, single-quoted '\uD83D' (6 characters), and the escaped-pair trap. Holds.
- C3: config-surrogate.test.ts checks: code 2; exactly one CONFIG_INVALID with the fixed message, file, line 6 and no field; parity with loadConfig; JSON.parse plus isWellFormed on every key and value; and the regex absent. The strict check catches a lone surrogate (JSON.parse keeps it, and isWellFormed is false). Holds, but see INFO 2.
- C4: ledger-surrogate.test.ts covers line 1, line 2, readLedger, the top-level key (TL call), the pair trap, and the applyChanges stop with an unchanged snapshot. Holds.
- C5: these files are byte-identical to 58227f0 (`git diff --quiet` exit 0): the CAP-055 tests (escape, edges, canonical-escape, hash, replan-qe) and yaml, yaml-escape, ledger, config, config-bounds(-qe) in core and cli, and merge-escape-book-qe4. All are green in the full run.

## Red first, re-checked by QE
Scratch copy of the tree with 58227f0's yaml.ts and ledger.ts (taken with git show), plus the engineer's 3 new test files: 16 failed, 8 passed. The 16 are the 8 C1 cases, the anchor edge, ledger 4.1-4.4 and 4.6, and both CLI cases. This matches the engineer's note. The new src with the OLD version.test.ts fails exactly 1 of 35 ("...that round-trips"). QE's own new tests on the old src: 31 failed, 21 passed (52). Every refusal case is red; the accept, order and control cases are green.

## Test integrity
`git diff --name-status 58227f0..98d30fd -- test` lists A for the 3 engineer files and M test/core/positions/version.test.ts only. T6 (98d30fd, committed alone, 6+/5-) keeps every write-side assertion: the `\ud800` ASCII escape, the printable-ASCII regex and the id regex. Only the read-back became ok false, FILE_MODIFIED, file positions/x.yaml, no field. QE's commit b12c8e9 adds new files only. No skip was added.

## YAML forms probed (all pinned in test/core/model/yaml-surrogate-qe.test.ts)
- Refused, with the scalar's line:
  - block map value; block list item; flow-map key (line 1 and line 2); flow-list item (inline, and on its own line 3);
  - a value under a non-string key; after `---`;
  - anchor and alias (names the anchor line 2, not the alias line 3); first of two offenders;
  - a lone surrogate at the end of a 5000-character string (line 4); \U0000DFFF; a code-built raw lone surrogate;
  - a pair split by a line fold (the fold joins with a space); a reversed pair.
- Accepted:
  - plain `x\uD83D` and plain key `k\uD83D` (no escape in plain); single-quoted;
  - `|` and `>` block scalars; comments holding `\uD83D`;
  - `\x41\xff`; `\N \_ \L \P \0 \e`;
  - a pair joined across an escaped line break.
- Multi-document input: parseBook refuses it as MULTIPLE_DOCS ("more than one YAML document", line 2) before the surrogate check, so the surrogate is never reached.
- Order: an explicit tag on the same scalar wins. A merge key, a nested merge key, a duplicate key and a syntax error after an earlier surrogate all win. The engineer's test covers a tag after an earlier surrogate.

## Ledger (test/core/book/ledger-surrogate-qe.test.ts)
- Refused: a nested-object key, a string in a nested array, a reversed pair, a lone surrogate at the end of a long string.
- Accepted: a valid escaped pair in a nested value.
- A bad middle line followed by good lines throws "line 2". The throw message carries no file text.
- applyChanges writes nothing and stays stopped on a retry: snapshot unchanged, no .capdesk/lock, ledger length and HEAD unchanged.

## Callers of parseBook on 58227f0 (3; parseLedger has 1, readLedger, reached from writer.ts:182)
- src/core/book/config.ts:185 loadConfig (reachable from the CLI through main.ts): CONFIG_INVALID, "the config file is not valid YAML: a string holds an unpaired surrogate escape", file .capdesk/config.yaml, line, no field. QE CLI cases: a dispatch value (line 3), a nested git key (line 6), a flow-map key (line 4), a key over the 64-code-point cut with the escape past the cut (line 6). In each, a tag on a later line wins, comments still load, and --json is strict-safe.
- src/core/book/versions.ts:110 readHeads (library only, no CLI caller yet): FILE_MODIFIED "the heads file is not valid YAML", file .capdesk/state.yaml, hint, no field, no line. On 58227f0 the same file gave FILE_MODIFIED "holds a key other than policy and positions" with the lone-surrogate key in `field` (measured). CAP-072 closes that path too.
- src/core/positions/version.ts:189 parseVersion (library; used by store.ts for the head read and the pre-write guard): FILE_MODIFIED "the stored version is not a valid position version", file, hint. A control without the escape reads ok. storeScopedVersion with a code-built lone-surrogate account now throws the fixed TypeError ("does not fit position version schema 1") before writing; snapshot unchanged. On 58227f0 it wrote the version.
- No message echoes file text: each is fixed text, and the tests assert it. YAML_MALFORMED callers are not on main.

## CAP-012 interplay (INFO; probed, not fixed)
`git merge-tree --write-tree 98d30fd dd7c61f` is clean (tree f509bd1). The scratch copy of that tree was removed afterwards. On it, in-process `run(["test","gated",...,"--approval","ok <U+D800>"])` exits 0 and writes ledger line 2 with `"instruction":"ok \ud800"`. readLedger then throws "ledger: line 2 is not an entry", and every later core write gives INTERNAL_ERROR. The book stays unchanged (no data loss), but writes stay blocked until someone repairs the ledger by hand: the core writes a line its own read refuses.
- Reach:
  - not from Linux argv: the WTF-8 bytes ED A0 80 decode to U+FFFD x3 (measured on Node 26.12.1);
  - not from --approval-file (fatal UTF-8 decode);
  - Windows argv: UNKNOWN - verify.
- Merged-tree suites (test/core, test/helpers, approval and approval-qe, config-surrogate): 1151/1151 pass.

## Gaps (all INFO, none blocking)
1. INFO (Security/NFR to rate): the CAP-012 `--approval` lone surrogate above. The fix would be CAP-012's (a well-formedness check in readInstruction), not CAP-072's.
2. INFO: the criterion-3 regex `/\\ud[89a-f][0-9a-f]{2}/i` also matches the legitimate JSON text `"k\\uD83D"` (an escaped backslash). It does not fire on the CAP-072 fixture. QE's CLI tests use a lookbehind form, which is self-tested.
3. INFO: for a multi-line double-quoted string, the line is the scalar's first line, even when the escape sits on a later line. This fits "the line of the offending scalar". Pinned.
4. INFO: tag and merge key share one pass, so between the two, document order wins. Both win over the surrogate check, as the ticket requires.
5. INFO: accept narrowings, per the ticket. A surrogate in the dispatch value now gives CONFIG_INVALID (parse), not DISPATCH_SETTING_INVALID. readHeads and storeScopedVersion change as described above.
6. INFO: yaml.ts:127 (`range` undefined) is uncovered. It is defensive, the same as the existing lines 99 and 106.
7. INFO: T6 does not assert the FILE_MODIFIED message. QE's parseVersion test pins it.
8. INFO (process): `prettier --write` turned the ` `, ` `, ` ` and `ÿ` escapes in a test file into raw characters, and the CAP-058 invisible-chars guard caught U+2028 and U+2029. QE rewrote them with String.fromCharCode before committing. Test authors should build these characters in code.

## Gate at b12c8e9 (worktree, Node 26.12.1, Linux; each run once, no timeouts)
- npm ci: 0
- `npx vitest run --coverage`: 0. 94 files, 2136/2136 passed, 0 failed, 0 skipped.
- Coverage: 97.63 statements, 93.78 branches, 100 functions, 98.35 lines (yaml.ts 100/85.29, ledger.ts 97.22/95.83).
- `npm run lint` (plain eslint .): 0
- typecheck: 0
- build: 0
- check-licences: ok
- Skip count N=0 (vitest JSON); skip-integrity --skip-count 0: "No findings.", exit 0.
- An earlier full run, before the String.fromCharCode fix, failed only test/build/invisible-chars on QE's own file (INFO 8). It was fixed and amended, and the re-run was green.

Board: no move by QE (the Orchestrator owns it). Security/NFR was triggered by the Tech Lead plan, so the next step is In Review -> In Security/NFR. Nothing pushed, nothing merged; no board, ticket or queue edits.
