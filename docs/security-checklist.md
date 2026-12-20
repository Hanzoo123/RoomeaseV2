# RoomEase security checklist

Use this with the [rollout and rollback guide](security-release.md). The first section tracks the latest security review on `integration/shaddesign445-main-6328c95`. The numbered section retains the earlier project checklist. A checked item means the specified local behavior has evidence. The live service has separate acceptance checks.

## Latest review, highest priority first

- [x] **Critical** — Update Vite to 8.3.7 and restrict development and preview to loopback by default. Clean installation, audit and rebuild passed.
- [x] **Admin access** — Require current credentials for sensitive actions and recheck sessions, permissions and forced password changes on protected routes. Two simultaneous status changes must leave at least one active super admin.
- [x] **Account creation** — Verify the email before creating a boarder or landlord password account. Test resending, failure, expiry, single use and concurrency.
- [x] **Moderate dependency** — Ship JSZip 3.10.1, verify the cached script URL changes, compare bytes against the pinned npm release, and open a real browser export.
- [x] **Release testing** — Add the audit, deployment simulation, database fixtures, Apache checks and browser suites to the main build. Local commands passed.
- [ ] **Production approval** — Verify the actual HTTPS terminator, private file configuration, SMTP and optional Google flow, live data, DB grants, encrypted backup restoration and first hosted workflow. Record results separately. No production deployment was performed.

## Earlier project checklist

## Immediate fixes

- [x] **1. Render admin notifications as text.** Escape untrusted text at the HTML boundary and encode inline JavaScript values for their context. Verify that listing and account names display literally during moderation and account actions.
- [x] **2. Render admin Print cells as text.** Give Print an HTML-safe path and retain spreadsheet formula protection for data exports. Verify literal output for inbox and report cells, working Print, and safe spreadsheet exports.
- [x] **3. Remove demo credentials from the production install.** Separate the production schema and demo fixtures, provision a unique administrator, and enforce a demo-account check at deployment. Verify that a fresh production import has zero demo accounts, the deployment check rejects seeded databases, and an existing database can be checked and cleaned without losing real accounts.
- [x] **4. Keep password-reset codes and mail errors out of browser responses.** Use a private test mailbox for development. Keep delivery diagnostics in the server log. Verify generic responses on mail failure in every environment, including when PHP receives the request through a local proxy. Confirm that a delivered code still completes recovery.

## Authentication and authorization

- [x] **5. Revoke admin sessions when credentials change.** Use a server-side session version tied to credentials, role, and active status. Verify that other signed-in browsers must authenticate again after a password change, reset, role change, or deactivation.
- [x] **6. Apply one session guard to all admin routes.** Check live role, active status, timeout, and forced-password-change rules on both pages and JSON endpoints. Verify matching access decisions across the dashboard, account lookup, and preferences.
- [ ] **7. Require reauthentication for privileged changes.** Route self-service password changes through the current-password check, require recent verification for sensitive admin actions, and enable phishing-resistant MFA. Verify that a signed-in session alone cannot change privileged credentials, roles, or status.
  - The acting admin must enter their current password. Managed phishing-resistant MFA still needs enrollment, recovery and provider integration.
- [x] **8. Verify signup and recovery email changes.** Both flows are implemented and tested with a private fixture mailbox. Require ownership confirmation and recent authentication for recovery address changes, notify the previous address, and expire outstanding recovery grants. Verify that the previous address remains the recovery destination until the new address is confirmed and that old grants are rejected after the switch.
- [x] **9. Make reset and remember tokens single-use.** Apply atomic attempt limits and consume credentials in a transaction or conditional update. Verify that concurrent submissions produce exactly one success and that ineligible accounts are rejected when recovery completes.
- [ ] **10. Strengthen sign-in and recovery abuse controls.** Apply atomic limits by canonical account and network, progressive backoff, consistent public responses, queued recovery mail, and a password and hash policy that supports long passwords and blocks compromised ones. Verify shared limits across login aliases and equivalent responses for registered and unregistered addresses.
  - Atomic per-account and network limits, alias sharing, login backoff, native Argon2id where supported and local weak-password rules are in place. The mailer still sends synchronously. Full compromised-password screening and a durable private mail queue remain open.
- [x] **11. Make inbox viewing read-only.** Move message acknowledgement to a POST protected by CSRF validation. Verify that opening a message URL leaves its read status unchanged and that a valid acknowledgement updates it.
- [x] **12. Preserve at least one active super admin.** Serialize role and status changes that affect this rule. Verify that parallel demotion or deactivation attempts leave an active super admin.

## Listings, reservations, and privacy

- [ ] **13. Review material listing edits before publishing.** Save changes as pending revisions, keep the last approved revision public, and bind the approval to the version reviewed. Verify that edits to name, address, photos, or terms require approval and that a stale approval is rejected.
  - Open approval forms now carry the reviewed version. A subsequent listing, room-detail or cover edit invalidates that approval. Existing approved listings still publish edits immediately. Preserving the last published revision through a separate approval cycle remains open.
- [x] **14. Enforce listing visibility on photos.** Use private storage or another server-side access check tied to publication status and invalidate removed images in controlled caches. Verify access for the owner and reviewer where needed, and verify that a previously public URL returns a denial after removal.
  - Protected handlers and the stock Apache rules passed locally, including denial after removal. Custom rules and cache purge require confirmation on the host.
