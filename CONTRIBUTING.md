# Contributing

Recommended repository settings (ask your admin to enable):

- Enable branch protection for `main`/`master`:
  - Require pull request reviews before merging (1 or 2 reviewers)
  - Require status checks to pass (CI)
  - Dismiss stale pull request approvals when new commits are pushed
- Add the following required status checks: `build-and-test` (this repo's CI job)

CI configuration in this repo:
- `.github/workflows/ci.yml` runs unit, example and integration/e2e tests on PRs.

How to add branch protection (web UI):
1. Settings → Branches → Add rule → Branch name pattern: `main`
2. Check: "Require pull request reviews before merging"
3. Under "Require status checks to pass before merging" add: `build-and-test`

If you want me to generate a PR with suggested branch-protection settings (as checklist), tell me the org/repo and I can open a draft PR.