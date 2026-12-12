# Booking and listing bug checklist

Verified on `shaddesign445` on December 12, 2026.

- [x] **High · Protect incoming reservations during room deletion.** The listing save locks the rooms and checks again for pending or accepted reservations immediately before deletion. The MariaDB regression test holds an incoming reservation open until the delete is waiting, then commits the reservation. The edit receives HTTP 409 and the boarder can still see the request. After cancellation, deletion succeeds and the API rejects a new booking for the deleted room.
- [x] **High · Preserve newer rent on an unrelated listing edit.** The form sends the rent the landlord originally saw. The API merges against the locked room row. The regression test raises rent from ₱3,500 to ₱4,100, then saves a description from the older form. Both the description and ₱4,100 rent persist. A competing price edit receives HTTP 409. An older cached editor can save a matching price, but needs a reload to change it.
- [x] **Medium · Use the Manila date for move-in.** The picker advances at midnight in Manila, refreshes when the window regains focus and checks the current Manila date at submission. Browser checks using Los Angeles and Auckland device time zones kept the form open across midnight, confirmed the new minimum, rejected yesterday and accepted today.

Run the PHP and MariaDB regressions with `bash tests/run-account-security.sh`. Run the JavaScript checks, including the Manila year boundary, with `node --test tests/*.js tests/*.mjs`. Deploy the PHP changes and rebuilt `dist/` together. The fixes use the existing database schema.