- [x] **15. Minimize shared contact data.** Remove login emails from chat responses, use stable account IDs, and separate opted-in public listing contacts from account and recovery details. Verify guest, boarder, and landlord responses provide only the contact fields each workflow needs.
- [x] **16. Halt new business for suspended landlords.** Apply listing suspension to public discovery, requests, and new conversations, and preserve appropriate access to past activity. Verify that deactivation blocks new interactions and retains historical records.
- [x] **17. Preserve booking limits, occupancy, and history.** Serialize request and room changes, enforce pending limits, version edits, separate booking occupancy from manual counts, and preserve reservation history when a room is retired. Verify concurrent requests, approval during room edits, and room retirement against those rules.
  - Request serialization, occupancy, stale edits, closed rooms, stay history and deletion safeguards have regression tests. Two independent browsers respected the five-request ceiling. Four approval and closure races preserved final occupancy.
- [x] **18. Preserve quoted terms and verify stays.** Store reservation terms as a snapshot and require reliable stay completion before granting review access. Verify that old receipts retain agreed amounts after repricing and that a future booking is ineligible to review.
- [x] **19. Reduce location disclosure through map tiles.** Review viewport behavior when location is enabled, choose a tile approach that minimizes third-party location data, and update the privacy notice. Verify the actual requests and confirm that the notice accurately describes the information sent.
  - The private dot is excluded from viewport calculations. Chromium added a simulated position without changing any of the six tile URLs in the listing fixture. The privacy notice describes IP and viewport sharing.

## Hosting and dependencies

- [x] **20. Require least-privilege production database credentials.** Fail startup or deployment when production credentials are missing, and separate runtime privileges from migration and backup privileges. Verify that the app works with the restricted account and that schema changes are denied to it.
  - The production startup guard checks credentials. The local data-only user could complete the suite and could not create a table. Confirm the provider’s actual grants separately.
- [ ] **21. Keep sensitive files outside the public document root.** Move secrets, backups, and logs out of the served tree, enforce production error handling, and encrypt off-host backups. Verify on staging that external requests cannot read the protected files and that a backup can be restored.
  - Private paths are configurable, production hides PHP errors and Apache denied the synthetic files. Verify actual locations, backup encryption, retention and restoration on the host.
- [ ] **22. Harden HTTPS, cookies, and browser policies.** Configure trusted proxy HTTPS detection, enforce Secure cookies, add HSTS after verifying HTTPS, and phase in a restrictive CSP. Verify response headers and cookie flags at the public entry point and exercise the site under the proposed policy.
  - Secure cookie policy, trusted peers, baseline browser policies and opt-in HSTS are implemented. Check HTTPS and redirects before enabling HSTS. A stricter policy for script sources still needs staged browser validation.
- [ ] **23. Bound photo processing and catalog work.** Cap decoded pixels, upload and storage quotas, and request rates. Move image processing outside database transactions and paginate catalog queries in the database. Verify rejection of over-limit requests and stable resource use under expected traffic.
  - Decoded photos are limited to 12 million pixels. Listing and room images are resized before locking inventory. Upload limits are 40 per account and 120 per network per hour. The catalog returns up to 50 records per database page. Disk quotas and production load testing remain open. The legacy filtered search route still filters some results in memory.
- [x] **24. Patch React Router.** Upgrade to 7.18.5 or a newer patched release, update the lockfile, and rebuild the checked-in assets. Verify that the two cited advisories clear and that routing, sign-in, and reservation links still work.
- [ ] **25. Track and audit vendored admin libraries.** Patch JSZip and maintain an inventory of shipped browser libraries with advisory checks in CI. Verify that the affected JSZip version is gone and that XLSX export still works.
  - The inventory covers bundled scripts and styles. JSZip is checked through npm and browser exports. Other vendored libraries still need independent advisory monitoring.

## Additional integrity fixes

- [x] **26. Use immutable listing and user identities.** Use database IDs and an explicit mapping for legacy demo links. Verify that listings with the same display name link to the correct records and that legacy links resolve correctly.
- [x] **27. Protect public view counts from inflation.** Add rate limits and privacy-preserving deduplication. Verify that repeated traffic within the deduplication window leaves the count unchanged and that business decisions do not rely on raw views.
  - A session remembers up to 200 recent listings. Shared network visits also count at most once per listing per hour. The network budget is 200 counted views per hour. Shared Wi-Fi may undercount distinct visitors. View records use a keyed network identifier. Counts are for analytics only.

## Earlier evidence for items 1–4

- Chromium showed literal listing text in the moderation toast and Print popup. CSV retained formula protection and omitted the action column.
- MariaDB fixtures verified a clean schema, opt-in demo data, production demo-sign-in blocking, and a failed release check with demo rows present. The cleanup tool backed up the test database and preserved a separately provisioned administrator. A unique super admin also signed in on the prior schema.
- A boarder received a recovery code through an isolated TLS test mailbox, set a new password and signed in. Successful delivery, disabled SMTP and unknown addresses produced the same browser response. The obsolete display setting had no effect.

## Deployment verification

Use staging with the intended Apache and proxy settings to verify code changes and deployment gates before releasing publicly. Check the live database for demo accounts through an authorized deployment process and record the result separately from this source checklist.

Older demo accounts without a fixture marker can still be recognized by their original email or original password hash. If both changed before this update, identify those rows from your deployment records.
