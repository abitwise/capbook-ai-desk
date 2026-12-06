---
id: 20261201T070647Z-architect-design-decision-45b3360a
kind: decision
by: architect-design
at: 2026-12-01T07:06:47.874Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - ADR-0004
  - CAP-080
  - ADR-0001
  - ADR-0016
supersedes: 
seal: sha256:4b95be7b109df361cd9f570e1560429817915451690b97c90206a7bbca5c24e9
---

# gf-arch78: rulings on the red CI on main (classes B2, A, D and the macOS job limit)

Input: QE note 20261201T065659Z-qe-e2e-decision-13e36fb9 (context `ci-red-diag`). Code read at main 7b4d95b. ADR edits are marked "(gf-arch78)" in ADR-0004, ADR-0002, ADR-0001 and ADR-0016. No ticket, board or NFR file was edited.

## 1. Class B2: a socket on macOS gives "cannot be read (UNKNOWN)"
**Ruling: a product fix in `openRegular` (`src/core/book/read.ts`), narrower than QE's proposal. No owner item.**
- **Design.** In the open's catch, keep the current order: ENOENT gives missing; ELOOP, ENXIO and EOPNOTSUPP give not-regular (CAP-080). Then add one branch. If `errnoOf(err)` is `UNKNOWN`, run `lstat` on the path once more. If the entry is present and not a regular file, return `{ ok: false, reason: "not-regular" }`. Otherwise, including when that `lstat` throws, return `unreadable` with errno `UNKNOWN`, as today. Any other named code stays `unreadable` with its code.
- **Reach.** The branch is at one site, so it covers `readBookFile`, `readListedFile`, `hashBookFile` and `loadConfig`, which reach it through `readBookFile`. That is all four failing macOS tests: cap067-version-cap-qe x2, config-race-qe and cap008-doctor-qe.
- **ADR-0002.** No `process.platform`, no `node:os` and no errno number. `lstatSync` is already used in `src/core/book`.
- **Race semantics (CAP-067, CAP-070, CAP-008).** The order stays `lstat`, open, `fstat`. The second `lstat` comes only after a failed open. It reads no byte and opens nothing, and nothing is opened after it. It only chooses between two refusals that already exist (not-regular or unreadable). A swap in that window changes which refusal is named, never a refusal into a read. So it is no new TOCTOU class: it is the transient class of ADR-0004 item 1. The ancestor-swap residual is unchanged, because `lstat` follows ancestors exactly as the open does.
- **New message or code:** none. Each caller's existing not-regular text applies.
- **Linux:** no result changes. Linux names every open errno these readers meet: a socket gives ENXIO, which I measured with Node 26 (a mode-000 socket gives EACCES). The existing `UNKNOWN` seam tests (`config-read.test.ts:128`, `read-walk.test.ts:253`) open a regular file, so their results hold.
- **QE's wider form (run `lstat` again after any failure other than ENOENT): not chosen.**
  - It changes a Linux message in a race. A socket, FIFO or device without read permission, swapped in, fails with EACCES before the type check, so the message would move from "cannot be read (EACCES)" to "is not a regular file".
  - That is a message change on a supported platform with no defect behind it, so it would need the owner. It is recorded as an Alternative that can come back if the owner wants it.
- **Matching `err.errno === -102`: no, never.**
  - Errno numbers are per platform. 102 is EOPNOTSUPP on Darwin and ENETRESET on Linux, where EOPNOTSUPP is 95 (`os.constants.errno`, measured).
  - Telling the platforms apart needs `process.platform` or `node:os`, and ADR-0002 rule 2 refuses both in core.
  - Passing an errno table in from `src/cli` adds a seam through every reader for one errno, and it still bases a refusal on a number.
  - The `lstat` asks the question CAP-080 meant: is the entry still a regular file?
- **Kept:**
  - The CAP-080 code branch. Its seam tests throw ENXIO and EOPNOTSUPP for a regular file and expect not-regular, and a later libuv that names EOPNOTSUPP lands in it.
  - The `config.ts` `readFault` ENXIO/EOPNOTSUPP check. It has been dead since CAP-080, so it is flagged, not removed (rule 12).
  - Only the comments next to the edited lines that claim macOS gives EOPNOTSUPP are corrected.
- **Tests: new seam tests only, red first on Linux.**
  - The open throws `code: "UNKNOWN", errno: -102` while the entry is:
    - a listening socket, a directory or a symlink, which gives not-regular;
    - a regular file, which gives unreadable UNKNOWN.
  - When the second `lstat` throws, the result is unreadable UNKNOWN.
  - The cases run through `readBookFile`, `readListedFile` and `hashBookFile`, and through `loadConfig` with "the config file is not a regular file".
  - No existing test is edited. The four macOS tests pass unedited on both macOS legs. Size XS.
- **Owner: none.**
  - Nothing is refused that was not refused before, and 0 bytes are read before and after.
  - Linux is unchanged.
  - On macOS the message becomes the one CAP-008 criterion 30 and CAP-080 criterion 4 already require. That brings macOS up to accepted criteria and takes no new decision.
