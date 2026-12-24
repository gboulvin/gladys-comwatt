# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- A Comwatt server that never answers no longer blocks the integration for up to five minutes: every request now gives up after 15 seconds.

## [1.1.0] - 2026-12-11

### Added

- Comwatt integration: reads the Comwatt cloud (go.comwatt.com) and exposes production, consumption, grid injection and grid draw as power sensors.
- Scene triggers "Solar surplus started" and "Grid draw started", scene action "Refresh Comwatt data", dashboard widget "Solar energy", and a "Test the connection" button.
- Manifest texts and documentation in English, French, German and Spanish; France-only (`countries`), cloud transport.

### Changed

- Checked the SDK: `@gladysassistant/integration-sdk` 0.16.1 is already the latest version.

### Removed

- Demo devices, the Open-Meteo example and their tests, manifest entries and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-comwatt/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-comwatt/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-comwatt/releases/tag/v1.1.0
