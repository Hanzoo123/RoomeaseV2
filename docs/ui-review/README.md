# RoomEase design review

**Candidate** `ui/team-release` → `feature/tailwind-site` · **Baseline** `23a856e1ab6bac7816176d672d553016715845ca` · **Demo** 15 December 2026, Manila

Review the combined candidate for integration. It contains all eight task branches, their shared-file resolutions and one rebuilt root `dist/`. Each smaller PR isolates a task against the same baseline. Use the combined PR for merging so the individual diffs do not overwrite one another. Team approval is still required before release. No changes to `main`, PHP, permissions, database or pricing rules.

## Editable tracker

These are agent assignments and independent agent reviews. No human sign-off has been recorded. Update the owner or reviewer here if a teammate takes over.

| Task | Owner | Reviewer | Review | Evidence |
| --- | --- | --- | --- | --- |
| 01 · Typography and spacing | Integration | Feedback | [#1](https://github.com/Hanzoo123/RoomeaseV2/pull/1) | [Examples and checks](#task-01) |
| 02 · Boarding house cards | Listings | Navigation | [#2](https://github.com/Hanzoo123/RoomeaseV2/pull/2) | [Comparison](#task-02) |
| 03 · Mobile navigation | Navigation | Integration | [#3](https://github.com/Hanzoo123/RoomeaseV2/pull/3) | [Header and drawers](#task-03) |
| 04 · Room details and reservations | Booking | Listings | [#4](https://github.com/Hanzoo123/RoomeaseV2/pull/4) | [Quote and request](#task-04) |
| 05 · Dashboard hierarchy | Dashboards | Booking | [#5](https://github.com/Hanzoo123/RoomeaseV2/pull/5) | [Both roles](#task-05) |
| 06 · Dark mode and contrast | Contrast | Dashboards | [#6](https://github.com/Hanzoo123/RoomeaseV2/pull/6) | [Color checks](#task-06) |
| 07 · Interaction feedback | Feedback | Contrast | [#7](https://github.com/Hanzoo123/RoomeaseV2/pull/7) | [Retry and confirmation](#task-07) |
| 08 · Homepage motion | Integration | Navigation | [#8](https://github.com/Hanzoo123/RoomeaseV2/pull/8) | [Motion comparison](#task-08) |

## Combined checks

| Check | Result |
| --- | --- |
| Q1 · Find and compare | Passed as guest and boarder. Filtered to ₱3,000, switched list and map, compared two houses, followed photos, returned with price and room selection intact and tried an empty result. Checked the long-title, missing-photo and cheaper full-room cases across five widths. |
| Q2 · Request and decide | Passed in disposable demo tabs at 390 and 1440 px. Full and paused rooms could not submit. Yesterday triggered a field error. A delayed save received two submits and produced one write attempt. A failed save preserved the date and allowed retry. One pending record appeared per request in both accounts. See the receipts below. |
| Q3 · Responsive and keyboard | Passed 400 overflow checks on 40 React routes at 320, 390, 768, 1024 and 1440 CSS px in both palettes. Also checked keyboard order, focus return, Escape, reduced motion, touch, and 200% equivalent reflow at 720 CSS px with a 2× scale factor. Analytics tables and canvas panels were tested again after fixing overflow at 1024 px. |
| Q4 · Admin boundary | All 95 tracked files under `backend/admin` match the baseline. The complete backend and database diff is empty. Admin and Super Admin passed login, dashboard and reports in local PHP. Activity and Admin Accounts returned 403 for Admin and 200 for Super Admin. Original AdminLTE, Bootstrap, DataTables and Chart.js loaded without React bundles. |
| Q5 · Build | Clean npm install and production build passed. Lint had zero errors and 25 pre-existing Fast Refresh warnings. All 42 Node tests passed. Browser styles passed in Vite demo mode and on the PHP build. Direct room reload, a 404, admin redirect and both customer dashboard logins and reloads passed under `/RoomeaseV2/`. |

**Coverage limits** · Chromium 158 on Linux with simulated touch and display sizes, PHP 8.4.27 and disposable MariaDB 11.8.9. The PHP development server emulated subfolder routing. Physical phones, Safari, Firefox, Windows WAMP, production services, live map tiles and browser-toolbar zoom were not tested. Booking decisions used demo state. Slow writes and errors used local fixtures. The screenshots use fictional seed accounts and sample listings. No live customer information was used.

## Task 01

[Shared type, focus and spacing examples](../ui-foundation.md) cover page headings, section titles, card labels, form controls and monthly rent. The reviewer checked heading and price bounds on home, search and the boarder dashboard with the Inter font loaded.

| home | Before | After |
| --- | --- | --- |
| 390 px | [Open](before/01-home-390.jpg) | [Open](after/01-home-390.jpg) |
| 1440 px | [Open](before/01-home-1440.jpg) | [Open](after/01-home-1440.jpg) |

## Task 02

A full ₱2,000 room and an open ₱3,000 room shared a test property. The search result offered ₱3,000 and linked to the open room. Compared cards retained aligned price baselines. Full matches preserve the room identifier for an accurate availability explanation.

| search | Before | After |
| --- | --- | --- |
| 390 px | [Open](before/02-search-390.jpg) | [Open](after/02-search-390.jpg) |
| 1440 px | [Open](before/02-search-1440.jpg) | [Open](after/02-search-1440.jpg) |

## Task 03

The touch check used a real browser touch sequence at 390 px. Horizontal swipes advanced the deck, vertical gestures scrolled, and a tap after scrolling settled opened details. The sticky header cleared the section tabs. Escape returned focus to the site, drawer and account triggers.

| nav | Before | After |
| --- | --- | --- |
| 390 px | [Open](before/03-nav-390.jpg) | [Open](after/03-nav-390.jpg) |
| 1440 px | [Open](before/03-nav-1440.jpg) | [Open](after/03-nav-1440.jpg) |

## Task 04

Monthly rent and move-in charges appear separately. A missing charge makes the total unknown. The screenshot shows a separate seeded example with ₱4,400 due. The automated exercise used Garden Room at Demo Stay.

| Decision | Move-in | Rent per month | Due at move-in | Pending after decision |
| --- | --- | ---: | ---: | ---: |
| Declined | 22 Dec 2026 | ₱3,200 | ₱4,950.50 | 0 |
| Approved | 29 Dec 2026 | ₱3,200 | ₱4,950.50 | 0 |

Both accounts showed the same room, date and amounts. The first decision included “The room needs repairs before move-in.” The boarder could see the reason. The second approval appeared exactly once.

| booking | Before | After |
| --- | --- | --- |
| 390 px | [Open](before/04-booking-390.jpg) | [Open](after/04-booking-390.jpg) |
| 1440 px | [Open](before/04-booking-1440.jpg) | [Open](after/04-booking-1440.jpg) |

## Task 05

The boarder’s first action opened the exact pending reservation. The landlord’s dashboard showed two pending decisions and three open beds, and led to the review queue. Empty accounts went to Browse rooms and Add listing. Node checks covered active stays, expired stays, oldest-first ordering, empty inventory and alternative rooms.

| boarder | Before | After |
| --- | --- | --- |
| 390 px | [Open](before/05-boarder-390.jpg) | [Open](after/05-boarder-390.jpg) |
| 1440 px | [Open](before/05-boarder-1440.jpg) | [Open](after/05-boarder-1440.jpg) |

| landlord | Before | After |
| --- | --- | --- |
| 390 px | [Open](before/05-landlord-390.jpg) | [Open](after/05-landlord-390.jpg) |
| 1440 px | [Open](before/05-landlord-1440.jpg) | [Open](after/05-landlord-1440.jpg) |

## Task 06

[All 44 contrast measurements](../contrast.md) passed. Minimum text ratios were 5.56:1 in light mode and 5.93:1 in dark mode. Minimum control boundaries were 3.86:1 and 5.05:1. Both saved mode choices survived reload.

| filters | Before | After |
| --- | --- | --- |
| 390 px | [Open](before/06-filters-390.jpg) | [Open](after/06-filters-390.jpg) |
| 1440 px | [Open](before/06-filters-1440.jpg) | [Open](after/06-filters-1440.jpg) |

## Task 07

[Watch the favorite save, failure and retry](feedback.mp4). The fixture checked duplicate activation, delayed responses, failure recovery, keyboard and touch. A success notice follows confirmation. The reservation test also checks pending state and double submission.

| favorite | Before | After |
| --- | --- | --- |
| 390 px | [Open](before/07-favorite-390.jpg) | [Open](after/07-favorite-390.jpg) |
| 1440 px | [Open](before/07-favorite-1440.jpg) | [Open](after/07-favorite-1440.jpg) |

## Task 08

[Watch the original and revised entrance side by side](room-types.mp4). The recording samples Chromium’s animation timeline at one-third speed for inspection. The new 200 ms effect applies only to the homepage room-type photo. The link and price stayed at full opacity and a fixed position in every sampled frame. Tapping the link worked and reduced motion produced no entrance animation.

| room types | Before | After |
| --- | --- | --- |
| 390 px | [Open](before/08-room-types-390.jpg) | [Open](after/08-room-types-390.jpg) |
| 1440 px | [Open](before/08-room-types-1440.jpg) | [Open](after/08-room-types-1440.jpg) |

## Repeat the checks

From the repository root, with Node, Python Playwright and Chromium installed, run the integrated commands below.

```sh
npm ci
npm run lint
node --test tests/*.js tests/*.mjs
npm run build
git diff --exit-code 23a856e HEAD -- backend database
VITE_USE_API=false npm run dev -- --host 127.0.0.1 --port 5233
```

In another terminal run the Vite demo checks.

```sh
for check in site-styles listing-cards mobile-navigation booking-journey site-contrast responsive-views
do
  python3 tests/$check.py http://127.0.0.1:5233/ || exit 1
done
```

Restart Vite with `VITE_USE_API=true` and run `python3 tests/interaction-feedback.py http://127.0.0.1:5233/`. This check intercepts the API with fictional responses. Follow the project [setup guide](../../README.md) for a fresh PHP demo installation, then repeat `tests/site-styles.py` with the subfolder URL.

Hold release for any incorrect quote or request, unreachable action, failed build or unexpected admin change. Revert the affected change on the candidate, rebuild the root distribution and repeat the failed check before review.
