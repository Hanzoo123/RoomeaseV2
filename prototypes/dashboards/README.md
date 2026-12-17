# RoomEase dashboard studies

These six standalone React concepts use RoomEase photos and Lucide icons. They do not load production accounts, call the API or change the AdminLTE or customer dashboards. Data varies by concept to illustrate different situations. Changing the role or design resets local decisions.

## Run from the repository root

With the project's dependencies installed, start the study with the following command.

```sh
./node_modules/.bin/vite prototypes/dashboards --config prototypes/dashboards/vite.config.js
```

The preview opens at **Classic × Maison / Boarder** (`#signature/boarder`). Switch between **Boarder** and **Landlord** for all six designs. **Classic**, **Atelier** and **Orbit** also support **Admin**. Each combination has a URL fragment such as `#atelier/boarder`. Use the expand button to hide the comparison toolbar.

To produce a single HTML file that works offline, run the following command. The output path may be changed. The normal site build and its dist folder are independent.

```sh
node prototypes/dashboards/export.mjs /tmp/RoomEase-Dashboards.html
```

## What to try

| Concept | Admin | Boarder | Landlord |
| --- | --- | --- | --- |
| Classic | Filter overdue listings, search by area and export the summary | Save a room and filter to Saved | Inspect approved requests and occupancy |
| Atelier | Expand a row, approve a listing and undo | Filter rooms near VSU and open a photo | Approve a request and watch bed counts change |
| Orbit | Change the chart period or metric and mark messages read | Complete the move-in checklist | Filter overdue requests and inspect availability |
| Maison | — | Toggle the room photo between day and night, review the deposit and finish arrival tasks | Compare November and December collections, then open a day in the agenda |
| Lucent | — | Select a room feature, compare costs, request a viewing and reschedule | Select a room on the floor plan, approve Mia, check projected rent and undo |
| Classic × Maison | — | Switch from day to night, check move-in tasks and review the deposit | Compare rent collections, filter requests and inspect occupancy by listing |

Classic × Maison pairs Classic’s color palette and dashboard data with Maison’s typography, architectural illustration and photography.

The Lucent images are custom Blender renders with interactive markers. The layouts illustrate the concept and are not measured floor plans. Maison uses Cormorant Garamond and Lucent uses Manrope. The local font licenses are in `assets/` and are included in the standalone HTML export.

For a fair comparison, use the same role across all available designs before switching roles. Check how quickly you can find a pending decision on a phone. The panels are examples, so any final implementation should use real permissions and data on the existing production routes.
