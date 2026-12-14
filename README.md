# LifeHub 2.0 · development milestone

LifeHub is a static, multi-page workspace for personal records. This development branch retains the six previous tools and makes the overview the home page. Hat Guy is an optional destination. See [development status](DEVELOPMENT.md) before any production release.

## Work locally

Use Node 24.12 or newer for all tooling. The app itself runs as native browser modules. No build secrets or admin SDK are required.

```sh
npm ci
npm test
npm run build
npx playwright install chromium --only-shell
npm run smoke
npm audit
npm ci --prefix tests/emulator
npm audit --prefix tests/emulator
```

Serve the generated `dist/` directory from localhost or HTTPS. For example, run `python -m http.server 8000 --bind 127.0.0.1 --directory dist`. Use **Explore local demo** with fictional data. Demo records are readable by anyone sharing that browser profile. The existing Firebase web configuration connects to the original project. Do not sign in during development until you have switched to an isolated staging project and reviewed its rules and authorized domains. Never add private keys or service account files.

The browser test starts a loopback server and blocks external calls. It tests a simulated account switch and a local demo with no live identity. The Firestore rules suite needs the local Firestore emulator with a disposable `demo-lifehub` project on 127.0.0.1 port 8187. With the emulator JAR and Java 21 available, use two terminals from the repository root.

```sh
java -jar PATH_TO_EMULATOR.jar --host 127.0.0.1 --port 8187 --project_id demo-lifehub --rules firestore.rules
```

```sh
node tests/emulator/rules.mjs
```

Expected negative checks log permission denials. The test harness also pins the Firebase and Three.js versions used by the browser for dependency auditing. Browser runtime dependencies are still served by external CDNs. See the [Firebase rules testing guide](https://firebase.google.com/docs/firestore/security/test-rules-emulator).

## Data and controls

- Estimated net worth uses all ledger income less expenses, plus the latest manually entered asset estimates, less open liabilities. This assumes the ledger represents your complete cash balance. No opening cash or external bank balances are inferred. Earnings are not added again. Months use device local time. The ring turns mint as tasks are completed.
- Click a month to inspect inflow, outflow and net cash flow. Use **Add record** for goals, events or outstanding liabilities. Open **Planner → View all** for editing or deletion. Search via Ctrl/⌘ K. Legacy search results open their module. The timeline shows dated entries and deadlines, not an immutable change log.
- Settings controls the dashboard theme, widget visibility, background performance and backup. Hide conceals dashboard content for shoulder privacy. Sign out to end the account session. Theme and widget preferences are shared by the device. The OS reduced-motion preference disables ring movement and optional market canvases.
- Legacy account data stays under `users/{uid}`. New goals, liabilities and events use `users/{uid}/records/{id}`. Reads require the server and authenticated writes compare the loaded section or record against the current version in a transaction. A failed legacy save reloads the last saved version and discards the unsaved edit. Reload to see edits from another device. See [Firestore transactions](https://firebase.google.com/docs/firestore/manage-data/transactions).
- No personal records are persisted into application local storage in authenticated mode. Firebase manages its own login session. Demo mode uses a separate tab flag and a dedicated local data key. Only the packaged shell and demo work offline after the first successful installation. Remote fonts, market rates, Firebase login and WebGL assets need a connection.
- Existing embedded photos remain in the user document. New cloud file uploads are paused. Public HTTPS image links make requests to the external host. Do not use them for private images. No vault is enabled. Weather is opt-in on the immersive page and sends rounded coordinates to Open-Meteo only on request.

## Backup and migration

1. Preserve the original browser profile and original cloud export before rollout. Do not clear browser storage. Stop older clients first. Some previous builds could erase shared keys or silently upload browser data. A prior deletion cannot be undone by this release.
2. For legacy browser-only records, only the device owner who controls all the relevant data should use the reviewed local snippet in [tools/archive-legacy.js](tools/archive-legacy.js) on the original LifeHub origin through browser developer tools. It downloads the exact legacy strings including malformed data into an unverified version 1 archive after confirmation. It has no network or storage writes and is excluded from the app build. Keep the file encrypted at rest. Do not use the snippet on a shared profile with unknown ownership.
3. Compare that archive against the proper account export offline. Manually reconcile verified missing records in their modules. No UID is inferred. The product intentionally rejects importing unverified archives, including historical transaction aliases, into an account. The old keys stay untouched. An automatic old-document migration is deferred.
4. Use **Settings → Export JSON backup** for a version 3 export of the six supported sections and planner records. The file includes an account identifier and private data in plain text. Use only your own trusted files. Store them securely and keep them outside source control. Backups do not include login credentials or arbitrary unknown root fields.
5. Restore only into an empty matching workspace. The restore rejects mismatched owner tags. A file tag cannot prove authenticity. Authenticated recovery rechecks the root and every destination record in a transaction. The cloud restore accepts up to 400 planner records and is subject to Firestore size limits. No overwrite or automatic merge is provided. Demo restore accepts demo backups only. Verify counts, amounts and photos against the original before resuming writes. The demo restore path has browser coverage. Cloud recovery still needs a staging exercise.

