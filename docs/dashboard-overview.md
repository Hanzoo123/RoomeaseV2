# Classic × Maison dashboards

The signed-in React pages at `/boarder` and `/landlord` share the workspace navigation, search, account menu and theme controls. The PHP AdminLTE panel and public navigation are separate.

## Settings → Appearance

Both roles start with Modern Blue, System mode, default font size, comfortable spacing, expanded sidebar and animations on. The operating system’s reduced motion setting always takes priority. The sidebar collapses to icons on desktop and the mobile drawer keeps its labels.

Select an option to preview it. **Save preferences** commits changes. **Cancel** or leaving Settings discards the preview. **Reset to default** previews the defaults before saving. The header and account menu switch light or dark immediately and save only the mode. Select System again to follow the device.

Signed-in accounts use `PATCH /me/preferences` and the existing account refresh on sign-in, tab focus and periodic checks. The browser demo saves locally by account. For production, deploy the PHP changes together with the built assets. Fresh databases include `user_appearance`. Older databases create it on first save. If the application cannot create tables, apply just the `CREATE TABLE user_appearance` statement from `database/roomease.sql` before deployment. Do not reimport the full schema into an existing database.

Run `python3 tests/appearance.py http://localhost:5173` on the demo server for both roles. The disposable release suite verifies account isolation, a second browser session, quick mode switching and reset.

## Boarder

- The main card prioritizes an approved upcoming stay, followed by a current stay and then a pending request. With no active request it offers room discovery.
- The move-in checklist is a personal reminder saved by account and reservation in the current browser. Checking a task never changes a booking or messages a landlord. Clearing browser storage removes the reminders.
- The dashboard uses the terms captured when the reservation was made, falling back to listed terms for older records. Missing costs require confirmation with the landlord.
- A labeled sample stands in for a missing photo. The day and evening switch applies only to the sample cover. Uploaded photos retain their original appearance.

## Landlord

- Occupancy includes reserved beds. A closed room still contributes to total capacity, but its empty beds cannot be booked.
- Monthly rent is an estimate from approved stays marked reserved or moved in with a known rent. It excludes untracked approvals and moved-out stays. The application does not track payments.
- The chart and CSV count reservation submissions by day or month for the selected period. The CSV contains only period keys and counts.
- Search matches property name, area and address. Press Ctrl+K or Command+K to focus the search field.

## Dashboard interactions

- Discover on the boarder dashboard and Requests on the landlord dashboard move focus to the relevant section below the pinned header. Updates jumps to recent activity. The shortcuts remain visible on phones.
- Room, request and chart filters use the shared `OverviewFilters` component. Each group has one pressed button. Tab to a choice and press Enter or Space to select it. The highlight follows the selected button as labels resize.
- Dashboard page changes fade and lift the incoming content over 280 ms. The sidebar and top bar stay in place. Filters and section jumps keep the current page mounted. Room photo transitions keep their own animation. Both system and account reduced motion settings disable page animations.
- With reduced motion enabled, shortcuts jump immediately and filter highlights change without sliding. Run `python3 tests/dashboard-overview.py http://localhost:5173` against a demo server started with `VITE_USE_API=false npm run dev` to check both motion preferences.
- The top bar preserves existing filters when searching from the results page. The account menu supports arrow keys, Home, End and Escape.

## Shared workspace and pilot pages

All boarder and landlord routes use the same signed-in layout, including the original SVG logo, role label, top bar and sidebar. The top bar measures 63 px below 768 px and 71 px from 768 px, including the border. The sidebar switches to a drawer below 992 px. The room navigation measures the top bar so it can stay pinned below it.

Use the scoped variables in `src/styles/workspace.css` and `src/styles/appearance.css` for palette colors, spacing and typography. Cards use an 18 px radius, controls use 10 px, and sections have 16–24 px gaps. Use `PageHeader`, `SectionHeader`, `Tabs`, `EmptyState` and `Modal` from the shared UI, and `Collection` for the loading and retry states. Keep narrow forms inside `content-narrow`.

- My Favorites uses the selected room’s rent and availability. It prefers room and listing photos, labels sample imagery and falls back to an illustration. Sorting is local to the page. Use the heart on a recently viewed listing to save it again.
- My Boarding Houses shows the share of rooms available at each property. The sidebar reports beds taken across live properties. The status filters apply to the top bar search results, and the top bar contains the single Add listing action.
- Use the arrow keys, Home or End to change status filters. Escape closes a confirmation dialog and restores focus to its opener when still present.

