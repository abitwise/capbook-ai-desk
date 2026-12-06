---
id: 20261130T001704Z-tech-lead-decision-d987c83c
kind: decision
by: tech-lead
at: 2026-11-30T00:17:04.163Z
verified_by: 
confidence: high
refs:
  - CAP-082
  - CAP-080
  - CAP-062
  - CAP-010
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:1e4958ab245f9effed3238df53a94e1d671c66cde8ddef32d57030999c89b6cb
---

Tech Lead, subtask cap-082-tl, CAP-082 (S80-1: a store folder that cannot be listed refuses). Workflow 04 step 2. Inputs: ticket CAP-082, BA/PM 5fa0d0f7 (gf-plan56), Security 401e7abd (S80-1 with the 0300 probe) and Orchestrator f25e7eb0 (context cap-080). No Architect note exists or is needed: Security named the fix direction, the message text exists in scan.ts:136, and the FILE_MODIFIED shape naming a folder already exists (the gf-arch41 count problem uses `file: <kind>`). Code read with git show on local main ba6a8ac and on the main + CAP-062 merge tree 2c978b1. Read-only: no code, board, ticket or queue edit, no commit, no test run.

## Merge order and branch base
- git merge-tree --write-tree main grugops/ticket-to-pr-CAP-062 (8660e95): clean, tree 2c978b1.
- CAP-062 refactors readVersion's loop into readCandidates and adds checkRef and resolveRef. A sketch of the CAP-082 change on ba6a8ac, merged against 2c978b1 (merge-tree --merge-base=main, sketch tree 04865afa, objects only, no ref or commit): CONFLICT (content) in src/core/book/versions.ts (the readVersion hunk against readCandidates).
- The same sketch applied on 2c978b1 (tree de3e9611), merged against CAP-010 dddab88: src/core/book/versions.ts auto-merges. CAP-010's other conflicts (docs/commands.md, src/cli/commands.ts, test/cli/book.test.ts, test/core/codes.test.ts) already exist against main today and are its rework's job.
- Decision: CAP-062 merges first (batch 15). CAP-082 branches from local main at the batch 15 merge commit, not from ba6a8ac. Criterion 4 is tested here, and readCandidates is the one change site for readVersion and resolveRef.
- If batch 15 has not landed when CAP-082 is pulled: keep CAP-082 in Ready until it does. It is P2, no shipped command reaches S80-1 (nextNumber has no src/cli caller), and CAP-010, the first CLI caller, is Blocked. Only if the Orchestrator must start it early: branch from ba6a8ac and do T1 (candidates, nextNumber, readVersion), T2 and the criteria 1-3, 5 and 6 tests. When CAP-062 lands, merge main into the CAP-082 branch, resolve versions.ts by moving the readVersion check into readCandidates, then add T3 and the criterion 4 tests. CAP-082 then merges second and carries criterion 4 (the CAP-055 pattern), and the accepted CAP-062 is not reopened.
- CAP-010 must not merge before CAP-082 (S80-1 condition, unchanged). In its rework round CAP-010 must handle the new nextNumber refusal at src/core/policy/commands.ts:180 (`policy/${nextNumber(root, "policy")}-...`). tsc accepts an object in a template literal, but lint (typescript-eslint recommendedTypeChecked, restrict-template-expressions) flags it, so the gate catches a miss. CAP-010 adds its own `policy set` case.

## Result form (the ticket leaves it to this plan)
- Add `export interface Unlisted { ok: false; errors: VersionProblems }` in versions.ts. The name is a suggestion.
- `candidates(root, kind): DirEntry[] | Unlisted` and `nextNumber(root, kind): string | Unlisted`. The success arm stays the plain value used today.
- Callers narrow with `Array.isArray(...)` or `typeof ... === "string"`.
- Why: criterion 6 lets no existing test be edited except one pinning FILE_MISSING or 0001 for an unlistable folder. The existing success expectations stay valid unedited: versions.test.ts:415, 435 and 442-450, read-hardening.test.ts:157, 165 and cap080-qe.test.ts:308, 317.
- Dropped: `{ ok: true; number }` and `{ ok: true; entries }` result objects. They are more uniform, but they would force edits to 11 expectations in 3 files, which criterion 6 forbids.

