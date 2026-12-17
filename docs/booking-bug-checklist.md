# Booking and listing bug checklist

Updated on `shaddesign445` on December 13, 2026.

- [x] **High · Preserve reservation history when closing a room.** Any reservation prevents permanent removal, including a cancelled or declined request. Turn off **Taking boarders** to close the room. The API checks again under the room lock and returns HTTP 409 if a request arrived during the save. The MariaDB regression verifies that both records survive closure and a room without history can still be deleted.
- [x] **High · Protect newer room details from older listing forms.** The server compares each room’s name, type, capacity, description and move-in charges against the version originally loaded. A stale form or one missing these versions gets HTTP 409. The regression reduces capacity to one, changes the deposit and approves a request. An older listing edit fails and a second approval stays blocked.
- [x] **High · Preserve newer rent on an unrelated listing edit.** The form sends the rent the landlord originally saw. The API merges against the locked room row. The regression test raises rent from ₱3,500 to ₱4,100, then saves a description from the older form. Both the description and ₱4,100 rent persist. A competing price edit receives HTTP 409. An older cached editor must reload to receive room versions.
- [x] **Medium · Use the Manila date for move-in.** The picker advances at midnight in Manila, refreshes when the window regains focus and checks the current Manila date at submission. Browser checks using Los Angeles and Auckland device time zones kept the form open across midnight, confirmed the new minimum, rejected yesterday and accepted today.

Run the PHP and MariaDB regressions with `bash tests/run-account-security.sh`. Run the JavaScript checks, including the Manila year boundary, with `node --test tests/*.js tests/*.mjs`. Deploy the PHP changes and rebuilt `dist/` together. The fixes use the existing database schema.
