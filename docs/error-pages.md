# RoomEase error pages and maintenance

Open `/403`, `/404`, `/500` or `/503` to preview the four pages. When installed in a subfolder, include it in the URL, for example `/RoomeaseV2/404`. These preview routes do not change account permissions or enable maintenance.

| Status | When it appears | Recovery |
| --- | --- | --- |
| 403 | A signed-in user opens the other role’s dashboard or an admin opens a super-admin page. | Return to the account’s own dashboard. Signed-out visitors still go to Login. |
| 404 | The address is unknown or the requested listing, room or admin record is missing. | Use the home, dashboard or listing link. Missing records keep the surrounding navigation. |
| 500 | A React route crashes, a lazy page fails to download, the built HTML is missing or PHP encounters an unexpected exception. | Reload or return home. Check server logs for PHP failures. The page omits exception details. |
| 503 | Maintenance is active or a service is temporarily unavailable. | Try again later. The PHP maintenance response includes `Retry-After: 300` in seconds. |

## Rollout

Deploy the root `.htaccess`, `index.php`, **page-routes.json**, updated `backend/` and the complete rebuilt `dist/` together. No schema change is required for the error pages. Keep the existing database and private settings. PHP needs read access to the manifest. The React site uses the saved theme and respects reduced motion. The standalone PHP fallback works without JavaScript, React assets or a database.

For planned maintenance set `ROOMEASE_MAINTENANCE=1` in the root `.env` or the PHP host environment. A host variable overrides the file. The website and admin login/dashboard show the standalone page. The API returns JSON with code `maintenance`. Existing tabs can retain unsaved forms. Admin sign-out and separate admin AJAX endpoints retain their own behavior. This setting does not lock the database or pause other processes.

Set the value to `0` to resume. Restart the PHP service if required by your host for environment changes. Check the homepage, a protected dashboard and `backend/api/auth/me` after recovery.

## HTTP behavior

- The PHP page server checks URL structure before serving React. It consults an existing dashboard session without changing it. Sign-in and remember-me restoration remain the API’s responsibility. The API still checks every protected request.
- Client-side navigation cannot change the HTTP status of a document already loaded. A valid dynamic route such as `/rooms/:listingId` can initially return 200. React shows the missing-resource screen if the catalog has no such listing. Individual API resource requests return their own statuses.
- The Vite development and preview servers handle HTML status requests. Vercel serves the static app with the rules in `vercel.json`. Static hosting cannot inspect PHP sessions. A protected page may initially return 200 before React displays 403. Configure the external PHP routes described in the README for a split deployment. Enable maintenance at the hosting layer too if every static document must return HTTP 503.
- A failed initial session check keeps a protected URL in place. Later polling failures preserve the active screen. A host’s generic 404 cannot confirm a listing deletion. Only success or the API’s `listing_missing` response can remove it from the local list.

## Verification

Run `node --test tests/*.js tests/*.mjs`, `bash tests/run-account-security.sh`, `npm run lint` and `npm run build`. The PHP suite uses Docker and a disposable database. When adding a page, update the React routes, `page-routes.json`, the matching Vercel rule and the route tests together.

1. Open a broken address and each preview URL directly. Inspect the document status, keyboard focus, recovery links, narrow screens, dark theme and reduced motion.
2. Open a landlord URL from a boarder account and the reverse. Check the dashboard link goes to the current account. Sign out and repeat to confirm Login still opens.
3. In staging, check an unknown admin page, a missing listing and a restricted admin action. Confirm 404 or 403 and verify the session still works.
4. In an isolated environment, simulate an unavailable page bundle, missing build or maintenance. Verify safe 500/503 screens and JSON API responses. Repeat from the actual installation folder.
