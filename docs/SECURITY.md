# Безопасность

- GitHub token and handler API key are never rendered back into the UI.
- Secrets are encrypted using Electron safeStorage, which uses Windows DPAPI on Windows.
- If secure storage is unavailable, the app refuses to save a newly entered secret in plaintext.
- Renderer has context isolation, sandbox enabled and Node integration disabled.
- Content Security Policy is local-only.
- Handler requests are HTTPS-only and use the handler's expected `X-API-Key` header.
- GitHub token should have read-only repository permissions.
- The hosting handler key is separate from the updater hosting key. Do not interchange them.
- Do not write secrets to logs, crash reports or activity messages.
- The synchronization engine must reject absolute paths, traversal segments, reserved Windows device names and writes outside the selected local root.
- File writes must use temporary files and atomic rename where possible.
- A remote delete must be derived from a verified repository diff and must never target protected handler/config/private-storage paths.
- Before the first mirror operation, require an explicit user confirmation and a dry-run summary.
- Network errors are retryable; authorization errors and invalid paths are not blindly retried.
