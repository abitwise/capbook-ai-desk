# ADR-0022: Record references in artifacts — what `verify` counts as a mention

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch4). Amends ADR-0003 (one more `verify` check, outside computed blocks; it sits beside the ADR-0010 artifact-level checks). Answers the FEAT-006 behaviour row "mentions a decision id that does not exist — detection rule for mentions: `UNKNOWN - verify` (Architect)" and the CAP-032 Architect gap (context `gf-tickets`, note 20261127T220455Z-ba-pm-observation-80ec42f7).

Pointer (Architect/Design, subtask gf-arch22, 2026-11-28). ADR-0026 (gf-arch22) reuses `REF_MALFORMED` and `REF_NOT_FOUND` for a version reference given in argv (`positions diff`, `render changes --since`). There they carry `field` and no `line`, and the argument goes in `data`, not in the message. It also adds `REF_AMBIGUOUS`. This ADR's token rules are unchanged.

Pointer (Architect/Design, subtask cap026-arch2, 2026-12-13). ADR-0032 decision 1 reuses `REF_MALFORMED`, `REF_KIND_UNKNOWN` and `REF_NOT_FOUND` for a `show` record given in argv, in the gf-arch22 shape (`field: record`, no `line`, the argument in `data`). A `show` record is not a token here, and its kinds are not in this ADR's registry.

## Context

Design 10.3: `verify` checks that "every signal, decision and dossier the artifact mentions exists". An artifact that cites a record that does not exist misleads the owner. The records arrive later: the decision journal in M1, dossiers with EPIC-002, signals in M2. No id format exists for any of them yet. M0 has none of these records, so in M0 any reference must fail.

ADR-0003 keeps `verify` from parsing prose for numbers in M0, because a heuristic would refuse correct artifacts. A heuristic for record ids has the same problem and a worse one. With no id format to match, any pattern would also catch tickers, ISINs, dates and ticket-like strings.

## Decision

**1. A record reference is a token.**

```
capdesk:<kind>/<id>
```

- `<kind>` is lowercase, `[a-z][a-z0-9-]*`. M0 knows `signal`, `decision` and `dossier`.
- `<id>` is the longest run of `[A-Za-z0-9._-]` after the `/`, with any trailing `.`, `_` and `-` removed. So `see capdesk:decision/D-0007.` cites `D-0007`.
- A token starts only where the character before `capdesk:` is not one of `[A-Za-z0-9_./:-]`, or at the start of a line. A URL that merely contains the text does not count.
- It may be written bare, or as a markdown link target such as `[the March trim](capdesk:decision/D-0007)`. It is the same token either way.
- Block markers (`<!-- capdesk:begin …`) and pack section markers (`capdesk:section`) have no `/` after the word, so they are not tokens.

**2. What counts as a mention.** A mention is any token in the artifact's text: the front matter and the body, code spans included. Two places are excluded:
- the body of a computed block, which `verify` already recomputes (ADR-0003);
- a block's begin and end lines.

`verify` does no markdown parsing for this check.

**3. The check.** `verify` reports every failing mention, in file order, never only the first:
- `REF_KIND_UNKNOWN`, when the kind is not in the registry. Example: `capdesk:decison/x`.
- `REF_MALFORMED`, when the id is empty after trimming.
- `REF_NOT_FOUND`, when the resolver for the kind finds no such record.

Each failure exits 2, gives `line`, and names the kind and the id in the message. It fails `artifact submit` (book unchanged, NFR-10), and it fails a later `verify` of a stored artifact too. Records are never deleted (design 9.3, 9.4), so a reference that resolved once only stops resolving after an out-of-band change, which `doctor` also reports.

**4. The registry is the seam.** `src/core/artifacts/refs.ts` maps each kind to a resolver.
- In M0 the three resolvers find nothing, because no store exists. So every M0 mention fails with `REF_NOT_FOUND`.
- The ADR that creates each store (journal, dossiers, signals) sets that kind's id format inside the token's id character set, and plugs in its resolver.
- A new kind is added to the registry by its own milestone.

**5. Kit rule.** Agents cite a record only with the token. From M1, packs print record ids in token form, so agents copy them rather than retype them. The Compliance evidence checklist includes "every cited record uses the token".

**Limit.** Prose that names a record without the token is not detected, for example "the decision we made in March". This is the same limit as for prose numbers (ADR-0003). Compliance carries it, and from M1 the agent evaluations (ADR-0019) can add a check kind for it.

## Alternatives

- **Match id-shaped strings** (for example `DEC-\d+`). Rejected: the formats do not exist yet, and any guess also matches tickers, ISINs and ticket ids. False positives would refuse correct artifacts.
- **A front-matter `refs:` list only.** Rejected: an agent can cite a record in prose without listing it, and the list and the text can drift apart. A token in the text is checked where the claim is made.
- **Markdown links to record files** (`../journal/<file>.md`). Rejected: citations would depend on the file layout and on the artifact's own location, and they look like ordinary links that no one checks.
- **Wiki-style `[[decision:x]]`.** Rejected: standard markdown shows the brackets literally, and harness renderers handle the form inconsistently. The URI form renders as a link with readable text.

## Consequences

- CAP-032 can take these criteria:
  - an artifact containing `capdesk:decision/D-0001` outside any block makes `verify` exit 2 with `REF_NOT_FOUND`, naming `decision`, `D-0001` and the line;
  - `capdesk:decison/x` gives `REF_KIND_UNKNOWN`;
  - the plain words "decision DEC-1" with no token are not a mention, and `verify` exits 0;
  - a token inside a computed block body is ignored.
- The FEAT-006 acceptance bullet "mentions a decision id that does not exist" means a token, which BA/PM and the System Analyst should state in the feature.
- The check is linear in the artifact size. It reads no book state in M0.
- New codes, all exit 2 (NFR-10): `REF_NOT_FOUND`, `REF_KIND_UNKNOWN`, `REF_MALFORMED`.
- Tests needed:
  - a bare token and a link target;
  - a trailing full stop or comma;
  - a token in front matter and inside a code span;
  - a token inside a block body and on a marker line (both ignored);
  - a URL that contains the text (ignored);
  - two failing tokens both reported;
  - submit refused with the book unchanged.

## Rollback

Before M7: change the token or the scan scope, update the kit and golden files, and supersede this ADR. Stored artifacts hold only text, so a later grammar can accept both forms.
