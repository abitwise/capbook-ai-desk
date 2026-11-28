---
id: 20261128T085126Z-architect-design-decision-2f242ac5
kind: decision
by: architect-design
at: 2026-11-28T08:51:26.918Z
verified_by: 
confidence: high
refs:
  - ADR-0026
  - ADR-0007
  - ADR-0018
  - ADR-0002
  - ADR-0014
  - CAP-017
  - CAP-016
  - CAP-010
  - CAP-011
  - CAP-012
  - CAP-020
  - CAP-033
  - NFR-14
  - NFR-10
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
supersedes: 
seal: sha256:042c5afbbde750ab83023b5ed2f06c85ad0ee93af6cc147d1631de10db810b0a
---

Architect/Design, gf-arch15, ruling 3 of 6: Security/NFR L1, the input file size cap and the refusal of non-regular files (context cap-016, notes 20261128T083802Z-security-nfr-decision-f8b15e75 and 20261128T083758Z-security-nfr-observation-5d9ff3fd). ADR-0026 gains the section "Reading an input file" (gf-arch15). Its row-check paragraph, Alternatives, Consequences and Rollback are edited too.

Ruling:
- Three new codes. Each exits 2, carries file (the argument as given) and no line or field, leaves the book unchanged, and is the only error of its check:
  - INPUT_FILE_UNREADABLE: ENOENT, ENOTDIR, EACCES, ELOOP or a read error. The message names the system error code.
  - INPUT_FILE_NOT_REGULAR: a folder, FIFO, socket or device, judged after following symlinks.
  - INPUT_FILE_TOO_LARGE: more than 1048576 bytes. The hint names the limit.
- Cap: 1 MiB (1048576 bytes), one constant, no flag. It must be 2 MiB at most while errors[] has no count cap (Security measured that 3 MiB overflows V8's string limit). Whether any M0 broker export exceeds 1 MiB is UNKNOWN - verify (BA/PM).
- One reader in src/core/book, for every file the caller names as input:
  - the <file> positionals of positions import, positions add, policy validate, policy set, instruments set and artifact submit;
  - --instruments and --approval-file.

  It does not cover book files the core has already ledgered.
- How it reads:
  1. stat, following symlinks.
  2. Open with O_RDONLY|O_NONBLOCK and fstat the descriptor. A swapped-in FIFO never blocks the open.
  3. Read at most cap+1 bytes. The stat size never decides acceptance on its own (/dev/zero reports size 0).
  4. Close the descriptor whatever happens.
  5. The bytes of that one read are the only ones parsed, hashed and stored.
- src/cli makes a relative path absolute. A symlink to a regular file is accepted.
- Placement: first in the check that first needs the file. For the import that is before the CSV stage. For positions add it is before the ADR-0018 YAML_MALFORMED stage. For --approval-file it is at the head of group 4.
- Exit 2, not 1: the caller named the file. Exit 1 stays for book, git and internal faults.
- This also settles the open item in the gf-arch14 note (20261128T002146Z-architect-design-decision-0db00fef) about a <file> that does not exist or cannot be read.

Landing:
- CAP-017, REQUIRED (Security gate condition, ASVS V5.2.1 L1, default severity high). It creates the reader, registers the three codes and places the check. ADR-0026 Consequences hold the G/W/T: cap+1 refused with no CSV_* error and the reader not called; a FIFO and /dev/zero refused fast with RSS under 200 MB; a folder; a missing path; exactly cap accepted; a symlink accepted; and the 1 MiB worst-case files exiting 2 with the specific codes in --json and text mode.
- CAP-010, CAP-011, CAP-012, CAP-020 and CAP-033 reuse the reader, and BA/PM adds one criterion each at their next refinement. Whichever lands first creates the reader.
- CAP-016 is unchanged.

Rejected:
- a stat-only check;
- one code for everything;
- a code per errno;
- exit 1;
- a flag or config cap;
- a cap per format;
- reading the file in src/cli (it breaks library parity).

No owner approval needed.
