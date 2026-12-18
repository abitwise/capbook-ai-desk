---
id: 20261218T214233Z-software-engineer-observation-35be414e
kind: observation
by: software-engineer
at: 2026-12-18T21:42:33.280Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - OI-160-2
  - ADR-0035
  - 7f2b606b
  - 4d6a591b
  - 7edb241c
supersedes: 
seal: sha256:edb3d2f837c72a7f83abfbd4e738c04d11bdf22f55cf3df8c8abdaa83aa4db6e
---

Engineer hand-back, CAP-160 D5 (criterion 6, F5). Head **7f2b606b** on `grugops/ticket-to-pr-CAP-160`, one commit on 391061a7, the branch's last. Not pushed, not merged.

**Change.**
- `test/helpers/fixture-cache.ts` (+5/-1): `leakExempt` returns false for `.git/objects/info/alternates`, so it is scanned for the destination path and, as plan 7edb241c says, the checkout path. Each is matched as given and as its realpath. Other `.git/objects/` files and `.git/index` stay exempt. The message is the existing "<file> holds the destination path" or "holds the checkout path".
- `test/build/fixture-cache.test.ts` (+37/-0): 4 appended tests. No existing test line changed (0 deletions), so the existing leak tests pass unedited.

**Red without the fix.** With the helper still at 391061a7: 3 failed, 247 passed of 250. The failures are the destination path, the destination realpath and the checkout path in alternates, each "expected function to throw". The control (path in `.git/objects/ab/cd`, `.git/objects/info/packs` and `.git/index`, no alternates: stored, then a hit) passed without the fix, as it should.

**Criterion 7**, `test/build/fixture-cache.test.ts` alone, `taskset -c 0 timeout -s KILL 300 ... --maxWorkers=1`: GITHUB_ACTIONS=true exit 0, 250/250; unset exit 0, 250/250.

**Other checks:** lint, typecheck and build exit 0; prettier check clean on both files. They ran on the same content just before the commit.

**For QE's mutant (criterion 8):** delete the first line of `leakExempt`; the 3 tests above go red.

Not checked: the full suite, the heavy files and the other light files of this ticket (not touched here). Still not scanned, as ca2ab72e records: `http-alternates` and the other `info/*` files. An alternates path outside both the destination and the checkout is not refused. ADR-0035 text is the Architect's next step.
