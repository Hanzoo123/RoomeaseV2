# RoomEase React and Tailwind CSS migration

**Branch** `feature/tailwind-site` · **Baseline** `shaddesign445` at `c299a08` · **Status** Implemented and checked locally

## Scope

The public website, sign-in and recovery flows, React status pages, boarder dashboard and landlord dashboard use React with Tailwind CSS 4.3.5. Both dashboard roles share the same controls for messaging, notifications, settings and profile pages. The migration preserves the existing visual design so future changes can be reviewed independently.

Admin and Super Admin still run in PHP with AdminLTE 4.10.5, Bootstrap 5.3.8, DataTables and their local assets. The admin sign-in link and React redirect still lead to PHP. No backend, database, admin or authorization changes are required. The npm Bootstrap dependency was removed from React only.

## Five completed phases

1. **Baseline** — Captured public pages and account workflows in a separate checkout. Inspected responsive classes, color tokens, programmatic selectors, dynamic status styles, portals, lazy imports and third-party CSS.
2. **Foundation** — Added the Tailwind Vite plugin and explicit source scanning for React JS, JSX and root HTML. Kept Vite status handling, font preloads, the PHP development proxy and relative build paths. Used a small reset instead of Preflight to preserve native form, document, image and map behavior.
3. **Shared UI** — Introduced shared buttons, fields, switches, notices, panels, tables, badges, menus, dialogs, skeletons, galleries and loading indicators. Kept React in charge of state and focus. Checked the homepage stack with one, two and three listings, long titles, missing photos and no available results.
4. **Pages** — Converted layouts, utilities and component variants across public, auth, shared and role-specific pages. Preserved public navigation, scroll effects, photo transitions, map pins, the booking bar and the mobile card deck. Kept purpose-built CSS for distinctive visuals and motion.
5. **Cleanup and release checks** — Removed the React Bootstrap import, dependency, variables and data attributes. Rebuilt root `dist/` and exercised the built application under a PHP subfolder. The admin directory has its own `dist/` and stays separate.

## Where to change the design

| File | Responsibility |
| --- | --- |
| `src/tailwind.css` | Tailwind imports, source paths, breakpoints, semantic colors, shadows, gutters and media frames |
| `src/styles/base.css` | Base HTML, typography, element sizing and controls |
| `src/index.css` | Role and mode palettes, global motion and shared behavior |
| `src/styles/controls.css` | Buttons, fields, form validation, checkboxes and switches |
| `src/styles/surfaces.css` | Cards, notices, tables, lists, badges and progress |
| `src/styles/widgets.css` | Dialogs, navigation, menus, drawers, galleries, toasts and loading states |
| `src/styles/site.css`, `site-pages.css`, `app.css` | Public shell, shared page styling and dashboard overrides |
| `src/components/map/map.css` | Lazy-loaded Leaflet stylesheet in the vendor layer |

Use complete class names with the `tw:` prefix. A typical responsive row looks like this.

```jsx
<div className="ui-grid tw:gutter-4">
  <section className="tw:md:w-1/2">
    <div className="ui-panel tw:p-6 tw:text-ink">Room details</div>
  </section>
</div>
```

- Prefer semantic tokens such as `tw:bg-surface`, `tw:text-muted` and `tw:border-line`. Use complete strings in variant maps so the compiler sees each possible class. See `ListingReview.jsx`.
- Keep the layer order in `index.html` and `src/tailwind.css` aligned. Lazy chunks can precede the main stylesheet. Put new route rules in `@layer app`. Layer order is theme → base → vendor → components → app → utilities.
- Use `data-mode` on HTML for light and dark. Keep `roomease.theme` and update the startup script and ThemeContext together. Layouts use `data-theme` for the role independently of color mode.
- Breakpoints are 576, 768, 992, 1200 and 1400 CSS pixels. The featured deck switches to a grid at 768. Keep the media query in FeaturedRooms aligned.
- Target modern browsers supported by [Tailwind v4](https://tailwindcss.com/docs/compatibility). Older Android WebViews and older iOS versions need separate device testing.

## Verification results

| Check | Result |
| --- | --- |
| Clean npm install and production build | Passed. Summed uncompressed CSS assets decreased from 365,601 to 167,356 bytes, about 54%. This measures all CSS chunks together, not first-load traffic. |
| JavaScript tests and lint | 34 tests passed. No lint errors. The same 25 React Fast Refresh warnings remain. |
| Public and authentication pages | 23 screen states at 320, 390, 768, 1024 and 1440 pixels. No horizontal document overflow. Checked filters, swipe gestures, galleries, map pins, comparisons and sign-in validation. |
| Dashboards | 57 captures plus 132 responsive checks across 11 routes. Demo tests covered editing and saving a room, validation, approval, decline, My Room and cross-role chat at 390 and 1440 pixels. |
| CSS ordering | Corrected early route styles overriding dark cards and dashboard layouts. Restored dark map controls with a vendor layer. Corrected receipt columns so only dates share a row. |
| Production PHP and MariaDB | Tested the built site under `/RoomeaseV2/`, including listing navigation, login for both roles, forbidden cross-role access, a real 404 and admin redirect. |
| Admin and Super Admin | All 95 admin files unchanged. Both accounts passed login, dashboard, listings, inbox, reports and CSV export. Restricted pages returned 403 for Admin and 200 for Super Admin. No React bundles loaded on those pages. |

Browser checks used Chromium, including light and dark modes, keyboard focus, reduced motion and touch simulation. The production check used a local PHP server with a disposable MariaDB database and subfolder routing. It did not exercise a physical phone, Safari, Firefox, an actual Windows WAMP installation or a live deployment. External map tiles were blocked for the fallback check. Small rendering differences remain in control spacing and borders.

## Repeatable checks

```sh
npm ci
npm run lint
node --test tests/*.js tests/*.mjs
npm run build
git diff c299a08 HEAD -- backend/admin
```

For the optional browser regression check, use Python Playwright with Chromium. The test expects a local seeded catalog with at least two available properties. Start Vite in demo mode from one terminal.

```sh
VITE_USE_API=false npm run dev -- --host 127.0.0.1 --port 5233
```

In another terminal run the following command. A seeded local PHP build URL including the installation subfolder also works.

```sh
python3 tests/site-styles.py http://127.0.0.1:5233/
```

The browser check verifies dark cards, navigation breakpoints, deck controls, viewport width, map theming, persisted light mode, filter dismissal and password reveal. It blocks external map tiles and makes no account changes.

## Release and rollback

Review the branch separately before merging. If the upstream design changes, reconcile source files and rebuild the root distribution. Publish root `dist/index.html` and its hashed assets together. To roll back, restore the prior React source, lockfile and matching distribution. Leave `backend/admin/dist/` and the database alone.
