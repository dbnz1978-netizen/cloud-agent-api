# Cloud Agent API

Windows desktop application for monitoring a GitHub repository and synchronizing its changes to either a hosting server through the project's PHP handlers or a selected local folder.

## Project status

**Initial foundation (0.1.0):** modular Electron application shell, compact dark UI, secure local settings, connection checks, setup instructions and Windows packaging configuration.

The automatic synchronization engine, durable retry queue and final handler archive packaging are planned modules and must be completed and tested before calling this a production release.

## Requirements

- Windows 10/11 x64
- Node.js 24 LTS or newer for development/build
- npm

End users will receive a Windows installer and a portable build; Node.js is not required on their computers.

## Development

```bash
npm install
npm run dev
```

## Build for Windows

```bash
npm run dist
```

Artifacts are written to `release/`.

## Core behavior

- One GitHub token with read access to the repositories it should monitor.
- Hosting mode: HTTPS handler URL + handler API key.
- Local mode: selected Windows folder; hosting credentials are not used.
- Per-copy settings and profile data are stored under `%APPDATA%/Cloud Agent API/profiles/` in a profile derived from the executable's folder, so separately copied app folders can run independently.
- Secrets are encrypted using Windows DPAPI through Electron's `safeStorage` when available.
- The UI has independent connection states and a live activity list limited to ten visible rows.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [User guide](docs/USER_GUIDE.md)
- [Security](docs/SECURITY.md)
- [Handler protocol](docs/HANDLER_PROTOCOL.md)
- [Development plan](docs/ROADMAP.md)

## Handler package

The original PHP handler sources are maintained as a separate package. See [handlers/README.md](handlers/README.md). The app must only offer a handler ZIP after the verified source files have been added and the package has been generated.
