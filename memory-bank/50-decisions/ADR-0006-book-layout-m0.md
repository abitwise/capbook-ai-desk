# ADR-0006: Book layout and file formats for M0 (O-1, part 1)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). Covers only what M0 needs (design §17 M0). Later milestones add files and fields additively.

Amended by ADR-0009 (instrument master writer, setup order, `SLEEVE_IN_USE`), ADR-0010 (status-pack required blocks), ADR-0012 (owner approval records: the confirmation question in Consequences is answered there), ADR-0013 (manifest `status` values, `supersedes`, `outcome_reasons`), ADR-0014 (position `accounts[]`, `origin.source`, mapping file and order) and ADR-0015 (manual price corrections).

Amended 2026-11-27 (subtask gf-arch3) by owner decisions recorded in context `owner-decisions`. Decision 8: a refused import writes nothing, and `unknowns.yaml` is no longer written on refusal; the Generic CSV paragraph below is corrected in place. ADR-0016 adds a book `.gitattributes` to the layout. ADR-0017 adds `cash.excess_must_be_labelled` (optional, default false), the `monitoring` stale thresholds and materialised defaults to policy schema 1, and turns missing prices into derived coverage gaps. ADR-0018 lets one manual batch (`positions add`) touch several accounts and adds the `manual` origin. The edited sentences are marked "(gf-arch3)".

Amended 2026-11-27 (subtask gf-arch4). ADR-0020 defines `.capdesk/config.yaml` schema 1 and adds the manifest field `dispatch_forced`. ADR-0021 adds `runs/<id>/proposals/`, the manifest's `proposals[]`, the verdict entry fields, and the `compliance-verdict` front matter `items` and `gate`. The edited sentences are marked "(gf-arch4)".

Amended 2026-11-28 (Architect/Design, subtask gf-arch21). Ratifies Q1 and Q2 of the CAP-007 Tech Lead plan (context `cap-007`, note 20261128T213939Z-tech-lead-decision-0ac65d46), as the engineer built them (note 20261128T215952Z-software-engineer-observation-cf09e24a). The tree below is the M0 layout of a book. It is not the list of files `init` creates. A new paragraph, "(gf-arch21) What `init` writes", gives that list and the shape of `.capdesk/state.yaml`. No file format changes.

Amended 2026-11-28 (Architect/Design, subtask gf-arch22). Answers System Analyst SA-C10-3 and SA-C10-4 (context `cap-010`, note 20261128T224848Z-system-analyst-observation-2557a825) and SA-Q63 and SA-Q67 (context `cap-015`, note 20261128T225127Z-system-analyst-observation-214a4f59). A new paragraph, "(gf-arch22) Heads, references and reading a stored version", follows "Identity". It covers one file per id, the policy head move, the reference forms, and one read rule for every version kind. The codes are in ADR-0026 (gf-arch22). No file format changes.

Amended 2026-11-28 (Architect/Design, subtask gf-arch24). Item 4 of the gf-arch22 paragraph gains one bullet, marked "(gf-arch24)". The version read uses the book read of ADR-0004 (gf-arch24), so a non-regular candidate is not intact. No new code, and no file format changes.

Amended 2026-11-28 (Architect/Design, subtask gf-arch25). Confirms readings R1 and R4 of the CAP-015 Tech Lead plan (context `cap-015`, note 20261128T234714Z-tech-lead-decision-36c74e48). Item 4 of the gf-arch22 paragraph gains one bullet, and the position version gains a paragraph on account ids, both marked "(gf-arch25)". The error counts (R1 to R3) are in ADR-0026 (gf-arch25). No new code, and no file format changes.

Amended 2026-11-29 (Architect/Design, subtask gf-arch32). Answers CAP-015 Security/NFR N4 (context `cap-015`, note 20261129T113332Z-security-nfr-decision-de1895b0) with the rule that ADR-0020 (gf-arch32) gives the config file for CAP-066. Item 4 of the gf-arch22 paragraph gains one bullet, marked "(gf-arch32)": `state.yaml` gets the cut, the 200 cap with a count problem, and the 65536-byte bound, and a stored version gets a 16 MiB read bound. No new code, and no file format changes.

Amended 2026-11-29 (Architect/Design, subtask gf-arch34). The "What `init` writes" paragraph gains one bullet, marked "(gf-arch34)", pointing to the file and directory modes in ADR-0004 (gf-arch34). No new code, and no file format changes.

Amended 2026-11-29 (Architect/Design, subtask gf-arch37). Resolves a contradiction found by the CAP-012 Tech Lead (context `cap-012`, note 20261129T143135Z-tech-lead-decision-b4a04cb1). The layout tree put `strategy-digest.md` and `profile.md` at the book root, but the Artifacts paragraph stores every kind except `strategy` under `reports/<kind>/`. The Artifacts paragraph holds: a `strategy-digest` or `profile` artifact is stored as `reports/<kind>/<as-of>-<NNNN>.md`, and only `strategy` is a root file (`strategy.md`). The tree and the gf-arch21 list are corrected in place and marked "(gf-arch37)". No new code, and no file format changes.

Amended 2026-11-29 (Architect/Design, subtask gf-arch39). Answers item B2 of the CAP-067 Tech Lead plan (context `cap-067`, note 20261129T173903Z-tech-lead-decision-cb5ce5f3) under the gf-arch32 clause "If either comes above 4 MiB, the bound is raised by an amendment here". The measurement is above 4 MiB. It also shows that a version's size grows with the number of accounts and with instrument id length, so no read bound covers the writers by headroom. The read bound stays 16777216 bytes, and the per-input check of CAP-067 criterion 4 becomes 6 MiB. A write-side cap is proposed to the owner in the gf-arch39 note and is not ruled here. Three sub-bullets under "Why 16 MiB for versions" are marked "(gf-arch39)". No new code, and no file format changes.

