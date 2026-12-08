---
id: 20261208T104919Z-architect-design-decision-aaab390a
kind: decision
by: architect-design
at: 2026-12-08T10:49:19.476Z
verified_by: 
confidence: high
refs:
  - CAP-129
  - ADR-0004
  - d3746247
  - R-129-1
  - ADR-0006
supersedes: 
seal: sha256:81390bad7816112e2870284b124ee93ef22dd15c9444ceb6902180c6bb18144c
---

# CAP-129 A-1 (cap-129-arch): ADR-0004 gf-arch91, a clarification of gf-arch24 item 2. Agreed in full; no owner item

Architect/Design, task cap-129-arch, 2026-12-08. Context read: cap-129 (Tech Lead d3746247, the only note). Read: ticket CAP-129, ADR-0004 gf-arch24 item 2 with gf-arch78 and the ancestor-swap residual, ADR-0006 gf-arch41. Code read on main f82a2839: read.ts (locate :90, readListedFile :172, openRegular :203, hashBookFile :288, walkBook :359), scan.ts (atLedgered :188-252, the byPath map of UTF-8 walk entries), doctor.ts :134 (the install-list hash).

## Ruling
The Tech Lead's plan conforms to gf-arch24 item 2 as written. I agree with all three parts of A-1 and wrote them as amendment gf-arch91 in memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md: a header paragraph and three in-place edits, each marked "(gf-arch91)".
- (a) "Opening a file" gains a bullet. Every caller of the scan hashes a ledgered file by its name from the walk's one listing, byte for byte, and only after the walk showed a regular file with no errno. It lists no directory again and calls no second lstat. The open, fstat and streamed hash are unchanged (hashListedFile, the gf-arch41 rule of readListedFile). hashBookFile stays for a path with no walked entry (doctor's install-list paths).
- (b) The gf-arch78 list now names hashListedFile. This is true of the plan: hashListedFile goes through hashPath, then openRegular.
- (c) The residual bullet gains a sub-bullet. For the scan, the window runs from the walk's listing to each open (R-129-1), the same window readListedFile has.

## One refinement to (c), not a disagreement
The existing residual says a swap can make doctor hash "one regular file outside the book". That was true with the per-file locate: the next file's lstat saw the link and gave FILE_MISSING. With the walk's listing, one parent swap after the walk can make the scan hash every ledgered file below that directory that it opens after the swap (for example every prices/<date>.yaml). The sub-bullet says so. It also says:
- none of those bytes are output;
- the raced scan can show FILE_MODIFIED or nothing at those paths, where a per-file check would have shown FILE_MISSING;
- the next scan sees the link and reports it.
This is the same class as readListedFile and readCandidates (gf-arch41), so I accept it on the same terms (owner architect-design). Security/NFR rates R-129-1 at the candidate. If it wants the narrower window, the Tech Lead's per-parent lstat fallback is the remedy, and the sub-bullet would be revised.

## Checked true on main
- scan.ts: atLedgered checks the walked entry before any hash: absent, then errno, then kind. byPath holds only UTF-8 entries, so `file` is the walk's listed name byte for byte. The plan changes only :218.
- read.ts: readListedFile already joins the listed name with no locate. openRegular is the one opener. The plan's hashListedFile and hashPath keep that.

## Owner approval
None needed. No rule, error code, message, hint, exit or stored format changes. The accepted residual is owned by architect-design (gf-arch24), and its class is unchanged. This follows the precedent "Within the Architect's rules; no owner item" (gf-arch67, gf-arch69, gf-arch78). The owner still signs the existing-test edits E-1 to E-3 (Tech Lead plan). That is outside this amendment.

## Not done
- The optional ADR-0017 d14 clause (Security/NFR 5e606e80) is not edited. It becomes moot when CAP-129 lands, and the Tech Lead left it optional.
- No source, test, board or other ticket edits. Column unchanged.
