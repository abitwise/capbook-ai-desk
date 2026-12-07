---
id: 20261207T223549Z-architect-design-decision-2df1db42
kind: decision
by: architect-design
at: 2026-12-07T22:35:49.536Z
verified_by: 
confidence: high
refs:
  - memory-bank/50-decisions/ADR-0001-toolchain.md
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - memory-bank/50-decisions/ADR-0029-dependency-remediation-and-release-age.md
supersedes: 
seal: sha256:12bb620e3959447ba43baf042364accaf8a472aaf60f392bbcff3b3c21202bc4
---

# gf-arch90: ADR-0001, ADR-0007 and ADR-0029 follow the Node 26 floor (ADR-0016 gf-arch89)

Brief: gf-arch90 1eff4338. Ruling followed: gf-arch89 85607111, which set `engines` `>=26.13.0` and `@types/node` `^26`, with Node 26 LTS as the only line. Owner decision: 01d223cc, item 2. Each edit is marked "(gf-arch90)" and has a dated Status entry. Only the three ADRs changed: no code, no AGENTS.md, no tickets or NFR files, and no commit. No new decision is made here. These edits make the old text match the gf-arch89 ruling.

## ADR-0001 (toolchain)
- Status, the ADR-0016 paragraph (line 7): a note that its floor, types and matrix are superseded by gf-arch89.
- New dated Status entry: what changed, and that `package.json` on main still holds `>=24.11.0` and `@types/node ^24.19.4` until the gf-plan-node26 ticket merges.
- "Runtime floor" row: `>=24.11.0` is struck through and replaced with `>=26.13.0`.
- Consequences, contributor floor: now Node >= 26.13.0.
- gf-arch72 "Not measured" sub-bullet: the Node 24.11 leg part lapses. The macOS, runner-size and 20-minute parts are not re-checked here.
- The gf-arch78 measurement on 24.11.0 is history and is not edited.

## ADR-0007 (CLI contract)
- In the gf-arch3 Status line, "the CLI runs on Node >= 24.11.0" is struck through and replaced with ">= 26.13.0".
- New dated Status entry: no command, flag, output or exit code changes. The gf-arch18 and gf-arch20 measurements on v26.12.1 hold at the floor, because the v26.13.0 release notes record no change from v26.12.1 apart from LTS metadata.

## ADR-0029 (release age)
- New dated Status entry. Facts:
  - nodejs.org/dist/index.json, fetched 2026-12-07: 26.13.0 and 26.13.1 ship npm 11.20.0, and 26.14.0 ships npm 11.21.3.
  - CAP-121 measured that both of those npm versions apply `min-release-age`, and that npm 11.6.1 on Node 24.11.0 ignores the key with a warning.
  - CI run 47569299649 on main 43bc461 had `.npmrc` present, resolved Node 26.14.0, and was green on both 26.x legs.
  - So the O-121-1 gap (337166e3), a lockfile change on Node 24.11.0 to 24.14.0, is outside the supported range.
  - The rule "npm 11.11.0 or later, and record `npm -v`" stands, because a contributor can run an npm other than the bundled one.
  - Context's "5 gates legs" describes 2026-12-01. There are now 2 legs.
- Context: the UNKNOWN about npm on 24.11.0 (line 29) is answered by CAP-121 and is now moot.
- Consequences: the O2 ticket check (line 138) was done as CAP-121, and the leg no longer exists.
- No window, age, level or §1 to §5 rule changes.

## Open
- None blocks anything. The ADR text runs ahead of main until the gf-plan-node26 ticket (package.json engines and @types/node) merges.
- The "every release at or above the floor" claim covers only the 26.x releases published so far, 26.13.0 to 26.14.0. A later 26.x could bundle a different npm. That is UNKNOWN - verify, and the npm-version rule covers it.
