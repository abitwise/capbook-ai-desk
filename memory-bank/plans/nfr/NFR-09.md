# NFR-09 Simplicity
_Source: design §14 NFR-09. Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** maintainability
- **Target:** few runtime dependencies (M0: exactly `yaml` and `zod`; a third needs an ADR); roles and workflows are readable markdown; no service to run.
- **Applies to:** `package.json` `dependencies`; `kit/`; the CLI (no daemon, no server).
- **Verified by:** a CI check that `dependencies` matches the ADR-0001 list; review of kit files.
- **Owner:** tech-lead.
- **Milestone:** M0 onward.
- **Evidence:** none yet.
