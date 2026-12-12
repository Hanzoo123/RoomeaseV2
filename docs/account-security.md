# Boarder and landlord account recovery

This guide covers the PHP API and the built RoomEase website. The browser-only demo keeps its own local accounts. Admin and super-admin accounts use the separate admin panel.

## Change a recovery email

1. In **My Profile**, enter the new email address and your current RoomEase password. Select **Send confirmation code**. Google-only users can first set a RoomEase password through **Forgot password** using their existing mailbox.
2. Open the new mailbox and enter its six-digit code in the same browser session. Select **Confirm and save**. Until confirmation succeeds, the previous address remains active for sign-in and recovery.
3. After the change commits, RoomEase sends a security notice to the previous mailbox. The mailer logs delivery failures. SMTP failure when sending the initial code leaves the existing address active.

Each challenge lasts ten minutes, permits five code submissions and is bound to the session, account, old address, new address and current credential. Requesting a replacement supersedes the previous code. PHP session storage retains only the code hash. The API checks database uniqueness again when it saves the address. Ordinary name and phone edits still work without a confirmation code.

## Recovery and persistent sessions

| Control | Behavior |
| --- | --- |
| Password-reset request | A new request invalidates earlier grants for that account. Issuance is serialized with changes to the account. The HTTP response stays generic for eligible and unknown addresses and mail failures. |
| Code verification | The database reserves one of five attempts. Exactly one successful verification can exchange a code for a random reset token. Its deadline stays ten minutes from issuance of the original code. |
| Password reset | The API checks the live account under a database lock. Consuming the verified token, changing the password and revoking other recovery grants and remembered devices commit together. |
| Password change in Settings | A successful change invalidates both unverified codes and verified tokens. Other sessions fail their credential check on their next authenticated request. The initiating session receives the new credential fingerprint. |
| Recovery address change | Committing the new email invalidates outstanding password resets, including tokens already issued. |
| Remember me | The database stores a validator hash. A conditional update rotates both selector and validator on the same row. Overlapping redemptions yield at most one replacement. |
| Routing dependencies | The lockfile selects React Router and React Router DOM 7.18.7. The built assets include the updated client router. |

## Deploy and verify

- Deploy the updated PHP backend **and** the rebuilt `dist/` together. No database migration is required for installations using the repository's InnoDB schema. Preserve the existing database.
- Confirm production mode and SMTP configuration on the target host. In staging, use two mailboxes you control to verify delivery of the confirmation code and the old-address notice. Check that editing just the phone or name sends no mail.
- Exercise a reset from request through sign-in, sign-in with **Remember me**, and a signed-in reservation link. Confirm the site is served over HTTPS.
- Previously changed email addresses retain their stored values. If you suspect an unauthorized change before rollout, review the affected account separately.

## Repeat the automated checks

Run from the repository root with Bash and Docker available:

```sh
bash tests/run-account-security.sh
npm ci
npm audit
node --test tests/*.js tests/*.mjs
npm run lint
npm run build
```

The shell runner starts PHP 8.3 and MariaDB 11.4 with an isolated database in memory and no published ports. It imports the schema **only inside its new container**. The API runs with production-mode account checks. Only mail delivery is substituted with a private capture inside the test container. HTTP requests exercise the real router, CSRF validation, PHP sessions, password hashing and InnoDB queries. The runner removes its containers and test mail when it exits.

The suite checks password proof and mailbox confirmation, the notice to the previous address, revocation of earlier grants, fixed reset deadlines, and simultaneous requests for the same remember cookie, reset code and reset token. It also runs the existing generic-response test for password-reset requests. Real SMTP and Google OAuth delivery or sign-in require separate deployment checks.

## Sign-out, notification settings and profile photos

- The account menu and Settings confirm sign-out after the API acknowledges it. If the request fails, the user stays on the page and can retry. A lost response can leave the server session uncertain until the next session check.
- In Settings, a notification switch shows the requested value while the save is pending. A failed save reveals the last confirmed value. A response from a previous sign-in is discarded, including when the same person signs in again after logging out.
- Avatar replacement and removal update the database only if the stored path still matches the one the request read. After a successful write, the API removes the previous file. A rejected write discards the new upload and preserves the current photo. If two devices race, the losing request receives HTTP 409 and can retry after refreshing the profile.

The Docker account suite also exercises avatar storage against MariaDB and temporary files. It covers failed replacement and removal, stale edits, and successful cleanup. To check the sign-out UI, use a test account, block the logout request in browser developer tools, and try signing out from each entry point. The page should show a retry message. Unblock the request and retry to reach the sign-in page.
