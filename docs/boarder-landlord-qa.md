# Boarder and landlord QA

> Historical baseline. See [implemented fixes and deployment steps](boarder-landlord-fixes.md) for the current status of the 15 findings.

**RoomEase · 13 December 2026 · shaddesign445 · 9dba1c3**

I would fix the six issues below before a live booking pilot. Each was reproduced against a disposable PHP and MariaDB installation. The checkboxes describe what a fix must pass. No real requests, messages or payments were sent.

### High priority · Booking integrity

- [ ] **H1 · Prevent overbooking from an older listing tab.** Open a two-bed listing twice with two requests pending. In A, reduce capacity to one and change the deposit from ₱1,000 to ₱3,500. Approve one request. In B, edit only the house description and save. Capacity returned to two, the deposit returned to ₱1,000 and the second approval succeeded. **Retest** that the newer values survive or B gets a conflict and the second approval still fails. See `landlord.php:548–581` and `DataContext.jsx:498–511`.

- [ ] **H2 · Preserve the landlord’s intended rent.** Paste ₱1,000.00 into Monthly rent in Manage Rooms. It becomes 100000, saves successfully and the public API advertises ₱100,000. The same input handling affects Add listing. **Retest** ₱975.00, plain 1500, negative amounts and “₱1,500 / 2 pax” in both editors. Parse valid values exactly and reject ambiguous inputs. See `RoomsEditor.jsx:29,68`.

- [ ] **H3 · Confirm changed terms before submitting.** Open a ₱3,500 room on mobile. Change its rent to ₱5,500 as the landlord. Submit the unchanged form. The server accepted it and returned the higher rent. **Retest** that changed rent or move-in costs require fresh confirmation before creating a request. See `DataContext.jsx:625` and `boarder.php:76–126`.

- [ ] **H4 · Keep the requested room selected.** Save an Ocean link with `?room=1`, close Ocean, then reopen that link. Garden was preselected with no explanation. Submitting sent the landlord a request for Garden. **Retest** that the page explains the closure and waits for the boarder to choose an alternative. See `RoomDetails.jsx:154`.

- [ ] **H5 · Keep reservation history when retiring a room.** Decline one request and have another boarder cancel. Remove that room from a multi-room listing. Both histories lost the records and a notification still pointed at a missing request. **Retest** that archived rooms disappear from search while both histories and links remain usable. See `landlord.php:629–642` and `roomease.sql:379–380`.

- [ ] **H6 · Tell the boarder when an approval is cancelled.** Approve tomorrow’s arrival, then cancel as a no-show. The only alert still said “Reservation approved” and asked the guest to arrange move-in. **Retest** with alerts enabled. The guest should get one cancellation notice, even after retries, and the approval link should show the final status. See `backend/api/lib/stays.php:71–90`.

## What the boarder saw

**H3 · Same room, same move-in date, two monthly rents.** These screenshots show two steps in one Chromium session at 390 × 860. The landlord changed the rent from another browser session before submission.

| Before pressing Request reservation | After opening My Reservations |
|---|---|
| ![Ocean selected for ₱3,500](screenshots/qa-ocean-request.png) | ![Ocean pending at ₱5,500](screenshots/qa-ocean-receipt.png) |

**₱3,500 → ₱5,500 per month** · The difference was ₱2,000 per month. The ₱7,000 on the left is the sum of advance and deposit. No charge occurred.

**Suggested interaction** — “Ocean’s monthly rent changed from ₱3,500 to ₱5,500. Please review the updated terms.” Keep the date and message. Offer **Review changes** and **Choose another room**. Require confirmation before sending the request.

## Other issues to retest

### Medium priority · Search, trust and history

- [ ] **M1 · Keep the room context in Compare.** On a mixed-price property, filter for Single Room and Available. The card showed a ₱5,500 single. Compare switched to a ₱1,700 bed spacer. In the demo, View & reserve returned to the ₱5,500 single. Carry the selected room through all three views or label the difference and ask for a selection. The exact ordering is demo-specific. The API sorts rooms by rent. See `CompareRooms.jsx:47,66,99,191`.

- [ ] **M2 · Make availability clear when filtering.** With a full ₱2,500 room and an open ₱3,000 room, browse showed one open bed. A ₱4,000 limit changed the badge to “No open beds”. Turning on Available restored the open bed. The badge describes the cheapest matching room. Prefer an open match or show both the lowest price and the bookable price. See `rooms.js:34` and `RoomCard.jsx:95`. Reproduced in demo.

- [ ] **M3 · Keep filters when returning to results.** In boarder browse, select Poblacion and Wi-Fi. Open Sunrise and use the page’s Back to browse link. The list grew from three to seven and the filters disappeared. Restore the query, map or list mode and scroll position. See `RoomDetails.jsx:457`. Reproduced in demo.

- [ ] **M4 · Define when reviews count as stays.** A guest approved for tomorrow posted five stars before arrival. After a no-show cancellation, the guest became ineligible but the rating still counted publicly. Require a recorded move-in for a stay review or label pre-arrival feedback separately. See `boarder.php:194,232–237` and `ReviewsSection.jsx:237`. Verified through the API.

