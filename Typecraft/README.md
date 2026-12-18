# Typecraft

Where every thought gets a little more character.

## Start locally

Use Node 24 and npm. From this directory run `npm ci` and `npm run dev`. Open the URL Vite prints. No account or database is needed. For a static release run `npm run build` and serve the contents of dist at the root of an HTTPS origin. The production service worker caches the writing interface after first load where browser and host support it. Fonts and audio work without third-party requests.

## Using the studio

Begin typing on the ivory page. The buttons from left to right go back a page, change paper, change machine, start a new note, control sound, switch the lamp and open More. Click the document title to rename and the page counter to insert or jump to another page. More → Read note shows all pages. Turn off strict mode in More for free cursor editing. Use Settings to change defaults for future documents.

Ctrl or Cmd with S saves, B opens the library, J creates a new note, E opens export and / toggles focus where browser shortcuts permit. Escape closes the drawer or exits focus. PDF uses the browser's Save as PDF destination. Enable background graphics and disable browser headers and footers. Physical pages can reflow depending on print paper and font metrics.

## Optional API deployment

Copy .env.example to .env locally. Set MONGODB_URI to a private MongoDB deployment and JWT_SECRET to a unique random secret of at least 32 bytes. Generate one with `openssl rand -hex 48`. Never commit .env or expose secrets through VITE_ variables. Set VITE_CLOUD=true before building. Run `npm run build`, then `npm start`. Serve Node behind HTTPS on the same origin as the client, forwarding to PORT (3000 by default). For local HTTP development use NODE_ENV=development. Configure backups, access control, monitoring and a suitable rate limit for the deployment. Use a single trusted browser profile per account. The included API keeps one rotating refresh session per user. Sign in through More → Cloud after a reload. The browser-only build has no remote account.

## Storage and architecture

Editor.tsx maps a measured DOM Range to the mechanical head. Audio.ts plays preloaded samples extracted from the supplied Mixkit single hit and return bell and Freesound Community typing recordings. The samples are mono signed 16-bit little-endian PCM at 24 kHz. App.tsx and Panels.tsx handle the writing studio and drawer. store.ts uses Zustand and Dexie. One IndexedDB transaction saves documents and preferences. After an interruption reopen the same browser profile and origin to recover the last committed snapshot. In-flight edits since that commit can be lost. Export important work regularly and avoid concurrent tabs. Clearing site data removes local copies. Only the active line and surrounding text appear on the roller. Strict mode paginates using rendered height, while correction mode leaves page boundaries under manual control.

The optional server uses Express, Mongoose, scrypt, short-lived bearer tokens and rotating HttpOnly refresh cookies. Documents use a shared UUID across devices. Dirty records retry every 30 seconds and on reconnection while signed in. A version conflict creates a separate local copy for comparison in Library. Deleted records remain as tombstones. Local notes stay on the device after logout. Settings are device-local in the UI. The settings API is available for integrations. Page bodies are stored as strings in document order, with counts computed on demand.

## Checks

Run `npm test` and `npm run build`. For browser tests, run `npx playwright install chromium`, leave the Vite server running at localhost port 5173 and run `npm run e2e`. Test account creation, expiry, cross-device conflicts and restoration on a staging MongoDB instance before enabling cloud sync for other users.

## Keyboard edition

Click the keyboard icon beside Library to hide or show the keys. On touch devices hide the keys to use the system keyboard. Both Return and automatic line wrapping trigger the sampled carriage. In lamp mode only illuminated text is visible. Press Escape or click the lamp again to see the full writing area. The masking is visual and does not remove text from saved notes or exports.

The source project and standalone HTML are separate in the ZIP. Run npm commands inside Typecraft. The standalone file includes fonts and sound clips and can be opened directly in a modern desktop browser.
