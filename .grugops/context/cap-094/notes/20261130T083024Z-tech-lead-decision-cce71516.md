---
id: 20261130T083024Z-tech-lead-decision-cce71516
kind: decision
by: tech-lead
at: 2026-11-30T08:30:24.755Z
verified_by: 
confidence: high
refs:
  - CAP-094
  - P4
  - NFR-15
  - NFR-10
  - NFR-14
  - ADR-0001
  - ADR-0006
  - ADR-0026
  - CAP-062
  - CAP-017
  - CAP-020
supersedes: 
seal: sha256:ded7d0acef823bcbbd49f36e2a08ce67cede47e682ab5a7f5c9df643c37d74cb
---

Tech Lead plan for CAP-094 (subtask cap-094-tl): P4, the parse-work count before parseDocument, and VERSION_TOO_LARGE for a built version over it (owner-approved option A, 2026-11-30). I planned this on the Architect notes 58e2b2b1 (gf-arch50) and 251215a2 (gf-arch57), the BA/PM note 45a78e2f (gf-plan61), ADR-0001 rows "YAML pass order" and "YAML parse work (P4)", ADR-0006 "The write cap" (P4 sub-bullet) and "The parse-work budget (P4)", ADR-0026 `VERSION_TOO_LARGE` (second message) and NFR-15. I read the code at local main a415b86 and on the CAP-075 branch at 8bf6b59. No code, board or queue was edited.

## Result
- Level **senior**, adapter `grugops-software-engineer-senior`, sum 9 (F1 2, F2 0, F3 2, F4 1, F5 2, F6 2; mapping rules 6 and 7). Size M, one PR, so no split.
- **Branch base: wait.** Branch from local main only after CAP-075 (K1) has merged. If CAP-093 is on main by then, branch after it as well. If CAP-093 is still in development, CAP-094 runs in parallel from the post-CAP-075 main, and whichever of the two merges second resolves the hunks below and re-runs criterion 2.
- **One existing assertion changes, and the ticket does not declare it:** `test/cli/positions-diff-heap.test.ts` (CAP-062 T7). The owner must sign it off.
- **Dry-run item resolved by the Tech Lead.** It does not go to the Architect.

## Measurements (scratch, not ticket evidence)
Setup: a detached worktree at a415b86 under the scratchpad (now removed), `tsc -p tsconfig.build.json`, yaml 2.9.1, Node 26.12.1 on Linux. The count is a re-implementation of the ADR-0001 P4 row, the same as the Architect's p4.cjs. Bounds: every command ran under `timeout` (60 to 120 s), and every generator ran with `--max-old-space-size=4096`. The four calibration children ran under `systemd-run --scope -p MemoryMax=3G -p MemorySwapMax=0`. No case passed 30 s or 2 GB RSS, and `Node.toString()` was never called.
1. Existing 16 MiB fixtures on main, counted by extrapolating from builds of 1 to 3 rows (the count is linear in rows; checked):
   - `write-cap.test.ts` criterion 2, the accepted case (short rows, 135297 rows): 1156.1 units. It still passes.
   - `cap074-qe.test.ts`, the accepted multi-byte case (99819 rows): 853.0 units. It still passes.
   - `positions-diff-heap.test.ts` (cash rows only, 284342 rows, 16777194 bytes): **1546.7 units, over 1408.** Under P4, H1 and H2 get `FILE_MODIFIED` and exit 2, so the test goes red. The largest cash-only fixture in that builder's shape is 258835 rows, 15272191 bytes (14.56 MiB).
2. The calibration shapes at the budget. n is the largest count with parseWork at most PARSE_WORK_MAX (n + 1 is over), solved from n = 1 and 2 and then checked on the full text:
   - `[[:],…]`: n 600746, 2402986 bytes;
   - `[[""],…]`: n 600746, 3003732 bytes;
   - `- ? ""`: n 750933, 5256531 bytes;
   - `- - -`: n 600746, 3604476 bytes.
   These are slightly larger than gf-arch50's 2392794, 3000737, 5254004 and 3600894, because those were generated "just under" the budget, not at the largest n. The lex takes 0.5 to 1.3 s per shape.
3. Each shape ran main's `parseBook` (3 visit passes and toJS) in a child under `--max-old-space-size=1536`. Every child completed with `ok: true`:
   - wall 5.1, 5.9, 10.8 and 7.8 s;
   - maxRSS 1515, 1548, 1404 and 1455 MiB.
