# Dot optimization log

## 2026-12-24 — verified isolated improvements

- Baseline: `c5955bcf985a8635ed58782cbcb466a48e747458` (main; isolated optimization branch).
- Changes: Fix SARIF report file links for ordinary repo paths containing spaces, non-ASCII characters, #, ?, or literal percent escapes. Each path segment is percent-encoded independently, so directory separators and simple paths are preserved; finding detection, fingerprint inputs, and JSON/text reports remain unchanged.
- Verification in Dot cloud:
  - Node v24.24.0, npm 11.21.3; npm ci from package-lock with --ignore-scripts; offline local checks thereafter; 80 blobs and complete base Git tree verified.
  - Baseline npm run check (TypeScript noEmit lint + Vitest 17/17 + TypeScript build) passed. Unmodified built CLI produced an unusable SARIF link for a harmless synthetic README in a directory with Chinese characters, a space, #, ? and %; the consumer round-trip failed.
  - The three new reporter examples run against the original implementation gave 5 passed / 2 failed of 7 reporter tests: both special-name regressions failed as intended; ordinary nested paths passed.
  - Patched npm run check passed: TypeScript noEmit lint and build both succeeded; 20/20 tests in 3 files.
  - Patched built CLI round-trip is correct: one synthetic finding points back to the exact input README with empty URL query and fragment. Safe fixture exit 0; intentionally unsafe fixture exit 1; --output produced valid SARIF 2.1.0 from the synthetic fixture.
  - npm run pack:dry passed (57 files). git diff --check passed; exactly the two listed tracked files changed, no untracked source files. No push, no release, no CI changes; no real user data/service used. Not run on other Node majors or on live GitHub Code Scanning.
- Next: review the isolated diff, avoid overlapping open PRs, and investigate only reproducible remaining issues. No main update, deployment, release, CI edit or deletion.

## 2026-12-25 — fix(cli): run the installed binary through package-manager links
- Installed npm CLI now executes through canonical linked paths while imports remain silent. Offline npm pack/install confirmed real .bin and npm exec; version/help, JSON, SARIF and exit codes 0/1/2. Baseline 20 tests, new failure reproduced, final 21/21, lint/build/pack checks passed. Linux Node 24 only; Windows not executed.
