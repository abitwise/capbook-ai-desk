---
id: 20261130T215604Z-security-nfr-decision-b133bd22
kind: decision
by: security-nfr
at: 2026-11-30T21:56:04.195Z
verified_by: 
confidence: high
refs:
  - CAP-107
  - CAP-104
  - ADR-0004
supersedes: 
seal: sha256:a754b90c29747e11fed4ccd2fb7c68264ef76e09e300255f8d339c1d72462190
---

Security/NFR, subtask cap-107-sec, 2026-11-30. Verdict: **PASS_WITH_RISKS**. No required fix. CAP-107 may move In Security/NFR -> Ready for UAT. Part A closes R-104-S1 (the replace-ref cloak) for every git child of the CLI.

Reviewed read-only: branch grugops/ticket-to-pr-CAP-107 at 40c66c7 on 569920f (a0f5b79, 566d7bf, 86b811b, 734e6c4, 40c66c7). Read the ticket, ADR-0004 gf-arch69 (gf-arch24 item 5 "No replace refs", What it does not cover, Alternatives), ADR-0011 gf-arch69 (G3 bullet, Crash recovery, Alternatives), TL 58425a2e, engineer 314ee231, QE f02a163b, and my CAP-104 note cb12bfe9. src/docs diff: one env line in src/cli/index.ts, the CHAIN_HINT value, three docs lines. config: lean, ASVS L1, compliance_regime []. The change handles no personal, financial, health or payment data; the ledger holds timestamps, commands, paths and sha256 values only. No Compliance Officer hand-off. Probes ran on 40c66c7 dist in a detached scratch worktree (sec107). Environment: git 2.53.0, Node v26.12.1, Linux, non-root. Every command ran under timeout with heap 4096. The worktree, the probe books and the helper scripts were removed afterwards, and no process was left running.

## (1) Does Part A close R-104-S1? Yes, for what R-104-S1 covers.
Every route that turns on replacement objects is closed:
- **refs/replace in the book's .git:** closed. The engineer's A1 is red on the base and green on the head. QE ran 63 of 63 git children with value 1, including hooks, with the parent variable unset, empty and 0. The ledger adopt race is pinned too.
- **GIT_REPLACE_REF_BASE in the owner's env:** closed. Measured: the A1 hook planted the ref under refs/alt/, with GIT_REPLACE_REF_BASE=refs/alt/ in the parent env. init exits 1 with GIT_FAILED, and doctor lists FILE_MODIFIED and UNCOMMITTED at unknowns.yaml. The owner's plain `git show` under the same env still sees the cloaked bytes, which is R-107-1.
- **core.useReplaceRefs (repo config, `-c`, GIT_CONFIG_COUNT):** closed. Config can only turn replacement off (measured by QE and the ADR).
- **The owner's own GIT_NO_REPLACE_OBJECTS value:** overwritten, and git checks presence only. Closed.

Grafts, shallow and commit-graph do not change what capdesk reads:
- **Grafts (`.git/info/grafts`) and `.git/shallow`:** these change parents only. capdesk reads no parent and walks no history. Its git calls in src are `rev-parse --git-dir|--verify HEAD|HEAD^{commit}`, `ls-tree`, `cat-file -s|blob`, `config --get`, `ls-files --cached`, `for-each-ref --count=1`, `add` and `commit`. Measured: a clean book with a graft and a shallow entry on HEAD gives doctor exit 0, errors [].
- **Commit-graph (sibling, not asked):** measured. I patched HEAD's tree id in `.git/objects/info/commit-graph` and fixed the checksum. `git log %T` then shows the forged tree, but `rev-parse HEAD^{tree}` and `ls-tree HEAD` read the real commit object, and doctor exits 0 on the real tree. It does not reach capdesk.