Amended 2026-11-29 (Architect/Design, subtask gf-arch41). Answers CAP-067 Security/NFR R-067-1 and R-067-2 (context `cap-067`, note 20261129T181910Z-security-nfr-decision-c0cd5e92), routed by Orchestrator note 20261129T182004Z-orchestrator-decision-db8f3fc0. It extends the gf-arch32 bounds to the version read: at most 200 problems plus one count problem, and one listing of the kind directory per read. Item 4 gains one bullet, the gf-arch39 sub-bullets gain one line on NFR-15, and Alternatives, Consequences and Rollback gain one entry each, all marked "(gf-arch41)". No input accepted today is refused, and none refused today is accepted. No new code, and no file format changes.

Amended 2026-11-29 (Architect/Design, subtask gf-arch42). Answers A1 and A2 of the CAP-010 Tech Lead plan (context `cap-010`, note 20261129T182034Z-tech-lead-decision-f5c64622). With YAML aliases refused in a policy file (ADR-0001 gf-arch42), a policy version is bounded by its input, so the policy half of the write side is closed whatever the owner rules on P1. The edits are: one sentence in the policy.yaml paragraph; one sub-bullet under "Why 16 MiB for versions" with the CAP-010 per-input shapes; one bullet in the gf-arch32 bounds for `instruments.yaml`; and one bullet in item 2 for a broken file with the built id16. Each is marked "(gf-arch42)". No reader of these files exists at main 58227f0, so no input accepted today is refused. No new code, and no file format changes.

Amended 2026-11-29 (Architect/Design, subtask gf-arch43). The owner approved P1 and P2 (owner decisions, fifteenth set, items 2 and 3; context `owner-decisions`, note 20261129T190127Z-orchestrator-decision-2552680b). Both are owner-made rule changes.
- P1 (gf-arch39 note 9e2b9f33): the gf-arch39 sub-bullet "The write side is open" is replaced by "The write cap": every version writer refuses a version larger than 16777216 bytes with `VERSION_TOO_LARGE` (ADR-0026). The gf-arch41 NFR-15 line gains one sentence. Consequences and Rollback gain one entry each. These lines are marked "(gf-arch39, owner-approved 2026-11-29)".
- P2 (gf-arch42 note bdf9b805): YAML aliases are refused in every book YAML file (ADR-0001). The `state.yaml` bullet and the gf-arch25 bullet of item 4, the instruments.yaml paragraph, Consequences and Rollback gain lines marked "(gf-arch42, owner-approved 2026-11-29)".

No file format changes. No version the core wrote is refused by either rule.

Amended 2026-11-29 (Architect/Design, subtask gf-arch44). Answers the CAP-010 engineer's NFR-15 finding (context `cap-010`, note 20261129T194040Z-software-engineer-decision-063a3f62). One sub-bullet after the gf-arch42 policy-half bullet records the measurement, marked "(gf-arch44)". It names the densest position shape the core writes, and it records that a hand-placed file can exceed NFR-15 at any byte bound above about 3 MiB. No rule changes: no input accepted today is refused, and none refused today is accepted. The owner proposal is P3 in the gf-arch44 note (context `gf-arch44`). No new code, and no file format changes.

## Context

§9 fixes the separation of concerns and leaves file names and schemas to the builder. Invariant 2: position versions, imported files and valuation records are stored once, content-hashed, never rewritten. ADR-0003 needs every input a computed block refers to to be retrievable by its hash. FR-02: imports are all-or-nothing, unmapped rows go to unknowns, mappings are saved.

## Decision

**Layout created by `capdesk init` (M0 subset of §9).**

```
book/
  strategy.md            owner prose; the only file the owner may edit by hand
  policy.yaml            current policy (identical bytes to its file in policy/)
  policy/<NNNN>-<id16>.yaml        immutable policy versions
  instruments.yaml       instrument master
  positions/<NNNN>-<id16>.yaml     immutable position versions
  imports/<id16>.<ext>             raw imported files, immutable
  imports/mappings/<source>.yaml   saved symbol/ISIN → instrument mappings per source
  prices/<YYYY-MM-DD>.yaml         end-of-day closes and FX for that date
  unknowns.yaml          data the desk refused to guess
  reports/<kind>/<as-of>-<NNNN>.md submitted artifacts of every kind but strategy: digest, profile, status packs, verdicts (gf-arch37)
  runs/<NNNN>-<workflow>/manifest.yaml  and  packs/<role>.md
  runs/<NNNN>-<workflow>/proposals/<kind>-<id16>.<ext>   pre-gate proposals, immutable (gf-arch4, ADR-0021)
  .capdesk/config.yaml   local settings, schema 1 (gf-arch4, ADR-0020)
  .capdesk/state.yaml    heads: current policy and position version ids
  .capdesk/ledger.jsonl  ADR-0004
  .capdesk/install.json  ADR-0005
  .capdesk/kit/          ADR-0005
  .capdesk/scratch/      agent drafting area; git-ignored, not ledgered
  .gitignore             contains .capdesk/scratch/ and .capdesk/lock
  .gitattributes         `* -text`: git never rewrites line endings of hashed files (gf-arch3, ADR-0016)
```

Directories for later milestones (`dossiers/`, `journal/`, `signals/`, `pipeline/`, `valuations/`, `drafts/`, …) are created by the milestone that first writes them.

**(gf-arch21) What `init` writes (CAP-007 plan Q1 and Q2).**
- **Ledgered in the genesis entry** (`seq: 1`), next to the ledger itself:
  - `.capdesk/config.yaml` (ADR-0020);
  - `.capdesk/state.yaml`;
  - `.gitattributes`;
  - `.gitignore`;
  - `instruments.yaml`, holding the empty list `[]`;
  - `unknowns.yaml`, holding the empty list `[]`.
