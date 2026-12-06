---
id: 20261201T082157Z-security-nfr-decision-731261a1
kind: decision
by: security-nfr
at: 2026-12-01T08:21:57.184Z
verified_by: 
confidence: high
refs:
  - CAP-115
  - ADR-0004
  - NFR-14
supersedes: 
seal: sha256:20b7e92c8cdba6dc8baccfc9f7640feabbf6fd588e8c5d66349fe3317eb657f1
---

# cap-115-sec: CAP-115 Security/NFR review, verdict PASS_WITH_RISKS

Reviewed `grugops/ticket-to-pr-CAP-115` at head 96f1694 (src commit b921ef4, base b5d2064), read-only with `git show` and `git diff`. The src diff is `src/core/book/read.ts` only, +12 -2: one `if (errno === "UNKNOWN")` branch in the `openRegular` catch, with one `lstatSync(path)`, plus the corrected comment. Read: ticket CAP-115; gf-arch78 note 45b3360a; the "(gf-arch78)" lines and the gf-arch24 item 1 and 2 race model of ADR-0004 (the transient class, "Opening a file", the ancestor-swap residual); ADR-0002 gf-arch78; NFR-14; engineer note 08c038b7; QE note 3516d01b. Also read every caller of `readBookFile`, `readListedFile` and `hashBookFile` at 96f1694: config.ts, doctor.ts, scan.ts, versions.ts, adopt.ts and lock.ts. Config: ASVS L1, block_on high, compliance_regime empty. Linux, Node 26.12.1, non-root. Every command ran under `timeout 300`.

## Verdict: PASS_WITH_RISKS
No HIGH or CRITICAL finding, so nothing blocks the ticket. There is no required fix. One LOW (S2) and six INFO findings, plus four accepted risks with owners.

## Evidence I produced
- **Probe** (scratchpad `sec115/probe.mjs`). It bundles `read.ts` of b5d2064 and of 96f1694 with esbuild. It forges `openSync` on the watched path to swap the entry, then throws `code: "UNKNOWN", errno: -102` (patched through `syncBuiltinESMExports`). It counts the `lstat` calls after the open, every `readSync`, and the opens. Results at head; every case shows 0 reads, 1 open, and no path or SECRET marker in the result:
  - final component swapped to a self-loop symlink: `not-regular`, 1 lstat (base: unreadable UNKNOWN);
  - ancestor swapped to a symlink loop (a direct lstat throws ELOOP): `unreadable UNKNOWN`, 1 lstat;
  - ancestor swapped to a link that points outside the book at a regular file: `unreadable UNKNOWN`, 1 lstat;
  - a 300-byte name through `readListedFile` (lstat throws ENAMETOOLONG): `unreadable UNKNOWN`;
  - a path over PATH_MAX, about 3.6 KB of components (ENAMETOOLONG): `unreadable UNKNOWN`;
  - a regular SECRET file swapped in before the second lstat, through `hashBookFile`: `unreadable UNKNOWN`, 0 reads;
  - a real listening socket, nothing forged: the real open throws ENXIO, so the branch is not taken; the result is `not-regular` at both base and head.
- **Errno names on Linux** (`util.getSystemErrorName`, Node 26.12.1). Node cannot name these Linux errnos, which all become `UNKNOWN`: 116 ESTALE, 122 EDQUOT, 123 ENOMEDIUM, 124 EMEDIUMTYPE, 126 ENOKEY, 128 EKEYREVOKED, 129 EKEYREJECTED. 102 (ENETRESET) is also unnamed. Node does name 95 ENOTSUP, 6 ENXIO and 121 EREMOTEIO.
- **The two new test files**, run at a `git archive` export of 96f1694 in the scratchpad (no checkout): `read-open-unknown.test.ts` plus `cap115-qe.test.ts` give 88/88 passed. I did not re-run the full suite; QE's gate at b921ef4 is 7738/7738 with N = 0.