These remain as residuals, outside R-104-S1, and Part A does not close them:
- **Object forgery through a loose object, a pack or alternates (`objects/info/alternates`, GIT_ALTERNATE_OBJECT_DIRECTORIES, GIT_OBJECT_DIRECTORY): NOT closed. LOW, owner architect-design.**
  - Measured. An A1-style pre-commit hook staged `raced` (id R), then overwrote R's loose object with the ledgered bytes. init exits 0 (`errors []`). doctor lists only FILE_MODIFIED (the disk).
  - `git cat-file` does not re-hash. HEAD:unknowns.yaml has id d408... but its bytes hash to fe51..., and `git fsck` reports a "hash-path mismatch". A push to a bare remote is rejected with "missing necessary objects".
  - This is not the R-104-S1 class. Every local reader, including the owner's plain `git show` and checkout, sees the same bytes as capdesk. The repository is corrupt in a way fsck and push detect, not cloaked against one reader.
  - It needs write access to .git, like R-104-S1.
  - It corrects the ADR-0004 gf-arch69 sentence "alternates or GIT_OBJECT_DIRECTORY cannot change the bytes behind an object id", and the same reasoned claim in my CAP-104 note cb12bfe9 section (2). Both are false as measured. git does not verify the bytes behind an id on `cat-file`.
  - Possible hardening, for the Architect to decide and not required: capdesk hashes the bytes it read as a git object of the repo's object format and compares the result with the id from ls-tree. On a mismatch it gives the existing pair or GIT_FAILED.
- **The owner's env GIT_OBJECT_DIRECTORY, GIT_ALTERNATE_OBJECT_DIRECTORIES and GIT_INDEX_FILE:** INFO, owner architect-design, accepted. git.ts pins only --git-dir and --work-tree.
  - Measured: init and doctor under GIT_OBJECT_DIRECTORY=elsewhere are consistent (exit 0). doctor without that env gives GIT_FAILED, which is loud.
  - The owner's env applies to the owner's git as well, so the two never disagree silently. An agent that sets this env for its own capdesk run already has .git write access.

## (2) QE G2: hooks inherit GIT_NO_REPLACE_OBJECTS=1
- **INFO, owner architect-design, accepted.** ADR-0004 gf-arch69 already names it ("Every git child the process starts inherits it: ... add and commit, and the owner's hooks that the commit runs"). This resolves QE's UNKNOWN - verify.
- The effect lowers no security control. A hook that runs inside capdesk's commit sees real objects, not replacements. The effect matches GIT_NO_LAZY_FETCH, which hooks already inherit (gf-arch48).
- The risk is functional only: an owner hook that relies on stitched history (`git replace --graft`) sees it unstitched during capdesk's commit.
- **Docs:** this does not block. docs/commands.md does not name the hook inheritance for GIT_NO_LAZY_FETCH either. A follow-up docs sentence for BA/PM can cover both variables: "capdesk runs every git child, including the hooks its commit runs, with GIT_NO_LAZY_FETCH=1 and GIT_NO_REPLACE_OBJECTS=1." Owner of the follow-up: ba-pm, wording per ADR-0004.

## (3) QE G1 and G3
- **G1, LOW, owner architect-design, accepted. It is wider than QE reported.** Measured on a clean book with a replace ref planted on HEAD's ledger blob (the replacement is line 1 indented):
  - The ledger was removed, then restored with plain `git checkout HEAD -- .capdesk/ledger.jsonl`. That restore writes the REPLACEMENT bytes. doctor then gives CHAIN_BROKEN line 1 and exit 2, so the failure is loud and never a false clean.
  - Plain `git show HEAD:.capdesk/ledger.jsonl` equals the replacement. `git --no-replace-objects show` and `git --no-replace-objects checkout HEAD --` both give the true bytes.
  - So under a replace ref, both the restore step and the compare step of the Recovery bullet read through the cloak. The copy-first step keeps the true bytes, so no entry is lost.
  - Recommended docs follow-up, which can be folded in before merge if the Orchestrator wants it: the Recovery bullet names `git --no-replace-objects` for both the restore and the compare. Its own B6 test is a new file of this ticket and would need a matching edit. No existing assertion moves.
