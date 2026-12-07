---
id: 20261207T003611Z-security-nfr-decision-5e606e80
kind: decision
by: security-nfr
at: 2026-12-07T00:36:11.036Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 5636c17e
  - R-022-2
  - G-QE3-1
  - ADR-0017
  - ADR-0011
  - ADR-0006
  - ADR-0004
  - NFR-15
  - NFR-10
  - NFR-04
  - NFR-07
  - ASVS-V5.2.1
  - ASVS-V5.2.2
  - ASVS-V5.3.2
  - ASVS-V1.2.5
  - ASVS-V2.3.1
  - ASVS-V11.4.1
  - ASVS-V15.1.1
  - ASVS-V15.2.1
  - 20261207T002829Z-orchestrator-decision-9da4ba1b
  - 20261206T221537Z-orchestrator-decision-d21d5905
  - 20261206T205215Z-security-nfr-decision-be801775
  - 20261206T205221Z-security-nfr-observation-696dd516
  - 20261207T002749Z-qe-e2e-observation-d13d5f69
  - 20261207T002753Z-qe-e2e-claim-bf0369a9
supersedes: 
seal: sha256:e67bf022bb6b83e5c8990422d99ed27aaf6f5dfcc3bc2814269e3e407c5e942a
---

# CAP-022 Security/NFR delta on R-022-2 at 5636c17e (cap-022-sec2): evidence and rulings

Security/NFR, subtask cap-022-sec2, 2026-12-07 (UTC). Brief: Orchestrator 9da4ba1b. Candidate 5636c17e (grugops/ticket-to-pr-CAP-022): T1 52d272f7, T2 0d23098f, merge 225cc9a5 (local main 66365c9e with CAP-017), timeout 5636c17e. Inputs: my earlier be801775 and 696dd516; owner d21d5905; Tech Lead e9f9a22b; engineer d1826085; QE b586cc8a, 8ffa950f, 1e64bf5f, d13d5f69, bf0369a9; ADR-0017 d14; ADR-0011; ADR-0004 gf-arch24; ADR-0006 gf-arch41; docs/commands.md. Config: lean, ASVS L1, block_on high, perf_p95_ms n/a, compliance_regime []. The gate evidence is QE's (b586cc8a, 8770/8770, N 0); I did not re-run it.
Probes: my own detached worktree /tmp/capdesk-cap022-sec2 at 5636c17e (npm ci, build exit 0), removed afterwards, no process left. Probe script: scratchpad sec2/sec2-time.test.ts with a --require preload (sec2/count.cjs) that counts readdirSync calls in the whole CLI process. Each run was bounded with timeout 300 and a 4096 MiB heap. Data was synthetic: 20 instruments, 20 closes and 1 rate per file, all files ledgered by one write. Linux, Node v26.12.1, load average about 1.5. The timings are indicative and never asserted. Nothing was committed.

