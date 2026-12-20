# Email verification at signup

Boarders and landlords who sign up with a password must confirm their email address before RoomEase creates an account. On **Create your account**, complete the form, accept the terms and select **Email me a sign-up code**. Enter the six digits in the same browser and select **Create Boarder account** or **Create Landlord account**.

The code expires after ten minutes. After five incorrect guesses, request a new code. Check the spam folder if delivery takes a while. You can request another code after one minute. A successful resend replaces the previous code in that browser. Editing the address requires a code sent to that address.

## Deployment

- Configure the PHP mailer with working SMTP credentials and verify delivery on staging. Missing configuration or a rejected message prevents issuance. The API returns a generic delivery error and keeps diagnostics on the server. There is no setting to bypass verification in the PHP API.
- Deploy the PHP backend and rebuilt `dist/` together. Older clients cannot create accounts until updated. No database migration is needed for this change on the repository schema.
- Keep PHP session files private. Use a session handler with locking and shared storage across web workers, or keep each session on one server. Serve the site and API through HTTPS. Confirm the host sees the correct client IP for rate limits.
- Existing accounts retain their email addresses. This change cannot establish historical ownership. See [account recovery](account-security.md) for the separate confirmation process when changing an address.
- Google signup continues to require a verified email from Google. The offline Vite demo with `VITE_USE_API=false` creates browser-only accounts without email delivery.

## API contract

Both POST requests require the same session cookie and an `X-CSRF-Token` from `GET /auth/me`.

1. Send `{ "email": "person@example.test" }` to `POST /auth/register-code`. The API reserves a send attempt before contacting SMTP. The allowance is three per normalized email address and ten per network address in a rolling hour, with at least 60 seconds between sends for the same email. The same limits apply to failed deliveries. A throttled response includes `Retry-After`.
2. Successful delivery returns HTTP 200 with empty data for both new and existing addresses. The session stores the exact trimmed address, a code hash, its deadline and the remaining attempts. SMTP failure returns HTTP 503 without issuing a code.
3. Send `name`, `email`, `phone`, `password`, `role` and `emailCode` as JSON to `POST /auth/register`. Keep the six digits as a string. A missing, expired or incorrect code returns HTTP 422. The fifth wrong guess returns HTTP 429 and invalidates the code. Verification consumes the code before the database uniqueness check. A verified duplicate returns HTTP 409. Success returns HTTP 201 with the signed-in user and a fresh CSRF token.

## Local checks

Run the API suite with Docker and Bash. It creates a private PHP and MariaDB fixture with captured mail and no published ports.

```sh
bash tests/run-account-security.sh
```

The signup tests cover expiry, session and address binding, CSRF, single use, reissuance, delivery failure, retry limits and concurrent sends. The existing recovery and booking tests register their accounts through the same mailbox flow.

For the browser check, install the project's npm dependencies, Python Playwright and Chromium. The following command starts a separate disposable fixture. It binds PHP and Vite to loopback, simulates HTTPS termination in the fixture router and reads mail inside the PHP container.

```sh
bash tests/run-account-security.sh --signup-ui
```

This check covers password signup on mobile and desktop layouts, correction of an incorrect code, resending after the one-minute cooldown and the offline demo. Real SMTP, Google sign-in and HTTPS termination require separate staging checks.