## Phase 3 · Messages and accounts

Both roles use the same conversation list, notification filters, profile, photo editor and settings. Opening a conversation on a phone switches to the thread. Back restores the selected conversation and its filter. The composer follows the visual viewport when a keyboard appears. Closing dialogs returns keyboard focus to the opener.

The header and account pages read the same unread counts. A failed collection request shows a retry action instead of an empty inbox or list. On small screens only the latest routine confirmation is shown, so consecutive saves leave the next card accessible. Error alerts remain visible.

## Phase 4 · Finding and reserving a room

- Browse and My Favorites share `WorkspaceRoomCard`. Map results and comparisons use the selected room’s details. Filters stay in the URL and returning from a listing restores the results position. Up to three houses can be compared.
- The house and room pages distinguish a sample photo from an uploaded photo. The room directory, gallery, terms and reservation form share the same availability and cost labels. The room page keeps the reservation action accessible on a phone.
- My Reservations and the landlord review dialog use `RequestSummary`. A request keeps its recorded terms after a rent change. Legacy requests without snapshots display current listed amounts. An unknown amount is labeled “Ask landlord.”
- Approval sets a planned date and holds a bed. Only the landlord can record arrival or departure. A legacy approval without a tracked stay expires from the active view 30 days after its planned date. The record stays in history. Explicit bed holds remain active until resolved.

## Phase 5 · Managing properties and stays

- Listing detail, creation and editing share the property controls for location, charges, bills, terms, photos and review feedback. Manage Rooms separates capacity, reserved beds, occupied beds and beds closed to new bookings.
- The demo editor rejects a stale room snapshot after another session changes it. A manual count cannot remove a reserved or occupied bed. The PHP API remains authoritative with a database. Reload after a conflict and review the current assignments before editing.
- The request queue supports property and status filters, approval and a decline reason. Move-in keeps the assigned bed. Checkout or a no-show releases it. A closed room stays closed.
- Analytics counts unavailable **rooms**, including closed and full rooms. The overview measures taken **beds** at live properties. The two measures answer different questions. Charts and exports reflect the selected period.

### Add a listing

A new property follows four steps. Landlords can return to a completed step from the progress bar or the review summary. Existing properties keep a single editor with section links, so changing a cost or cover photo does not require repeating the setup.

| Step | What to enter | What to check |
| --- | --- | --- |
| Property | Property name, area, street address and an optional description | Use the name on the sign. Add a nearby landmark or transport stop. The initial pin is an area estimate. Tap the entrance, enter coordinates, or confirm a device location while at the property. |
| Rooms | Room names, types, monthly rent per person, capacity and beds taken | Enter one room per physical room. Duplicate similar rooms to copy pricing, capacity and move-in costs. Photos, occupants and stay history stay with the original room. |
| Terms | At least one amenity, house rules, payment methods and utilities | Choose “Ask landlord” for undecided visitor, cooking and pet policies. For a selected utility, leaving its price field blank means it is included in rent. Describe any metered or shared charges. |
| Review | Optional photos, cover choice, rent, availability and policies | Add a bright entrance photo and show sleeping spaces and shared facilities. Correct any section before submitting. A new property waits for admin approval. |

For example, a two-bed room with one walk-in at ₱3,200 per person has one available bed. One month of advance rent plus a ₱3,200 deposit and ₱0 fees totals ₱6,400 at move-in. The rent shortcut copies the current amount once. Leave unknown charges blank to avoid promising a specific total.

### Resume a draft

One new listing per landlord account is stored locally in IndexedDB, including photos and the current step. Wait for “Draft saved in this browser” before leaving. Choose **Resume draft** on My Boarding Houses or reopen Add Listing. **Start over** asks for confirmation. Successful submission clears the draft. Editing an existing listing still requires an explicit save.

Drafts stay on this browser after sign-out and do not sync to another device. Clearing browser storage deletes them. On a shared computer, submit the listing or discard the draft before leaving. If storage is blocked or full, the editor warns you and you can still submit. A stale tab cannot overwrite a newer draft.

### Manage the portfolio

