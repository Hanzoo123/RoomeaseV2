# RoomEase Tailwind migration plan

**Branch** `feature/tailwind-site` · **Base** `shaddesign445` at `c299a08` · **Status** Proposed, planning only

## Goal and boundaries

Give RoomEase control over typography, spacing, color, layouts, forms and interactions across the React site. Keep the current visual design as the initial reference so reviewers can distinguish a migration regression from an intentional redesign. Review design changes separately, starting with a small pilot.

| Area | Decision |
| --- | --- |
| Public website, search, comparisons, listing and room pages, guides, legal pages | Migrate to Tailwind |
| Login, signup, recovery, Google return, React status pages | Migrate to Tailwind |
| Boarder and landlord dashboards, shared account pages and messaging | Migrate to Tailwind |
| PHP Admin and Super Admin including login, moderation, inbox, reports and settings | Retain AdminLTE 4.10.5, Bootstrap 5.3.8, DataTables and local assets |
| PHP fallback pages, API, database, permissions, pricing and reservation logic | Leave unchanged |
| Leaflet and charts | Keep vendor behavior and required styles. Migrate surrounding RoomEase controls |

Keep all implementation commits on this branch. Do not merge to `shaddesign445` or `main` until the migration passes review. If work from the other account lands on the source branch, reconcile source files before rebuilding generated assets.

## What the current code tells us

- `src/main.jsx` imports Bootstrap CSS globally. React controls the modal and photo gallery. Removing the import now would break styling even where no Bootstrap JavaScript runs.
- At the base commit, 68 of 95 JSX files matched a sample search for common Bootstrap classes. This is an estimate of scope. There are 11 project stylesheets in `src`, including route-specific imports. Keep useful custom CSS for transitions, the card deck, sticky positioning, map overlays and browser-specific behavior.
- `src/index.css` connects role colors to Bootstrap variables. The site has two independent settings. Layouts set `data-theme` for boarder or landlord, while `index.html` and `ThemeContext.jsx` set `data-bs-theme` for light or dark before and after React mounts.
- `backend/admin/index.php`, `backend/admin/includes/head.php` and `backend/admin/dashboard.php` load their own assets. The React `/admin/*` redirect and the admin login link must still reach PHP. Never target `backend/admin/dist` when rebuilding the root `dist`.

## Implementation sequence

### 1. Establish a baseline

- [ ] Capture fresh screenshots of home, search with map, room details, login, both dashboards, listing editor, messages and an error page. Include loading, empty, error, full and available states. Record existing issues before changes.
- [ ] Inventory Bootstrap imports, classes, CSS variables, responsive visibility, dynamic status styles, inline ratios, third-party styles and selectors used by JavaScript. Record baseline production CSS size and current lint and test results.
- [ ] Confirm the target devices support Tailwind v4, especially older Android WebViews and iPhones. Check the Vite plugin against the locked Vite version before changing the lockfile.

### 2. Introduce Tailwind without changing existing screens

- [ ] Add compatible Tailwind CSS v4 and `@tailwindcss/vite` as development dependencies in the React project. Preserve the Vite status plugin, relative build paths, font preload, WAMP proxy and admin URL.
- [ ] Create a single CSS entry for Tailwind theme and utilities. Disable automatic source detection and explicitly scan React source and the root HTML template. Exclude PHP, vendor assets, generated files and docs. Use the v4 `tw:` prefix to avoid collisions such as `container`, `collapse` and `border`. Keep the prefix throughout migration.
- [ ] Omit Tailwind Preflight during coexistence. Keep Bootstrap for legacy screens. Unlayered legacy styles outrank normal layered utilities, and Bootstrap marks many utilities important. Remove conflicting classes from each migrated element and narrow legacy selectors. Avoid global important overrides. Check computed styles on both migrated and untouched routes.
- [ ] Define semantic tokens such as surface, ink, muted, border, accent, danger, spacing, radii and elevation. Use `@theme inline` to reference role-scoped variables. Preserve Inter, DM Serif Display accents, blue boarder and green landlord themes. Initially bind the dark variant to the existing HTML attribute to preserve saved preferences and first paint.
- [ ] Match existing responsive behavior explicitly. Bootstrap's 576, 768, 992, 1200 and 1400 px thresholds differ from Tailwind defaults. Keep CSS and JavaScript aligned at the 768 px mobile deck boundary.

