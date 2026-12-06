---
id: 20261129T173833Z-security-nfr-decision-4f838a18
kind: decision
by: security-nfr
at: 2026-11-29T17:38:33.164Z
verified_by: 
confidence: high
refs:
  - CAP-072
  - CAP-066
  - ADR-0001
supersedes: 
seal: sha256:86838972a4b9ea99fdf8f9066f9c5ef5ad5c78cec463af8ef3bf655117374da2
---

Security/NFR, subtask cap-072-sec. Short re-check of CAP-072 on grugops/ticket-to-pr-CAP-072, head b12c8e9 (9f4e760 the fix, 98d30fd the declared T6 change, b12c8e9 QE tests only) on local main 58227f0. Read: Tech Lead plan 20261129T170745Z-tech-lead-decision-d9a59990, Orchestrator 20261129T170836Z-orchestrator-decision-1f6ed03f, engineer 20261129T171939Z-software-engineer-decision-1ccdf9e2, Orchestrator re-check 20261129T172109Z-orchestrator-observation-b1fcd12d, QE 20261129T173056Z-qe-e2e-observation-dcc32f91 (PASS, 8 INFO). Rules: ADR-0001 row "YAML strings" and the ADR-0007 gf-arch15 bullet, both "(gf-arch37, owner-instructed 2026-11-29)". Aligned with cap-012-sec2 (context cap-012, note 20261129T173202Z-security-nfr-decision-dfcc870d) and the Orchestrator's M4 (context cap-012, note 20261129T173244Z-orchestrator-decision-085d86df). Code read with git diff/show; probes in a detached scratch worktree at b12c8e9 (Node 26, Linux), now removed. Nothing committed; board, tickets and queue not edited. Config: asvs_level L1, compliance_regime [].

RESULT: BLOCKED. One required fix (F-1, LOW, required by M4). R-066-1 itself is closed on the read side. CAP-072 cannot go to Ready for UAT at b12c8e9: the fix adds src code (writer, and approval.ts once CAP-012 is on local main), so UAT now would test the wrong head.

## R-066-1: CLOSED on the branch (closes on main when CAP-072 merges)
My original probe, re-run through run() on a book made by the real `capdesk init`, with a probe read command and --json:
- `? "kk\uD83D"` in config.yaml: exit 2; exactly one CONFIG_INVALID, file .capdesk/config.yaml, line 6, no field, message "the config file is not valid YAML: a string holds an unpaired surrogate escape". JSON.parse succeeds, every key and string isWellFormed, and no unescaped `\ud8`-`\udf` escape (lookbehind regex that skips an escaped backslash). Text mode: exit 2, one capdesk: line, no U+FFFD. Before (58227f0): CONFIG_KEY_UNKNOWN with field `kk\ud83d` (red-first by engineer and QE).
- Same result for a value `"x\uDC00y"`, `"\U0000D83D"`, the dispatch value (line 3) and a flow-map key. Control: the escaped pair `😀` still loads (unknown key `kk` + U+1F600).
Every other caller:
- parseBook: config.ts:185 (above); versions.ts:110 readHeads gives FILE_MODIFIED "the heads file is not valid YAML", no field, no file text; positions/version.ts:189 parseVersion gives the fixed FILE_MODIFIED. Both library-only today; QE tests pass (I ran them: 9 files, 140/140).
- parseLedger: one caller, readLedger, reached only from writer.ts:182 (write path). A bad ledger line through a probe mutating command: exit 1, INTERNAL_ERROR "ledger: line 2 is not an entry" (fixed text), --json strict-safe, HEAD unchanged, no file written, no lock left. Read commands are unaffected.
- No other YAML parse exists in src (parseDocument only in yaml.ts). lock.ts JSON.parse compares host and pid and echoes nothing: no exposure (agrees with the Architect).
- Both deadline triggers are closed for text read from a file. Code-built strings keep ADR-0002 rule 4, as the ADR line says.

## F-1 (required fix, LOW, default severity unchanged): the core can write a ledger line its own read now refuses
Same issue as cap-012-sec2's gap 4 and Q3; I align with its ruling and with M4, and do not re-rate it.
- Measured on b12c8e9 alone, without CAP-012: applyChanges with a code-built change-set path `notes/a<U+D800>.md` succeeds, the ledger records `\ud800`, and the next write throws "ledger: line 2 is not an entry". Every later core write is blocked until a hand edit or a git revert. The same probe shows a pre-existing latent mismatch (main too): the file lands on disk as U+FFFD, and the autocommit misses it (left staged), while the ledger names the surrogate.
- With CAP-012 on the base: `--approval` text holding a lone surrogate does the same (QE gap 1, cap-012-sec2 Q1).
- Reach: none on supported platforms. No src caller builds a path from user text; Linux/macOS argv decode gives U+FFFD; --approval-file is fatal-decoded; src/index.ts exports nothing. Windows argv: UNKNOWN - verify. Impact: write availability of the owner's own book; no data loss, nothing half-written, recoverable from git.
- Why it binds CAP-072: CAP-072 changes the read rule and so creates the brick. M4 (Orchestrator 085d86df) says CAP-072 does not merge without the fix.
- The fix (as cap-012-sec2 states it; the Tech Lead picks the form): the core writes no string its own read refuses, checked before step 4 writes the first byte, in writeChangeSet or earlier, never in makeEntry or appendEntry (a refusal there leaves files with no entry). Either (i) build the candidate entry before step 4 and require parseLedger(entryLine(entry)) to accept it, the same round-trip as storeScopedVersion; or (ii) pathProblems refuses a path that is not well-formed (PATH_REFUSED). My preference is (i): it covers every present and future entry field, including the approval record, with one check. Test: a lone surrogate in a change-set path leaves the book byte-identical and the ledger readable; once CAP-012 is on local main, the same for `--approval` text.
- Whichever of CAP-012 and CAP-072 merges second also adds the readInstruction refusal (APPROVAL_REQUIRED, field approval, fixed message) with its run() test and docs line. Expected order: CAP-012 first, so both parts land in CAP-072.
- Hand back: CAP-072's Tech Lead (the M4 owner) re-plans; the engineer implements; then QE delta and a Security delta re-check on the new head.

