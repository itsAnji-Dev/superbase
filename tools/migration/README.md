# Version 4 migration runbook

This operator tool moves tasks, transactions, collection items and portfolio projects to separate documents. It does not migrate assets, embedded photos, investment aggregates, or browser-only records. The account document stays intact, so existing large documents still need headroom. The app still reads it. The tool is excluded from the Pages build.

## Prerequisites

- Run from the repository root with Node 24.12+ and `npm ci --prefix tools/migration`. Use the emulator test in the root README first. No credentials are needed for local tests.
- For staging, use an isolated project with limited operator access via Application Default Credentials. The server library bypasses client rules. Do not place credentials or exports in the repository. Keep an encrypted full database backup before any live changes.
- Review and deploy the compatible rules and app to staging first. Verify the owner can read the schema marker and cannot write to it. Verify old-client changes to frozen sections are denied. The new client fails closed on missing marker permissions. Close old tabs and prevent old client use during cutover. Use one operator at a time.
- Set LIFEHUB_UID to the intended UID. For the local emulator set FIRESTORE_EMULATOR_HOST to 127.0.0.1:8187 and use a demo- project name. For staging unset the emulator host and set LIFEHUB_TARGET to the exact staging project ID. The project argument must match. No target is inferred from the browser or Git.

## Steps per account

Replace PROJECT and ABSOLUTE_FILE with the chosen project ID and an absolute path on a protected volume outside the checkout.

```sh
node tools/migration/migrate.mjs inspect PROJECT
node tools/migration/migrate.mjs backup PROJECT ABSOLUTE_FILE
node tools/migration/migrate.mjs stage PROJECT ABSOLUTE_FILE
node tools/migration/migrate.mjs activate PROJECT ABSOLUTE_FILE
```

1. Inspect validates IDs, exact supported row formats and date/amount constraints. Resolve unsupported or duplicate entries separately. No records are skipped. The summary refers to the legacy source, including after cutover.
2. Backup uses exclusive creation and verifies the saved copy against the source. It contains plaintext personal data. The SHA-256 digest checks consistency, not authorship. Counts and the digest cover all four logical sections. Absent sections count as empty.
3. Stage requires the exact backup and rechecks the source inside a transaction. The staging marker freezes legacy writes to these sections. App access pauses until activation or rollback. Copies use stable row IDs and order ranks in batches of 150. Rerun stage with the same file after interruption. A mismatched row halts the process. No existing row is overwritten.
4. Activate re-reads the complete target, checks order and content including every amount, and switches the marker atomically after rechecking the source. Reload and verify counts, ledger totals and access boundaries. Allow users back only after verification. Unmigrated accounts keep the legacy path. Clients can write only to the active run.
5. For rollback, run `node tools/migration/migrate.mjs rollback PROJECT ABSOLUTE_FILE`. Staged copies remain isolated. An active run is locked for comparison and will return to legacy only when it still matches the original snapshot. Differences restore active mode and stop rollback. If interrupted in checking, rerun rollback. If the source or backup changed, keep access suspended until reconciled by the operator. For post-cutover edits, export current data and reconcile separately. Retained runs are never deleted or reused.

The browser reads all migrated rows for an overview. Module pages request only their relevant migrated collection. Writes compare the affected records inside a transaction. Other records can change concurrently. Refresh for newer data. Bulk changes over 400 rows are refused. Large migrations incur per-document reads and writes.

