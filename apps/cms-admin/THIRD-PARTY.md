# Third-party dependencies

updatedAt: 2026-10-17; owner: Agent 5; scope: exact CMS UI package versions; sourceCommit/snapshot: SOURCE-SNAPSHOT.json; status: license inventory verified from installed package metadata and license files.

App is private `UNLICENSED`; this does not replace dependency licenses. No paid API, trial credit, SaaS runtime, external font or CDN dependency is required. All direct pins are identical to the corresponding already selected platform-admin package versions; every direct installed version is rechecked by `scripts/inventory.mjs`.

| Direct package | Exact version | License | Use |
|---|---|---|---|
| react | 19.3.1 | MIT | Runtime |
| react-dom | 19.3.1 | MIT | Runtime |
| react-router-dom | 7.18.4 | MIT | Runtime |
| @tailwindcss/vite | 4.3.3 | MIT | Build |
| tailwindcss | 4.3.3 | MIT | Build |
| @testing-library/react | 16.3.3 | MIT | Test |
| @testing-library/user-event | 14.6.8 | MIT | Test |
| @types/node | 26.6.5 | MIT | Development |
| @types/react | 19.3.0 | MIT | Development |
| @types/react-dom | 19.3.0 | MIT | Development |
| jsdom | 30.1.3 | MIT | Test |
| prettier | 3.9.10 | MIT | Development formatting |
| typescript | 7.0.2 | Apache-2.0 | Build |
| vite | 8.3.4 | MIT | Build/preview |
| vitest | 5.0.5 | MIT | Test |

`LICENSE-INVENTORY.json` includes all 187 locked packages (116 installed on Windows), exact versions, lock integrity, installed license/notice SHA-256, direct package metadata SHA-256 and the lockfile SHA-256. Optional packages for other architectures are recorded from exact lock metadata with `installed:false`; their absent LICENSE files were not independently inspected. There are 0 unknown/review-required declarations in the allowlist check. This is a license inventory, not a vulnerability/security audit.

Locked declarations: MIT 126, Apache-2.0 25, MPL-2.0 24, ISC 3, BSD-2-Clause 2, BSD-3-Clause 2, MIT-0 2, 0BSD 1, BlueOak-1.0.0 1, CC0-1.0 1. These allow commercial use subject to their distribution conditions. Preserve MIT/ISC/BSD copyright/license notices and Apache LICENSE/NOTICE conditions when distributing applicable dependencies. MPL-2.0 entries belong to development tooling and its platform-specific packages; if those are redistributed, preserve their license and corresponding covered-source obligations. No dependency source was modified. Do not redistribute an unreviewed development node_modules tree as the product.

Production browser artifacts include React/React DOM/React Router and generated styling. Keep this third-party record and applicable upstream license texts with distributed artifacts. `npm ci --ignore-scripts --no-audit` was used: install lifecycle scripts and npm advisory audit were not run. License verification does not establish production QA or dependency vulnerability clearance.