4. Lexer tokens on yaml 2.9.1, pinned for the unit table (sum in weight points):
   - `a\n` gives [\x02, \x1f, a, \n] = 42; `"a"\n` and `'a'\n` give 42 (a quoted token is one scalar);
   - `a: 1\n` = 159; `- a\n` = 122; `? a\n: b\n` = 259;
   - `[a, b]\n` = 296 (the first open uses the block weight 30); `{a: 1}\n` = 356; `[[a]]\n` = 276;
   - `]\n` = 36 and `[a]]\n` = 162 (the depth never goes below 0);
   - `- [a\n- b\n` = 357. Tokens: \x02 - ␠ [ \x1f a \n \x18 - ␠ \x1f b \n. The \x18 resets the depth and adds block ws 15;
   - `|\n  x\n` = 57; `# c\n` = 30; `&x a\n` = 72; `!t a\n` = 72; BOM + `a\n` = 57; the empty text = 0.
5. A fuzz of 200000 random strings of at most 64 tokens over the YAML indicator alphabet gave a worst ratio of 77.5 points per UTF-8 byte (`[{`). So "count at most 110 times the byte length" holds as a property. The exact `[` x 1048576 sum is 15 + 30 + 110 x 1048575 = 115343295 (1126.4 units).

## Factor scores
- **F1 = 2.** 9 files, plus the conditional policy half:
  - src/core/model/yaml.ts, src/core/positions/version.ts, src/core/positions/store.ts, docs/commands.md;
  - new tests: test/core/model/parse-work.test.ts, test/core/model/parse-work-calibration.test.ts, test/core/positions/parse-work-read.test.ts, test/core/positions/parse-work-write.test.ts;
  - test/cli/positions-diff-heap.test.ts (re-based).
- **F2 = 0.** The mechanism, weights, constant, messages, order and callers are fixed by ADR-0001, ADR-0006 and ADR-0026. Every file, change and Given/When/Then is named below.
- **F3 = 2.** Tags: test integrity (one existing assertion changes; a calibration test that is never skipped), security/DoS (NFR-15 heap abort) and data writes (a store refusal with the book unchanged).
- **F4 = 1.** It mixes known patterns: the 1536 MiB child tests of `write-cap.test.ts` and `positions-diff-heap.test.ts`, and the passes in `yaml.ts`. One part is new to src: yaml's `Lexer`, from the existing dependency.
- **F5 = 2.** The tests cross layers: a core unit table, core store and read tests on git books, and a CLI NFR-15 child. The new fixtures are synthetic and up to 16 MiB.
- **F6 = 2.** `parseBook` is the one parse contract for every book file. Its callers are config.ts:189, versions.ts:121 and version.ts:189. `parseVersion` has 5 call sites (positions/commands.ts x3, store.ts x2). Its signature is unchanged.
- Sum 9 gives senior (rule 6). F3 = 2 gives at least mid (rule 7).

## Decisions (Tech Lead calls the ADRs leave open)
- **Result shape.** `ParseBookResult` is unchanged. yaml.ts exports `PARSE_WORK_REASON = "the file needs more parse work than the limit allows"`, and a caller tells the refusal apart with `parsed.reason === PARSE_WORK_REASON`. There is no new field or type, and every existing `toEqual` holds.
- **Counter API.** yaml.ts also exports:
  - `PARSE_WORK_MAX = 144179200`, with a comment giving 1408 x 1024 x 100;
  - one frozen weight table (not exported), in ADR-0001 order;
  - `parseWork(text: string, budget: number = PARSE_WORK_MAX): number`, which returns the running sum and returns at the first token that takes the sum over `budget`. The budget parameter is the one criterion 1 asks for.
- **Token rules,** as ADR-0001 states them, plus one pin:
  - after `\x1f`, the next token (the body) is skipped;
  - a token starting with `"` or `'` is a scalar;
  - `[` or `{` adds open in the mode before it, then the depth goes up by 1;
  - `]` or `}` brings the depth down by 1 (never below 0), then adds close in the mode after;
  - the pin: **`\x18` resets the depth to 0 and adds the block ws, 15.** ADR-0001 does not state its mode. Both Architect probes, p4.cjs and prepass.mjs, used 15, and the budget was calibrated that way.
  - `-`, `?`, `:` and `,` add dash, qmark, colon and comma; every other token adds ws in the current mode.
- **Step 1 placement.** The first statement of `parseBookPasses` (CAP-075's split) is `if (parseWork(text) > PARSE_WORK_MAX) return { ok: false, reason: PARSE_WORK_REASON };`. So the RangeError guard wraps it (ADR-0001 pass order). It has a one-line comment at the call. The `parseBook` doc comment is not edited, which avoids a conflict with CAP-093.
- **Reader mapping.** In version.ts `parseVersion`, a parse refusal whose reason is `PARSE_WORK_REASON` gives `fileModified(file, "the stored version needs more parse work than the limit allows")`. Every other failure keeps `the stored version is not a valid position version`. `readHeads` and `readConfig` are unchanged: they map every parse failure the same way, and the case cannot reach them.
- **Writer check.** In store.ts, directly after the CAP-074 byte comparison and before `nextNumber`:
  - if `parseWork(new TextDecoder().decode(bytes)) > PARSE_WORK_MAX`, return one `VERSION_TOO_LARGE` with the message `the new version would need more parse work than the read limit allows` and the existing hint;
  - the hint becomes one module constant shared by both errors;
  - `PARSE_WORK_MAX` and `parseWork` are imported, never a second literal.
  It comes before `nextNumber`, so cap074-qe's order spies keep their meaning: a P4 refusal makes 0 `nextNumber` and 0 self-parse calls.
- **Dry run (the open item), resolved.** Verified at a415b86: no version writer in src has a dry run. `git grep -i dry src` finds only comments and a CLI hint. So criterion 4's dry-run clause has nothing to cover in this ticket. ADR-0006 already rules "the dry run refuses the same way". The clause moves to the tickets that build the store-path dry runs:
  - CAP-017 criterion 28 and CAP-020 criterion 20 already pin the byte case on the dry run and the apply. BA/PM adds the second-message case to each at their next touch.
  - Their Tech Lead plans move store.ts's two checks into one function once the dry run is the second caller. I add no single-use helper now (rule 6, as CAP-074's plan did).
  - If either dry run is on main when this branches (T0 checks), this ticket tests the P4 refusal on that dry run too.

## Dev tasks (ordered)
- **T0, base check.** Confirm that `git grep -n "function parseBookPasses" src/core/model/yaml.ts` hits, which means CAP-075 is in the base. Record whether CAP-093 is in the base. Record whether CAP-010 is in the base (`git grep -n VERSION_TOO_LARGE src/core/policy`): yes means T8 is in scope, no means T8 is dropped. Record whether a store-path dry run exists (`git grep -n -i dryrun src/core/positions`).
- **T1, red (commit failing, before any src change).** Criteria 1, 3, 4 (over budget) and 5 are committed red:
  - test/core/model/parse-work.test.ts (criteria 1 and 5);
  - test/core/positions/parse-work-read.test.ts (criteria 3 and 6);
  - test/core/positions/parse-work-write.test.ts (criteria 4 and 6).
  Criteria 1, 4 and 5 fail on the missing exports. Criterion 3 fails on an assertion: the base parses the 16 MiB cash version ok. Pin every message as a literal in the tests, never the src constant, so the test is an independent oracle. The weight table in the test is the ADR-0001 table, written out.
- **T2, the counter and step 1** (src/core/model/yaml.ts, as in Decisions). In the same commit, re-base test/cli/positions-diff-heap.test.ts (T6), because this commit is what turns it red. Criteria 1 and 5 go green.
- **T3, reader** (src/core/positions/version.ts). Criterion 3 goes green.
- **T4, writer** (src/core/positions/store.ts). Criterion 4 goes green.
- **T5, docs** (docs/commands.md, `### Version write cap`): one sentence after the existing paragraph. "A version of at most 16777216 bytes whose parse work is over the read limit (ADR-0001 "YAML parse work (P4)") is refused the same way, with the message `the new version would need more parse work than the read limit allows`. A version over both limits gets the byte message (ADR-0006 "The write cap")." Leave the table row and the hint bullet as they are: `codes.test.ts` pins both, and it stays unedited.
- **T6, re-base test/cli/positions-diff-heap.test.ts** (the declared assertion change; see below).
- **T7, calibration** (test/core/model/parse-work-calibration.test.ts; criterion 2; design below). This is not a red test, and the PR says so.
- **T8, conditional (CAP-010 in the base only):** the policy half per the ticket's Scope and criterion 8.
  - src/core/policy/commands.ts: the count right after its byte check, in group 5, shared by the dry run and the apply.
  - The policy-version read maps the refusal to the stored-version P4 message.
  - src/core/instruments/master.ts maps it to `the instrument master needs more parse work than the limit allows`, with `data.errors_total: 1`.
  - Tests: one per case. The `policy set` over-budget case may share one helper test with its byte check (unreachable from a 1 MiB input).
  - The `instrumentsNearBound` fixture in test/cli/policy-heap.test.ts is re-based to the P4 limit (a declared fixture change, CAP-010 criterion 26). Its 16 MiB policy version is CAP-010's own (criterion 26 says at most 6291456 bytes).
- **T9, gates:** `npm run lint` (or `npx eslint . --ignore-pattern '.claude/'`), `npm run typecheck`, `npm run build`, `npm test`, and `node scripts/check-licences.mjs`. Run the skip registry check with the count unchanged. Record the four calibration maxRSS and wall figures, and the criterion 4 child maxRSS, in the PR.

## Test cases (Given/When/Then; exact `toEqual` unless stated)
- **C1, counter, test/core/model/parse-work.test.ts.** Each row is an input, its pinned Lexer tokens (`[...new Lexer().lex(t)]`) and its sum, from measurement 4:
  - block ws, scalar, dash, colon and qmark;
  - flow open, scalar, comma, ws and close;
  - a nested flow open (110) and a nested close (10);
  - flow-mode colon, qmark and dash, with tokens pinned by the engineer;
  - quoted single and double scalars as one scalar; a SCALAR marker and its body counted once;
  - stray `]` (depth stays 0);
  - `\x18` reset (`- [a\n- b\n` = 357).

  The stop rule:
  - Given `[a, b]\n` and budget 100, then the result is 135 (15, then 45, then 135);
  - Given `"[" + "a,".repeat(1e6) + "]"` and budget 1000, then the result is at most 1110, which proves the stop without timing;
  - with no budget argument, the full sum is returned for a text under PARSE_WORK_MAX.
- **C5, unreachable inputs, same file:**
  - `"[".repeat(1048576)` gives exactly 115343295, at most PARSE_WORK_MAX;
  - `"[".repeat(65536)` gives 15 + 30 + 110 x 65535 = 7208895;
  - a fast-check property (fixed seed, at least 1000 runs, strings of at most 512 characters from the indicator alphabet `[]{},:?-#&*!'"| \n\t` plus `a`, `0`, `---`, `...` and the BOM): `parseWork(s) <= 110 * Buffer.byteLength(s)`.
- **C3, reader, test/core/positions/parse-work-read.test.ts.**
  - Fixture: a builder child (`--max-old-space-size=4096`, SIGKILL timeout 240 s) writes a canonical cash-only version at the largest size of at most 16777216 bytes. It uses the positions-diff-heap builder shape with accounts `ZZMARK` and `b`..`z`; I estimate about 1546 units, so it is over. The version is named by its own hash as positions/0001-<id16>.yaml, `state.yaml` points to it, and the builder commits.
  - In process, `vi.mock("yaml", …)` wraps `parseDocument` in a call counter. Then:
    - (a) `readVersion` then `parseVersion` give `{ok: false, error: {code: "FILE_MODIFIED", message: "the stored version needs more parse work than the limit allows", file, hint}}`, with no `field` and no `line` key;
    - (b) `parseBook(text)` gives `{ok: false, reason: "the file needs more parse work than the limit allows"}`, and `"line" in r` is false;
    - (c) `storeScopedVersion` with a small change gives `{ok: false, errors: [same], warnings: []}`. The snapshot, git HEAD and `status --porcelain` are unchanged, there is no lock and no temp file;
    - (d) after (a) to (c), the `parseDocument` count is 0;
    - control: a small stored version reads ok, and the count is at least 1 (the spy sees calls);
    - C6: `ZZMARK` is absent from `JSON.stringify` of every result.
  - Timeout: 240 s for the case.
- **C4, writer, test/core/positions/parse-work-write.test.ts, in a `beforeAll` and three sequential cases.**
  - The builder child (4096, 240 s) hand-places and commits a head of 14 one-character accounts `a`..`n`, with 17576 cash rows each (currencies AAA..ZZZ, amount "1"; 246064 rows).
  - It then solves k for a change on account `ZZMARK`: the largest k (about 12782) whose `serializeVersion(buildScoped(head, id, change))` counts at most PARSE_WORK_MAX. It checks k and k + 1 on the full text, and checks that the k + 1 version is at most 16777216 bytes, so the P4 check, not the byte check, decides.
  - Each case runs `storeScopedVersion` from dist in a child under `--max-old-space-size=1536` (SIGKILL at 150 s; case timeout 300 s):
    - (i) k + 1 rows plus an origin.source pad that takes the built bytes to 16777217: exactly the byte REFUSAL of write-cap.test.ts (over both limits);
    - (ii) k + 1 rows: `{ok: false, errors: [{code: "VERSION_TOO_LARGE", message: "the new version would need more parse work than the read limit allows", hint: <the existing hint>}], warnings: []}`. The error's keys are exactly code, hint and message, with no `data`. The book is byte-identical: snapshot, ledger count, git HEAD, `git status --porcelain --ignored` empty, no `.capdesk/lock`, no temp file;
    - (iii) k rows: `ok: true`, `readVersion` and `parseVersion` of the stored version are ok, and the file size is at most 16777216. maxRSS is annotated as the store-path NFR-15 evidence after P4, never asserted.
  - C6: `ZZMARK` is absent from every result.
  - Only the change account carries ZZMARK. With ZZMARK on every account, 258846 rows would pass 16 MiB and the byte check would decide.
- **C7:** the `codes.test.ts` VERSION_TOO_LARGE assertions stay unedited and green. Review item: `git grep -n 144179200 src` gives 1 hit, and store.ts imports `parseWork` and `PARSE_WORK_MAX` from yaml.ts.

## Calibration test design (T7, criterion 2)
- **Shapes and sizes.** For each of the 4 shapes the parent solves n with the src `parseWork` and asserts `parseWork(build(n)) <= PARSE_WORK_MAX < parseWork(build(n + 1))`. No size is hard-coded. The builders are `"[" + Array(n).fill(item).join(",") + "]\n"` for `[:]` and `[""]`, and `line.repeat(n)` for `- ? ""\n` and `- - -\n`. Parent texts are at most 5.3 MB.
- **The child.** `spawnSync(process.execPath, ["--max-old-space-size=1536", "--input-type=module", "-e", CHILD, JSON.stringify({ shape, n })], { encoding: "utf8", timeout: 120_000, killSignal: "SIGKILL", maxBuffer: 1 << 20 })`.
  - CHILD imports `parseBook` from dist, which vitest's globalSetup builds from the branch, so every pass of the branch runs, CAP-075 and CAP-093 included.
  - It rebuilds the text from (shape, n) with the same one-line builders and prints `{ok, bytes, maxRssMiB, wallMs}`.
- **Asserts.** `status === 0`, `signal === null`, the same byte length as the parent's, and `ok === true`. Requiring ok, not just any result, proves the parse ran to `toJS`. maxRSS and wall time go to `annotate`, never asserted.
- **On failure.** The message carries the shape, n, bytes, `process.version`, `process.platform`, the status or signal, and the last 2000 characters of stderr.
  - A V8 heap abort (SIGABRT, or exit 134 with "heap out of memory") is the criterion's stop rule: the ticket goes to the Architect, and nothing is loosened.
  - A SIGKILL from the 120 s timer or from the OS is a runner fault and is reported as one.
- **Not slow, not flaky:**
  - 4 sequential `it`s (the file default), so this file has one child of about 1.5 GB at a time;
  - each `it` has a 180 s timeout. Measured here, the children take 5 to 11 s, and the file about 30 to 45 s with the lexes;
  - no wall-time assertion, and no skip, skipIf or environment gate;
  - the heap margin is gf-arch50's 176 MiB at the tightest shape.
  - The macOS legs have 3 CPUs and 7 GB on macos-latest (`UNKNOWN - verify` on the runner image). With vitest's default of CPUs minus 1 workers, at most 2 heavy files run at once.
- **What it answers.** It runs on all 5 matrix legs, which answers gf-arch57's open question on Node 24.11 and macOS. A `yaml` or Node upgrade re-runs it.

## Existing assertion changes (declared; the owner signs off under test_integrity)
1. **test/cli/positions-diff-heap.test.ts (CAP-062 T7). Not in the ticket.** The ticket says no existing assertion changes outside criterion 8 and that CAP-062 needs no change. Both are wrong: at 16 MiB the fixture counts 1546.7 units, so H1 and H2 would exit 2.
   - Re-base the BUILDER's `largest()` to the most cash rows whose `parseWork` is at most PARSE_WORK_MAX, using dist's exports. The bytes stay at most 16777216, and the source pad is dropped.
   - Replace the assertions `size > VERSION_FILE_MAX_BYTES - v.row` and `size >= 16_000_000` with:
     - the builder's `parseWork(v) <= PARSE_WORK_MAX`;
     - `parseWork(v plus one row) > PARSE_WORK_MAX`;
     - `size <= VERSION_FILE_MAX_BYTES` (kept).
   - Rename the describe and it text from "two 16 MiB cash-only versions" to "at the writer's largest accepted size".
   - H1 and H2 (exit 0, empty stderr, summary, line count) are unchanged.
   - This follows NFR-15 "Verified by" (gf-arch50: "cash rows only at the largest row count the writer accepts"). Measured: about 258835 rows, 15272191 bytes.
2. T8 only: the policy-heap.test.ts master fixture (already named by CAP-010 criterion 26).
- No other test on main changes. Checked: write-cap.test.ts criterion 2 (1156.1 units) and cap074-qe's accepted case (853.0) stay green. The byte refusals are decided before the count. The lone-surrogate TypeError case (ledger-surrogate-qe, store-guard) still reaches the self-parse, because a small version passes the count.

## Merge seams (for CAP-075 and CAP-093)
- yaml.ts import list: `Lexer` is added between `isScalar` and `LineCounter`. CAP-075 adds `isCollection` and `isPair`, and CAP-093 may add more. This is a trivial conflict.
- The P4 block (weights, PARSE_WORK_MAX, PARSE_WORK_REASON, parseWork) goes directly after `stringifyBook` and before the `// ADR-0001: YAML 1.2 core schema` comment. CAP-093 edits that comment and `uniqueKeys`. If the hunks touch, the resolution keeps both.
- The step-1 line is the first statement of `parseBookPasses`, above `const lineCounter`. Neither CAP-075 nor CAP-093 edits that line.
- After any rebase, the second to merge re-runs criterion 2 and the full suite.
- Branching from a415b86 now would conflict with CAP-075's rewrite of the head of `parseBook` (the wrapper and the passes). It would also calibrate a base without K1, so it is not recommended.

## Dropped (nobody asked)
- A `parseBook` budget parameter or option.
- A discriminator field on `ParseBookResult`.
- A shared write-cap helper or a dry run in this ticket.
- The variant of driving `Parser.next` from the counting lexer (the gf-arch50 allowed variant; the default pre-pass is kept).
- Per-kind budgets.
- A test that asserts maxRSS or wall time.
- Exporting the weight table.
- A source-scan test for the single literal (it stays a review item).
- Edits to the `parseBook` doc comment, ADRs, NFR-15 (BA/PM or the Orchestrator closes the "Known gap" at merge) and the board.

## Never-cut floor
- The count runs before `parseDocument`, inside the RangeError guard.
- The store check runs after the byte check and before `nextNumber`, the self-parse and any write. The book is byte-identical on refusal (NFR-10).
- Each refusal is exactly 1 error with the existing code. Every message is fixed ASCII, with no number and no file text (NFR-14).
- One table and one constant.
- The calibration is never skipped and never loosened. A heap abort stops the ticket and goes to the Architect.
- No skip and no todo. Every large case declares its timeout and kill timer.

## Open items
- Owner: sign off the positions-diff-heap.test.ts assertion change above (test_integrity).
- BA/PM, at the next touch:
  - a CAP-094 line correcting "Test integrity" and "CAP-062 needs no change";
  - the second-message case in CAP-017 criterion 28 and CAP-020 criterion 20 (their dry runs).
  - Interpretation, recorded here: criterion 6's ZZMARK goes on one account (the change account in criterion 4, one account in criterion 3), because "one-character accounts" sets the density.
- Architect (clarification, not a blocker): ADR-0001's P4 row does not state the weight of `\x18`. This plan pins block ws 15, as both gf-arch50 and gf-arch57 probes computed. Please confirm, or add the words "adds block ws" to the row.
- `UNKNOWN - verify`: the weights on Node 24.11 and macOS (criterion 2 on CI answers it), the macOS runner memory, and which ticket first runs a book-reading command unattended (the Orchestrator).
- Security/NFR review is required before UAT (NFR-15, NFR-10, NFR-14).