## Findings
- **S1 INFO: no new TOCTOU class, and no refusal becomes a read.** The second `lstat` runs only inside the open's catch, where no descriptor exists. Every path after it returns a Failure, so no open, fstat or read can be reached (the probe and QE's 13 swap-to-read cases agree). The lstat does not follow the last component and follows ancestors exactly as the open does. A swap between the failed open and the lstat only picks between two existing refusals. This is the ADR-0004 item 1 transient class, as gf-arch78 says. The order stays lstat, open, fstat. NFR-14 holds: 0 bytes read, 0 descriptors left open.
- **S2 LOW: "Linux names every open errno these readers meet" is overstated (ADR-0004 gf-arch78 Consequences; gf-arch78 Linux bullet).** On Linux the open can fail with ESTALE (NFS), ENOKEY or EKEY* (fscrypt without a key), EDQUOT or ENOMEDIUM, and Node names none of these, so the branch is reachable on Linux. Its result differs from the base only when the entry at the second lstat is not a regular file. The first lstat or the listing saw a regular file, so that needs a swap race, or a device node swapped in (which needs CAP_MKNOD). Then the message moves from "cannot be read (UNKNOWN)" to "is not a regular file". The code, the blocking flag and the refusal do not change. Outside a race no Linux result changes: a regular file gives lstat isFile, so the result stays unreadable UNKNOWN. This is the same kind of race-only Linux message change gf-arch78 cited against QE's wider form, but rarer and toward the more accurate text. Not blocking. Recommend that the Architect correct the wording in a later amendment. Owner: architect-design.
- **S3 INFO: no information leak.** The result is a fixed ASCII reason; the errno stays the constant "UNKNOWN". The lstat's error is swallowed, and no path or `err.message` reaches a result (probe check: false in every case). Through an ancestor swap, the second lstat can tell a regular from a non-regular entry outside the book. The open's own errno (ENOENT, ENXIO, ELOOP, EACCES) already discloses that bit, so this stays inside the accepted ancestor-swap residual.
- **S4 INFO: an attacker who controls the book folder cannot change doctor's code or hide tampering through this branch.** Every caller maps `not-regular` and `unreadable` to the same code with the same blocking:
  - scan.ts (ledgered file): `FILE_MODIFIED`, `blocking: true`, from `finding()`;
  - doctor.ts install check: `INSTALL_DRIFT`;
  - doctor.ts and scan.ts (the ledger itself): `CHAIN_BROKEN`;
  - config.ts: `CONFIG_INVALID`;
  - versions.ts (heads file and stored version): the same fail and FILE_MODIFIED;
  - adopt.ts: the same refused row (only the errno suffix differs);
  - lock.ts: both give `null`, meaning held and not broken.

  The two outcomes that could hide something are `ok` and `missing`: versions.ts skips a `missing` stored version, and lock.ts reads `missing` as "lock gone". The branch can produce neither. An ENOENT at the second lstat stays `unreadable` (criterion 3, pinned). So forcing not-regular instead of unreadable, or the reverse, on a ledgered file changes only the message text.
- **S5 INFO: a symlink loop and a long path are handled safely.** There is exactly one lstat, with no retry or recursion, so the cost is bounded. A loop at the last component gives not-regular, because lstat does not follow it. A loop in an ancestor gives ELOOP, which is caught and stays unreadable UNKNOWN. A name or path that is too long gives ENAMETOOLONG, caught the same way. The bare `catch {}` also covers a thrown non-Error value (QE case). ASVS V5.2.1 (DoS): no new read and no new allocation, just one syscall on a failure path only. V5.3.2 (paths): the lstat uses the same path the open used, built from the listing or `locate`; no new path is constructed.
- **S6 INFO: the `readFault` ENXIO/EOPNOTSUPP check in config.ts (lines 156 to 162) is not a risk.** It is nearly dead rather than strictly dead. It can still fire if `locate`'s readdir or lstat, the fstat, or a `readSync` throws ENXIO or EOPNOTSUPP. Then it relabels "cannot be read (ENXIO)" as "is not a regular file", which is still `CONFIG_INVALID` and still a refusal, never a read. It does not interact with the UNKNOWN branch, because "UNKNOWN" is neither code. Its comment ("EOPNOTSUPP (macOS)") is now known to be false and can mislead a maintainer. Keep it per rule 12 and R-115-3; remove it or fix the comment when the owner asks for that cleanup.
- **S7 INFO: the `hashBookFile` doc comment (read.ts, about line 285) does not mention the UNKNOWN branch** (QE G1). It is incomplete, not wrong. Docs only.
- **S8 INFO (observability):** when the second lstat fails, its errno is dropped and the result stays "UNKNOWN". The code comment marks this as a deliberate shortcut. The doctor finding (`FILE_MODIFIED` and the others) remains the record of the failure, so no failure mode loses its signal.

## Required fixes
None.

## Accepted risks (observations)
- **AR1:** the ADR-0004 ancestor-swap residual is unchanged. The second lstat follows ancestors as the open does. Owner: architect-design (already accepted there).
- **AR2:** S2, a race-only Linux message change for errnos Node cannot name. The code and blocking are unchanged. Owner: architect-design, wording fix only.
- **AR3:** the macOS runner's exact `err.code` and `errno` are `UNKNOWN - verify` (R-115-1, criterion 9, QE G3). This is not a security risk: if the errno differs, the socket stays refused and only the message stays wrong. Owner: BA/PM records criterion 9 on the first main run after merge.
- **AR4:** whether XNU checks permission or type first for a mode-000 socket is `UNKNOWN - verify` (gf-arch78). Either way the socket is refused. Owner: architect-design.

## NFRs reviewed
NFR-14: PASS. 0 bytes read, 0 descriptors open, no refusal turned into a read, no path outside the book read through the new branch.

## Not checked
macOS (CI legs only). The full suite was not re-run; I rely on QE's gate at b921ef4. Compliance hand-off: not needed. `compliance_regime` is empty, and the change handles no personal or financial data; it only picks between two refusal reasons. I made no board, ticket or ADR edit, and no board move (the Orchestrator owns those).
