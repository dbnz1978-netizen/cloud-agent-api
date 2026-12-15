# Hosting handlers package

The desktop app is intended to provide a downloadable ZIP containing these exact PHP files:

- `handler.php`
- `handler_security.php`
- `updater.php`

The original source archive supplied for analysis contains these three files. They must be copied here from the verified source archive without modifying their contents, then packaged as `cloud-agent-handlers.zip` during the release build.

**Important:** do not create a placeholder ZIP or present an incomplete package as installable. The UI currently reports clearly when the archive is not available.

Expected archive root:

```text
cloud-agent-handlers.zip
  handler.php
  handler_security.php
  updater.php
```

Before publishing the archive:
1. Compare the three files against the approved source archive.
2. Run PHP syntax checks on all files.
3. Record SHA-256 hashes.
4. Confirm the setup instructions match the included handler version.
