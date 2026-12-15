# Архитектура

## Принципы

- Windows-first desktop application.
- Electron main process owns filesystem access, secrets, network requests and native dialogs.
- Renderer is isolated: no Node.js integration and no direct filesystem/network access.
- IPC is limited to explicit operations exposed by preload.
- Each packaged executable path is hashed to a separate profile under `%APPDATA%/Cloud Agent API/profiles/`. Copies launched from different folders therefore use separate settings and logs.
- The app deliberately does not request a single-instance lock: independent copies may run side by side.

## Modules

```text
src/
  main/
    index.js                 Electron lifecycle, window and IPC composition
    preload.js               Narrow, typed-by-contract renderer bridge
    storage/
      index.js               Atomic settings persistence and DPAPI secret wrapper
      activity.js            Append-only activity history; UI reads at most 10 rows
      queue-store.js          Durable per-file job state and restart recovery data
    services/
      github.js              GitHub repository metadata and connectivity
      handler.js             Existing PHP Site Files API v1 client
      local-target.js         Local folder access and writeability check
      voice.js                Windows System.Speech integration
  renderer/
    index.html               Compact application layout
    styles.css               Dark single-color visual system
    app.js                   UI state and event wiring
docs/
handlers/
```

## Runtime flow

1. User saves repository, GitHub token and destination mode.
2. Main process encrypts credentials with Electron safeStorage (Windows DPAPI).
3. GitHub connectivity check validates repository access and reads default branch metadata.
4. Hosting mode checks the handler with `dch_action=site_files_v1`, operation `ping`, and `X-API-Key`.
5. Local mode uses the selected folder and does not call the hosting handler.
6. Activity events are persisted to JSONL; the renderer displays only the newest ten rows.

## Planned synchronization modules

- `services/sync-engine.js`: polling, commit comparison, change manifest and sequential application.
- `storage/queue-store.js`: durable job queue, per-file state and restart recovery data (storage module implemented; engine integration remains).
- `services/local-target.js`: safe local writes, atomic replace and SHA-256 verification.
- `services/hosting-target.js`: resumable uploads through `upload_begin/upload_chunk/upload_commit`.
- `services/voice.js`: Windows speech notifications (test action implemented; sync-event announcements are wired with the sync engine).
- `services/handler-package.js`: verify and export the exact PHP handler package as ZIP.

The first implementation must never advance the last-synced commit until every changed file and deletion has been verified at the destination.
