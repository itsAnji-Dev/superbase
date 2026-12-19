# LifeHub 2.0

## [Open LifeHub 2.0 ↗](https://itsanji-dev.github.io/superbase/v2/)

Track tasks, money, projects and goals in one personal workspace. Sign in with Google or email, or choose **Explore local demo** to try it with sample data. Demo records stay in the browser profile and can be seen by others who use it.

## [Play Iron Relay ↗](https://itsanji-dev.github.io/superbase/v2/game.html)

Try the [shoulder camera](https://itsanji-dev.github.io/superbase/v2/game.html?view=shoulder) to watch the operator move. V switches views, Space jumps, R reloads, Q and E peek from cover, and X swaps weapons.

Open **Invite friends** to assemble your squad. Team chat, quick signals and voice reach only teammates in team modes. Open **Settings** → **Customize HUD** to drag, size and save your controls. Choose Cinder Basin for the large outdoor map.

Choose **Sign in & sync** in the arena to keep friends, XP, rank and match history with your LifeHub account across devices. Pick **Private room** and **Copy invite link** to play with friends. You can also queue for a match or practice against bots across five modes and five maps. The free server may take about a minute to wake up. [Controls and multiplayer guide](ARENA.md)

## Jump to a module

| Open | What you can do |
| --- | --- |
| [Overview](https://itsanji-dev.github.io/superbase/v2/) | Review net worth, cash flow, goals and upcoming events. Switch to **Compact view** for a shorter layout. |
| [Tasks](https://itsanji-dev.github.io/superbase/v2/tasks.html) | Set priorities, edit titles, filter by completion and search your list. |
| [Money](https://itsanji-dev.github.io/superbase/v2/money.html) | Log income and expenses in rupees and review spending by category. |
| [Investments](https://itsanji-dev.github.io/superbase/v2/invest.html) | Track earnings in INR and USD and review the exchange rate. |
| [Assets](https://itsanji-dev.github.io/superbase/v2/assets.html) | Compare purchase costs with current estimates. |
| [Collections](https://itsanji-dev.github.io/superbase/v2/collections.html) | Organize items on a display shelf. |
| [Portfolio](https://itsanji-dev.github.io/superbase/v2/portfolio.html) | Keep project descriptions, technologies and links together. |
| [Studio](https://itsanji-dev.github.io/superbase/v2/immersive.html) | Change the sky around Red Hat Guy and explore the interactive scene. |

If a module opens the sign-in page, sign in or enter the demo, then choose the module from the dock.

## Development

This branch contains the source and tests for the [published build](https://github.com/itsAnji-Dev/superbase/tree/main/v2). See the [development checklist](DEVELOPMENT.md) for completed work and remaining verification.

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
npm ci --prefix tools/migration
npm audit --prefix tools/migration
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

## Workspaces

Use the selector below cash flow or search by workspace name. Each view supports adding, editing, deleting, date or type filters where relevant, sorting, text search and filtered JSON export. These individual exports contain plain text and cannot replace a full backup.

- Budgets compare monthly allocations with expense categories in Money. Multiple allocations to a category add up.
- Accounts uses the latest bank and cash balance per nickname. Use short nicknames, never account numbers or credentials.
- Lending groups principal payments by borrower and reference. Interest received is separate. Review overpayments before relying on totals.
- Family tracks monthly shared income and expenses. Construction compares project budgets with material, labour and other payments using a common project name.
- Digital shows monthly and annual subscription estimates and upcoming warranty dates. Forecasts do not create transactions.
- Learning records study minutes, security lab time, exams and certificates. Career tracks application stages and interview dates. Habits counts distinct check-in dates and current streaks.

Only Money transactions, asset estimates and planner liabilities contribute to estimated net worth. Other financial views stay separate to avoid double counting. Account snapshots, project names and loan references use text matching. Edit linked entries together when renaming.

## Data and controls

- Estimated net worth uses all ledger income less expenses, plus the latest manually entered asset estimates, less open liabilities. This assumes the ledger represents your complete cash balance. No opening cash or external bank balances are inferred. Earnings are not added again. Months use device local time. The ring turns mint as tasks are completed.
- Click a month to inspect inflow, outflow and net cash flow. Use **Add record** for goals, events or outstanding liabilities. Open **Planner → View all** for editing or deletion. Search via Ctrl/⌘ K. Legacy search results open their module. The timeline shows dated entries and deadlines, not an immutable change log.
- Settings controls the dashboard theme, widget visibility, background performance and backup. Hide conceals dashboard content for shoulder privacy. Sign out to end the account session. Theme and widget preferences are shared by the device. The OS reduced-motion preference disables ring movement and optional market canvases.
- Legacy accounts start under `users/{uid}`. See the [v4 operator runbook](tools/migration/README.md) for verified staging, activation and rollback of four collections. Deploy compatible rules first. The client reads an operator-only migration marker and will not open a cloud workspace without read permission. New goals, liabilities and events use `users/{uid}/records/{id}`. Reads require the server and authenticated writes compare the loaded section or record against the current version in a transaction. A failed legacy save reloads the last saved version and discards the unsaved edit. Reload to see edits from another device. See [Firestore transactions](https://firebase.google.com/docs/firestore/manage-data/transactions).
- No personal records are persisted into application local storage in authenticated mode. Firebase manages its own login session. Demo mode uses a separate tab flag and a dedicated local data key. Only the packaged shell and demo work offline after the first successful installation. Remote fonts, market rates, Firebase login and WebGL assets need a connection.
- Existing embedded photos remain in the user document. New cloud file uploads are paused. Public HTTPS image links make requests to the external host. Do not use them for private images. No vault is enabled. Weather is opt-in on the immersive page and sends rounded coordinates to Open-Meteo only on request.

## Backup and migration

1. Preserve the original browser profile and original cloud export before rollout. Do not clear browser storage. Stop older clients first. Some previous builds could erase shared keys or silently upload browser data. A prior deletion cannot be undone by this release.
2. For legacy browser-only records, only the device owner who controls all the relevant data should use the reviewed local snippet in [tools/archive-legacy.js](tools/archive-legacy.js) on the original LifeHub origin through browser developer tools. It downloads the exact legacy strings including malformed data into an unverified version 1 archive after confirmation. It has no network or storage writes and is excluded from the app build. Keep the file encrypted at rest. Do not use the snippet on a shared profile with unknown ownership.
3. Compare that archive against the proper account export offline. Manually reconcile verified missing records in their modules. No UID is inferred. The product intentionally rejects importing unverified archives, including historical transaction aliases, into an account. The old keys stay untouched. Cloud migration never consumes the unverified browser archive.
4. Prefer **Settings → Encrypted backup** and keep the passphrase separate. The .lhb wrapper uses AES-256-GCM, a random 12-byte IV and PBKDF2-HMAC-SHA256 with a random 16-byte salt and 600,000 iterations. The passphrase is never uploaded. There is no password reset. For compatibility, **Settings → Export JSON backup** still creates a plaintext version 3 export of the six supported sections and planner records. The file includes an account identifier and private data in plain text. Use only your own trusted files. Store them securely and keep them outside source control. Backups do not include login credentials or arbitrary unknown root fields.
5. Restore only into an empty matching workspace. Use the same passphrase for .lhb files or leave it blank for JSON. Imports are capped at 32 MiB. Authenticate first and refresh to pick up other devices’ writes before exporting. The restore rejects mismatched owner tags. A file tag cannot prove authenticity. Authenticated recovery rechecks the root and every destination record in a transaction. The cloud restore accepts up to 400 planner records and is subject to Firestore size limits. No overwrite or automatic merge is provided. Demo restore accepts demo backups only. Verify counts, amounts and photos against the original before resuming writes. The demo restore path has browser coverage. The cloud transaction has emulator coverage including atomic rejection. Real provider recovery still needs staging. A large export can exceed single-document restore limits. Preserve original backups and perform a staged recovery rehearsal.

