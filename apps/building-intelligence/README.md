# WISE² Building Intelligence MVP
Original browser-based demonstration for WISE² / Mathis Electric and WiseSpec integration. No subscriptions required. Local files are processed in the browser.
## Run
```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 5199 --strictPort
```
Install Chromium with `npx playwright install chromium` only if needed; in a second terminal run `npm run test:smoke`.
## Scope
Three-story illustrative model: solid, X-ray, wireframe and isolated systems; six independently selectable layers, level selection and exploded levels. IFC import (60 MB/2 million triangles maximum; model geometry only, no semantic/floor filter); local PDF page rendering and notes; CSV readings with exact header timestamp,temperatureF,humidity; local draft inspection and JSON report export. IFC test fixture is original.
## Limitations
No live sensors or BACnet writes; no cloud account, server-side storage, PDF markups/measurement, client permissions, WebXR or field control. The demo is not an as-built model. Imported sensor readings are data supplied by the operator and are not validated against equipment. Use only authorized project files. Test on actual Ally/mobile hardware before production. Browser storage is not a backup.
Integrator: copy src/building into WiseSpec (existing React/Three versions), add PDF.js and web-ifc dependencies, mount BuildingMVP on a dedicated route; no proprietary source reused here. Review dependency notices and license obligations before redistributing. Three.js and React are MIT, PDF.js Apache-2.0, web-ifc MPL-2.0.
