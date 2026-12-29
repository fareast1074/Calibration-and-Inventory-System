# GRID V4.6 — Glass Edition (UI revision 4.6.1)

This is a **presentation-only redesign** of the supplied GRID V4.6 inventory application. It retains the existing Firebase configuration, database paths, client-side login behavior, inventory logic, reporting, barcode/camera controls, and verification flows. The original standalone measurement pages and calibration assets are included unchanged. The GRID index remains inventory-focused; this revision does not restore the historical calibration workspace.

## What's new

- Frosted glass surfaces, pale blue/lavender gradients, high-contrast navy typography and redesigned login page.
- Responsive sidebar with collapsible desktop navigation, horizontal mobile navigation, and permission-controlled SQLite backup link.
- A decorative Three.js scene of glass equipment cubes, barcode artwork, orbit rings, and particles on the login page and dashboard. A single renderer moves between the two scenes.
- An animation toggle, reduced-motion support, visibility-aware animation pausing, and an SVG fallback when WebGL or the external Three.js dependency is unavailable. No inventory data is sent to the decorative scene.
- Refreshed app icon, PWA theme and cache namespace.

## Install / deploy

1. Back up the existing repository.
2. Extract the complete ZIP. Replace the corresponding files in the existing GRID GitHub Pages repository with the files inside the project folder, retaining all existing Firebase rules and hosting settings.
3. Publish using the same GitHub Pages deployment configuration. Open the published HTTPS URL; close any old tabs, then hard refresh (`Ctrl+Shift+R`). Camera permissions continue to require a secure browser context.
4. Sign in as usual. Check the user/developer modes, scan verification, sync and exports in a test environment before production use.

### Three.js in a restricted network

The 3D scene requests Three.js **0.160.1** from jsDelivr, then unpkg as a fallback. The application continues with the bundled static SVG if both requests fail, if WebGL is unavailable, or if reduced motion is enabled. The original app's Firebase, scanner, Chart.js, SQL.js and spreadsheet dependencies are unchanged and still require their usual network access.

To host the pinned Three.js module yourself, obtain the official MIT-licensed `three.module.min.js` from the Three.js r160 release through your organization's approved software process. Place it beside `index.html`, retain its license, and change the opening tag to `<html lang="en" data-three-local="true">`. This makes the UI attempt the local module first. The local file is not supplied in this ZIP because the external CDN/download was blocked in the build environment.

## Validation

- Existing Node test suites: `tests/equipment-actions.test.cjs`, `tests/firebase-change-logging.test.cjs`, `tests/out-of-period.test.cjs` — all passed.
- Browser UI smoke test in an isolated inlined rendering of the project with a mocked, read-only Firebase adapter: login in both modes, developer-only link visibility, collapsible rail, navigation, desktop at 1440px and mobile at 390px without horizontal page overflow. No live cloud writes were performed.
- Three.js/WebGL animation was implemented against the pinned module API but could not be executed in this environment because external module downloads were unavailable. The static fallback was visually checked. Live Firebase, physical scanner/camera, CDN loading and PWA deployment were not tested.

**Existing security limitation:** The original shared browser passcode is not production-grade authentication. Its behavior is preserved rather than changed by this UI revision; use Firebase Authentication and restrictive database rules before relying on production-controlled master changes. See `README_V4_6_FIREBASE_REMARK_LOG.md` for original workflow details.