- **`UNKNOWN - verify`:**
  - The exact `err.code` and `err.errno` on the runner. The design needs only that `errnoOf` gives `UNKNOWN`, and the CI logs show it does.
  - Whether XNU checks permission or type first for a mode-000 socket. Either way the socket is refused, and any difference shows only in a race.
- **Observation, out of scope:** `src/core/book/input-file.ts` maps every open failure to unreadable on all platforms. That is consistent with itself and is not ruled here.

## 2. Classes A and D: `env` in `vitest.config.ts`
**Ruling: use the env for both, as a Tech Lead call. No owner item.**
- **Who signs.** `vitest.config.ts` is harness config, and part of it is gate config. These parts need the owner by name:
  - `coverage` (thresholds, include, exclude);
  - `reporters` (the CAP-099 skip guard);
  - the test `include` and `exclude`;
  - `globalSetup` (the CAP-095 no-root guard);
  - any test or hook timeout;
  - any kill timer in `projects`.
- **When an `env` entry is the Tech Lead's call.** An `env` entry is wiring under the ADR-0001 gf-arch72 rule, and it is the Tech Lead's call when all three of these hold:
  - it does not touch `CI`, `GITHUB_ACTIONS` or anything else the reporters or the skip guard read;
  - it widens no assertion: it pins the environment the tests were written in, and does not loosen what a test accepts;
  - the test-file, test and skip counts are recorded before and after, and they are equal.
- **A: `TSESTREE_SINGLE_RUN: "false"`. Better than the per-test option.**
  - It covers all 24 lint test files, so CI lints with the same parser mode and lib as locally. That also removes QE's latent risk.
  - The per-test option fixes 9 cases in one file and leaves the CI-only lib everywhere else.
  - Other tests see no change. Lint tests use the in-process `ESLint` API, and no test spawns the ESLint CLI (grep at 7b4d95b). The dist bin and git ignore the variable.
  - The real gate (`npm run lint`, outside vitest, projectService) is unaffected.
  - Verified by QE: `CI=true` plus this setting gives 39/39. The engineer also runs `CI=true npx vitest run test/lint` with equal counts.
- **D: the five `GIT_CONFIG_COUNT` / `GIT_CONFIG_KEY_n` / `GIT_CONFIG_VALUE_n` entries (maintenance.auto=false, gc.auto=0). Better than leaving `maintenance.lock` out of the snapshot.**
  - Leaving a path out narrows the proof that doctor writes nothing, so it is an assertion change and owner-signed. It is also partial: the `.git/objects` mtime and the maintenance outputs still move.
  - The env removes the cause for every git the tests start, the product's git children included, because they inherit `process.env`.
  - No test and no src file uses maintenance or gc.
  - `cap107-qe.test.ts` overrides `GIT_CONFIG_COUNT=1` for one doctor child. That child only reads, so this does no harm.
  - Proof is `UNKNOWN - verify`: D has not come back since run 46512420304, and local git 2.53.0 does not reproduce it.
- **Delivery.** Both entries go in one harness ticket.

## 3. The macOS gates job limit
**Ruling: a ticket must raise `timeout-minutes` in `.github/workflows/ci.yml` (now 20 on the gates job). It is an owner item, because changing a CI workflow is the owner's.**
- **Worst job measured.** Run 46512420304 (Node 24.x, macOS) ended its unit step 1083 s after the job started: 49 s of setup plus a 1032 s vitest run.
- **Steps after unit.** They took about 3 s together on the last green run (46271657333). How long they take now is `UNKNOWN - verify`.
- **Headroom.** About 117 s is left, under 10 %, and the suite grows with every batch.
- **Effect of a kill.** A killed job is red, and its leg's total is never uploaded, so the CAP-102 totals job fails too.
- **Timing.** It lands before or with the fixes that turn the unit step green.
- **Recommended value.** 45 minutes. The limit is a safety net, not a speed claim.
- **Not ruled.** The cause of the variance between macOS runs (264 to 1032 s in the last four runs) is `UNKNOWN - verify`.

## ADR places changed (all marked "(gf-arch78)")
- **ADR-0004:**
  - a Status amendment;
  - a gf-arch24 item 2 "Opening a file" bullet, "An open error Node cannot name", with two sub-bullets;
  - four Alternatives: the errno -102 match, an errno table from cli, QE's wider form, and dropping the CAP-080 branch;
  - a Consequences entry, "The B2 fix";
  - a Rollback paragraph.
- **ADR-0002:**
  - a Status amendment;
  - a Consequences bullet, "An OS error that Node cannot name";
  - a Rollback bullet.
- **ADR-0001:**
  - a Status amendment;
  - Consequences bullets: who signs a `vitest.config.ts` change, class A, class D, and owner none;
  - a Rollback paragraph.
- **ADR-0016:**
  - a Status amendment;
  - a Consequences bullet, "The gates job's time limit".

## Owner items
- **Owner:** only the ci.yml limit (item 3).
- **Tech Lead:** B2 (Software Engineer plus this ruling) and the A and D harness entries.
- **Owner, under the QE note:** B1 and C. They are not ruled here.