## 1. R-022-2 (compute's read re-lists prices/ per file): CLOSED
- T1 changes only src/core/prices/file.ts (`git diff c0900a97 5636c17e -- src` shows file.ts as the only CAP-022 source change; the other src lines are CAP-017's, from the merge). readLatestPrices now opens each date by its listed name through readListedFile, so compute's own read lists no directory again. readPricesFile and `prices set` are unchanged.
- readdirSync counts for the whole `capdesk compute --json` process: 66 prices/ listings at 64 files, 1002 at 1000, 3652 at 3650 and 7302 at 7300. The same book under `policy show` (the scan only) gives 65, 1001, 3651 and 7301. So compute itself adds exactly 1 listing of prices/ at every size. This matches QE's strace (1e64bf5f, d13d5f69).
- Core compute time (built dist, in-process): 0.86 s at 1000 files, 2.63 s at 3650 and 5.22 s at 7300, about 0.72 ms per file. That is linear. At c0900a97 I measured 0.96, 5.2 and 14.1 s for the same sizes (be801775).
- Criterion 33 is met as bound to the T2 core test (QE 1e64bf5f, three mutations killed). ADR-0017 d14 ("compute lists prices/ once, with the same listing the version reads use") is met as written. d14's heading and docs/commands.md:300-307 scope it to compute's own reads, steps 1 to 5. The out-of-band scan is a separate, earlier step that every command runs (docs/commands.md:89, "Out-of-band edits"). d14 does not govern the scan.
- At the process level, "once" is not literally true: the scan lists prices/ once per ledgered prices file (section 2). The Architect may add one clarifying clause to d14, for example "(compute's reads; the ADR-0011 scan before them is separate)". This is optional and not required, because the text is already scoped.

## 2. G-QE3-1 (the scan re-lists the parent per ledgered file): LOW, not directly related to CAP-022, so a new ticket by BA/PM
- Cause (code read). scanBook -> atLedgered (src/core/book/scan.ts:218) calls hashBookFile(root, file) for every ledgered regular file. hashBookFile -> locate (src/core/book/read.ts:90, :288) runs readdirSync on the book root and on each parent directory, then `names.includes`. Each ledgered file therefore costs one listing of its parent, plus O(n) work per listing. The cost is quadratic in the number of ledgered files that share a directory, and prices/ is the directory that grows (one file per priced date). walkBook has already listed every directory once and holds each entry's lstat kind in byPath, so the extra listings are redundant.
- Pre-existing. `git diff e5ccf6e0 5636c17e -- src/core/book src/cli/main.ts` is empty. scan.ts was last changed at 734e6c44 (CAP-107) and read.ts at b921ef4f (CAP-115), both on main. The cost exists on main today for any book with many `prices set` dates (CAP-021). CAP-022 neither adds it nor makes it worse; CAP-022 only adds one listing.
- Commands it affects: every command that opens the book. This is bookGate in src/cli/main.ts:191-196 for every non-mutating command with opensBook, and the writer's step 2a under the lock (src/core/book/writer.ts:349-352) for every write. Measured on the same books (wall time; prices/ listings):

| files | compute | policy show | positions diff | prices set (write, under the lock) | doctor |
|---|---|---|---|---|---|
| 1000 | 0.95 s | 0.24 s | 0.24 s | 0.37 s | 4.07 s |
| 3650 | 3.98 s | 1.64 s | 1.68 s | 1.79 s | 17.6 s |
| 7300 | 10.86 s | 6.01 s | 6.06 s | 6.32 s | 43.8 s |

  - The prices/ listing counts are N+1 for every command, and N+2 for compute and `prices set`.
  - From 3650 to 7300 files, the scan-only commands grow 3.7x, so they are quadratic. Compute minus the scan is about 0.7, 2.3 and 4.9 s, which is linear.
  - The other read commands (policy validate, instruments, ledger adopt and any later read) go through the same bookGate scan. policy set, instruments set, positions import and ledger adopt go through the same step 2a. Inference from code, not timed one by one.
  - doctor runs the same scan plus one git headBlob spawn per ledgered path (src/core/book/doctor.ts:238-252, UNCOMMITTED). That gives about 3.8 to 5.2 ms per file on top of the scan, mildly super-linear. This is pre-existing (CAP-008), INFO, and the same follow-up ticket can take it as an optional item (for example one batched git read).
- Rating: LOW, the same class as R-022-2 was (availability and wall time; there is no time target, perf_p95_ms n/a). Reasons:
  - The figures and the findings are correct. Memory is flat.
  - Untracked files are only listed, never hashed (scan.ts header), so a hand-placed flood of dated files does not drive the quadratic term. Only ledgered files do, and only a core write (or someone who can already rewrite the book and its ledger) adds them.
  - At the NFR-07 horizon (3 years, about 1100 daily prices files) the scan is about 0.3 s.
  - At 10 years of daily prices (3650 files) the scan adds about 1.6 s to every command, and it holds the write lock about 1.8 s per write.
- Routing, under the AGENTS.md Security/NFR findings rule: not directly related to the ticket under review. The code is the shared ADR-0011 / ADR-0004 gf-arch24 scan, it is unchanged by CAP-022, and it hits every command. So BA/PM cuts a new ticket and CAP-022 does not return to In Development. Fixing it inside CAP-022 would widen the scope into a shared component that every command depends on (QE d13d5f69 says the same).
- Suggested scope for that ticket (the Tech Lead's call): atLedgered hashes the entry walkBook already listed, opening the walked path with the gf-arch24 flags and fstat, with no locate. This is the readListedFile / ADR-0006 gf-arch41 "one listing" pattern. The scan's messages, order and codes stay byte-identical. The listing count is pinned (for example at most 1 listing of prices/ per scan at 64 files), never the time. Optional: doctor's per-path git spawns.
- Until that ticket lands, G-QE3-1 is a known LOW risk. The Orchestrator may record it under the owner's standing delegation for LOW items (ecadf64c), naming Olger Oeselg, with the new ticket as its control.

## 3. New risk from the fix and the merge: none above INFO
- Links: readListedFile opens with O_RDONLY|O_NONBLOCK|O_NOFOLLOW, so a date-named link gives ELOOP, which maps to not-regular, and the target is never opened. QE probed a link, a dangling link, a directory, a FIFO (no hang) and a socket through the CLI: each gives exactly one FILE_MODIFIED `the prices file is not a regular file`, byte-identical to c0900a97 (1e64bf5f, 23 cases).
- Path: the name is `${date}.yaml`, where date comes from the listing and passed DATED (^YYYY-MM-DD\.yaml$) and isIsoDate. readListedFile also refuses any name that is not exactly one component (TypeError). No argv or file content becomes a path (ASVS V5.3.2).
- Size cap: the same VERSION_FILE_MAX_BYTES bound in readPath applies before any decode. QE checked 16 MiB + 1. Permissions: an EACCES open gives `cannot be read (EACCES)`, the same message as before (QE checked a 000 file and a prices/ with mode 0644). Messages carry the fixed text and an ASCII errno only, never a path.
- INFO 1 (behaviour change, no owner item). versions.ts readCandidates checks the listed lstat kind before readListedFile; readLatestPrices does not (the Tech Lead dropped passing entries in, e9f9a22b). So a non-link, non-regular entry at a date name is now opened (O_NONBLOCK) and then rejected by fstat, where locate used to reject it by lstat before any open. For a directory, FIFO or socket the result is the same. The only extra exposure is an open of a device node placed in prices/. Creating one needs CAP_MKNOD (root), so a user who can do that already owns the machine. If the follow-up ticket touches this file, checking the listed kind as readCandidates does would restore parity. Not required.
- INFO 2 (accepted residual, no new owner item). A prices/ directory swapped for a link between the one listing and the opens is no longer re-checked per file, so the window now spans the whole read (seconds on a large book). This is the residual ADR-0004 gf-arch24 already accepts (O_NOFOLLOW covers the last component only), and it is the same as the version reads. Exploiting it needs write access to the book, which already allows writing prices files directly. Any file read that way still passes the bound, fatal UTF-8, P4 and the strict schema, and only schema-valid values reach the output.
- The merge (225cc9a5): QE 8ffa950f shows every CAP-022 src and docs line kept and none of CAP-017's dropped. codes.ts and commands.ts are unions. compute stays mutates false, readonly is allowed, and nothing is written (NFR-04). The book read primitives and the scan are unchanged. There is no dependency change: package.json and package-lock.json do not differ between c0900a97, e5ccf6e0 and 5636c17e (ASVS V15.1.1, V15.2.1).
- NFR-15: the parse path and the bound are unchanged, and each file is still parsed then dropped. QE's gate ran the criterion 18 heavy child at 5636c17e: exit 0, maxRSS 1612 MiB (b586cc8a), within the band of my earlier bracket (be801775). NFR-10: fail-closed order and messages are byte-identical (QE, 23 cases). NFR-01: unchanged on Linux; macOS and Node 24.11 are UNKNOWN - verify until CI runs (merge-time check).

## 4. ASVS L1 delta (only what the fix touches)
- PASS: V5.2.1 and V5.2.2 (bound before decode, schema), V5.3.2 (path from the validated listing only), V1.2.5 (no spawn added), V2.3.1 (read order unchanged), V11.4.1 (selection id unchanged), V15.1.1 and V15.2.1 (no dependency change). Every other L1 item stands as in be801775. No L1 failure.
