---
id: 20261213T104329Z-architect-design-observation-21a19afe
kind: observation
by: architect-design
at: 2026-12-13T10:43:29.880Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0030
  - ADR-0004
  - ADR-0005
  - ADR-0006
  - CAP-041
supersedes: 
seal: sha256:b29097813a35f3d9e27e72f451fc1ce83119499898ecbb6f8b4fa19021303abb
---

# Architect/Design: facts behind ADR-0030 decisions 8 and 9 (read at local main 4137c8a1, 2026-12-13, nothing run)

- `src/cli/commands.ts` `readVersion()` reads `package.json` `version`, currently `0.0.0`. Nothing in `src/` names `core_version` or `kit_version` yet.
- `package.json` `files` holds `dist/` and `kit/`. The kit has no version of its own.
- ADR-0005 rule 5 records the kit version, the core version, the harness and the files in `.capdesk/install.json`. gf-arch26 leaves the key names to CAP-041 (Backlog, EPIC-001).
- ADR-0005 rule 3: role-load mode reads `.capdesk/kit/`, the kit copy.
- Design §12.4 (line 759): "install the kit into the book at project level and record its version in every manifest, so a book is pinned to the kit version it last ran with". Design §9.5 (line 621): the manifest records "kit version" and "harness and model where known".
- `src/core/book/writer.ts:55` types `WriteContext.run` as `null`. `src/core/book/ledger.ts:38` already types the entry's `run` as `string | null`. Callers that pass `run: null`: `src/core/book/init.ts:184` and five sites in `src/cli/commands.ts`.
- ADR-0004 gives an example entry: `"command":"positions import"` with `"run":"0003-update"`. ADR-0024 decision 4 makes adopt `run: null` during a run. ADR-0012 says an approval's `run` is the entry's `run` field.
- `memory-bank/50-decisions/ADR-0011` was being edited by another task (cap-086-arch) and was not touched here.