**Pass when** adding the build tooling alone leaves baseline screenshots unchanged and admin requests load no Tailwind assets.

### 3. Build reusable components and prove the design on one flow

- [ ] Start with buttons, links, badges, inputs, selects, checkboxes, field errors, surfaces and skeletons. Preserve native semantics, keyboard focus and disabled states. Use complete class strings in variant maps for badges, toasts and listing review tones. Avoid generating utility names from fragments.
- [ ] Pilot the homepage featured cards in `FeaturedRooms.jsx`. Preserve rating order, availability, the advertised room link, equal heights, the swipe deck, review controls and reduced motion. Test one, two and three listings, long titles, missing photos and both themes.
- [ ] Compare the pilot with baseline screenshots and review the proposed spacing, type and interaction rules before scaling them to other pages. Keep new primitives opt-in until existing consumers are checked.

### 4. Convert pages in small, reviewable groups

| Order | Scope | Acceptance check |
| --- | --- | --- |
| 1 | Public header, footer, home, search suggestions, informational and legal pages | Sticky header, active underline, mobile menu, keyboard search and scroll restoration work |
| 2 | Browse, filters, map, cards, galleries, comparison, room profiles and reservation bar | Verify guest and boarder routes together. Test filters, pins, deep links, photo viewer, open beds, move-in totals and room selection |
| 3 | Authentication and React 403, 404, 500 and 503 pages | Verify field errors, password visibility, recovery, redirects, embedded and standalone pages, and HTTP status behavior |
| 4 | Shared dashboard shell, navigation, dialogs, toasts, profile, settings, messages and notifications | Verify both roles, unread counts, focus return, Escape, scroll lock, narrow-screen chat and theme switching |
| 5 | Boarder dashboard, favorites, reservations and current stay | Test request, cancellation and active stay displays with demo or test accounts |
| 6 | Landlord dashboard, property editor, photos, rooms, availability, reservation decisions and analytics | Test create and edit, validation, closed rooms, pending and approved requests, responsive tables and charts |

For each group, remove superseded styles only after checking shared consumers. Preserve DOM hooks used by smooth scrolling and transitions, including the modal scroll lock, the reservation bar portal and listing anchors. Replace inline Bootstrap 62.5% image ratios with 8:5 equivalents. Test direct loads and navigation between lazy routes to catch stylesheet order problems.

### 5. Remove React Bootstrap and verify the release

- [ ] Audit `src`, `index.html` and the React package files for Bootstrap imports, leftover classes, `--bs-*` variables and `data-bs-*` hooks. Replace the color-mode attribute in the startup script, theme provider and CSS together. Keep the `roomease.theme` key and role attributes intact.
- [ ] Remove the React Bootstrap CSS import and npm dependency once all consumers are converted. Supply an explicit minimal base for typography, box sizing, controls, lists and media. Evaluate Preflight in isolation and enable it only after checking forms, maps and third-party content.
- [ ] Run `npm ci`, `npm run lint`, `node --test tests/*.js tests/*.mjs` and `npm run build`. Check the generated CSS for missing variants, compare bundle size and verify production routes under the WAMP subfolder. Ship the rebuilt root `dist/` with the source. Leave all PHP admin assets untouched.
- [ ] Verify light and dark at 320, 390, 768, 1024 and 1440 px and just below and above changed breakpoints. Check keyboard-only navigation, visible focus, contrast, 200% zoom, reduced motion, touch and horizontal overflow. Test both demo data and a PHP-backed test environment.
- [ ] Confirm `git diff c299a08...HEAD -- backend/admin` is empty for migration changes. Smoke-test Admin and Super Admin independently, including login, navigation, moderation, inbox, reports, exports and role restrictions. Check the browser network panel for accidental React CSS on admin pages.
- [ ] Attach screenshot comparisons, test results and any approved visual differences to the branch review. Merge only after the React site works without Bootstrap and both admin roles still use their existing stack.

## Rollback

Keep each group independently revertible. If a group fails, revert the affected migration commit on this branch, restore its compatible dependencies and rebuild the root distribution. If a deployed build fails, restore the previous known-good site build together with its matching HTML and hashed assets. No database or AdminLTE rollback should be necessary.