- **Created empty and not ledgered:** `policy/`, `positions/`, `imports/mappings/`, `prices/`, `reports/`, `runs/` and `.capdesk/scratch/`. Git does not track empty directories. Every writer creates missing parent directories, so a clone that lacks them still works.
- **Not written by `init`.** Each of these either has no valid empty form or belongs to another command:
  - `strategy.md` (`artifact submit --kind strategy`). (gf-arch37) The digest and the profile are files under `reports/`, which the `reports/` bullet below covers;
  - `policy.yaml` and `policy/<NNNN>-<id16>.yaml` (`policy set`; `policy.yaml` must equal a stored version);
  - every file under `positions/`, `imports/`, `prices/`, `reports/` and `runs/` (their own commands);
  - `.capdesk/install.json` and `.capdesk/kit/` (`adapter generate`, ADR-0005).
- **`.capdesk/state.yaml`** holds exactly two keys, `policy` and `positions`.
  - Each value is a full `sha256:<64hex>` version id, or `null`. `init` writes both as `null`.
  - The names match the manifest's `policy` and `positions` fields, which also record `null` for a missing version (ADR-0013).
  - CAP-010 and CAP-015 move the heads.
- **Not layout files:** `.capdesk/lock` and the break guard `.capdesk/lock.break` (ADR-0004, gf-arch21). Both exist only while a command holds them.
- (gf-arch34) **Modes.** `init` sets the book root to 0700, also when the root is an existing empty directory (pending owner approval). Every file and directory capdesk creates is 0600 or 0700. `.git/` is left to git. The rules are in ADR-0004 (gf-arch34).

**Identity.** A version id is `sha256:<64hex>` of the file bytes as the core wrote them. `<id16>` in a filename is its first 16 hex characters; `<NNNN>` is a zero-padded sequence giving the order (it widens past 9999). Readers resolve a full id by prefix and then check the full hash. Rewriting an existing content-addressed file with different bytes is refused (ADR-0004 step 3).

**(gf-arch22) Heads, references and reading a stored version.** These rules hold for every version kind: `policy/` and `positions/` in M0, and any later directory of `<NNNN>-<id16>.yaml` versions.
1. **One file per id (SA-C10-3).**
   - A version directory holds at most one file for each version id.
   - `<NNNN>` is the order of first storage. A new id takes the next number after the highest stored one.
   - The head is read only from `.capdesk/state.yaml`. It is never inferred from the highest `<NNNN>`, so the head need not be the newest file.
2. **The policy head can move back (SA-C10-3).**
   - `policy set` whose built version id is already stored under `policy/`, and is not the head, writes no file under `policy/`. The existing file is not rewritten.
   - The change set is `policy.yaml` (the stored bytes) and `.capdesk/state.yaml` (the head). That is one ledger entry, carrying an approval with the item `{kind: policy, id}` (ADR-0012), and one commit.
   - Design 9.1 makes a policy change a decision that needs approval. Going back to an earlier policy is such a change, so it is allowed and gated like any other.
   - Its dry run returns that stored version's bytes and id with no warning. With `--run` it records a proposal as usual (ADR-0021 rule 2), because the apply changes the head.
   - A built id equal to the head is `NO_CHANGE` (ADR-0026, gf-arch22).
   - (gf-arch42) **A broken file with the built id16 refuses.** The lookup of the built id goes through the item 4 read. If it fails with `FILE_MODIFIED` (a candidate named with that id16 is not intact), `policy set` refuses on the apply and on the dry run. It returns that read's problems unchanged (capped as in the gf-arch41 bullet), with no `data.errors_total`, and writes nothing. It is decided after the self-read and before `NO_CHANGE`. Why: a second file with that id16 beside a broken one would make the new head unreadable (ADR-0026 gf-arch25 R2), so the core would write a head that its own read refuses.
   - Position versions never repeat. Each version names the head it was built on as `parent`, and the positions head only moves forward to a new version. So a repeat would need a cycle of hashes. This case is policy-only in M0.
3. **Reference forms (SA-Q63).** A caller names a stored version in one of two forms, both in lower case:
   - `sha256:<64 hex>`, the full id, as `data.head` and every other result prints it;
   - `<16 hex>`, the id16, as in filenames, `proposal:<id16>` (ADR-0025) and "No change since <id16>" (ADR-0010).

   Nothing else is a reference. That includes `<NNNN>`, which is an order and not an identity, a bare 64-hex string, upper-case hex, `HEAD`, the empty string and `none`. `render changes --since` keeps its own `none` (ADR-0010). Whether a command takes references at all is the command's own rule.