- [ ] **M5 · Separate historical rent from current advertising.** A ₱3,500 stay showed ₱4,500 after an edit and ₱5,500 after checkout and another edit. The receipt says “Listed monthly rent”. Decide whether to keep a dated snapshot and show current rent separately. This is a product decision with no evidence of an actual charge. See `boarder.php:150–176` and `ReservationReceipt.jsx:6,32`. Verified through the API.

### Demo-only differences

- [ ] Give seeded requests room IDs and reject approval with no open room. Closing all Sunrise rooms still allowed an approval with no bed held.
- [ ] Reject duplicate room names in Manage Rooms. A second Room 2 saved there and later blocked editing the entire listing. The API already rejects it.
- [ ] Match the API’s one-year limit. The demo accepted 1 January 2031.
- [ ] Store the selected room’s rent on demo requests. A receipt showed the property range of ₱1,700–₱5,500. The API supplies a room-specific rent.

## What a landlord should be able to list

The examples are fictional QA fixtures. Facebook Marketplace, MyBoardmate, VSU and other rental pages returned HTTP 403 in this environment. No current ad, address, price or local policy was independently verified. The supplied [MyBoardmate reference](https://myboardmate.com/find-boarding-houses) screenshots show a unit type, a monthly starting price, a room count and a separate missing-price state.

### Example 1 · Student dorm near VSU

**Tested in the landlord demo.** A six-bed dorm at ₱1,800 with four occupied beds, plus a closed private room at ₱4,500. Female-only, five-month minimum, 10 PM curfew, cash or GCash, water included, electricity billed at ₱12/kWh. Wi-Fi, kitchen, CCTV, a locker and quiet hours after 9 PM.

**Move-in total** — ₱1,800 advance + ₱1,800 deposit + ₱250 fee = **₱3,850**. The landlord should state the fee’s purpose and whether the deposit is refundable. After reload the listing remained pending with two open beds in one open room. Two photos, the changed cover and the terms survived.

### Example 2 · Whole unit for two

**Design case.** A furnished unit at ₱6,000 per month for up to two occupants, private bathroom and one opening from 1 June 2027. One confirmed booking should take the whole unit off the market. A two-person occupancy limit must not create two independent bookings. Today the room model counts beds and lacks a separate whole-unit option.

### Listing checklist for the next iteration

- [ ] **Define what one reservation buys.** Choose per bed, private room or entire unit. Show the same basis on the card, comparison, booking form and receipt. Separate maximum occupants from reservable inventory.
- [ ] **Show availability over time.** Record available-from date, open inventory and last confirmation. Distinguish full, temporarily closed and available next semester.
- [ ] **Break down costs.** Keep advance, deposit, fees and utility billing. Add fee names, refund conditions and payment due dates. Keep unknown amounts distinct from ₱0.
- [ ] **Describe each room.** Record furnished items, bunk position, ventilation, shared or private bathroom, people per bathroom and room-specific photos. Label illustrations when no photos exist.
- [ ] **Describe location and rules.** Offer a map pin, landmark, commute, flexible curfew, visitor and cooking rules, minimum stay and viewing windows. Confirm house-wide settings apply to every room.
- [ ] **Preview before submitting.** Show the exact mobile card, bookable room, rent basis and move-in total a boarder will see. Flag contradictory terms before publication.

## Coverage and release checks

**Test scope** — Four agents covered boarder flows, landlord workflows, the reservation lifecycle and listing research. A separate Chromium run connected the checked-in production build to a local PHP API and MariaDB with synthetic accounts. Moderation was seeded in the test database. The demo and production build were tested separately.

### Passed in this run

- [x] **Boarder demo** — Saved and removed favorites across reloads, opened the gallery, navigated by keyboard, blocked a full room, required a move-in date, created and cancelled a request, checked map markers and enforced the three-property comparison limit.
- [x] **Landlord demo** — Created the mixed dorm listing, switched its cover, reopened the pending submission, uploaded a room photo and preserved it through a separate listing edit.
- [x] **API and database** — Racing two approvals for the final bed returned one success and one conflict. Duplicate requests failed. Repeated stay actions were safe. Rebooking after checkout succeeded. A 500-character decline reason succeeded. Removing a property declined pending requests.
- [x] **Existing integration checks** — Account changes and recovery, avatar storage, stale rent handling, protected room deletion, closed rooms, same-second chat counts, approved stays and unread notification paging passed.
- [x] **Header** — Scrolling compressed the visible bar from 96 to 80 px at 1200, 1440 and 1920 px, from 80 to 64 at 768 px and from 78 to 62 at 320 and 390 px. The bar narrowed and returned to its original dimensions. Smaller-screen menus opened and closed. Checks included dark theme and reduced motion.
- [x] **Build** — All 14 Node tests passed. Lint completed with 26 warnings about Fast Refresh exports. A fresh build matched the checked-in `dist` file for file.

### Repeat the automated baseline from the repository root

```bash
node --test tests/*.js tests/*.mjs
bash tests/run-account-security.sh
npm run lint
npm run build -- --outDir "$(mktemp -d)"
```

The shell suite requires Docker. The findings above are additional manual or scripted reproductions. The existing automated checks can pass while these issues remain open.

### Still unverified

Real email delivery, production data, live admin moderation, third-party map services, actual mobile hardware, Safari and Firefox remain outside this run. Retest the six high-priority cases with two separate signed-in sessions before release. Follow with real-device checks and a complete moderation cycle in staging.
