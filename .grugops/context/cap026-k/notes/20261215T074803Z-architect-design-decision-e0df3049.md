---
id: 20261215T074803Z-architect-design-decision-e0df3049
kind: decision
by: architect-design
at: 2026-12-15T07:48:03.654Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - ADR-0032
  - ADR-0006
  - ADR-0007
  - ADR-0008
  - ADR-0024
  - ADR-0030
  - ADR-0004
  - ADR-0021
  - FEAT-005
  - CAP-136
  - CAP-145
  - FR-05
  - NFR-01
  - NFR-03
  - NFR-10
  - cap026-k
  - 3d59074b
  - 2165c257
supersedes: 
seal: sha256:784c3484ea9f00036ecb3dc90781a21bd09242a4a3b82db5728579189447fc40
---

# Architect/Design: D-26-4b applied as option K (task cap026-k)

Owner ruling, verbatim: "CAP-026 - option K for D-26-4b - Olger" (2026-12-15, Orchestrator note 20261215T075200Z-orchestrator-decision-3d59074b). Drafted as cap026-arch2 (note 2165c257). This note builds on 2165c257 and does not restate it. Nothing was run. Code was read at grugops/planning, whose src/, test/ and docs/ are identical to main 0206dfcb.

## Applied (owner-signed amendments, each line marked "(cap026-k, owner-signed 2026-12-15)")
- ADR-0032: Status paragraph, question map, decision 4b rewritten as accepted, option O moved to Alternatives with two new rejected alternatives, Consequences (CAP-026, CAP-136), Rollback, Context line annotated.
- ADR-0006: layout line `packs/<role>-<id16>.md`, plus a Status amendment that supersedes the cap026-arch2 pointer.
- ADR-0007: the `context` line under "Output" (path, text-mode path, `data.path`), plus a Status amendment.
- ADR-0008: "Storage", plus a Status amendment.
- Also brought in line: ADR-0024 Context line and FEAT-005 line 49. CAP-037 names only the directory `runs/<id>/packs/`, which still holds.
- Not edited, because they belong to BA/PM: CAP-026 scope lines 23 and 42 and criterion 4 still say `packs/<role>.md`.

## Facts BA/PM needs to cut criterion 4 (all fixed in ADR-0032 decision 4b)
1. **Path.** `runs/<id>/packs/<role>-<id16>.md`.
   - `<id>` is the run id, after `RUN_ID` and the open-run check.
   - `<role>` is the positional role name of a registered builder, after `PACK_UNDEFINED` passes.
   - The name is parsed from the right: `-` plus 16 hex digits, then `.md`.
2. **id16.** The first 16 lower-case hex digits of the pack id, i.e. `id.slice(7, 23)` of `sha256:<64 hex>` (ADR-0006 "Identity").
   - The pack id is SHA-256 over the whole pack: front matter through the `## Omitted` list.
   - The pack is UTF-8 with LF line ends, one trailing LF and no BOM (ADR-0002 rule 4).
   - Those are exactly the bytes in the file, and the UTF-8 encoding of `data.pack`.
   - No new encoding rule was needed.
3. **`data.path`.**
   - With `--json --run`, `data` is `{pack, id, bytes, omitted, path}`. `path` is the book-relative POSIX string above, both on a store and on the 4a no-op, where it names the file already stored.
   - Without `--run`, `data.path` is `null`, following the ADR-0021 `data.proposal: null` precedent.
   - In text mode with `--run`, stdout is exactly the path plus one LF. Without `--run`, stdout is the pack, as before.
4. **`roles[]` entry.** The schema on main is unchanged (`src/core/run/manifest.ts:37-42`, strict).
   - The entry is `{role, pack, pack_bytes, omitted}`: `pack` is the full `sha256:` id, `pack_bytes` the byte length, `omitted` the skipped section ids in fill order.
   - There is no path key. The path is derived as `runs/<id>/packs/<role>-<pack.slice(7,23)>.md`.
5. **Ordering.**
   - `roles[]` is in write order: appended at the end (`addToRun`, `src/core/run/commands.ts:303`), oldest first, with roles mixed, never sorted.
   - A role's "latest entry" (4a) is the last entry with that `role`.
   - The ledger entry's `files` are sorted with `byCodeUnit` by the writer (`src/core/book/writer.ts:232`). So on a first store they are `runs/<id>/manifest.yaml`, then `runs/<id>/packs/<role>-<id16>.md`.
6. **Cases for the criterion.**
   - (a) First store: 1 ledger entry, `run: <id>`, files = manifest + pack file (criterion 4 as it stands, new path).
   - (b) Pack B after pack A for one role: a second file and a second `roles[]` entry. The first file is byte-identical and its entry stays first.
   - (c) A, B, A: a third entry (pack A) is appended. The A file is already stored with those bytes, so it is not in the change set. The ledger entry's files are `runs/<id>/manifest.yaml` only, and the A file is byte-identical.
   - (d) The same pack as the role's latest entry: the 4a no-op (criterion 21), now also with the same `data.path`.
   - (e) A file with other bytes already at the pack's path: the pack file joins the change set, and the writer refuses with `FILE_IMMUTABLE` (exit 2, `file` the pack path, existing code). Nothing is written. That case needs (7) below.
7. **Immutability.** Packs join the writer's content-addressed set, beside proposals. No new code. CAP-026 does this; see the finding below.

## Findings for the merged code (no code changed here)
- **No merged code, test or doc depends on `packs/<role>.md`.** I ran a grep over src/, test/, docs/ and kit/ on main. `packs` appears only in `test/build/package-files.test.ts` (npm pack, unrelated) and `docs/privacy.md:7` (prose). CAP-145 (merged 3edf5351) names no pack path. So no follow-up ticket is needed for the old path.
- **K needs one change that CAP-026 owns, not a follow-up:**
  - `src/core/book/writer.ts:107-112`, the `IMMUTABLE` list, has `runs/[^/]+/proposals/` but no packs pattern. Under the old design packs were overwritable, so this matches the old rule.
  - CAP-026 must add `/^runs\/[^/]+\/packs\/[^/]+$/`.
  - `test/docs/privacy.test.ts` C3 checks only the top directory `runs/`, which `docs/privacy.md:20` already names, so the test passes unedited.
  - `docs/privacy.md` "Book history is permanent" should still gain a `runs/<run>/packs/` line, for honesty, not for the test.
  - BA/PM: put both in CAP-026 scope or criterion 4. Tech Lead: count them in F1.
- Kit: `kit/roles/*.md` name no pack path ("Build your pack ... --run '<id>', and read it"), so nothing changes. Not caused by K: the kit asks for `context_pack: "<the pack id you read>"` but does not say where the agent gets the full id. It is `data.id` with `--json`, or `roles[].pack`. That is for the kit ticket (CAP-027/CAP-034), and the same was true under the old path.

## NFR impact
No new NFR, and the owners are unchanged. NFR-03 (tech-lead): every pack an agent read stays in the tree. NFR-10: the refusal in (e) writes nothing. NFR-01: the path is a function of the bytes.

## Status
CAP-026 is ready for BA/PM to cut criterion 4 (and scope lines 23 and 42). Then the Tech Lead re-scores (F2 to 1). It stays In Design until then; board.md is not edited here.
