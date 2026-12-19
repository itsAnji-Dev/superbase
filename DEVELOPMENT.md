# LifeHub 2.0 development checklist

[Open LifeHub 2.0](https://itsanji-dev.github.io/superbase/v2/) · [Published files](https://github.com/itsAnji-Dev/superbase/tree/main/v2)

## Published interface

- [x] Bring Red Hat Guy to the overview and share the cinematic theme and navigation across all seven modules.
- [x] Add task editing, priority and title sorting, status filters, search and a completion bar.
- [x] Test the live pages with demo data at desktop and phone widths. Verify offline navigation, the Canvas fallback and the animated scene in Brave on a Zenbook.
- [x] Add compact view, widget reordering, adjustable rendering quality and local net-worth comparisons from matching backups.

## Audit and implementation

The starting point was lifehub-v2 at e938365, compared with the supplied main archive. The original README overstated live synchronization and security verification.

- [x] Review cache isolation (8a88402). Clearing shared keys on sign-out or account changes lost legacy data. Individual pages read storage before Firebase resolved, and Money independently trusted old transaction keys. Replace these paths with one auth boundary, no implicit migration, separate demo storage and immutable per-page identity checks.
- [x] Review consent and auth gate (5e705d8). Remove unused IP lookup fallbacks, keep explicit weather consent, gate direct module navigation and keep the standalone Studio controls separate from the overview.
- [x] Review offline behavior (e938365). Scope cache cleanup to this installation, precache the release as a unit, exclude arbitrary requests and avoid returning HTML to failed script requests. Old myhub caches are left alone to avoid deleting unrelated data.
- [x] Extract embedded scripts, constrain CSP, escape record attributes, restrict project links, remove hardcoded profile and portfolio examples, remove history truncation and stop retrying cloud saves without the embedded photos.
- [x] Preserve existing document structure with compare-before-write transactions. Add separate planner documents and deny-by-default candidate rules. Deny Cloud Storage access until private uploads are ready.
- [x] Build dashboard estimates, six-month chart, task completion, editable planner, timeline, global search, hide control, settings, export, recovery, optional 3D environment and a projected task completion ring.
- [x] Run production assembly, syntax checks, unit tests, Chromium at 1280×844 and 390×844, mocked auth race, offline demo navigation, planner create/edit/delete, ledger input, task creation and completion, backup round trip, injection text rendering, and local Firestore rules tests. Inspect desktop and narrow-screen captures. No real personal data needed.

## Second milestone on lifehub-v2

- [x] Add owner-only per-document access for tasks, transactions, collections and projects. Deny client changes to migration markers, inactive runs, frozen legacy fields, invalid record shapes and root field deletions.
- [x] Implement the [operator migration](tools/migration/README.md) with dry inspection, exclusive backup, stable IDs, checksums, idempotent staging, verified activation, conflict checks and guarded rollback. Test in a disposable emulator, including over 150 tasks, tampering, stale updates and rollback after new edits.
- [x] Add nine dashboard workspaces with search, editing, deletion, filtering, reports and JSON exports. Connect budgets to the ledger and dates to the planner. Treat accounts, lending and family totals as separate reports.
- [x] Add passphrase-protected backups, strict inbound schema validation, wrong-owner and corruption tests, empty-account restore and transactional recovery tests. Validate desktop and mobile-width demo round trips.
- [x] Run dependency audits for the application, SDK test harness and operator tool.

## Release blockers and follow-up

- [ ] Validate deployed rules independently. Exercise sign-in, redirect, logout, account switching, concurrent edits, offline transitions and cloud restore with two staging accounts. Verify Google provider settings, CSP, frame sources and mobile Safari redirect behavior.
- [ ] Verify a physical iPhone 13, light mode, keyboard and screen reader flows, low-power operation, WebGL failure and old-worker upgrade. Check all legacy editors including existing complex assets. Extend browser coverage and verify rate-source timestamps and additional input validation.
- [ ] Review shared-origin risks on GitHub Pages and external script dependencies. Prefer an isolated origin for sensitive data. Add framing restrictions through the host if available. The static CSP cannot protect against all third-party or same-origin risks.
- [ ] Validate cloud backups at scale and implement audited recovery for partial workspaces. Add a per-account encrypted offline store, durable pending writes, conflict UI, live refresh and safe deletion with reauthentication and subcollection cleanup.
- [ ] Migrate remaining asset photos and investment logs after staging the four supported sections. Legacy arrays stay frozen in the root for rollback and still count toward its size. Add pagination, cross-device change notifications, scalable restore and a reconciled retirement procedure for retained runs. The original document still has a 1 MiB ceiling. Legacy rules constrain owner and top-level shapes, not every nested entry.
- [ ] Implement private photo and document storage, authorization tests, upload validation and retention before enabling sensitive uploads. No health records or secrets in demo.
- [ ] Extend reporting into bank reconciliation, recurring transaction posting, holdings and returns, loan schedules, depreciation, detailed inventory, course planning and professional profiles. Add a calendar, recurring tasks, secure health records and private files. Extend automatic history, linked analytics and module-level editing, filters and exports.

## Deployment and rollback

1. Keep main unchanged during testing. Snapshot the current Pages artifact, deployed rules and cloud data. Keep secrets and data off GitHub. Compare deployed rules with these files before changing any policies, including unrelated app paths. Never assume a branch push deploys rules.
2. In an isolated Firebase staging project first, configure the web project and CSP frame origin. Run both test suites and inspect candidate rules. Confirm Storage deny-all would not interrupt existing clients. Test both account boundaries and the backup workflow. Block release on failures.
3. Restore the target public web configuration for production. Bump the cache suffix in sw.js on every asset change. Build from a clean checkout. Verify dist contains only public assets. Publish that directory as the Pages artifact under the existing base path only after the security checks pass. Apply reviewed backend rules separately. Close previous tabs so the waiting worker can activate. Verify offline navigation, login and record reads after deployment.
4. If problems arise, freeze writes and use a maintenance page or the last independently verified safe release. Avoid reviving the old auto-upload client. Rebuild with a fresh cache suffix, restore only reviewed restrictive rules and retain the records subcollection. Old clients do not understand the new records. Reconcile from verified backups on staging before resuming writes. Never wipe browser storage to force an update.



## Free online play and tactical art

- [x] WebRTC host and join codes plus casual matchmaking through the PeerJS lobby. Match state stays separate from personal records. Both modes completed in separate browser sessions on one machine.
- [x] Tactical character, retargeted animations, first-person gloved arms and two textured weapon models, shot recording, four map treatments and local credits.
- [ ] Verify cross-network connections on two physical devices. The player hosting a casual match can influence results and must remain connected. Use a dedicated authenticated service for ranked play.

## Iron Relay reconstruction

- [x] Stage room members in 3D, add opt-in room voice, animated reloads, display and touch settings, Space jump and V camera switching.

[Play Iron Relay](https://itsanji-dev.github.io/superbase/v2/game.html) · [Explore the task world](https://itsanji-dev.github.io/superbase/v2/game.html#world) · [Asset register, engine review and server setup](ARENA.md)

- [x] Replace primitive visuals with local glTF assets, animated operator, scanned surfaces, environment lighting, shadows, particles and instanced factory modules. Four compact layouts use the same kit. Game files stay outside ordinary precaching.
- [x] Add vertical aiming, pointer lock, jump, sprint, slide, crouch, two equipment choices, aim zoom, pause, radar, sound effects and persistent browser settings.
- [x] Preserve the classic task session, support editing and show multiple task markers among desks and sofas. Layout and room choice are local.
- [x] Exercise two-browser loopback matches, private session admission, mobile demo task completion, rejection of invalid credentials and bot navigation.
- [x] Run the Node match server on Render Free in Singapore, with WebSocket input, server scoring, reconnection grace and a health endpoint.
- [x] Add a private lobby, share links, guest IDs, mutual friends, room chat, mute, block, rematch voting, bot fill, FFA, team deathmatch, hardpoint, flag capture, loadouts, stereo audio and local career history.
- [x] Verify a live duel in two independent Brave sessions, room chat, direct friend invite, linked admission, rematch, four-seat hardpoint with bot fill, team matchmaking, mid-match reload and loadout changes. A local four-client test checks motion replication and block enforcement. This first production guest test ran on one computer.
- [x] Publish owner-only game profile and match receipt rules, test concurrent saves, replay, account isolation and restoration with Firebase emulators, and support shared guest and account rooms.
- [x] Play a private duel from Windows and a separate [GitHub-hosted Ubuntu runner](https://github.com/itsAnji-Dev/superbase/actions/runs/50225530815) over the public Render service. Both guest clients received 246 snapshots and the same 3–0 result.
- [x] Offer opt-in guest migration with a duplicate import receipt, preserving the local guest profile.
- [x] Retarget 11 directional gait cycles and add two-hand rifle placement, a sprint slide, takeoff and landing, crouched travel, a shoulder view and replicated peeking. Test movement on a four-client server and exercise desktop and phone-sized touch controls in Brave.
- [ ] Verify production sign-in on two physical devices. Measure capacity before widening the player cap. Competitive scoring is outside this release.
- [ ] Test mobile Safari on hardware. Expand the separate task rooms with movable furniture, trophies and placement sync.

## Iron Relay · Cinder Basin and team radio

- The arena server validates the current room and seat before forwarding voice, team messages and signals. No all-room fallback. Deploy the match service from lifehub-v2 before publishing the client. Existing tabs should refresh.
- Map index 4 uses an expanded perimeter, shared collision geometry, distant objectives, full-map radar and a reusable navigation grid. Test all modes with `npm test`. Build with `npm run build`.
- Mobile HUD preferences are stored in the browser per preset and orientation. Test Customize HUD, Save & use, reload and a match at both orientations. Test switching sides before readying up. Both voice controls should turn off and team messages should clear.
