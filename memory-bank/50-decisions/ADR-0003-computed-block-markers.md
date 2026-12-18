# ADR-0003: Computed-block marker format (O-13, part 1)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). The assumption that agents on both M0 harnesses copy the markers unchanged is `UNKNOWN - verify` until the computed-block round-trip slice (greenfield plan §7 slice 2) proves it.

Amended by ADR-0010 (stored vs derived input refs, `instruments=` ref, block kinds `changes`, `stale`, `inbox`, required blocks per artifact kind, one as-of per artifact).

Amended 2026-11-27 (subtask gf-arch4) by ADR-0022. `verify` gains a record-reference check outside computed blocks: a mention is a `capdesk:<kind>/<id>` token, and an unknown kind, an empty id or a missing record fails with exit 2. Block bodies and marker lines are not scanned, so the block grammar is unchanged.

Pointer (Architect/Design, subtask arch-030-031, 2026-12-14). ADR-0033 decisions 3, 5 and 6 say how `verify` applies this ADR. A stored artifact, which gets the later-verify rule, is one whose bytes have the `hash` of an `artifacts[]` entry in the manifest of the run its front matter names. Every other file is checked as at submit. The core version of step 4 is the manifest's `core_version`, given in `data.core_version`. Each block reports its first failing step only, and the book reads run once per as-of and set of stored refs. Owner item D-31-1 (ADR-0033 decision 4, proposed) would name the later warning `BLOCK_OUTDATED` in place of "`BLOCK_STALE` as a warning" in step 4's last sentence. Until the owner answers, that sentence stands. The text below is not edited.

Amended 2026-12-18, owner-approved (Architect/Design, task arch-batch54; owner item D-31-1, option A; note 20261218T202603Z-orchestrator-decision-d264533f, context `owner-decisions`, item 2). In step 4's last sentence, the warning on a later `verify` of a stored artifact is now `BLOCK_OUTDATED` (ADR-0033 decision 4). `BLOCK_STALE` stays the error at submit. This ends the "until the owner answers" of the pointer above.

## Context

§10.3: `render` produces computed sections as markdown blocks, each wrapped in markers carrying a hash of its inputs. Agents place the blocks unchanged and write around them. `artifact submit` runs `verify`, which checks that every block is intact and matches its inputs. Anti-goal 1: an agent states a number it did not get from the core. The format must (a) be invisible in rendered markdown, (b) survive an agent copying it, (c) let `verify` tell "altered" apart from "inputs have moved on", and (d) let `verify` recompute the block from immutable inputs.

## Decision

A block is a begin line, a body, and an end line. Markers are HTML comments on lines of their own:

```
<!-- capdesk:begin v=1 block=weights as-of=2026-11-27 policy=sha256:<64hex> positions=sha256:<64hex> prices=sha256:<64hex> body=sha256:<64hex> -->
| Sleeve | Target | Actual | Drift |
| ... |
<!-- capdesk:end block=weights -->
```

Grammar:
- Attributes are `key=value`, separated by one space, in this fixed order: `v`, `block`, `as-of`, then the input refs the block kind needs, in alphabetical order, then `body`. Values match `[A-Za-z0-9:._-]+`. No quoting.
- `v` is the marker format version (`1`). `block` is the block kind id (`weights`, `drift`, `cash-buckets`, `caps`, `concentration`, `coverage`, `unknowns` in M0).
- Input refs are content hashes (`sha256:<64 lowercase hex>`) of the immutable inputs the block was computed from: `policy` (policy version), `positions` (position version), `prices` (the canonical price-and-FX selection for the as-of, ADR-0006). A block kind that does not use an input omits its ref. Later kinds may add refs (for example `subject=` for a dossier block).
- `body` is the SHA-256 of the exact body bytes: everything after the begin line's LF up to and including the LF before the end line.
- Blocks do not nest. The end line repeats `block=` so a truncated copy is detectable. Files must use LF; `verify` refuses CRLF in an artifact.

`verify` per block, in order:
1. Markers well-formed and paired → else `BLOCK_MALFORMED`.
2. SHA-256 of the body equals `body` → else `BLOCK_ALTERED` (an agent edited the numbers).
3. Every input ref resolves to a stored input whose content hash matches → else `BLOCK_INPUT_MISSING`.
4. Re-render the kind from those inputs and the as-of; bytes equal the body → else `BLOCK_STALE` with the core version that rendered the artifact (from the run manifest), meaning the body is intact but no longer reproduces (core upgrade or a backfilled price).

Steps 1–3 failing refuse `artifact submit` (exit 2). Step 4 also refuses at submit time, because submit happens in the same run as render; a later `verify` of a stored artifact reports `BLOCK_OUTDATED`, a warning, not a failure (D-31-1, owner-approved 2026-12-18).

Numbers outside blocks: `verify` does not parse prose for numbers in M0. The Compliance Checker and the agent evaluations (§15) cover prose; a prose-number heuristic is a later decision.

## Alternatives

- Fenced code blocks (```` ```capdesk ````): visible in rendered output and tempt agents to "format" the content. Rejected.
- Only an input hash (one opaque hash of all inputs): satisfies the wording of §10.3 but `verify` could not recompute the block without a side record. Rejected; the refs are themselves the input hashes.
- Signing blocks with a key: a key in the book is readable by the agent, so it adds nothing over recomputation. Rejected.
- A side record per render in `runs/`: makes `render` a write, which `readonly` forbids. Rejected.

## Consequences

- `render` stays a pure read; it needs no run.
- An agent that changes a number and recomputes the body hash still fails step 4.
- Begin lines are long (up to ~350 bytes). The round-trip slice must show that agents on Claude Code and Antigravity CLI copy them verbatim; if not, the fallback is shorter refs (first 16 hex) with full hashes resolved through the book.
- The block kinds, their refs and their markdown are part of the golden-file suite.

## Rollback

Bump `v`. `verify` accepts every marker version it knows, so stored artifacts with `v=1` stay verifiable after a format change. Supersede this ADR.
