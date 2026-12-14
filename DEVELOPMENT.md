# LifeHub development checklist

## Audit and implementation

The starting point was lifehub-v2 at e938365, compared with the supplied main archive. The original README overstated live synchronization and security verification.

- [x] Review cache isolation (8a88402). Clearing shared keys on sign-out or account changes lost legacy data. Individual pages read storage before Firebase resolved, and Money independently trusted old transaction keys. Replace these paths with one auth boundary, no implicit migration, separate demo storage and immutable per-page identity checks.
- [x] Review consent and auth gate (5e705d8). Remove unused IP lookup fallbacks, keep explicit weather consent, gate direct module navigation and stop auto-loading the immersive scene on the dashboard.
- [x] Review offline behavior (e938365). Scope cache cleanup to this installation, precache the release as a unit, exclude arbitrary requests and avoid returning HTML to failed script requests. Old myhub caches are left alone to avoid deleting unrelated data.
- [x] Extract embedded scripts, constrain CSP, escape record attributes, restrict project links, remove hardcoded profile and portfolio examples, remove history truncation and stop retrying cloud saves without the embedded photos.
- [x] Preserve existing document structure with compare-before-write transactions. Add separate planner documents and deny-by-default candidate rules. Deny Cloud Storage access until private uploads are ready.
- [x] Build dashboard estimates, six-month chart, task completion, editable planner, timeline, global search, hide control, settings, export, recovery, optional 3D environment and a projected task completion ring.
- [x] Run production assembly, syntax checks, unit tests, Chromium at 1280×844 and 390×844, mocked auth race, offline demo navigation, planner create/edit/delete, ledger input, task creation and completion, backup round trip, injection text rendering, and local Firestore rules tests. Inspect desktop and narrow-screen captures. No real personal data needed.

## Release blockers and follow-up

- [ ] Validate deployed rules independently. Exercise sign-in, redirect, logout, account switching, concurrent edits, offline transitions and cloud restore with two staging accounts. Verify Google provider settings, CSP, frame sources and mobile Safari redirect behavior.
- [ ] Verify a physical iPhone 13, Zenbook, light mode, keyboard and screen reader flows, low-power operation, WebGL failure and old-worker upgrade. Check all legacy editors including existing complex assets. Add CI, full browser matrix, rate-source timestamps and additional input validation. The legacy pages still use their own visual system.
- [ ] Review shared-origin risks on GitHub Pages and external script dependencies. Prefer an isolated origin for sensitive data. Add framing restrictions through the host if available. The static CSP cannot protect against all third-party or same-origin risks.
- [ ] Validate cloud backups at scale and implement audited recovery for partial workspaces. Add a per-account encrypted offline store, durable pending writes, conflict UI, live refresh and safe deletion with reauthentication and subcollection cleanup.
- [ ] Move legacy arrays into individual documents. Export and compare checksums first, freeze older writers, stage idempotent copies by stable ID, verify per-section counts and balances, then cut over with a version marker and preserve read-only originals for rollback. The current user document still has a 1 MiB ceiling. Planner reads are unpaginated. Legacy rules constrain owner and top-level changes, not every nested entry.
- [ ] Implement private photo and document storage, authorization tests, upload validation and retention before enabling sensitive uploads. No health records or secrets in demo.
- [ ] Extend accounts, budgets, recurring expenses, family finance, holdings and returns, lending and repayments, asset depreciation, collections and warranties. Add calendar, recurring tasks, habits, education, security learning, career, health, construction and inventory workflows. Complete linked analytics, historical net worth, module-level CRUD/filter/export, dashboard customization and adaptive 3D.

## Deployment and rollback

1. Keep main unchanged during testing. Snapshot the current Pages artifact, deployed rules and cloud data. Keep secrets and data off GitHub. Compare deployed rules with these files before changing any policies, including unrelated app paths. Never assume a branch push deploys rules.
2. In an isolated Firebase staging project first, configure the web project and CSP frame origin. Run both test suites and inspect candidate rules. Confirm Storage deny-all would not interrupt existing clients. Test both account boundaries and the backup workflow. Block release on failures.
3. Restore the target public web configuration for production. Bump the cache suffix in sw.js on every asset change. Build from a clean checkout. Verify dist contains only public assets. Publish that directory as the Pages artifact under the existing base path only after the security checks pass. Apply reviewed backend rules separately. Close previous tabs so the waiting worker can activate. Verify offline navigation, login and record reads after deployment.
4. If problems arise, freeze writes and use a maintenance page or the last independently verified safe release. Avoid reviving the old auto-upload client. Rebuild with a fresh cache suffix, restore only reviewed restrictive rules and retain the records subcollection. Old clients do not understand the new records. Reconcile from verified backups on staging before resuming writes. Never wipe browser storage to force an update.

