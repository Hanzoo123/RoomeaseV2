# RoomEase security release guide

This guide covers the local changes on `integration/shaddesign445-main-6328c95` after `8c75e46`. The test environment uses disposable users, synthetic mail and local databases. Nothing in the test suite signs in to the hosted site or runs a migration against a live database.

**Release decision** — Deploy only after checking the production settings below. Password signup now depends on email delivery. Administrators will have to sign in again. No new table or column is required on the upgraded Tailwind schema. The separate Phase 1 work is excluded.

## What changed, in priority order

| Priority | Change | Verification |
| --- | --- | --- |
| Critical development dependency | Vite 8.3.5 → 8.3.7 for [GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7). Both development and preview servers default to loopback. | Clean npm install, installed version, audit, production build and browser tests. Restart running development servers after updating. |
| Administrator access | Shared session guard for pages, AJAX and photo review. Password, role, forced-change, email and activation changes invalidate old access. Sensitive account changes require the acting admin's current password. | Independent sessions, forced resets, inactivity, denied role access and concurrent edits to the last active super admins. |
| Signup and recovery | Boarders and landlords need a six-digit code from their own mailbox to create a password account. Expiry is ten minutes with five attempts. Delivery failure blocks signup. | Isolated mail, two roles, expiry, resend, concurrent redemption, logout, password reset and recovery address changes. |
| Contact and listing privacy | Login emails are absent from chat and reservation responses. Public cards use only listing-specific contact numbers. Account phone sharing is restricted to accepted stays through checkout. Suspended owners lose public listing visibility and new business. | Guest, owner and boarder fixtures exercise pending and public listings, chat, suspension, removal and preserved history. |
| Moderate admin dependency | JSZip 3.7.1 → 3.10.1 for [GHSA-36fh-84j7-cv5h](https://github.com/advisories/GHSA-36fh-84j7-cv5h). The advisory concerns archive loading. RoomEase uses it for generating reports. | CI compares the shipped script byte for byte with the pinned npm package. Chromium checks the loaded version, downloads XLSX and CSV and checks workbook content and formula handling. |
| Release controls | New Apache rules deny raw listing photos, configuration, tools, backups and logs. The release workflow runs audit, database, role, export and browser checks before upload. | Offline Apache and FTPS simulations. The hosted GitHub Actions run remains unverified until the workflow runs on main. |

The [numbered checklist](security-checklist.md) distinguishes completed local work from the longer-term security plan. See the [signup guide](signup-security.md), [admin guide](admin-security.md), [account recovery guide](account-security.md) and [admin asset inventory](admin-assets.json).

## Before rollout

1. **Preserve data.** Keep a verified encrypted backup of the live database, uploaded files, deployment configuration and previous application build. Restore to a separate staging environment. Do not import the fresh schema or demo data into a working database. The test scripts deliberately recreate only their disposable databases.
2. **Check the database.** Use the existing upgraded schema with InnoDB, including `site_settings`, `login_attempts`, the demo marker, chat cursors, stay records, quoted terms and appearance settings. Use a dedicated application account with SELECT, INSERT, UPDATE and DELETE on this database. Keep installation and restore privileges separate. Production rejects root, empty usernames and blank passwords. Shared hosting may limit grant management. Confirm actual permissions with the provider.
3. **Set the origin.** Set `ROOMEASE_ENV=production` and `ROOMEASE_SITE_URL` to the canonical HTTPS URL, including any application subfolder. Use an HTTPS redirect at the host. PHP refuses unverified HTTP traffic in production. If a reverse proxy terminates TLS, list only its exact trusted peer addresses in `ROOMEASE_TRUSTED_PROXIES` and require it to overwrite the forwarded protocol. Unexpected peer addresses are ignored. Check the provider's client IP handling because shared proxy IPs also share request limits.
4. **Check email and Google.** Configure the SMTP account from the private settings file. Verify a real code and recovery email reach a controlled mailbox. Optional Google sign-in uses the canonical site address followed by `backend/api/auth/google/callback` in production. Register that URL and test with a designated account. Existing accounts keep their current email status.
5. **Protect storage.** Where supported, point the process variable `ROOMEASE_ENV_FILE` to a private file and set `ROOMEASE_LOG_DIR` and `ROOMEASE_BACKUP_DIR` outside the public tree. Keep PHP sessions private and use a locking session handler. Set a provider disk quota and retention plan. The built-in backup tool alone does not encrypt off-host copies. Keep GD, mbstring, PDO MySQL, fileinfo and OpenSSL enabled.
6. **Check server rules.** Stock Apache rules require mod_rewrite and permission to use .htaccess. The deployer updates only known stock versions. On a customized host, merge the private-path and listing-photo deny rules above the backend pass-through. Check that the PHP photo handler works, raw files are denied, and old URLs have been purged from any CDN. Public images remain visible while their listing is eligible. No system can recall a previously downloaded copy.
7. **Deploy together.** Run `php backend/tools/go-live-check.php` from a trusted CLI with the intended settings where available. Resolve each FIX and review warnings. Keep the tools private. On hosts without a CLI, perform the equivalent checks with the provider. Deploy the matching build, API, admin files, shared helpers and rules in one maintenance window. The regular deployment preserves private config, uploads, logs and database files.

## Acceptance on staging and production

- [ ] Verify a real HTTPS request sets Secure, HttpOnly and SameSite=Lax on both session cookies. Verify public HTTPS redirects, disabled error display and private logging. Enable HSTS only after TLS is reliable. Start with `ROOMEASE_HSTS_SECONDS=300` and increase after observation.
- [ ] Confirm zero demo accounts, a working operator-owned super admin and the intended database grants. Confirm the backup restoration procedure and record the date and owner.
- [ ] With controlled test accounts, verify both signup roles, reset, changed email, direct Google login if configured and a second admin browser session after a credential change.
- [ ] Verify a listing appears after approval, its photos display through the application, a reservation holds one bed, checkout releases it and old sessions cannot administer the site.
- [ ] Check production asset versions, access logs, error rates, delivery failures and 429 responses after rollout. Do not record actual codes, passwords, tokens or real user data in the report.

If configuration prevents sign-in or email delivery, use maintenance mode and correct the settings. For a code rollback, restore the matching previous frontend, backend and hosting configuration together. Keep direct photo access restricted, revoke active sessions, and account for the return of previous behavior before reopening. No database rollback or removal of existing user data is required for these changes.

## Local verification

Use Node 24, Docker with PHP 8.3 and MariaDB 11.4 images, Python with Playwright and Chromium, and a full checkout for the historical migration fixtures. Dependency installs need network access. Tests use loopback or private containers and stub mail, maps and file transfer.

```sh
npm ci
npm audit --audit-level=moderate
npm run lint
node --test
npm run build
php tests/review-checks.test.php
php tests/password-reset-response.test.php
bash tests/run-account-security.sh
bash tests/admin-security.sh
bash tests/run-account-security.sh --signup-ui
bash tests/run-workspace-release.sh
bash tests/hosting-apache.sh
bash tests/run-tailwind-upgrade.sh
python3 tests/deploy-manifest.py
```

The npm audit covers the lockfile, including the pinned JSZip copy. The inventory checks the remaining admin scripts and styles for unexpected file changes. It does not check every other vendored package against advisory databases. Recheck upstream releases and review changed hashes during maintenance.

## Local test record for this change

| Suite | Observed result |
| --- | --- |
| Dependency resolution | Vite 8.3.7 and JSZip 3.10.1 installed. npm audit reported zero known findings for the locked packages. |
| Build and lint | Production build passed. Oxlint reported 25 existing React Fast Refresh warnings and no errors. |
| JavaScript | 51 tests passed, including fixture identities and vendored file integrity. |
| PHP | Syntax passed on 90 PHP files under backend and tests plus the root entry point. Review checks and generic password-reset responses passed. |
| Accounts and release readiness | 55 PASS lines plus the reset-response check. Includes API and admin cookie helpers, restricted DB permissions, a real PNG-to-JPEG conversion, suspension, privacy, concurrent booking and signup tests and both positive and negative readiness fixtures. Some helper checks run once per session type. |
| Administrator | 11 groups passed after fixing an intermittent lock conflict during simultaneous role changes. Old approval forms were rejected. |
| Chromium | 14 dashboard, map, role and export checks passed on the built site. Three additional signup flows passed on mobile and desktop in the development test harness. Map requests were intercepted and mail was captured locally. |
| Apache, database upgrade and deployer | One Apache fixture, seven database checks and two offline transfer groups passed. Simulated transfer failures are intentional test cases. |

These tests cover specific controls on synthetic data. They do not establish that every route is secure or certify the hosted deployment. See the open items in the [checklist](security-checklist.md).
