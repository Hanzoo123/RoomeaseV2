# RoomEase security checklist

The item numbers match the December 9, 2026 source review of `codex/dazzling-volta-nlsvn7` at `ea996c6`. The first four priority fixes were verified in local fixtures. The December 11 account-recovery changes on `shaddesign445` also address items 9 and 24 and the recovery-email portion of item 8. The live deployment and its configuration are unverified.

See the [account recovery guide](account-security.md) for rollout instructions and repeatable tests.

## Immediate fixes

- [x] **1. Render admin notifications as text.** Escape untrusted text at the HTML boundary and encode inline JavaScript values for their context. Verify that listing and account names display literally during moderation and account actions.
- [x] **2. Render admin Print cells as text.** Give Print an HTML-safe path and retain spreadsheet formula protection for data exports. Verify literal output for inbox and report cells, working Print, and safe spreadsheet exports.
- [x] **3. Remove demo credentials from the production install.** Separate the production schema and demo fixtures, provision a unique administrator, and enforce a demo-account check at deployment. Verify that a fresh production import has zero demo accounts, the deployment check rejects seeded databases, and an existing database can be checked and cleaned without losing real accounts.
- [x] **4. Keep password-reset codes and mail errors out of browser responses.** Use a private test mailbox for development. Keep delivery diagnostics in the server log. Verify generic responses on mail failure in every environment, including when PHP receives the request through a local proxy. Confirm that a delivered code still completes recovery.

## Authentication and authorization

- [ ] **5. Revoke admin sessions when credentials change.** Use a server-side session version tied to credentials, role, and active status. Verify that other signed-in browsers must authenticate again after a password change, reset, role change, or deactivation.
- [ ] **6. Apply one session guard to all admin routes.** Check live role, active status, timeout, and forced-password-change rules on both pages and JSON endpoints. Verify matching access decisions across the dashboard, account lookup, and preferences.
- [ ] **7. Require reauthentication for privileged changes.** Route self-service password changes through the current-password check, require recent verification for sensitive admin actions, and enable phishing-resistant MFA. Verify that a signed-in session alone cannot change privileged credentials, roles, or status.
- [ ] **8. Verify signup and recovery email changes.** Recovery-email changes are implemented and tested. Signup ownership confirmation is still open. Require ownership confirmation and recent authentication for recovery address changes, notify the previous address, and expire outstanding recovery grants. Verify that the previous address remains the recovery destination until the new address is confirmed and that old grants are rejected after the switch.
- [x] **9. Make reset and remember tokens single-use.** Apply atomic attempt limits and consume credentials in a transaction or conditional update. Verify that concurrent submissions produce exactly one success and that ineligible accounts are rejected when recovery completes.
- [ ] **10. Strengthen sign-in and recovery abuse controls.** Apply atomic limits by canonical account and network, progressive backoff, consistent public responses, queued recovery mail, and a password and hash policy that supports long passwords and blocks compromised ones. Verify shared limits across login aliases and equivalent responses for registered and unregistered addresses.
- [ ] **11. Make inbox viewing read-only.** Move message acknowledgement to a POST protected by CSRF validation. Verify that opening a message URL leaves its read status unchanged and that a valid acknowledgement updates it.
- [ ] **12. Preserve at least one active super admin.** Serialize role and status changes that affect this rule. Verify that parallel demotion or deactivation attempts leave an active super admin.

## Listings, reservations, and privacy

