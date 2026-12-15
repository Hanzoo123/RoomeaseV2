# RoomEase contrast checks

Chromium passed all 44 samples on the integrated React demo, with 22 checks per mode. The lowest text ratio was 5.51:1 in light mode and 5.52:1 in dark mode. The lowest control boundary ratio was 3.36:1 in light mode and 4.54:1 in dark mode.

## Measured ratios

All values are ratios to 1. For fields, the inside edge compares the border to the input fill. The outside edge compares it to the surrounding panel.

| Surface and element | Light | Dark |
| --- | ---: | ---: |
| Sign-in password text | 15.68 | 12.77 |
| Sign-in input, inside edge | 3.86 | 5.12 |
| Sign-in input, outside edge | 4.22 | 5.63 |
| Map price | 17.14 | 14.05 |
| Map zoom control | 17.14 | 14.05 |
| Map attribution link | 5.93 | 7.89 |
| Map offline notice | 6.19 | 9.17 |
| Muted location text in map results | 6.19 | 9.17 |
| Highlighted map price | 5.93 | 5.93 |
| Landlord search prompt | 5.55 | 8.56 |
| Landlord search, outside edge | 3.60 | 4.54 |
| Landlord search, inside edge | 3.36 | 4.88 |
| Selected request tab count | 5.52 | 5.52 |
| Pending badge | 7.21 | 10.82 |
| Approved badge | 10.35 | 7.67 |
| Declined badge | 10.22 | 7.15 |
| Cancelled badge | 10.51 | 7.84 |
| Request dialog title | 15.56 | 14.97 |
| Approve label | 5.52 | 5.52 |
| Approve, outside edge | 5.47 | 8.30 |
| Message, outside edge | 4.18 | 5.49 |
| Decline label | 5.51 | 7.67 |

## Repeat the check

After installing dependencies, start the seeded local demo from the repository root.

```sh
VITE_USE_API=false npm run dev -- --host 127.0.0.1 --port 5233
```

Run the check in a second terminal with Python Playwright and Chromium installed.

```sh
python3 tests/site-contrast.py http://127.0.0.1:5233/
```

The test switches away from the simulated system preference, reloads and verifies both the saved mode and native control color scheme. It blocks external map tiles, focuses a result to highlight its price, opens a pending request with the demo landlord account, and closes it with Escape. It leaves all requests unchanged.

Computed CSS colors are composited in sRGB and compared using WCAG relative luminance. The test enforces 4.5:1 for text, including large headings, and 3:1 for control edges before rounding. This covers the listed solid surfaces. Photography, different tile images, font antialiasing, other browsers and physical displays need separate visual review.
