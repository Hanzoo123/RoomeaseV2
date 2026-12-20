# RoomEase

Read the [security release guide](docs/security-release.md) and [verification checklist](docs/security-checklist.md) before deploying this branch.

Find and manage boarding houses in Baybay City. Two parts:

- **The website** (React + Tailwind CSS 4): a public site where anyone can **Find a Place to Stay** without an account, sign-in and sign-up with password reset, and full dashboards for **boarders** and **landlords**. Boarders can browse, use "near me", the map and compare, reserve, review and chat. Landlords manage listings with house rules and bills, availability, requests and analytics, and can chat too. Light and dark mode.
- **The admin panel** (AdminLTE 4.10.5 + PHP + MySQL, for WAMP64) for **admins** and **super admins**: listing review, boarders and landlords, reports with exports, contact inbox, and for super admins, admin accounts and the activity log.
- **The API** (PHP + MySQL, `backend/api/`) that the website uses. So far it handles:
  - accounts: sign-up, sign-in, "Remember me", profile and photo, password change and reset;
  - the public listings on Find Place to Stay and the room pages, including each room's own rent and free slots;
  - landlords' own listings: adding one (with its rooms and photos) sends it to the admin panel's review queue, the admin's reason shows when it is sent back, and saving it resubmits it;
  - reservations: a boarder requests a particular room, the landlord approves (taking a bed) or declines with a reason, and each sees the other's answer in their own browser;
  - saved listings, reviews (after an approved stay) and landlord replies;
  - messages between boarders and landlords (an open chat shows a reply within a few seconds), notifications, and the Contact Us form, which lands in the admin panel's inbox.

  [Configure email](#email-for-signup-recovery-and-notifications) for sign-up verification, password recovery and notifications. [Going live](#going-live) covers production setup, creating a super admin, removing demo data and daily backups.

It follows the PHP version of RoomEase ([Hanzoo123/Roomease](https://github.com/Hanzoo123/Roomease)): same room types, the same public menu (Home · Find Place to Stay · About Us · Contact Us), the same listing review states and the same password rules.

| Landing page | Find Place to Stay (no account needed) | Boarder dashboard |
| --- | --- | --- |
| ![Landing page](docs/screenshots/landing.png) | ![Find Place to Stay](docs/screenshots/find-place.png) | ![Boarder dashboard](docs/screenshots/boarder-dashboard.png) |
| **Browse on the map** | **Landlord dashboard** | **Analytics** |
| ![Map view](docs/screenshots/browse-map.png) | ![Landlord dashboard](docs/screenshots/landlord-dashboard.png) | ![Analytics](docs/screenshots/analytics.png) |
| **Admin panel (AdminLTE)** | **AdminLTE listing review** | **Dark mode** |
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) | ![Admin listing review](docs/screenshots/admin-review.png) | ![Dark mode](docs/screenshots/landlord-dashboard-dark.png) |

## Run it

### On WAMP64 (no Node.js needed)

1. Put the project folder in `C:\wamp64\www` (e.g. `C:\wamp64\www\RoomeaseV2`, or `RoomeaseV2-main` from the ZIP download) and start WAMP.
2. In phpMyAdmin (http://localhost/phpmyadmin), import `database/roomease.sql` to initialize a new database. The website and admin panel share it. For a local demo, select the new `roomease` database and import `database/demo-data.sql` afterward.
3. Open the website at **http://localhost/RoomeaseV2/** (use your folder's name). The built site is already in `dist/`, and `index.php` with `.htaccess` serve it from whatever folder it's in.

Website accounts in the optional local demo import:

| Role | Email | Password |
| --- | --- | --- |
| Boarder | `maria@roomease.ph` | `Boarder#2026` |
| Landlord | `juan@roomease.ph` | `Landlord#2026` |

More landlords for testing: `rosa@roomease.ph` and `ramon@roomease.ph` (password `Landlord#2026`). Rosa has a listing that was sent back for changes; Ramon has one waiting for review.

If you change anything in `src/`, run `npm run build` to update `dist/`; WAMP then shows the new version.

**Updating an existing database from the previous main branch?** Export and verify a backup first.
In phpMyAdmin, select your existing RoomEase database and import **[upgrade-tailwind.sql](database/upgrade-tailwind.sql)**.
The upgrade creates any missing reservation pricing and appearance tables. You can repeat it after
a partial import, including error `#1044` on the previous script. No extra database permissions are needed
for system metadata. Existing bookings keep their history without inventing a past quote.

Check the results even if phpMyAdmin shows a green success banner. Expect **4 room fields**,
**5 reservation_terms fields** and **7 user_appearance fields**. To check again, run the last three
`SHOW COLUMNS` queries in the SQL tab. A note that a column or table already exists is normal.

The previous main schema has all four room fields. For older installations, MariaDB 10.0.2+ can add
missing fields automatically. If you see fewer than four, check the database version with `SELECT VERSION();`.
On MariaDB, clients that strip executable comments can run [the room-only repair](database/upgrade-room-options.sql).
On MySQL, run `php backend/tools/upgrade-room-options.php` from a configured command line with database access.
Repeat the checks afterward. The room-only repair does not create the two new tables.

Do **not** import the full `database/roomease.sql` on a live system. It replaces existing data.

### Email for signup, recovery and notifications

**Password signup requires working SMTP.** The PHP API creates the account only after the applicant enters the six-digit code sent to their address. Codes expire after ten minutes or five incorrect attempts. See [email verification at signup](docs/signup-security.md) for resend limits, the API contract and automated tests.

Once Gmail is set up, RoomEase emails:
- **reset codes** for "Forgot password";
- **landlords**, when a boarder requests one of their rooms (with the room, move-in date and the boarder's message);
- **landlords**, when an admin approves, sends back (with the reason), removes or restores their listing;
- **boarders**, when a landlord approves their request (with the landlord's number) or declines it (with the reason), including when the landlord deletes the listing;
- **boarders**, when a landlord messages them (with the message and a Reply link): once until they read the chat, and not while they have it open.

The **Email updates** setting controls notification emails. Emails about reservations also use **Reservation updates** for boarders or **New reservation requests** for landlords. The same settings control reservation notifications on the website and are saved in MySQL. If people open email links on other devices, set `ROOMEASE_SITE_URL` in `.env` to the public site address.

“Forgot password” sends a 6-digit code to the account’s email address. The browser confirmation is generic. Use the mail log to diagnose delivery failures.

1. In your Google Account, turn on 2-Step Verification, then create an **App Password** (Security → 2-Step Verification → App passwords). It's 16 letters; your normal Gmail password won't work.
2. In the project folder, copy `.env.example` to `.env` and set:

   ```
   ROOMEASE_MAIL_USERNAME=you@gmail.com
   ROOMEASE_MAIL_PASSWORD="abcd efgh ijkl mnop"
   ROOMEASE_MAIL_PORT=587
   ```

   These are the same names as in the first RoomEase project's `.env`, so those lines can be copied as they are. Port 465 (the default) also works. `.env` is ignored by git and the web server refuses to serve it, so the App Password stays on your computer.
3. Check it from a Command Prompt in the project folder, with WAMP's PHP (your version number may differ):

   ```
   C:\wamp64\bin\php\php8.2.13\php.exe backend\tools\send-test-email.php you@example.com
   ```

   It says **Sent**, or what to fix (a wrong App Password, a blocked port, or PHP not trusting Gmail's certificate, which `ROOMEASE_MAIL_CA_BUNDLE` solves). Then try "Forgot password" on the sign-in page.

For local end-to-end testing, use an account whose inbox you control or a private SMTP test mailbox that supports TLS and `AUTH LOGIN`. Use `ROOMEASE_MAIL_HOST`, `ROOMEASE_MAIL_PORT`, and the mailbox credentials to configure it. `ROOMEASE_MAIL_CA_BUNDLE` can point to its trusted test CA. Keep that mailbox and its mail outside the public site.

`backend/logs/mail.log` records the recipient, time, and delivery result. The database settings can go in `.env` too (`ROOMEASE_DB_HOST`, `_NAME`, `_USER`, `_PASS`).

### Continue with Google

The sign-in and sign-up pages offer **Continue with Google** once these are in `.env` (the same names as in the first RoomEase project's `.env`, so those lines can be copied):

```
ROOMEASE_GOOGLE_CLIENT_ID=000000000000-xxxxxxxx.apps.googleusercontent.com
ROOMEASE_GOOGLE_CLIENT_SECRET=your-client-secret
```

1. In the [Google Cloud console](https://console.cloud.google.com/apis/credentials), open your OAuth client (type **Web application**) and add this under **Authorized redirect URIs** (with your folder's name):

   ```
   http://localhost/RoomeaseV2/backend/api/auth/google/callback
   ```

   It's the same while developing with `npm run dev`. If Google says `redirect_uri_mismatch`, its error details show the address the site sent: add exactly that one. Through ngrok, also add the `https://…ngrok…/RoomeaseV2/backend/api/auth/google/callback` address (Google accepts plain `http://` only for `localhost`).
2. While the OAuth consent screen is in **Testing**, only the Google accounts listed under **Test users** can sign in. Add yours, or publish the app.

How it works for people:
- **New to RoomEase:** after Google, they choose Boarder or Landlord, give a mobile number and agree to the terms (the same as signing up).
- **Existing accounts** link to Google after Google confirms the address. Some accounts predate email verification, so linking invalidates the previous password. The owner can set a new one with **Forgot password**.
- **Admins** keep signing in to the admin panel with their password. Deactivated accounts can't use Google either.

The client secret stays on the server: the browser only ever sees the client ID. If PHP can't check Google's certificate, the same `cacert.pem` as for Gmail works (`ROOMEASE_GOOGLE_CA_BUNDLE`, or it uses `ROOMEASE_MAIL_CA_BUNDLE`).

### Going live

Before other people use RoomEase (on your network, through ngrok, or on a host), run these from a Command Prompt in the project folder. `php` below means WAMP's PHP, e.g. `C:\wamp64\bin\php\php8.2.13\php.exe`.

1. Set `ROOMEASE_ENV=production` in `.env` on the deployed server. PHP writes error details to `backend/logs/php-errors.log`.
2. For a fresh installation, import `database/roomease.sql` to initialize the database. For an existing installation, retain its database and apply any documented upgrades.
3. Run `php backend/tools/create-super-admin.php` to provision a unique super admin. Sign in and replace the temporary password when prompted.
4. For an existing installation with demo data, run `php backend/tools/remove-demo-data.php` to preview what it will remove. Run it with `--yes` after checking the preview. The tool requires a separate super admin and creates a backup before removing demo records.
5. Configure and test email, then make `php backend/tools/go-live-check.php` a required release step. A nonzero exit blocks the release. The checker requires a unique super admin and a database free of demo accounts.
6. **Back up every day:** `php backend/tools/backup-database.php` saves the database, and the uploaded photos as a zip, in `backend/backups/` (the newest 30 are kept). To make it daily, open Task Scheduler → Create Basic Task → Daily → Start a program: WAMP's `php.exe`, with the argument `backend\tools\backup-database.php` and "Start in" set to the project folder. Copy the backups to a USB drive or a cloud folder now and then.
   - **Restoring:** phpMyAdmin → Import → choose the `.sql` file; then unzip the photos zip into `backend/`.
7. **HTTPS:** if people reach it from other devices, serve it over HTTPS (ngrok gives you an `https://` address). Sign-in cookies then become secure-only by themselves.

`.env`, `backend/tools/`, `backend/logs/` and `backend/backups/` can't be opened from a browser, and the site sends basic security headers and shows no folder listings (`.htaccess`).

See the [security checklist](docs/security-checklist.md) for the security review findings and verification steps.

### InfinityFree deployment

The **RoomEase InfinityFree** workflow tests and builds pushes to `main` on GitHub Actions.
It expects an existing HTTPS installation with the root `index.php`, `dist/index.html`,
`backend/api`, `backend/admin` and `backend/lib` in place.

1. Under **Settings → Secrets and variables → Actions**, set repository secrets
   `FTP_SERVER` (hostname only), `FTP_USERNAME` and `FTP_PASSWORD`. Set the repository variable
   `FTP_SITE_ROOT` to the site's absolute FTP folder, such as `/htdocs`.
2. Back up the site. In **Actions → RoomEase InfinityFree → Run workflow**, select `main`
   and leave upload unchecked to test the FTPS connection and folders without writing.
3. Run again with upload checked for a one-time release. Set the repository variable
   `AUTO_DEPLOY` to `true` to publish successful builds automatically. Set it to `false` to pause.
4. Check the **deploy** job for upload success. Verify sign-in, listings and the admin dashboard.

FTPS updates files in place. It publishes the built assets, API, shared libraries, admin application
and `page-routes.json` before `dist/index.html` and the root `index.php`. It leaves both config folders,
`.env`, uploads, logs, tools and backups alone. It replaces root `.htaccess` only if it matches the
unmodified rules from `6328c95`. If the deploy job warns about custom or unreadable rules, compare
the dotted HTML URL fallback in [the current rules](.htaccess) with your host’s rules before merging it manually.
If interrupted, rerun the latest release. Review obsolete files manually because the workflow never deletes them.

**Database and rollback for the Tailwind release**

- FTPS does not run SQL. Apply the [upgrade](database/upgrade-tailwind.sql) separately and verify the results.
  On the site, save and reload an appearance setting, check an existing reservation and open a listing directly.
- To check the upgrade locally with Docker and the original Git history, run `bash tests/run-tailwind-upgrade.sh`.
  After building, run `python3 tests/deploy-manifest.py` for an offline upload simulation.
- The branch `backup/main-before-shaddesign445-6328c95` preserves the previous application code.
  For an immediate rollback of this merge, revert the merge with `git revert -m 1 <merge-commit>`
  on a branch from main, test and release it. The old uploader skips root files, so restore
  the earlier root `index.php` and any changed rewrite rules from the pre-release site backup too.
  Keep the additive database changes in place. Restoring an older database can discard newer bookings.

### Error pages and maintenance

See [Error pages and maintenance](docs/error-pages.md) for the four status pages, rollout files and checks. To temporarily pause the PHP site, set `ROOMEASE_MAINTENANCE=1` in the root `.env`. Set it back to `0` to resume.

### Vercel frontend

The checked-in `vercel.json` builds the React frontend and serves direct links such as `/rooms` and `/rooms/sunrise`. The PHP API, admin panel, uploaded photos, and MySQL run on your PHP hosting. Vercel cannot reach a backend running only at `localhost` on your computer. While the API is unavailable, Browse shows a retry message.

The simplest full deployment serves the built frontend and PHP together from an HTTPS PHP host. To keep the frontend on Vercel, deploy the PHP app on a public HTTPS origin and insert these two entries into the `routes` array in `vercel.json` immediately after `{"handle":"filesystem"}`, before the backend exclusion. Replace the example origin and folder with your PHP deployment address. These entries use the same route syntax as the status rules.

```json
[
  { "src": "/backend/api/(.*)", "dest": "https://php.example.org/RoomeaseV2/backend/api/$1" },
  { "src": "/backend/uploads/(.*)", "dest": "https://php.example.org/RoomeaseV2/backend/uploads/$1" }
]
```

Set `VITE_ADMIN_URL` in Vercel to the HTTPS URL of the PHP admin panel and redeploy. Keep database and email credentials on the PHP host. Verify that `/backend/api/listings/catalog` on the Vercel address returns RoomEase JSON, then check Browse and sign-in. If you enable Google sign-in, verify its registered callback and return URL for the deployment. [PHP production setup](#going-live)

### While developing (React with live reload)

```bash
npm install
npm run dev
```

Open http://localhost:5173. Keep WAMP running: the dev server sends the API (`/backend/…`) to WAMP. It expects the project at `http://localhost/RoomeaseV2/`; if your folder is named differently, copy `.env.example` to `.env.local` and set `ROOMEASE_WAMP_URL`.

Production builds use the PHP API and the same database as the admin panel. For offline development with `npm run dev`, set `VITE_USE_API=false` in `.env.local`. Accounts then stay in the browser like the first prototype, and the demo passwords are `boarder123` and `landlord123`.

Other scripts: `npm run build` (updates `dist/`, the version WAMP serves) and `npm run lint`.

### The admin panel (AdminLTE on WAMP64)

1. Clone this repository into `C:\wamp64\www` (so the folder is `C:\wamp64\www\RoomeaseV2`) and start WAMP.
2. Import `database/roomease.sql` and optionally `database/demo-data.sql` for local demo accounts. To provision your own administrator, run `php backend/tools/create-super-admin.php`.
3. Open http://localhost/RoomeaseV2/backend/admin/. The optional local demo includes these accounts:

| Role | Username (or email) | Password |
| --- | --- | --- |
| Super Admin | `superadmin` (`superadmin@roomease.ph`) | `Superadmin#2026` |
| Admin | `admin` (`admin@roomease.ph`) | `Admin#2026` |

The website's sign-in page links to the admin panel ("Admin or super admin?"), and `/admin` redirects there. On WAMP it finds the panel by itself; with `npm run dev` it follows `ROOMEASE_WAMP_URL`.

Website accounts and the admin panel share MySQL: someone who signs up on the website appears under **Boarders & Landlords**, and deactivating them there signs them out of the website within a minute. Listings are shared too: a landlord's new listing appears under **Listings > In review**, and approving it, sending it back with a reason or removing it shows on the website. Reservations made on the website appear in the admin panel's reports and on each boarder's page, a Contact Us message appears in the **Contact Inbox**, and the admin panel's decisions on a listing reach the landlord's notifications.

## Features

**Everyone (no account needed)**
- Public site with the PHP version's menu: **Home · Find Place to Stay · About Us · Contact Us**, plus Privacy Policy and Terms & Conditions
- **Find Place to Stay**: the full browse page, room pages, map and compare, open to guests. Saving, reserving, reviewing or messaging asks them to sign in, then brings them back to the same room
- Landing page with search, "lowest rent with a free slot", **room type tiles** (Single Room, Private Room, Double Sharing, Bed Spacer, Dormitory), top-rated rooms, areas, FAQ
- **Contact form** that goes to the admin's inbox (with a bot trap and a limit of 3 messages an hour per email)
- **Forgot password** with an emailed 6-digit code (valid 10 minutes, 5 tries)
- Password checklist on sign-up, settings and reset (8+ characters, upper and lower case, a number, a symbol), and Philippine mobile number checks
- Light / dark mode, remembered per browser; toasts, page fade-ins and loading placeholders

**Boarders**
- Browse with filters (area, rent, room type, amenities, availability, **who can stay**) and sorting, in a **grid or on a map** with price pins
- **Near me**: uses the browser's location (kept on the device) to sort by distance, with a **within 500 m / 1 / 2 / 5 km** filter measured from VSU, the town center or you
- Room details with a **photo carousel**, **Living here** (curfew, minimum stay, visitors, cooking, pets, payment), **What's included** (bills), **House rules**, **Worth asking the landlord** (one tap sends the question as a message), **Copy number**, **Copy link**, and a location map with **Show my location** and **Get directions**
- See the landlord's reason when a request is declined
- **Ratings & reviews**: only boarders with an approved stay can review; edit or delete your own
- **Compare** up to 3 rooms side by side, with the best value in each row highlighted
- **Messages** with landlords, reservation requests, favorites, recently viewed, notifications

**Landlords**
- Dashboard with stats and **charts** (requests per month, request status); full **Analytics** page with occupancy, approval rate, average rating, views per property and a performance table (each chart has a table view)
- Add/edit listings with **several rooms** (each with its own type, rent and beds), **up to 5 photos**, a **map pin**, **stay terms**, **house rules** and **bills included**
- **Room availability** per room: beds taken, and open or closed
- Listing states as the admin sets them: **In review → Live**, or **Needs changes** with the admin's reason. Editing a sent-back listing resubmits it
- Approve/decline reservation requests (with an optional reason the boarder sees), **reply to reviews**, and **message boarders**

**Admins and super admins** (AdminLTE panel, `backend/admin/`)
- Uses AdminLTE 4.10.5 with Bootstrap 5.3.8, saved theme and accent settings, and local assets. jQuery supports DataTables 1.13.11 with Bootstrap 5 adapters, Responsive 2.5.1, Buttons 2.4.3 (Copy / CSV / Excel / PDF / Print), Toastr and form handlers.
- **Dashboard**: listings waiting for review (oldest first), site totals, new contact messages; super admins also see recent activity
- **Listings**: In review / Live / Needs changes / Removed tabs. Approve, **send back with a reason**, **remove** (hidden, not deleted) and restore. Each one notifies the landlord. Every listing has a review page with a checklist, its rooms, stay terms, bills, house rules, the landlord's details and its history
- **Boarders & Landlords**: deactivate (with a reason) and reactivate; account pages show listings or reservation requests
- **Reports**: charts (requests per month, rooms by type, new accounts, listings by area) and exportable tables of listings, reservations and accounts
- **Contact Inbox** for messages from the Contact Us page
- **Super admins only**:
  - **User Management**: view, add and edit admin accounts. A new admin picks their own password at first sign-in
  - **Activity Log** of approvals, removals, account changes and sign-ins
- Built-in safeguards:
  - only admin roles can sign in
  - sign-in is throttled after wrong tries
  - every form carries a CSRF token
  - a super admin can't lock themselves out

## Try these demos

- **Guest to boarder:** signed out, open **Find Place to Stay**, try **Near me**, open a room and tap a question under *Worth asking the landlord*. Sign in as Maria and you land back on that room; tap it again and the question is waiting in Messages.
- **Listing review (admin panel):** sign in to the AdminLTE panel as `admin`, open **Listings → Review Queue**, and approve *Riverside Dormitory* or send *Mountain View Bedspace* back with a reason. Then sign in as `superadmin` and open **Activity Log** to see it. (The website shows the result once it's connected to the API; see BACKEND_PLAN.md.)
- **Reservation flow:** as Maria, open a room and send a reservation request. Log out, sign in as Juan, approve or decline it (with a reason) under **Reservation Requests**, then sign back in as Maria to see the result.
- **Forgot password:** request a code for an account whose mailbox you control. For a seeded address, use a private SMTP test mailbox that captures the message locally.
- **Review:** as Maria, open **Green Haven Residences** (she has a past stay there) and rate it.
- **Live chat in two tabs:** in tab 1 sign in as Maria with **Remember me unchecked**; in tab 2 sign in as Juan the same way. Messages sent in one tab appear in the other right away.
- **Compare:** tap the scale icon on 2–3 room cards, then **Compare** in the tray at the bottom.

## Project structure

```
backend/
  config/database.php        MySQL settings for the admin panel and the API (WAMP: root, no password)
  lib/validation.php         password, phone and email rules shared by the admin panel and the API
  api/                       JSON API for the website
    index.php                router: every /backend/api/… address and the function that answers it
    lib/                     JSON helpers, database, sessions, CSRF, "Remember me", sign-in limits
    routes/                  auth.php (sign-up, sign-in, reset), me.php (profile, photo, password)
  uploads/                   photos uploaded through the API (not in git)
  admin/                     AdminLTE admin and super admin panel (PHP)
    index.php                sign-in
    dashboard.php            page router (?page=…), with who may open each page
    config/conn.php          MySQL connection (settings from backend/config/database.php)
    includes/                head, navbar, sidebar, footer, helpers, moderation actions
    content/                 the pages: home, listings, view_listing, accounts, inbox, reports,
                             profile; super admin: view_users, add_user, update_user, activity
    dist/, plugins/          AdminLTE 4.10.5 files the pages use
database/
  roomease.sql               MySQL schema and shared reference data
  demo-data.sql              Optional accounts, listings, and activity for local demos
src/
  App.jsx                    routes (each page lazy-loaded): public site, auth, and role-protected dashboards
  tailwind.css               Tailwind theme, layers, utilities and responsive breakpoints
  index.css                  Role colors, dark mode, app styles
  api/client.js              calls the PHP API (JSON, CSRF token, readable errors)
  config/                    navigation, the site's base path, API settings (VITE_USE_API)
  context/
    AuthContext.jsx          accounts: picks the API version or the in-browser demo version
    ApiAuthProvider.jsx      sign-in, sign-up, profile and password reset through the API
    DataContext.jsx          stand-in backend: listings, reservations, reviews, messages, notifications, contact form
    SitePaths.jsx            room links for the public site vs. the boarder dashboard; guest sign-in prompts
    ThemeContext.jsx         light / dark mode
    ToastContext.jsx         confirmation pop-ups
  data/mockData.js           seed data (dates are relative to today), room types, geo helpers
  data/validation.js         email, phone and password rules (same as the PHP version)
  data/storage.js            safe localStorage helpers
  data/images.js             in-browser photo resizing
  components/
    auth/                    shared sign-in / sign-up layout, password checklist
    charts/                  Chart.js charts and the numbers behind them
    illustrations/           SVG house, room and street scenes
    layout/                  sidebar, top bar, dashboard shell, public site layout
    listings/                room card, listing row, listing status, stay terms, filters, photo gallery, compare
    map/                     Leaflet map, the Browse map view, and the "near me" location hook
    reservations/            reservations table and review dialog
    reviews/                 stars, rating badge, reviews section
    ui/                      cards, badges, tabs, modal, form fields, skeletons, logo, avatar, copy button
  pages/
    Landing.jsx, Login.jsx, Signup.jsx, ForgotPassword.jsx, NotFound.jsx
    public/                  About, Contact, Privacy Policy, Terms & Conditions
    boarder/                 dashboard, browse, room details, compare, reservations, favorites
    landlord/                dashboard, listings, listing form/view, availability, requests, analytics
    shared/                  messages, notifications, profile, settings
```

## Notes

- **What's in MySQL so far:**
  - accounts, profiles and password hashes. New passwords use Argon2id when supported by PHP and bcrypt otherwise.
  - the public listings: approving, removing or restoring a listing in the admin panel shows on Find Place to Stay the next time the page is focused, or within a minute;
  - landlords' own listings, rooms and photos (saved in `backend/uploads/listings/`);
  - reservations, saved listings, reviews and replies. Another browser sees a change when its tab regains focus, or within a minute;
  - messages, notifications and Contact Us messages.

  The browser keeps the compare list and recently viewed rooms. Notification settings are saved in MySQL. Sign-up codes, password reset codes and notification emails require SMTP.
- **Reset a disposable local demo:** reimport `database/roomease.sql`, which replaces the database tables, then import `database/demo-data.sql` for sample records. In offline demo mode (`VITE_USE_API=false`), Settings → *Reset demo data* resets the browser’s demo records.
- **Maps** use free OpenStreetMap tiles, so they need an internet connection. Pin locations are approximate. If tiles can't load, the pins still show.
- **Photos:** landlords can upload up to 5 photos per listing. The browser shrinks them first; the API checks each one, re-draws it with PHP's GD extension and saves it in `backend/uploads/listings/`. In demo mode (`VITE_USE_API=false`) they are kept in the browser, which holds roughly 5 MB. Without photos, illustrations are shown.
- **Serving the site:** on WAMP, `.htaccess` sends app routes to `index.php`, which serves `dist/index.html` with the site folder filled in and keeps source and configuration files private. The [Vercel setup](#vercel-frontend) covers frontend-only hosting.

- **AdminLTE** (MIT licence) is included under `backend/admin/dist` and `backend/admin/plugins`. Only the files the pages load were copied; the rest of the template's plugins can be added from the original AdminLTE download if a page needs one.

See [PLAN.md](PLAN.md) for what has been built so far, and [BACKEND_PLAN.md](BACKEND_PLAN.md) for the PHP + MySQL backend.

### Move-in and move-out

In **Landlord → Manage Rooms → Edit room**, use the approved reservation to record arrival or departure. Approval holds a bed. Recording arrival enables roommate visibility. Recording departure releases the bed and keeps the reservation in the boarder's history. My Room refreshes on focus and during its regular refresh interval.

Existing approvals keep their recorded inventory until the landlord confirms a stay. The PHP API creates the additive `room_stays` table on first use with an existing database. The database account needs permission to create that table once. New installations include it in the schema.

### Reservation prices

Each new request records the monthly rent and move-in charges the boarder reviewed. If any amount changes before submission, the API returns HTTP 409 with `terms_changed`. Review the updated figures and send the request again. Earlier reservations without a recorded quote show the current listing price.

See the [boarder and landlord fixes, screenshots and rollout checklist](docs/boarder-landlord-fixes.md).

Deploy the rebuilt frontend and PHP API together. The API creates `reservation_terms` on first use. If the database account lacks `CREATE` permission, run only the `CREATE TABLE IF NOT EXISTS reservation_terms` statement from [database/roomease.sql](database/roomease.sql) with a migration account before deployment. **Do not import the full schema into an existing database.** It drops existing tables.