## CAP-015 serializeVersion: no fix needed (confirmed)
storeScopedVersion (store.ts:70-77) runs `if (!parseVersion(bytes, file).ok) throw new TypeError("storeScopedVersion: the built version does not fit position version schema 1")` inside the build callback, before writeChangeSet writes anything. QE's test (code-built lone account: fixed TypeError, snapshot unchanged, state.yaml unchanged) passes. serializeVersion is the only in-code YAML writer of non-constant strings: config.ts writes a checked enum, stateYaml writes sha256 ids, init writes constants. The T6 change matches the ADR line: write side unchanged, read refuses.

## QE gaps 2-8: all INFO, accepted, no acceptance by the owner needed
- 2 (the criterion-3 regex also matches an escaped backslash): a false positive can only fail a test, never hide a surrogate. QE's lookbehind form is the stronger check.
- 3 (a multi-line scalar names its first line): fits "the line of the offending scalar".
- 4 (tag vs merge key: document order): both still win over the surrogate check, as required.
- 5 (accept narrowings: dispatch gives CONFIG_INVALID not DISPATCH_SETTING_INVALID; readHeads and storeScopedVersion now refuse): intended by the ADR line; no message carries file text.
- 6 (yaml.ts:127 uncovered): defensive, same shape as lines 99 and 106.
- 7 (T6 does not assert the message): QE's parseVersion test pins it.
- 8 (prettier turned escapes into raw U+2028/U+2029, caught by the invisible-chars guard): process only; the guard worked. Build these characters in code.

## New items
- N-1 Ledger brick by a hand edit or pull: INFO. A `\udxxx` escape typed into ledger.jsonl stops every core write, with no data loss (measured), the same as any non-entry line did before CAP-072. The input is the owner's own book, and git restores it. The error is INTERNAL_ERROR exit 1 with no file or hint, which is the existing torn-ledger behaviour; the doctor ticket (CAP-008/CAP-009) owns ledger diagnosis.
- N-2 Reviver cost: INFO. parseLedger with the reviver is about 3x the old cost: 10k entries (6.9 MB) 12 ms to 40 ms; 100k entries (69 MB) 133 ms to 393 ms; 10k entries with 50 files each (74 MB) 105 ms to 344 ms. It runs once per core write, which was already O(ledger). No NFR sets a latency target. If one ever does, a cheap prefilter keeps the reviver off clean lines: only lines whose text matches `\\u[dD][89a-fA-F]` need it (the read decode is non-fatal utf8, so a raw lone surrogate cannot appear). Not required.
- N-3 Duplicate keys in a ledger line: INFO. JSON.parse keeps the last value, so `"command":"\ud800","command":"x"` reads as an entry with no lone surrogate (measured). Nothing is exposed; a non-canonical line is for the doctor's chain check (CAP-008/CAP-009).

## Checklist (ASVS 5.0, L1 filter) and NFRs
- V2.2.1 input validated against an expected structure (positive rule: every string well-formed): PASS at both read sites (code read; probes above).
- V2.2.2 validation in the trusted layer: PASS (core parseBook/parseLedger, not the CLI).
- V1.2.3 JSON output keeps its structure: PASS; --json holds no lone-surrogate escape for file text (measured). Refusal reasons are fixed text and carry no file content (tests assert it).
- V5.3.2 file paths from trusted data: unchanged by CAP-072; F-1 notes pathProblems does not refuse a non-well-formed path.
- NFR-02 (0 `\ud8`-`\udf` escapes in --json for file text): PASS on the config path (measured: 0).
- NFR-10 (refusal with a fixed reason and line; book unchanged): PASS for both reads. The F-1 brick is the open part.
- NFR-14 (untrusted file input parsed against a schema): PASS.
- NFR-03 (every core write in the ledger): at risk only through F-1's latent path mismatch; the fix closes it.
- No Compliance hand-off: no new data flow or exposure; the change narrows what the core accepts.

## Risks
- R-066-1 (LOW, owner-accepted): closed by CAP-072's read rule; mark it closed when CAP-072 merges to main.
- F-1 (LOW): a required fix under M4, not a risk to accept. If the owner vetoes M4, F-1 becomes a LOW risk to accept (risk owner: the owner; not reachable on supported platforms), and CAP-072 could then go to Ready for UAT at b12c8e9.
- N-1, N-2, N-3 and QE gaps 2-8: INFO; no acceptance needed.

Move: none by me. CAP-072 stays out of Ready for UAT; hand back to the Tech Lead for the M4 re-plan.
