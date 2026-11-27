# NFR-08 Privacy
_Source: design §14 NFR-08, §11 Privacy. Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** privacy
- **Target:** no telemetry; no network calls except the configured price provider and notifier; secrets only from the environment; the book lives in its own repository, never in this one; examples are synthetic.
- **Applies to:** the whole core and kit; the example book; docs (must state that book contents go to the user's model provider).
- **Verified by:** ADR-0002 lint bans network modules and `fetch` in `src/core` (provider exception in M2); a test that `capdesk` runs with networking unavailable; review that fixtures are synthetic; ADR-0005 refuses adapter output inside this repo.
- **Owner:** security-nfr.
- **Milestone:** M0 onward.
- **Evidence:** none yet.