- [ ] **13. Review material listing edits before publishing.** Save changes as pending revisions, keep the last approved revision public, and bind the approval to the version reviewed. Verify that edits to name, address, photos, or terms require approval and that a stale approval is rejected.
- [ ] **14. Enforce listing visibility on photos.** Use private storage or another server-side access check tied to publication status and invalidate removed images in controlled caches. Verify access for the owner and reviewer where needed, and verify that a previously public URL returns a denial after removal.
- [ ] **15. Minimize shared contact data.** Remove login emails from chat responses, use stable account IDs, and separate opted-in public listing contacts from account and recovery details. Verify guest, boarder, and landlord responses provide only the contact fields each workflow needs.
- [ ] **16. Halt new business for suspended landlords.** Apply listing suspension to public discovery, requests, and new conversations, and preserve appropriate access to past activity. Verify that deactivation blocks new interactions and retains historical records.
- [ ] **17. Preserve booking limits, occupancy, and history.** Serialize request and room changes, enforce pending limits, version edits, separate booking occupancy from manual counts, and preserve reservation history when a room is retired. Verify concurrent requests, approval during room edits, and room retirement against those rules.
- [ ] **18. Preserve quoted terms and verify stays.** Store reservation terms as a snapshot and require reliable stay completion before granting review access. Verify that old receipts retain agreed amounts after repricing and that a future booking is ineligible to review.
- [ ] **19. Reduce location disclosure through map tiles.** Review viewport behavior when location is enabled, choose a tile approach that minimizes third-party location data, and update the privacy notice. Verify the actual requests and confirm that the notice accurately describes the information sent.

## Hosting and dependencies

- [ ] **20. Require least-privilege production database credentials.** Fail startup or deployment when production credentials are missing, and separate runtime privileges from migration and backup privileges. Verify that the app works with the restricted account and that schema changes are denied to it.
- [ ] **21. Keep sensitive files outside the public document root.** Move secrets, backups, and logs out of the served tree, enforce production error handling, and encrypt off-host backups. Verify on staging that external requests cannot read the protected files and that a backup can be restored.
- [ ] **22. Harden HTTPS, cookies, and browser policies.** Configure trusted proxy HTTPS detection, enforce Secure cookies, add HSTS after verifying HTTPS, and phase in a restrictive CSP. Verify response headers and cookie flags at the public entry point and exercise the site under the proposed policy.
- [ ] **23. Bound photo processing and catalog work.** Cap decoded pixels, upload and storage quotas, and request rates. Move image processing outside database transactions and paginate catalog queries in the database. Verify rejection of over-limit requests and stable resource use under expected traffic.
- [x] **24. Patch React Router.** Upgrade to 7.18.5 or a newer patched release, update the lockfile, and rebuild the checked-in assets. Verify that the two cited advisories clear and that routing, sign-in, and reservation links still work.
- [ ] **25. Track and audit vendored admin libraries.** Patch JSZip and maintain an inventory of shipped browser libraries with advisory checks in CI. Verify that the affected JSZip version is gone and that XLSX export still works.

## Additional integrity fixes

- [ ] **26. Use immutable listing and user identities.** Use database IDs and an explicit mapping for legacy demo links. Verify that listings with the same display name link to the correct records and that legacy links resolve correctly.
- [ ] **27. Protect public view counts from inflation.** Add rate limits and privacy-preserving deduplication. Verify that repeated traffic within the deduplication window leaves the count unchanged and that business decisions do not rely on raw views.

## Verification of the four completed fixes

- Chromium showed literal listing text in the moderation toast and Print popup. CSV retained formula protection and omitted the action column.
- MariaDB fixtures verified a clean schema, opt-in demo data, production demo-sign-in blocking, and a failed release check with demo rows present. The cleanup tool backed up the test database and preserved a separately provisioned administrator. A unique super admin also signed in on the prior schema.
- A boarder received a recovery code through an isolated TLS test mailbox, set a new password and signed in. Successful delivery, disabled SMTP and unknown addresses produced the same browser response. The obsolete display setting had no effect.

## Deployment verification

Use staging with the intended Apache and proxy settings to verify code changes and deployment gates before releasing publicly. Check the live database for demo accounts through an authorized deployment process and record the result separately from this source checklist.

Older demo accounts without a fixture marker can still be recognized by their original email or original password hash. If both changed before this update, identify those rows from your deployment records.
