# GRID V4.6 — Aurora Light Edition (UI revision 4.6.3)

The selected Aurora dashboard concept is implemented as a light, responsive UI on the supplied GRID V4.6 Aurora Three.js build. It is a presentation redesign, not a replacement database or workflow.

## Changes
- Pearl-white workspace, translucent light glass, animated pastel teal/blue/purple aurora ribbons, dark navy text, and soft navigation highlights.
- Seven existing KPI buttons with new vector icons, real inventory values and original quick-view handlers. No mock KPI values or invented trend data are included.
- Existing inventory overview and analysis are placed above the scanner console. The scanner remains accessible from the sidebar.
- Aurora login, master import, filters, tables, verification and action dialogs; responsive sidebar and mobile navigation.
- Three.js scene now depicts a generic bench instrument, decorative waveform, illuminated podium and floating scan/pass tiles. The illustration is not an actual equipment reading or status. A bundled SVG provides a local fallback.
- Pause visual animations via the cube button; OS reduced-motion preferences are respected. The PWA cache and asset version are updated.

## Deployment
1. Back up the existing repository and confirm a separate test environment is available.
2. Extract this ZIP. Copy the contents of `Calibration-and-Inventory-System-main` into the corresponding GitHub Pages source directory (not an extra nested folder). Commit all changed files, including `aurora.css`, `aurora-bg.svg`, `scene-fallback.svg`, and `sw.js`.
3. Publish using the existing HTTPS hosting configuration. Keep existing Firebase rules/configuration. Close older tabs, open the published page and hard refresh (`Ctrl+Shift+R`). If required, clear the old site's application cache before reloading. Do not clear storage with unsynchronized scans.
4. Test login, actual camera/barcode scanner, Firebase synchronization, audit verification, exports and SQLite backup/restore against an approved test dataset before production deployment.

## Network and 3D
The decorative Three.js module remains pinned to 0.160.1, loaded from jsDelivr then unpkg. The static local SVG works when WebGL or the module is unavailable, and CSS aurora animations do not require Three.js. For restricted networks, obtain the official module and its license via your organization's approved process, put `three.module.min.js` beside index.html and set `<html lang="en" data-three-local="true">`. The module is not bundled because downloads were unavailable in this environment. The existing Firebase, Chart.js, scanner, spreadsheet and SQLite library requirements remain unchanged. Local fallback does not imply those dependencies work offline.

## Validation and scope
- All three original Node regression test suites passed (equipment actions, Firebase change logging, out-of-period scans). Syntax checks passed.
- Isolated Chromium smoke test, using an inlined copy of the actual application and mocked read-only Firebase: login, user/developer visibility, collapsible rail, navigation, filter controls with synthetic equipment, opening the registered-equipment verification dialog, 1440px desktop and 390px mobile without page overflow. No real database was accessed or changed.
- Three.js live WebGL rendering, live Firebase, physical scanner, actual CDN loads and service worker deployment were not independently tested. Preview images show the bundled static illustration and synthetic/empty inventory data.
- The two historical standalone measurement pages and legacy calibration assets remain unchanged. No new reporting, registration, or database actions were added to mimic the concept mockup. Original login passcodes and rules are preserved; this UI revision is not an authentication/security upgrade. Shared browser passcodes should not be relied upon for production authorization.
