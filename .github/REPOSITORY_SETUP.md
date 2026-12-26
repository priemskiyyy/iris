# Repository setup

What the files in this repository cannot switch on. Somebody with the rights has to do it once.

## Before the first release

- [ ] **The repository is public.** The packages link to it, GitHub Pages needs it, and so does provenance on npm.
- [ ] **Pages:** choose GitHub Actions as the source. The `docs` workflow then deploys `main`.
- [ ] **The environment `npm`**, with you as the reviewer. `publish.yml` waits there.
- [ ] **Private vulnerability reporting**, in the security settings. [SECURITY.md](../SECURITY.md) sends people there.

## Later

- [ ] A rule for `main` that wants `check (node 22.18.0)`, `check (node 24)`, `orders`, `tear`, `mutants`, `chromium`, `firefox` and `webkit`. GitHub offers them once they have run.
- [ ] Topics: `permissions`, `react-native`, `expo`, `react`, `typescript`, `camera`, `geolocation`.
