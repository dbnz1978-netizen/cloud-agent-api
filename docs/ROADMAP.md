# Development plan

## Milestone 1 — Foundation
- [x] Electron project skeleton and Windows packaging targets
- [x] Compact dark UI shell with minimize/close controls
- [x] GitHub and hosting connection checks
- [x] Local folder picker and destination mode
- [x] Per-copy profile directory
- [x] Encrypted secret persistence through Windows safeStorage
- [x] Activity history with a ten-row UI limit
- [x] Windows speech synthesis service and test button
- [x] In-app setup guide and local folder access check
- [x] Setup and security documentation
- [ ] Include and verify the original PHP handler files in the distributable ZIP

## Milestone 2 — Synchronization engine
- [ ] Poll selected GitHub branch at a configurable interval
- [ ] Detect commits and compare last processed SHA with current HEAD
- [ ] Build deterministic manifest for added, modified, renamed and deleted files
- [ ] Sequential file transfer to local or hosting target
- [ ] Respect .gitignore and configurable exclusions
- [ ] Hash verification at destination
- [ ] Commit checkpoint only after full verification

## Milestone 3 — Recovery and notifications
- [x] Durable queue store with per-file status, retry count and upload offset persistence
- [ ] Integrate queue with the live synchronization engine and restart recovery
- [ ] Resume incomplete jobs after process or Windows restart
- [ ] Exponential retry for transient network failures
- [ ] Prevent duplicate simultaneous jobs per instance
- [ ] Speak sync lifecycle events in Russian (changes found, upload complete, errors)
- [ ] Live event stream capped at ten visible rows

## Milestone 4 — Release validation
- [ ] Automated tests for path safety, diffs, retries and resume
- [ ] Verify hosting API against the exact PHP handler release
- [ ] Test local and hosting targets independently
- [ ] Test two or more independent app copies
- [ ] Build and test NSIS installer and portable EXE on Windows 10/11
- [ ] Produce checksums and release notes
