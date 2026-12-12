# Listing and inbox bug checklist

Verified on `shaddesign445` on December 12, 2026.

## High priority

- [x] **Keep a closed room closed during unrelated listing edits.** The full listing form sends the availability flag it originally displayed. The API merges it with the locked room row. The regression test closes a room, saves an older description and confirms the room still rejects bookings. Explicitly reopening it from the updated state succeeds. A cached editor missing the original flag must reload before changing availability.
- [x] **Protect approved arrivals during landlord deletion.** The API locks the property and rejects deletion while an accepted reservation awaits arrival or checkout. The landlord can resolve the stay from the room editor. Tests cover deletion before arrival, successful move-in after that conflict, deletion during the stay, and successful deletion after checkout. For a listing a landlord already deleted with an outstanding arrival, an administrator can restore the listing so the landlord can manage the stay.

## Medium priority

- [x] **Count chat replies sent in the same second as the previous read.** Each participant has a last-read message ID. Background fetches preserve unread replies. Visible fetches acknowledge through the returned batch. The MariaDB test puts two new messages in the same second as the previous read and checks the unread total before and after opening the conversation.
- [x] **Make older unread notifications visible.** The Unread tab queries unread records before taking a page of 100. Older and newer page controls let users reach the rest. Tests cover an unread reminder behind 100 read notices, a second page of unread items, reading the older reminder and marking all read. A Chromium check exercised paging and reading from the rebuilt UI.

## Deployment and verification

Deploy the PHP changes with the rebuilt `dist/`. On existing databases, the chat API adds nullable `boarder_read_id` and `landlord_read_id` BIGINT columns to `conversations` on first use. Older read timestamps continue to apply until each participant reads the conversation again. If the application database user lacks ALTER permission, have the database administrator add those two columns before deployment.

Run `bash tests/run-account-security.sh` for the isolated PHP and MariaDB integration tests and `node --test tests/*.js tests/*.mjs` for the JavaScript suite.