- My Boarding Houses includes status filters, search and sorting. Open a property name for photos, requests, reviews and suggested fixes. Each Manage rooms link filters the inventory to that property.
- **Manage Rooms** opens in Grid view. Choose a property above the bed counts or keep All properties to compare groups. Phones and portfolios with more than four properties use a dropdown. Search by room name, room type or property.
- Select a room tile for an immediate bed count or availability change. **List** keeps the controls in each row and shows five rooms per page. Switch back to Grid to see every matching room together.
- On the landlord dashboard, **Room status** shows one live property at a time. Select a tile to jump to the highlighted room in Manage Rooms. The adjacent bed counts follow the selected property. Reservation search covers all properties and displays the first five matches.
- Inventory totals cover the selected properties, including listings still in review. The sidebar counts live properties only. Room searches and status filters narrow the results below the totals.
- Use the bed counter for walk-ins. Reserved and moved-in boarders have protected beds. Record their arrival or departure through Edit room. Turning off Taking boarders keeps existing stays.
- Confirm availability applies to the whole property, even with a search or filter active. Check all rooms before confirming.
- Add room can copy an existing room’s rates, capacity, type and move-in costs. After saving, the inventory opens on the page containing the new room. Editing a room returns to the previous inventory filters.

## Phase 6 · Reproducing the checks

Use Node and the project dependencies, Python with Playwright, and Chromium on the system path. Start the local demo in another terminal with `VITE_USE_API=false npm run dev -- --port 5173`. The browser tests use isolated test sessions and demo records.

```sh
npm run lint
node --test tests/*.test.js tests/*.test.mjs
for suite in site-styles dashboard-overview dashboard-motion workspace-pages workspace-account workspace-discovery workspace-details workspace-reservations workspace-properties listing-draft workspace-reports
do
  python3 "tests/$suite.py" http://localhost:5173 || exit 1
done
python3 tests/workspace-layout.py http://localhost:5173 /tmp/roomease-review
```

The layout check covers 13 boarder routes, 14 landlord routes and both embedded 404s in two themes at 320, 390, 768, 991, 992 and 1440 px. It checks horizontal overflow, header height, logo and canvas colors, and navigation state. The optional directory receives 390 and 1440 px viewport captures plus a results file. A separate Chromium profile checks all 29 paths at 200% browser zoom.

Run the following with Docker available. Use the default API-enabled production build and leave the generated files in place while the browser suite runs.

```sh
bash tests/run-account-security.sh
npm run build
bash tests/run-workspace-release.sh
```

The last test serves the built files through PHP with a fresh MariaDB fixture on a random local port. It checks both AdminLTE sign-ins, 403 and 404 handling, a failed favorites request and retry, and chat between independent sessions. It requests a room, approves it on a phone-sized viewport, checks the hold, terms, notification and saved checklist, then records move-in and checkout. The fixture disables mail and is removed on exit.

The browser checks use Chromium. External map tile delivery, real email delivery, physical keyboards on phones and browser-specific behavior on Safari and Firefox need separate device or staging checks before a public release.

## Keeping both dashboard branches in sync

The integration combines the Classic × Maison dashboards from `fac2edd` with the team's Tailwind release at `ed744e1`. The public listing cards keep their public layout. Signed-in users see the workspace cards. Both use the same selection, availability, favorites and reservation rules. The dashboard account menu is in the sidebar and mobile drawer.

Before starting work, fetch both remote heads. Some cloud checkouts fetch only the main branch by default.

```sh
git fetch origin refs/heads/feature/tailwind-site:refs/remotes/origin/feature/tailwind-site refs/heads/feature/classic-maison-dashboard:refs/remotes/origin/feature/classic-maison-dashboard
git rev-list --left-right --count origin/feature/tailwind-site...origin/feature/classic-maison-dashboard
```

Two zeros mean both branches point to the same commit. Prefer one shared development branch for the next round of work. If both branches have advanced, merge their fetched heads locally and resolve any source conflicts. Run the phase 6 checks above and the additional browser suites below. Rebuild the tracked distribution from the combined sources. Review the commit before updating both remote branches together.

```sh
# Run against the Vite demo with VITE_USE_API=false.
for suite in booking-journey listing-cards mobile-navigation responsive-views site-contrast
do
  python3 "tests/$suite.py" http://localhost:5173 || exit 1
done
# Run against a separate API-enabled Vite instance. This suite mocks the API.
python3 tests/interaction-feedback.py http://localhost:5233
```

From the tested integration commit, the following command updates both branches only if the remote accepts both fast-forwards. If rejected, fetch again and review any new commits before retrying.

```sh
git push --atomic origin HEAD:refs/heads/feature/tailwind-site HEAD:refs/heads/feature/classic-maison-dashboard
git ls-remote origin refs/heads/feature/tailwind-site refs/heads/feature/classic-maison-dashboard
```

Compare both returned hashes with `git rev-parse HEAD`. This is a manual release step. Later pushes to one branch can still cause the two to diverge.
