---
id: 20261127T222214Z-architect-design-decision-143efbb4
kind: decision
by: architect-design
at: 2026-11-27T22:22:14.637Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0001
  - ADR-0016
  - NFR-01
  - NFR-12
  - memory-bank/50-decisions/ADR-0001-toolchain.md
  - memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md
  - memory-bank/plans/nfr/NFR-01.md
  - memory-bank/plans/nfr/NFR-12.md
supersedes: 
seal: sha256:d45842de5b186905d2bfeecef0cdde25408f98d84803de17a892f55dda63da24
---

Architect decision (gf-arch5) on the CAP-001 licence blocker: route A is ratified. Add `vite` `^7.3.8` as a direct devDependency. The CAP-001 engineer's plan stands as written, with no re-plan.

Context: vitest 5.1.2 needs peer `vite ^6.4.0 || ^7.0.0 || ^8.0.0`, and vite is not optional. Left alone, npm picks vite 8.4.0. vite 8 (8.0.0 and 8.4.0 alike) lists `lightningcss` under hard `dependencies`. lightningcss is MPL-2.0, which is outside the ADR-0001 allowlist and the NFR-12 target, so CAP-001 criterion 3 would fail on the real lockfile.

Chosen: pin vite to 7.3.x in devDependencies. vite 7.3.8 lists lightningcss only as an optional peer, so npm does not install it. vite 7.3 is vite's "previous major", which still gets important fixes and security patches (vite.dev/releases, read 2026-11-27). Its engines `^20.19.0 || >=22.12.0` cover the Node >=24.11.0 floor. This adds no runtime dependency, no licence exception and no NFR change. One line undoes it.

Rejected:
- B, allow MPL-2.0 for dev-only packages. It changes NFR-12, whose target covers runtime and dev packages, and that target belongs to the owner. It is only the fallback, if no allowlisted vite fits vitest's peer range.
- npm `overrides` to stub out lightningcss. It puts a fake package in the lockfile to get past the gate, and nothing tests the broken CSS path it leaves.
- A vite ^6.4 pin. That line gets security patches only.
- D, replace vitest with node:test. ADR-0001 already rejected it, and one transitive package is not a reason to reopen that.

Revisit triggers, now recorded in ADR-0001 Consequences:
1. vitest drops vite 7 from its peer range.
2. vite 9 ships, which leaves vite 7.3 on security patches only.
3. vite 8+ stops hard-depending on lightningcss, or lightningcss changes licence.
For 1 and 2, with lightningcss still a hard dependency, the question goes to the owner as an NFR-12 decision. The licence gate itself catches any drift that brings lightningcss back.

The decision is two-way and cheap to undo, so it is not BLOCKED and needs no human.

Edited (no commit):
- memory-bank/50-decisions/ADR-0001-toolchain.md: Status amendment line, a new "Test runner's vite" row, 4 alternatives, a revisit-trigger consequence, a rollback sentence.
- memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md: the vite table row and the stale "transitive tree unchecked" consequence.
- memory-bank/plans/nfr/NFR-01.md: "Verified by" now names the ADR-0016 matrix (24.11.0 on Linux; 24.x and 26.x on Linux and macOS) in place of Node 22/24/26.
- memory-bank/plans/nfr/NFR-12.md: the evidence line records the lightningcss fact and the pinned-tree result. The target is unchanged.

The nfr-catalog lines are unchanged, because no target changed. No new ADR, so memory-bank/30-architecture.md is untouched.

Test-strategy impact: none beyond CAP-001's existing gate. The real-lockfile run of scripts/check-licences.mjs at CAP-001 is the binding evidence.
