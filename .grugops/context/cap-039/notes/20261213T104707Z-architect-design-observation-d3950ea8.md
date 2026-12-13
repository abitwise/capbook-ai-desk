---
id: 20261213T104707Z-architect-design-observation-d3950ea8
kind: observation
by: architect-design
at: 2026-12-13T10:47:07.541Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - ADR-0002
  - ADR-0005
  - ADR-0001
  - ADR-0007
  - test/build/src-layout.test.ts
  - eslint.config.js
supersedes: 
seal: sha256:59b630edca867fa6d07b3841f27139107865b47322faa9c803ec3b9ccd83e4fc
---

# Architect: facts behind the D-039-1 ruling (cap-039-arch2), read 2026-12-13 on grugops/planning

- `src/core` today holds the folders book, compute, instruments, model, policy, positions and prices, plus codes.ts and result.ts (`git ls-files src`). compute, instruments, policy, positions and prices were added as tier (a) domain folders with no ADR-0002 amendment: gf-arch15 asks for one only for a new top-level folder under `src/`.
- eslint.config.js: tier (a) blocks match `src/core/**/*.{ts,mts,cts}` (the import/syntax tier, the host-global allow-list with `no-undef`, `noInlineConfig` on `src/core/**`). Tier (b) is `src/core/{context,artifacts}/**` plus codes.ts and result.ts; tier (c) is `src/core/model/**`. A new `src/core/adapters/` file gets tier (a) with no config edit.
- test/build/src-layout.test.ts: `dataOnlyTier = /^src\/core\/(?:model|context|artifacts)\//`; `checkSrc` accepts any lower-case path under `src/core/`. A tier (a) file may import `src/core/model` (the gf-arch40 reach rule restricts only data-only files). So `src/core/adapters/*.ts` passes the merged checker unedited, and `src/core/book` may import it.
- Precedent for pure code in tier (a): the RFC 4180 CSV reader (ADR-0001) and the positions diff "pure function in `src/core/positions`" (ADR-0007).
- No eslint rule restricts which `src/core` file imports `yaml`; today only src/core/model/yaml.ts does.
- `src/adapters` was named in ADR-0005 rule 1, memory-bank/30-architecture.md, the greenfield plan section 4 tree and the CAP-039 ticket (scope line 20). The first three are corrected in this task; the ticket is left to the Tech Lead's re-plan.