## Reach
- src: versions.ts, which has candidates, nextNumber and readCandidates (readVersion and resolveRef go through it), plus checkRef. store.ts (storeScopedVersion, nextNumber at :85). positions/commands.ts (diffRefs' check loop).
- Not reached: readHeads (reads only state.yaml), doctor/scan (they use walkBook, not versions.ts), positions/version.ts (imports only, no candidates use) and src/index.ts (exports nothing).
- The tests that call nextNumber or candidates on a listable folder keep passing unedited. cap074-qe.test.ts wraps nextNumber as a passthrough, so its type follows.
- No fixture, config, dependency or ADR change.

## Dev tasks
T1 src/core/book/versions.ts
- Change candidates(): listDir `missing` and `not-dir` still give []. `unreadable` gives `{ ok: false, errors: [fileModified(kind, \`the directory cannot be listed (${listed.errno ?? "UNKNOWN"})\`)] }`. The errno already comes from errnoOf: it matches `^[A-Z][A-Z0-9_]*$`, otherwise it is UNKNOWN.
- Update its doc comment, which today says "unlistable ... holds no candidates".
- nextNumber: return the Unlisted unchanged, with no number.
- readCandidates: return listed.errors before the loop. readVersion then refuses with no `data`, and resolveRef refuses with no REF_*.
- checkRef: widen `CheckRefResult` to `{ ok: false; error: RefProblem | VersionProblem }` and return the listing error when candidates() refuses.
T2 src/core/positions/store.ts: take `const next = nextNumber(root, "positions")` before the file name. If it is not a string, return `{ errors: next.errors }`. This runs before the self-parse and before any write.
T3 src/core/positions/commands.ts diffRefs: apply the existing rule "a FILE_MODIFIED file is reported once" (the `reported` set, moved above the check loop) to the reference-check loop too. Two references against one unlistable positions/ then give exactly 1 error, and nothing is resolved.
T4 docs/commands.md, `positions diff` section: one sentence for both forms. A positions/ that exists but cannot be listed is one `FILE_MODIFIED`, `file: positions`, `the directory cannot be listed (<ERRNO>)`, before any REF_* check. Optional if the Orchestrator treats docs as out of scope. It is not counted in F1.
T5 new test/core/book/cap082-unlisted.test.ts, at the library layer plus the CLI in-process `run` from src/cli/main.js, as cap062-qe does.
- Seam, not a permission fixture: vi.mock("node:fs") wraps readdirSync. For one chosen exact path (`path.join(root, "positions")` or `"policy"`), it throws an error shaped like a Node error (code, syscall "scandir", path) whose message holds a marker and the path. This is the same shape as cap080-qe's fault(). No chmod, no skipIf, no skip, todo or only.
- Codes: EACCES stands for mode 0300; Security's probe showed 0300 fails exactly at readdir(<kind>/) with EACCES. Also EIO and ESTALE, plus malformed codes ("eio", "") that must become UNKNOWN.
- Take the NFR-10 snapshot (helpers/book.js snapshot, git HEAD, ledger) while the seam is disarmed, because the snapshot itself lists positions/. Arm the seam only around the call under test.
- Deviation from the ticket text: the ticket names a real chmod 0300 test that skips as root. On the Orchestrator's instruction it is replaced by the EACCES seam case, because the skip registry allows no skip and a skipIf(isRoot) test would skip under root. The engineer may run one bounded manual 0300 probe as a non-root user (timeout 300, --max-old-space-size=4096) and record it in its note. That probe is not a test.

G/W/T per criterion (each `it.each` over EACCES, EIO and ESTALE unless noted):
- C1a: Given positions/ holding V1 and V2 (V2 the head, stored with storeVersion and writeState) and the seam armed on positions/. When storeScopedVersion stores a change that would make a new version. Then ok false and errors equal exactly `[{ code: "FILE_MODIFIED", message: "the directory cannot be listed (<code>)", file: "positions", hint: HINT_MODIFIED }]`, no `data`, the positions/ names are unchanged and the snapshot is equal.
- C1b: Given `positions: null` and positions/ holding one hand-placed `0001-<id16>.yaml`, seam armed. When the same store runs. Then the same single error, no second 0001 and the snapshot is equal. Red on the base: ok true and a second 0001 is written.
- C2: Given policy/ and, separately, positions/, each holding 0001 and 0002, seam armed. When nextNumber runs. Then it gives exactly `{ ok: false, errors: [<C1 error with file "policy" or "positions">] }`, never a string and never "0001". This is Security's repro.
- C3: Given V1 and V2 in positions/ (head V2), and separately a policy/ holding `0001-<id16>.yaml` with a policy head id, seam armed. When readVersion(root, kind, head, kind) runs. Then exactly 1 FILE_MODIFIED with `file` the folder and the message, no FILE_MISSING and no `data` key.
- C3 extra: checkRef gives `{ ok: false, error: <C1 error> }`. resolveRef called directly gives errors equal to `[<C1 error>]` with no `candidates`. That is the readCandidates path, the TOCTOU case between check and resolve.
- C4: Given bookV1V2() (test/helpers/positions-book.ts) and the seam armed on positions/. When `run` executes `positions diff --json` with no argument, and again with `-- <V1 id16> <V2 id16>`. Then each exits 2 and errors equal exactly `[<C1 error>]`: no REF_*, no POSITIONS_HEAD_NONE, and the snapshot is equal.
- C5 (no seam): Given a book with no positions/ folder. Then nextNumber gives "0001", and readVersion of a full id gives exactly 1 FILE_MISSING with `data.missing.positions` as before. Also a positions/ that is a symlink (not-dir) still gives `candidates() == []`, which keeps the out-of-scope case pinned.
- C6: for every C1 to C4 result, JSON.stringify holds no marker, no "scandir '" and no root path, and every message matches `^[ -~]+$`. A malformed errno code gives `the directory cannot be listed (UNKNOWN)`. The skip count stays 0.
- not-dir confirmation (out of scope, no code change): the writer refuses before writing. In paths.ts diskFault, a symlinked positions/ gives PATH_REFUSED "path refused: symbolic link on the path", and a regular file named positions gives "a parent on the path is not a directory". Existing tests (versions.test.ts:355, cap015-qe.test.ts:319, cap062-qe linked positions/) keep the read side as it is.

## Declared edits to existing tests
None. Searched main and the CAP-062 tree: no existing test pins FILE_MISSING or 0001 for an unlistable positions/ or policy/. read.test.ts:241 (a 0000 positions/, skipIf root) tests listDir only and is unaffected. If the engineer finds one, it is an integrity edit and needs a note naming the file and line. Any other test edit is out of plan.

## Red first
Commit T5 alone first, then run `npx vitest run test/core/book/cap082-unlisted.test.ts` on the batch 15 base.
- Expected red: C1b (ok true, a second 0001), C2 ("0001"), C3 (FILE_MISSING with data.missing), C3 extra (checkRef ok, resolveRef REF_NOT_FOUND) and C4 (FILE_MISSING in the no-argument form, REF_NOT_FOUND x2 in the two-argument form).
- C1a is red as well, from FILE_MISSING.
- C5 is green (the regression guard).
- Record the red counts in the engineer note, then T1 to T3 make it green.

## Gate
Host shared: one heavy run at a time, and none while QE's CPU-burn runs.
- Single files: `npx vitest run test/core/book/cap082-unlisted.test.ts test/core/book/versions.test.ts test/core/book/read-hardening.test.ts test/core/book/cap080-qe.test.ts test/core/positions/store.test.ts test/core/positions/cap074-qe.test.ts test/core/book/resolve-ref.test.ts test/core/positions/diff-command.test.ts test/cli/positions-diff.test.ts test/cli/cap062-qe.test.ts`
- Then `npm run typecheck`, `npx eslint . --ignore-pattern '.claude/'`, `npm run build` and `npm test`.
- Skip count via `npx vitest run --reporter=json --outputFile=<file>` (N = 0), then `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`.
- Licence check: unchanged, since no dependency changes.

## Scores (rubric)
- F1 = 1: 4 files. versions.ts, store.ts, positions/commands.ts and one new test file. With the optional docs line it is 5, still 1.
- F2 = 0: exact files, changes, result form and G/W/T named. The fix direction comes from Security 401e7abd, and no design is open.
- F3 = 2: tags data writes (store refusal before write, NFR-10), public interface (candidates, nextNumber, checkRef return types) and security (S80-1 fail-closed fix, NFR-14 message hygiene).
- F4 = 1: a new mix of known patterns. Precedents are readVersion's errno branch, scan.ts:136 text, fileModified(kind, ...) from gf-arch41 and the cap080-qe seam. A refusal arm next to a plain success value has no precedent.
- F5 = 2: cross-layer, library plus CLI in-process (criterion 4), in one file with a fs seam.
- F6 = 1: return-type change with several callers: readCandidates, checkRef, store.ts, diffRefs, plus CAP-010's policy/commands.ts in its rework.
- Sum 7, which is band 4-7, so mid. F3 = 2 requires at least mid. Level mid, adapter grugops-software-engineer-mid. No SPLIT_REQUIRED (size S).

## Floor (never cut)
- Refuse before any write, 0 bytes changed (NFR-10).
- The message is fixed text plus a sanitised errno: no path, no bytes, no err.message (NFR-14).
- Exactly 1 error per unlistable folder.
- A missing folder still counts as empty, so a fresh book keeps working.

## Dropped
- Result objects for nextNumber and candidates (above).
- Throwing from candidates, which would give INTERNAL_ERROR and risk a path in the message.
- Refusing on not-dir (out of scope; the writer refuses it).
- Retrying on EIO or ESTALE.
- A real chmod 0300 test with skipIf root.
- Any readHeads change.
- Editing CAP-010's policy/commands.ts (its rework round).
- A new error code or hint (the standard FILE_MODIFIED hint is used).

## Security/NFR review list
1. Only listDir reason `unreadable` refuses. `missing` and `not-dir` keep []. Confirm that a not-dir write still gives PATH_REFUSED (paths.ts diskFault).
2. The message is `the directory cannot be listed (<ERRNO>)`, with the errno taken only from errnoOf (`^[A-Z][A-Z0-9_]*$`, else UNKNOWN). `file` is the literal kind (`positions` or `policy`), never a path. The hint is the standard HINT_MODIFIED. No err.message. The seam markers prove it.
3. Exactly 1 error per call, including the two-argument positions diff (dedupe in the check loop). No REF_* or POSITIONS_HEAD_NONE when the listing failed (ADR-0026 gf-arch25 R3 spirit).
4. storeScopedVersion refuses inside the build, before the writer writes. The lock is released and the snapshot is equal.
5. readVersion's refusal carries no `data.missing`. StoreResult.data is absent.
6. nextNumber's refusal cannot become a file name. Check store.ts narrows. For CAP-010: lint restrict-template-expressions catches an unnarrowed `${nextNumber(...)}`, and CAP-010 still must not merge before CAP-082.
7. A failure one level up also maps to `unreadable`: locate's readdir of the book root, or a non-ENOENT lstat of `<kind>`. The same refusal then names the folder. INFO: say whether that text is acceptable.
8. Test integrity: no existing test edited. The new file has no skip, todo, only or chmod. Red was seen before the fix, and the skip count stays 0.
9. The NFR-15 positions diff memory path is unchanged: the refusal happens before any read.

## Tech Lead plan
- Level: mid. Adapter: grugops-software-engineer-mid. Sum: 7 (F1 1, F2 0, F3 2, F4 1, F5 2, F6 1). Plan: Tech Lead decision note in context cap-082 (this note).
- Branch base: local main after integration batch 15 (CAP-062). If batch 15 has not landed, the ticket waits in Ready. CAP-010 must not merge before CAP-082.
- Scope:
  - candidates() refuses only on listDir `unreadable`, with exactly 1 FILE_MODIFIED, `file` the folder, `the directory cannot be listed (<ERRNO>)`.
  - nextNumber returns that refusal instead of a number. The result is `string | Unlisted` and `DirEntry[] | Unlisted`, so existing tests stay unedited.
  - readCandidates (readVersion, resolveRef), checkRef, storeScopedVersion and the positions diff check loop (deduped to 1 error) all refuse on it.
  - Files: src/core/book/versions.ts, src/core/positions/store.ts, src/core/positions/commands.ts, new test/core/book/cap082-unlisted.test.ts, and an optional one-line note in docs/commands.md.
  - Tests use a readdirSync seam for EACCES (standing in for 0300), EIO, ESTALE and UNKNOWN: no chmod, no skip. They are run red first.
- Declared edits to existing tests: none.
- Dropped: result objects (would edit 11 expectations), throwing, refusing on not-dir (the writer's PATH_REFUSED covers it), retries, a skipIf-root chmod test, readHeads changes, and CAP-010's policy/commands.ts (its rework round).
- Floor: refuse before any write (NFR-10); fixed message with a sanitised errno (NFR-14); exactly 1 error; a missing folder still counts as empty.
