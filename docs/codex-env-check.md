# Codex environment check

- Date (UTC) — `2026-12-11`
- `node --version` — `v24.22.3`
- `git rev-parse HEAD` before the documentation commit — `a44a1005916fb7ebbf0dbe85984a1956f295bac8`
- `npm ci` feasibility — The public npm registry is reachable from Codex Cloud. The HTTPS probe to `registry.npmjs.org/-/ping` returned `200`, and `npm ping` returned `PONG`. The root lockfile uses `registry.npmjs.org` for its HTTPS dependency URLs. Verification covered registry access only.