4. **Reading a stored version: one function for every reader and every kind (SA-C10-4, SA-Q67).** `compute`, `render`, `context`, `policy show`, `policy validate` with no `<file>`, `positions diff`, `verify` (stored refs) and the parent read of an import or batch all read through it. It lives in `src/core/book`, the disk tier (ADR-0002 rule 2).
   - **Readers take the head from `.capdesk/state.yaml` and read the version file.** They never read `policy.yaml` as a policy version. `policy.yaml` is the owner's copy of the head's bytes. The scan checks it against the ledger (ADR-0011), so an edit to it is reported there and nowhere else. So the CAP-010 phrase "reads the book's own ledgered `policy.yaml`" means the head version file. While the two files are equal, the result is the same.
   - **A candidate** is a file in the kind's directory whose name is `<NNNN>-<id16>.yaml` (four or more digits) with the reference's id16. Other names are not versions. The scan reports them as `FILE_UNTRACKED` (ADR-0011).
   - **Intact.** The reader hashes every candidate it reads. A candidate whose SHA-256 does not start with the id16 in its own name is not intact. No figure from it is used.
   - **Identity.** A full id resolves to the intact candidate whose hash equals it. An id16 resolves when the intact candidates hold exactly one distinct full id. Two files with the same bytes are one version.
   - **The codes** are in ADR-0026 (gf-arch22). In short:
     - a caller's reference gives `REF_MALFORMED`, `REF_NOT_FOUND` or `REF_AMBIGUOUS`;
     - a reference the book holds (a head in `state.yaml`, a version's `parent`) gives `FILE_MISSING` when no intact candidate matches;
     - a candidate that is not intact gives `FILE_MODIFIED`, naming its path.

     `verify` keeps its own code for a computed block's stored ref: a ref that does not resolve to an intact version is `BLOCK_INPUT_MISSING` (ADR-0010).
   - **`.capdesk/state.yaml`.** It must be a YAML map of exactly `policy` and `positions`, each `null` or a full id (gf-arch21). Anything else is `FILE_MODIFIED` on that file, and a missing file is `FILE_MISSING`. In M0 only an unadopted hand edit gives either, because `init` writes a valid file and only `policy set` and the position writers change it. (gf-arch42, owner-approved 2026-11-29) A `state.yaml` holding a YAML alias does not parse (ADR-0001), so it is such a file: one `FILE_MODIFIED`, `file: .capdesk/state.yaml`, the message `the heads file is not valid YAML`, no `field` and no `line`.
   - (gf-arch24) **How the function reads.** It lists the kind's directory and reads `state.yaml` and each candidate through the book read of ADR-0004 (gf-arch24, item 2). It never follows a link, and it opens with `O_NONBLOCK | O_NOFOLLOW`.
     - A candidate or `state.yaml` that is not a regular file (a symlink, a FIFO, a device or a directory) is not intact. It gives `FILE_MODIFIED` naming its path, and it is never opened.
     - A kind directory that is a symlink is not descended into, so it holds no candidates, and a head or parent there is `FILE_MISSING`.
     - doctor reports the same paths, so the two never disagree.
   - (gf-arch25) **A version that does not parse.** An intact version that fails to decode or parse, or fails its kind's schema, gives one `FILE_MODIFIED` naming its path, for every kind and every reader (CAP-015 R1). No figure from it is used. Details are in ADR-0026 (gf-arch25). (gf-arch42, owner-approved 2026-11-29) A version holding a YAML alias does not parse (ADR-0001), for every kind, so it gives this one `FILE_MODIFIED`. For a position version the message stays `the stored version is not a valid position version`.
   - (gf-arch32) **Output and read bounds** (CAP-015 Security/NFR N4). This is the rule of ADR-0020 rule 1 (gf-arch32), applied to the heads read and the version read.
     - **`state.yaml`, the cut.** An extra key keeps at most 64 code points, then `...`, with the message `the heads file holds a key other than policy and positions (key cut to 64 code points)`. CAP-015 builds that already (`versions.ts` at 9ad00c7), and this ratifies it.
     - **`state.yaml`, the cap.** The heads check keeps at most 200 problems, the ADR-0007 (gf-arch17) constant, in the order it builds them. When it found more, one problem follows: `FILE_MODIFIED`, `file: .capdesk/state.yaml`, no `field`, the `FILE_MODIFIED` hint, and `message: the heads file has <T> faults; only the first 200 are listed`.
     - **`state.yaml`, the bound.** It is read with the 65536-byte bound of the config file, which is the same constant. A larger file is one `FILE_MODIFIED`, `file: .capdesk/state.yaml`, no `field`, the `FILE_MODIFIED` hint, and `message: the heads file is larger than 65536 bytes`. Nothing of it is hashed, decoded or parsed. `init` writes under 40 bytes, and two set heads make under 200.
     - **A stored version, the bound.** A candidate is read with a bound of 16777216 bytes (16 MiB), its own constant. A larger candidate is not intact. It gives one `FILE_MODIFIED` naming its path, `message: the stored version is larger than 16777216 bytes`, and it is never hashed or parsed. It counts like every other candidate that is not intact (ADR-0026, gf-arch25 R2).
     - (gf-arch41) **A stored version, the cap and one listing** (CAP-067 Security/NFR R-067-1). The rule of the `state.yaml` cap above, applied to `readVersion`, for every kind and for a head or a `parent` read.
       - **One listing.** One call lists `<kind>/` exactly once. The candidates and their `lstat` kinds come from that listing. A candidate read lists no directory again: it opens the listed name with the flags and the `fstat` check of the gf-arch24 bullet, under the 16777216-byte bound. The name is taken byte for byte from the listing, so the exact-name rule of ADR-0004 (gf-arch24 item 2) holds. Re-checking the kind directory with `lstat` before each open is allowed. How the read gets the listed entry is the Tech Lead's call.
       - **Order.** Candidates are taken in the listing's order: names by code unit, as the book read sorts them, keeping only the names with the reference's id16. Each candidate gives at most one problem, with the messages it gets today. A candidate listed and gone at the open gives none and does not count.
       - **The cap.** When the 200th problem is pushed, the read stops and opens no further candidate. The 200 is `CHECK_ERRORS_MAX`, the ADR-0007 (gf-arch17) constant. If any candidate with this id16 comes after that one in the listing, one problem follows the 200: `FILE_MODIFIED`, `file: <kind>` (`positions` or `policy`, the directory, no trailing slash), no `field`, the `FILE_MODIFIED` hint, and `message: the directory holds <C> stored versions named with this id; reading stopped after the first 200 faults`. `<C>` is the decimal count of names in the one listing that match `<NNNN>-<id16>.yaml` with this id16, of any `lstat` kind, read or not. So `<C>` is at least 201. When the 200th problem came from the last such candidate, there is no count problem.
       - **Why stopping is safe.** Under ADR-0026 (gf-arch25) R2, one `FILE_MODIFIED` already makes the read fail and suppresses `FILE_MISSING`. No later candidate can turn it into a success. Read R2's "for each candidate that is not intact" as for each one up to this cap, as ADR-0007 (gf-arch17) reads "every failing row". ADR-0026 is not edited.
       - **Cost.** One listing (the `lstat` per entry is linear in the directory size), and at most 200 failing opens, each under the 16777216-byte bound. An intact candidate is not a problem, so it does not count toward the cap. In a book that keeps item 1 (one file per id) there is at most one per id, and extra copies cost one bounded read each, linear in the bytes on disk.
       - **Unchanged.** A read with fewer than 200 problems gives the same result, byte for byte, as at 9389ded. A read with 200 or more still fails with `FILE_MODIFIED`. The messages and the hint come from constants and integers only, with no file byte (NFR-01, NFR-14).
     - **Why 16 MiB for versions and not 64 KiB.** The core writes a version from a caller's file of up to 1 MiB (ADR-0026, gf-arch15), and its canonical YAML can be larger than that input, because every string is double-quoted and escaped (ADR-0002 rule 4). A position version also carries the other accounts' rows forward. So the version bound must sit well above anything the core writes, or the core would refuse its own file. 16 MiB is 16 times the input cap.
       - Whether any M0 writer can store a version over 16 MiB is `UNKNOWN - verify`. It is believed impossible for one owner's portfolio, and the writers do not check it. The ticket that builds this bullet measures the canonical size of a 1 MiB policy file and of a 1 MiB position import at their worst. If either comes above 4 MiB, the bound is raised by an amendment here before the build merges.
       - (gf-arch39) **The measurement (CAP-067 B2).** `buildScoped` then `serializeVersion` at main 58227f0, one account, rows written as one generic CSV of at most 1048576 bytes:
         - short rows `A,position,<id>,1,1,USD`: 4882997 bytes (4.66 times the CSV);
         - the same with a C0 account character: 5019938 bytes (4.79 times);
         - an account of 50 escape-set characters: 2.7 to 3.3 times; cash rows only: 4.54 times.

         So one input gives more than 4 MiB. Two more results break the gf-arch32 premise that a version is bounded by one input:
         - a version carries every other account forward, so its size grows with the number of accounts: four such accounts make 18892171 bytes;
         - a row mapped by `symbol`, `isin` or a saved mapping stores the instrument id from the master, which has no length cap: with 257-character ids, one 1 MiB file makes 16614126 bytes (15.8 times).
       - (gf-arch39) **The read bound stays 16777216 bytes and is not raised.** A higher bound covers neither result above, and it costs memory. `parseVersion` on a 16152326-byte version took 4.4 s and 1105 MiB of heap (Node 26.12.1, default heap limit 4192 MiB). A 32 MiB bound allows about twice that. The bound, its constant and its message stay as stated above. CAP-067 criterion 4 records the costliest single-input shapes and asserts each is at most 6291456 bytes (6 MiB). That assert guards the per-input ratio and is not a bound on what the core writes. The policy half waits for CAP-010.
       - (gf-arch39, owner-approved 2026-11-29) **The write cap.** This replaces the gf-arch39 sub-bullet "The write side is open".
         - **Who.** Every version writer: `storeScopedVersion` (`positions import`, CAP-017, and `positions add`, CAP-020), the CAP-010 policy writer (`policy set`), and any later writer of a stored version. `policy validate` writes nothing and does not run the check.
         - **The check.** The writer serialises the version, then compares the length of the built bytes with `VERSION_FILE_MAX_BYTES` (16777216), imported from `src/core/book/read.ts`, never a second literal. A version of more than 16777216 bytes is refused. A version of exactly 16777216 bytes is accepted, because the read accepts it.
         - **When.** On the built bytes, before the self-parse (the read-back check of CAP-015 T8 and CAP-010) and before anything is written. So a writer never parses a version above the read bound, which is what lets it meet NFR-15 (gf-arch41). It runs after every input check, S4 included for `policy set`. It and `NO_CHANGE` never both apply: a built version equal to the head has the head's size, and the head was read under this same bound.
         - **The refusal.** Exit 2 with exactly one error, `VERSION_TOO_LARGE` (ADR-0026, gf-arch39 row), with the message `the new version would be larger than 16777216 bytes`. Nothing is written: no version file, no `state.yaml`, no `policy.yaml`, no ledger entry, no commit (NFR-10). The dry run runs the same check and refuses the same way, returning no bytes and no id.
         - **Why.** The CAP-072 principle: the core never writes what its own read refuses. A version's size grows with the number of accounts and with instrument id length (the gf-arch39 measurement above), so only a cap on the write side holds it.
         - **Who is affected.** Nobody today. At main a5ee32c `storeScopedVersion` has no CLI caller, and `policy set` is not merged. A one-owner portfolio is far below the cap: 16 MiB holds about 150000 short rows.
       - (gf-arch41) **The memory the bound must hold is NFR-15** (CAP-067 Security/NFR R-067-2): a command's peak V8 heap is at most 1536 MiB with every parsed file at the largest size and densest shape the core writes (gf-arch44, owner-approved 2026-11-29). A version writer self-parses the version it built, which no bound limits until the write side is ruled (P1, gf-arch39). NFR-15 states what that means for the writers. It does not rule P1. (gf-arch39, owner-approved 2026-11-29) The write cap above now bounds that version before the self-parse, so NFR-15 holds for the writers as written.
       - (gf-arch42) **The policy half (CAP-010).** A policy file and a stored policy version refuse YAML aliases (ADR-0001 gf-arch42). So every string in a policy version comes from one place in its file. The largest growth per byte is a raw U+007F (1 byte), which `stringifyBook` writes as `\u007f` (6 bytes). A policy version is therefore at most about 6 times its file of at most 1048576 bytes, plus the fixed defaults. That is well under 16777216 bytes, so `policy set` cannot build a version that its own read refuses, whether P1 is yes or no. The CAP-010 test asserts the costliest shapes at 6291456 bytes, the same limit as the positions half. The shapes and the BA/PM wording are in the gf-arch42 note (context `gf-arch42`). A stand-in for schema 1 measured 1457429 bytes for the most sleeves, 6290440 bytes for one sleeve id of raw U+007F (1016 bytes under the limit), and 1525627 bytes for the most vehicles. These are estimates until CAP-010 measures them (`UNKNOWN - verify`). Without the refusal, one anchored list with 99 aliases measured about 132 MB (Tech Lead note f5c64622). P1 still governs the position writers.
       - (gf-arch44) **NFR-15 at the bound, measured (CAP-010 finding).** A child `node --max-old-space-size=1536`, Node 26.12.1, on Linux: main a5ee32c dist for positions, CAP-010 dddab88 dist for policy.
         - **Files the core writes.** The densest position version is cash rows only (one-character accounts, three-letter currencies, `amount: "1"`), not the gf-arch39 short rows. At 16777149 bytes `parseVersion` completes. It aborts under a 1152 MiB limit and completes under 1280 MiB, so the headroom is about 17 to 25 per cent, not 35. The short rows complete under 1280 MiB at 16777197 bytes. Holding one parsed 16 MiB cash version while parsing a second, as the store path does, also completes (maxRSS 1549 MiB). A policy version the core writes is at most 6291456 bytes (CAP-010 criterion 24). A canonical version of 6291450 bytes with 185032 sleeves passes `policy show` (maxRSS 1232 MiB) and `policy validate` with no file (maxRSS 1668 MiB, most of it the 16 MiB master).
         - **Files the core did not write.** The read checks only the size and the name hash before `parseBook`, so a hand-placed file is parsed in full, in any YAML style, schema-valid or not. `parseBook` aborts on a canonical policy version of 16777187 bytes, on a schema-valid flow-style position version of 16776250 bytes, and on a 4194302-byte flow list of zeros. It completes on the zeros at 3145726 bytes. So no byte bound above about 3 MiB holds NFR-15 for a hand-placed file, while the position writers may write up to the 16 MiB write cap. A lower policy bound alone would not close the gap. The abort is a V8 out-of-memory crash with no JSON result. It comes before any write, so the book is unchanged.
         - The owner approved P3 on 2026-11-29 (gf-arch44 note): NFR-15's target is restated to the files the core writes, and the hand-placed-file gap is an owner-accepted risk until P4. The write cap and every read bound stay as written.
     - (gf-arch42) **The book's `instruments.yaml`, the bound** (CAP-010 A2). Every reader of the master names the bound 16777216 bytes (`VERSION_FILE_MAX_BYTES`, imported, never a second literal). A larger file is one `FILE_MODIFIED`, `file: instruments.yaml`, no `field`, the `FILE_MODIFIED` hint, and `message: the instrument master is larger than 16777216 bytes`. It is never decoded or parsed. In the policy check it is the `instruments.yaml` fault of ADR-0026 gf-arch25 (C5). CAP-010 builds the first reader, and CAP-011, CAP-017 and CAP-022 use the same one. A master writer (CAP-011) must not write a master above this bound (the CAP-072 principle). How it ensures that is CAP-011's design.
     - **How.** `readBookFile` reads at most the bound plus 1 bytes and returns a too-large result. It never holds more, as `readInputFile` does (ADR-0026, gf-arch15). The caller names the bound for the file kind. How the bound is passed is the Tech Lead's call.
     - **Not bounded:** `.capdesk/ledger.jsonl`, which grows by design, and doctor's hash of a ledgered file, which streams (ADR-0004, gf-arch24 item 2, as amended by gf-arch32).
     - **Placement.** This bullet is not CAP-066 scope. CAP-066 changes only `config.ts`, so it does not wait for CAP-015 to merge. BA/PM places this bullet: in the CAP-015 fix before merge, or in a follow-up ticket. Its deadline is N4's: the S2 deadline, extended to the first CLI caller of `readHeads` or `readVersion` (CAP-017, CAP-020, CAP-010 or CAP-062).

**policy.yaml (M0 schema 1).** Fields: `schema: 1`, `base_currency` (ISO 4217), `sleeves[] {id, target, vehicles?[] {instrument, weight}}`, `drift_band {abs_pp, rel_pct}`, `cash {floor, excess_must_be_labelled}`, `limits {position_max_at_cost, position_max_at_market, sector_max, country_max, non_base_currency_max}`. Rules: sleeve ids unique; targets in [0, 1] summing to 1 within 1e-9; vehicle weights summing to 1 within a sleeve; every vehicle instrument exists in `instruments.yaml`. Unknown keys are refused (catches typos, NFR-10). Later fields from §9.1 (contributions, rebalancing, valuation, challenger, sourcing, cadences, and the rest of monitoring) are added to schema 1 additively by their milestones; `schema` increments only on an incompatible change. (gf-arch3, ADR-0017) M0 additions: `cash.excess_must_be_labelled` is optional, default `false` (labels arrive in M1); an optional `monitoring {stale_price_days, stale_positions_days}` block, integers >= 0, defaults 7 and 45, the design §9.1 monitoring block cut to its two M0 fields. `policy set` stores every defaulted field explicitly, so a stored version never relies on a default. Writes go through `policy set <file>` (validate, store version, update `policy.yaml` and heads); the approval flow for policy changes is the decision journal (M1). (gf-arch42) A policy file and a stored policy version are parsed with YAML aliases refused (ADR-0001 gf-arch42). An alias in the file is `YAML_MALFORMED` at S2, and an alias in a stored version is one `FILE_MODIFIED` (ADR-0026 gf-arch25 R1). To repeat a vehicles list, the owner writes it out again.

**instruments.yaml.** A list of `{id, name, type, currency, sleeve, isin?, symbol?, exchange?, exposures?}`. `type`: `etf | fund | stock | bond | cash`. `id` matches `[A-Z0-9][A-Z0-9._-]*`. `sleeve` must name a policy sleeve; a missing sleeve is an unknown, not an error. `exposures` (owner-confirmed, §18 look-through default): `{sector?, country?, currency?}`, each a map of name → share summing to 1; missing maps are coverage gaps in `compute`. (gf-arch42, owner-approved 2026-11-29) The book master is parsed with YAML aliases refused (ADR-0001). A master holding an alias is one `FILE_MODIFIED` with `file: instruments.yaml`, no `field` and no `line` (ADR-0026 gf-arch25). The core never writes an alias in it.

**Position version.**

```yaml
schema: 1
parent: sha256:<64hex>        # null for the first version
origin: { kind: import, account: ACC-1, file: sha256:<64hex>, mapping: generic-csv }   # or kind: manual | init
as_of: 2026-11-27
positions:                    # sorted by account, then instrument
  - { account: ACC-1, instrument: ETF-WORLD, quantity: "12.5", cost_basis: "1234.56", currency: EUR }
cash:                         # sorted by account, then currency
  - { account: ACC-1, currency: EUR, amount: "500.00" }
```

A full snapshot. An import is scoped to one account: it replaces that account's rows and carries the others forward (§9.2). (gf-arch3, ADR-0018) A manual batch (`positions add`) changes exactly the rows its entries name, in one or more accounts, carries every other row forward byte-identical, and records `origin: {kind: manual, accounts, file, format: trades}`. Decimal strings per ADR-0002.

(gf-arch25) **Account ids (CAP-015 R4).** An account id is any non-empty string, kept exactly as written: no pattern, no trimming and no Unicode normalisation. This holds in a position version, a CSV `account` cell, a batch entry and `--account`.
- The core never alters input (ADR-0026, gf-arch13), and a pattern could refuse a broker's own account id.
- Hostile text is handled where it is written and shown: ADR-0002 rule 4 escapes it in book YAML, and ADR-0007 escapes it in output.
- So the CAP-015 criterion 7 case with U+202E, U+200B and U+0085 applies.
- A later pattern needs an amendment here and a migration rule for stored versions.

**Generic CSV (M0).** RFC 4180, UTF-8 (a leading BOM is stripped), comma separator, `.` decimal point, header row required. Columns: `account` (required, must equal `--account`), `type` (`position` | `cash`), `instrument` or `isin` or `symbol` (at least one for a position row), `quantity`, `cost_basis` (total, in `currency`), `currency`, `amount` (cash rows). A position row maps by `instrument` id, then a saved mapping, then a unique ISIN, then a unique symbol. Any unmappable or invalid row refuses the whole import (exit 2) and lists every failing row with its line number. (gf-arch3, owner decision 8) A refused import writes nothing: no position version, no `imports/` file, no saved mapping and no `unknowns.yaml` entry (NFR-10 holds with no exception). Unmapped identifiers appear only in the result: the dry-run data and the errors, each with the exact command to add the instrument (ADR-0007 refusal contract). Semicolon separators and decimal commas are refused with a readable error in M0. The generic JSON shape (FR-02) is not M0 (design §17 M0: "positions (manual and CSV)"); when it comes, it is the same rows as a JSON array through the same mapper, in the milestone BA/PM assigns.

**Prices and FX.** `prices/<date>.yaml`: `{closes: [{instrument, close, currency, source}], fx: [{base, quote, rate, source}]}`, sorted. M0 writes only through `prices set` with `source: manual`. Adding an entry is allowed; changing an existing entry for the same instrument (or pair) and date is refused (`PRICE_CONFLICT`); corrections are decided with the price provider (M2). The **price selection** for an as-of is, per instrument in the position version, the latest close on or before the as-of, plus the FX rates needed to convert to `base_currency` on the same rule. Its id (ADR-0003 `prices=`) is the SHA-256 of the canonical JSON of that selection. (gf-arch3, ADR-0017) A missing price or rate is a coverage gap, reported by `compute` and by the `coverage` and `stale` blocks and never stored in `unknowns.yaml`; it is never a guess. A held instrument with no close on or before the as-of, or with no FX rate to the base currency, is unvalued and excluded from weights.

**unknowns.yaml.** A list of `{id, subject, field, reason, raised_in, first_seen}` sorted by `id`, where `id` = first 16 hex of SHA-256 of `subject + "\n" + field`. Entries leave when the data arrives. (gf-arch3) It holds gaps about data the book already holds and that a successful write recorded, such as an instrument with no sleeve (ADR-0009). It is never written by a refused command.

**Run manifest** (`runs/<NNNN>-<workflow>/manifest.yaml`, §9.5): `run`, `workflow`, `status` (`open | finished | failed`), `started_at`, `finished_at`, `as_of`, `profile`, `dispatch_mode` (`spawn | role-load`), `harness`, `model` (or `null`), `core_version`, `kit_version`, `policy`, `positions`, `prices`, `roles[] {role, pack, pack_bytes, omitted[]}`, `artifacts[] {path, kind, role}`, `verdicts[] {gate, artifact, verdict, reasons}`. Run ids are `<NNNN>-<workflow>`, sequential per book; no randomness. (gf-arch4) The manifest also has `dispatch_forced` (`true | false`, ADR-0020) and `proposals[] {kind, id, path}` (ADR-0021). (gf-arch12) A `mapping` entry also carries `source` (ADR-0025). Each `verdicts[]` entry is `{gate, artifact, items, verdict, reasons, record}`: `artifact` is the reviewed stored artifact path or `null`, `items` lists the reviewed proposals (empty for a review after submit), and `record` is the verdict artifact's own path.

**Artifacts.** Agents draft in `.capdesk/scratch/` and submit with `capdesk artifact submit <file> --kind <kind> --run <id> --role <role>`. M0 kinds: `strategy`, `strategy-digest`, `profile`, `status-pack`, `compliance-verdict`. Required front matter: `kind`, `run`, `role`, `as_of`, `context_pack` (the pack id the role read); a `compliance-verdict` also has `subject` (artifact path) and `verdict` (`PASS | FAIL`), and its submission appends to the manifest's `verdicts`. (gf-arch4, ADR-0021) A `compliance-verdict` carries exactly one of `subject` (a stored artifact) or `items` (proposals recorded in the same run), plus `gate` (`[a-z0-9-]+`, named by the kit workflow). `strategy` replaces `strategy.md`; the other kinds are stored under `reports/<kind>/`. (gf-arch37) This holds for `strategy-digest` and `profile` too: they are `reports/strategy-digest/<as-of>-<NNNN>.md` and `reports/profile/<as-of>-<NNNN>.md`, never root files. The design's §9 tree names them at the root, and §9 leaves file names to the builder. Under `reports/`, a revision and the artifact it supersedes (ADR-0013) keep separate paths, and this is what CAP-033, CAP-037 criterion 2, FEAT-002 and FEAT-006 already say.

## Alternatives

- Full 64-hex filenames: unreadable listings for no integrity gain (the full hash is checked on read).
- A database file (SQLite): against §9 (plain files in git) and not diffable.
- Policy history only in git: verify must be able to recompute old blocks without reading git objects.
- Floats in data files: YAML float parsing and printing would make the stored value differ from the input text.
- (gf-arch22) **Store a second `<NNNN>` file when an earlier policy comes back.** Rejected. It duplicates an immutable input, and two files would hold one id16, so prefix resolution would have two candidates for one version.
- (gf-arch22) **Refuse to set an earlier policy again.** Rejected. Going back to an earlier policy is a real owner decision, and it carries its own approval.
- (gf-arch22) **Infer the head from the highest `<NNNN>`.** Rejected. A head move makes it wrong, and `state.yaml` is the one place a head lives.
- (gf-arch22) **Readers read `policy.yaml`.** Rejected. It would give policy a read path that no other version kind has. Under an edit, the reader would also answer from bytes the scan has just flagged.
- (gf-arch22) **Accept `<NNNN>` as a reference.** Rejected. It is an order, not an identity, and it widens past 9999. No other command takes it.
- (gf-arch41) **Count every fault of the version read (`<T>` as in the heads message).** Rejected. It needs every candidate read and hashed, so the cost would grow with the count again. The listing gives the count of names at no extra read. Also rejected: `data.errors_total`, for the reason ADR-0020 (gf-arch32) gives, and a cap on intact copies of one version, which would refuse a book accepted today ("Two files with the same bytes are one version") and is not proposed.
- (gf-arch22) **Accept only full ids.** Rejected. Filenames, proposal subjects and the `changes` fixed line show the id16, and an owner at a terminal copies what is shown. The cost is one code for a collision (`REF_AMBIGUOUS`, ADR-0026).

## Consequences

- Every block input is retrievable from the book alone.
- How the owner's confirmation of the first policy and profile is recorded in M0, before the decision journal exists in M1, is a behaviour question for the System Analyst (`UNKNOWN - verify`).
- The book format becomes costly to change after the first public release (M7). Until then it may change freely; afterwards each change needs a versioned migration (its command is decided then) and a new ADR.
- (gf-arch21) CAP-007 criterion 1's "every ADR-0006 M0 path" means the gf-arch21 list of what `init` writes. BA/PM names the paths in the criterion; this ADR edits no ticket.
- (gf-arch22) Tickets. BA/PM adds the criteria; this ADR edits no ticket.
  - CAP-010: policy A, then B, then A gives one ledger entry writing `policy.yaml` and `state.yaml`, no new `policy/` file, and the approval item. A later new policy takes the next `<NNNN>`. `policy show` answers from the head version file when only `policy.yaml` was hand-edited, with the scan warning.
  - CAP-015: the two reference forms, and the refusal of every other form. A version file with one changed byte gives `FILE_MODIFIED`. A head whose file is missing gives `FILE_MISSING`.
  - The read function is shared, so CAP-022 (`compute`), the `render` and `context` tickets, and CAP-031 (`verify`) use it with no rule of their own.
- (gf-arch41) Tickets. BA/PM adds the criteria; this ADR edits no ticket. CAP-067 gains criterion 6 for the version-read cap and the one listing (wording in the gf-arch41 note, context `gf-arch41`). Each ticket in which a command first parses a stored version names NFR-15 and carries its measurement: CAP-010, CAP-017, CAP-020 and CAP-062, then CAP-022, CAP-031 and the `render` and `context` tickets.
- (gf-arch39, owner-approved 2026-11-29) Tickets. BA/PM places the positions half of the write cap in one small ticket, merged before CAP-017 or CAP-020 is pulled. CAP-010 criterion 23 carries the `policy set` half and is no longer conditional. CAP-017 and CAP-020 each run the cap on their dry run through the same build step. This ADR edits no ticket.
- (gf-arch42, owner-approved 2026-11-29) Tickets. BA/PM places the every-file alias refusal in one XS ticket, merged before the first of CAP-017, CAP-020 or CAP-011. It does not block CAP-010. This ADR edits no ticket.

## Rollback

Before M7: change the format, regenerate the example book and golden files, supersede this ADR. After M7: a versioned migration that writes new files and ledgers the change, never rewriting immutable inputs in place.

(gf-arch21) Before M7, adding a file to `init`'s genesis list means editing one list and regenerating the golden files. Books made earlier lack the file, so the command that owns it must create it when it is missing. That already holds for every file `init` does not write.

(gf-arch22) The head-move rule and the reference forms are code in `src/core/book` and the policy writer. Allowing a second file per id later needs an amendment here and a rule for which candidate a prefix picks. Narrowing the forms to full ids drops `REF_AMBIGUOUS`. A refusal writes nothing, and a head move writes only `policy.yaml` and `state.yaml`, so no stored version changes in either direction.

(gf-arch41) The version-read cap and the one listing are code in `versions.ts` (and the read seam the Tech Lead picks), plus the CAP-067 criterion 6 tests. They change only how many problems a failing read lists, so removing them restores the uncapped list with no effect on stored data.

(gf-arch39, owner-approved 2026-11-29) The write cap is one comparison in each writer, plus `VERSION_TOO_LARGE` in the registry and `docs/commands.md`. Removing it needs the owner, and it lets the core write a version that its own read refuses again. No stored file changes, because the refusal writes nothing.

(gf-arch42, owner-approved 2026-11-29) The alias refusal for `state.yaml`, stored position versions and `instruments.yaml` rolls back with ADR-0001's row. No stored file changes, because the core never wrote an alias.
