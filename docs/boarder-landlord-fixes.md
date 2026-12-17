# Boarder and landlord fixes

**RoomEase · shaddesign445 · 13 December 2026**

This release addresses the 15 findings from the [original QA report](boarder-landlord-qa.md). The tests use synthetic accounts and a disposable database. Deploy the PHP API and rebuilt frontend together.

### High priority · Booking integrity

- [x] **H1 · Stale listing edits.** Each existing room carries a revision for capacity, move-in charges, name, type and description. The server checks these revisions while holding the room locks. If another tab changed those fields, saving stops with HTTP 409. Reload the listing and reapply the intended edit. Reducing a room from two beds to one and changing the deposit survived a stale save. A second approval was blocked.
- [x] **H2 · Formatted rent.** Both editors recognize formatted whole pesos. Pasting ₱1,000.00 stored ₱1,000. Negative amounts, nonzero centavos and text such as “₱1,500 / 2 pax” fail validation. Move-in charges still allow centavos.
- [x] **H3 · Changed prices.** The server compares the displayed rent, advance, deposit and fees against the locked room. A conflict creates no reservation. The form refreshes and keeps the boarder’s date and message. Accepting the new terms and submitting again creates one request.
- [x] **H4 · Closed room links.** Opening a link for a closed room shows an explanation. When alternatives exist, the boarder must select one before submitting. In the browser test, closing Ocean left the selection empty until the boarder chose Garden.
- [x] **H5 · Reservation history.** Rooms with any reservation history cannot be deleted. Turn off **Taking boarders** to close a room. It can still appear as closed. Declined and cancelled requests stay accessible through their original links. Unused rooms remain removable.
- [x] **H6 · Cancellation alerts.** Cancelling an approved arrival as a no-show releases the hold and sends one in-app cancellation notice to the boarder when reservation alerts are enabled. The link opens the affected request. Retrying the action leaves the bed count and alert count unchanged.

### How to read the results

Checked items describe implemented behavior. The original QA report records the earlier failures. Its additional landlord listing ideas, such as whole-unit booking, are separate product proposals outside the 15 findings.

## What the boarder saw

**H3 · Price confirmation on mobile.** A boarder opened Ocean at ₱3,500. In another session the landlord saved ₱5,500. The first submission returned HTTP 409 and the reservation list stayed empty.

| After the price changed | After confirmation and resubmission |
|---|---|
| ![Updated rent and confirmation](screenshots/qa-terms-changed.png) | ![Receipt for the accepted price](screenshots/qa-terms-receipt.png) |

The boarder kept the 18 December date and “Arriving at four” message. The receipt shows **₱5,500 per month** and a separate **₱7,000 move-in total**. This test created a pending request. No payment was taken.

**When terms change** — Review the updated rent and charges, choose **Accept updated terms**, then **Request reservation**. Changing the room lets you review a different offer.

## Search, reviews and demo behavior

### Medium priority

- [x] **M1 · Compare the selected room.** Comparison keeps the room ID alongside the listing ID. A ₱5,500 single and a ₱1,700 bed spacer at the same house each stayed selected through Compare, reload and View & reserve. Old comparison entries still open.
- [x] **M2 · Availability under a budget.** Results prefer the least expensive open room matching all filters. When only full rooms match, those can still appear unless Available is selected. Both the browser and API were checked with a cheaper unavailable option.
- [x] **M3 · Return to results.** Back to browse restores the filters, display mode and scroll position. Chromium tests covered grid and map results at 390 px with Poblacion and Wi-Fi selected.
- [x] **M4 · Reviews after arrival.** New reviews require a recorded move-in. Checkout keeps eligibility. Pre-arrival and no-show reviews are excluded from ratings, reviews and highlights. Anonymous reviews and qualifying historical stays from before tracking remain visible.
- [x] **M5 · Historical rent.** New requests store the advertised rent and charges at submission. The receipt and My Room distinguish request-time rent from current advertising. Historical requests without a stored quote explicitly use current pricing. The app cannot reconstruct their original terms.

### Demo behavior

- [x] **D1 · Valid room holds.** Known demo requests reference actual rooms. Approving a closed, missing or full room fails. A successful approval reserves one bed.
- [x] **D2 · Unique room names.** Manage Rooms and Edit listing reject duplicates, including a case or surrounding-space variation. Keeping the same name on the original room succeeds.
- [x] **D3 · Move-in window.** Dates must fall between today in Manila and one calendar year ahead. The date picker and submission checks follow the server limit.
- [x] **D4 · Room-specific receipts.** A new demo request stores the selected room’s rent and charges. Its receipt no longer falls back to a range across the house.

### Verification summary

All 24 Node tests and the full Docker integration suite passed. The production build succeeded. Lint completed with 26 existing Fast Refresh warnings. Separate Chromium sessions exercised the built app with PHP and MariaDB, plus desktop and mobile demo scenarios. Real email delivery, physical devices, Safari and Firefox remain unverified.

## Deployment and regression checks

### Upgrade an existing installation

1. Back up the database and current release. **Never import the complete database/roomease.sql file over existing data.** The bootstrap file drops tables.
2. The API creates the reservation_terms table on first use. If the application account cannot create tables, have the migration account run only the CREATE TABLE IF NOT EXISTS reservation_terms statement from database/roomease.sql before deployment.
3. Publish the updated backend and dist together. Refresh cached assets and reload open editing tabs. An older client cannot submit a reservation without the displayed terms or save a listing without room revisions.
4. In staging, verify a fresh request, a changed deposit, a closed-room link, a cancellation alert and a completed stay. Keep the new table if you roll back the application so stored quotes survive.

### Integration contract

- **POST /reservations** requires expectedRent and expectedMoveInCosts with advance, deposit and fees. Use explicit null for unknown charges and zero for confirmed free items. A stale or incomplete quote returns HTTP 409 with code terms_changed. Refresh the room before asking for confirmation.
- **PUT /landlord/listings/{id}** includes originalRoomDetails keyed by room ID from the saved detailsRevision. Preserve the existing rent, occupancy and availability baselines too. On conflict reload before editing again.
- **Reservation responses** include room.hasSnapshot, room.rent, room.moveInCosts, room.currentRent and room.currentMoveInCosts. Use the snapshot for the original request when available.

### Run from the repository root

```bash
node --test tests/*.js tests/*.mjs
bash tests/run-account-security.sh
npm run lint
npm run build
```

The integration runner requires Docker. It creates an isolated database and loads a fresh schema between fixture groups so synthetic registrations do not exceed the sign-up limit. It keeps production rate limits intact. The build regenerates dist.

### Evidence

The original test cases are in docs/boarder-landlord-qa.md. Browser screenshots on page two show the corrected flow. Regression tests live in tests, including booking-inventory, reservation-terms, review-stay, no-show, room-editor, room-search and demo-rooms.
