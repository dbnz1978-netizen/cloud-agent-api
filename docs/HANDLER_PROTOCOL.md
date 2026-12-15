# PHP handler protocol

This document is based on the supplied Cloud Agent PHP handler source archive.

## Main handler

The main endpoint accepts HTTPS POST requests using `application/x-www-form-urlencoded`.

Headers:
- `X-API-Key: <handler API key>`

Form fields:
- `dch_action=site_files_v1`
- `payload=<JSON object>`

Example connectivity request:

```json
{ "op": "ping" }
```

The PHP response is JSON and contains a success flag, message and data. The exact response envelope should be verified against the deployed handler version before production use.

## Relevant file operations

- `ping`
- `capabilities`
- `list`, `walk`, `walk_close`
- `read`, `hash`, `stat`
- `write`, `delete`, `mkdir`, `rmdir`
- `upload_begin`, `upload_chunk`, `upload_status`, `upload_commit`, `upload_abort`
- `copy`, `move`

Chunked upload uses a SHA-256 digest and byte offsets. The client must verify the server's final hash before marking a file complete.

## Upload sequence

1. `upload_begin`: `{op,path,total_bytes,sha256,create_parents,overwrite}`
2. `upload_chunk`: `{op,upload_id,offset,content_base64}`
3. `upload_status`: `{op,upload_id}` when resuming or checking progress.
4. `upload_commit`: `{op,upload_id}`
5. `hash`: verify the final destination SHA-256.

Use the maximum chunk size advertised by `capabilities`; the handler source currently advertises up to 1 MiB.

## Capabilities

The handler also accepts `dch_action=handler_capabilities_v2` for capability discovery. It reports the deployed handler version, PHP extensions, server limits and available features.

## Updater endpoint

The separate `updater.php` accepts HTTPS POST with JSON body and header `X-DCH-Updater-Key`. Supported operations in the supplied source:
- `status`
- `install`
- `rollback`
- `prune_legacy_bridges`

The updater key is not the same as the main handler API key. The desktop sync client should not call the updater unless the user explicitly starts a handler maintenance operation.
