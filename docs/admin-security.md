# Administrator access

The PHP panel at `backend/admin/` uses the separate `ROOMEASE_ADMIN` session. These controls cover items 5, 6, 11 and 12 of the [security checklist](security-checklist.md), plus password verification for item 7 and admin login limits for item 10.

## Using the panel

- Change your own password in **My Profile**. Editing your own row under **Admin Accounts** opens that same form. Only another super admin can change your role, deactivate you or issue you a temporary password.
- Enter **your current password** when creating an admin, changing another admin’s password or access, changing your own personal information or password, or activating or deactivating a boarder or landlord. Each submission requires fresh verification. Five incorrect attempts in 15 minutes block verification for that account for the remainder of the rolling window.
- With a temporary password, choose a different password in **My Profile** or sign out. Other pages, account lookup, appearance settings, profile edits and notifications are unavailable until then.
- Opening a contact message leaves it unread. Use **Mark read** to acknowledge it. Acknowledgements and other inbox changes require a POST with the session’s CSRF token.

## Session and database behavior

Admin sign-in resolves username and email to one account identifier and uses the public sign-in rate limiter. By default the idle timeout is 30 minutes. Set `ROOMEASE_ADMIN_IDLE_MINUTES` to change it, with a minimum of five minutes. The dashboard, both JSON endpoints and the listing photo endpoint check inactivity, live role, active and deleted status, production demo restrictions, forced password changes and the server-side session version. Expired or revoked browsers return to sign-in. JSON clients receive HTTP 401 for those sessions and 403 when a valid session lacks permission.

The session version includes a fingerprint of the account ID, username, email, password hash, role, activation and temporary-password flags, and a random revocation token stored under `admin_token_<user_id>` in `site_settings`. The panel rotates that token in the same transaction as a credential or access change, including when an earlier role or status is restored. Other browsers must authenticate again on their next request. Successful self-service changes to the login email or password rotate the initiating browser’s session ID and CSRF token. The admin email is a login identifier. Admin password resets go through a super admin.

Account management serializes access changes through the `admin_access_lock` row in `site_settings`. It locks active super admins in user ID order, rechecks the acting account under lock and rereads the target before applying an update. The change and audit entries commit together. Use the panel for access changes. Direct database edits bypass its locking and token rotation. In particular, reverting a manual role or status change before the next request can leave an old session valid.

## Rollout

1. Deploy the PHP backend together, including `backend/admin/includes/session.php`, `backend/admin/includes/reauth.php`, `backend/api/lib/throttle.php` and the shared runtime and validation helpers. The repository’s InnoDB schema already has the required tables. Preserve the existing database and its `site_settings` records. Sessions created by the old code will require a new sign-in.
2. Configure HTTPS and a dedicated production database account with data read/write access. Keep private configuration out of the release. Local WAMP development can use the usual local settings.
3. On staging, check the secure session cookie through the actual proxy, verify access with two browsers and repeat the temporary-password and inbox workflows above.
4. **Phishing-resistant MFA remains open.** Enforce a managed WebAuthn passkey or security-key policy for administrators at the identity provider or access gateway. Cover the entire admin path, including JSON endpoints, and restrict direct access to the origin. Verify enrollment, recovery, sign-out and the absence of an unprotected route before marking item 7 complete.

## Isolated regression tests

Run from the repository root with Bash, Docker and OpenSSL installed.

```sh
bash tests/admin-security.sh
```

The runner creates disposable PHP 8.3 workers and a MariaDB 11.4 database on an isolated loopback network. It imports the schema only inside the new database container, uses a data-only database user and publishes no ports. Set `ADMIN_TEST_PHP_IMAGE` to reuse a local PHP CLI image with PDO MySQL, cURL and mbstring.

The tests exercise independent browser sessions, CSRF, session expiry, password and email changes, resets, login aliases, temporary-password restrictions, access to pending listing photos, account status and read acknowledgements. Parallel HTTP requests test two super admins attempting to demote or deactivate each other. Exactly one active super admin must remain in each case.