- **G3 (index vs HEAD restore): INFO, owner architect-design, accepted.** "Restore it from git" can mean the index (`git checkout -- p`, `git restore p`) or HEAD (`git checkout HEAD -- p`). In the G3 case they differ (QE measured). Either one is safe because the copy is taken first, and doctor is the arbiter afterwards. The same docs follow-up could say "from HEAD".

## (4) Part B's hint: safe
- **Data loss: none found.** The copy precedes every destructive step. QE measured the G3 case end to end: the plain restore leaves CHAIN_BROKEN, and committing the kept copy makes doctor clean.
  - This holds for a disk-side break (torn line or bad hash) and for a rule f break. It also holds under a planted replace ref (measured above) and under git.autocommit false, where git lacks many entries. The hint now says "may hold entries that git lacks".
  - adopt still refuses CHAIN_BROKEN, and the hint names no adopt (gf-arch58 count-of-four pin unedited).
- **Leak: INFO, accepted, owner architect-design.**
  - The hint is fixed printable ASCII with no file byte and no path beyond `.capdesk/ledger.jsonl` (NFR-14; B1/B2).
  - The copy holds what the ledger holds: timestamps, commands, book paths, sha256 values and approvals. It holds no file contents, and it is already in the book and in git.
  - cp keeps the source mode under the owner's umask (measured 0664 for both under umask 0002). Where the owner puts the copy is their choice.
- **Edge cases: INFO, accepted.**
  - A CHAIN_BROKEN for "not a regular file" can be a FIFO at the ledger path. A plain `cp` of a FIFO blocks until it is interrupted, so the owner is not harmed.
  - A symlinked ledger is copied through the link.
  - The EACCES hint mismatch stays with CAP-079 (ADR-0011).

## L1 checklist (relevant items)
- V1.2.5: no argv change. git still runs through argv with explicit --git-dir and --work-tree, and with no shell (A3: src/core diff empty for Part A). Pass.
- V2.2.1: the post-commit check, doctor's UNCOMMITTED and rule f read HEAD's real objects under any replace ref, ref base or config (A1, QE, P1). Pass. The object-forgery residual is above.
- V5.3.2 / NFR-14: the new hint is fixed ASCII. Pass.

## NFRs reviewed
- NFR-03: PASS. The R-104-S1 caveat closes. The object-forgery residual (LOW) is recorded instead.
- NFR-10: PASS. No code, message, line, exit or order changes (B3 equal to the base).
- NFR-14: PASS.
- NFR-15: no change.

## Risks (rated, owners)
- R-104-S1: **CLOSED** by Part A (566d7bf).
- R-107-SEC-1 (new), LOW, owner architect-design: object forgery through a loose object, a pack or alternates. init can exit 0 on a corrupt object, which fsck and push detect. The ADR-0004 gf-arch69 "What it does not cover" sentence on alternates and GIT_OBJECT_DIRECTORY needs a correction. A hardening option (re-hash the bytes read against the ls-tree id) is open to the Architect. Not a CAP-107 blocker.
- R-107-1 / QE G1, LOW, owner architect-design: the owner's plain `git show` AND `git checkout` read through replace refs, so the Recovery restore and compare can use replacement bytes. No loss (copy first), and doctor stays loud. Docs follow-up: `git --no-replace-objects` in the Recovery bullet.
- QE G2, INFO, owner architect-design (docs follow-up: ba-pm): hooks inherit the variable, as the ADR states. Add one docs sentence for both env variables later.
- QE G3 (index vs HEAD), INFO, owner architect-design: safe because of the copy. Same docs follow-up.
- Owner env GIT_OBJECT_DIRECTORY, GIT_ALTERNATE_OBJECT_DIRECTORIES and GIT_INDEX_FILE: INFO, owner architect-design, accepted.
- FIFO or symlink at the ledger path when copying: INFO, accepted.
- R-107-2 (a ledger race exits 0, by design) and G4 (in-process callers do not get the variable): unchanged, accepted as ruled.

## Required fixes
None. Not run here: the full suite. QE ran the gate at 40c66c7 (7642/7642) and at 566d7bf (7624/7624).
