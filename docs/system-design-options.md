# System Design Options

Overview
- This document captures non-functional considerations and design choices for a desktop reminder app that runs on startup, checks daily/weekly reminders, and fetches templates from a local JSON store.

Option A: Electron-based desktop app
- Pros: Large ecosystem, rapid iteration, cross-platform UI with web tech
- Cons: Heavier footprint; potential performance issues on low-end machines
- Architecture: Monolithic UI with a small background process for scheduling; local SQLite store; MessengerAdapter implemented in JS

Option B: Tauri-based desktop app
- Pros: Smaller footprint; uses Rust for background tasks; strong security model
- Cons: Rust setup and toolchain required; slightly steeper learning curve
- Architecture: UI in web tech, background Rust process for scheduling and messaging; local SQLite or JSON storage; MessengerAdapter implemented in a cross-language boundary

Option C: Native (.NET MAUI, or Swift/Kotlin) cross-platform
- Pros: Best native performance, UI parity with OS conventions
- Cons: Higher development overhead; harder cross-platform consistency
- Architecture: Shared data model with platform-specific rendering; plugin system for providers; local storage with SQLite

Option D: Hybrid with background service pattern
- Pros: Clear separation of concerns; easier testing of business logic
- Cons: IPC and deployment complexity
- Architecture: Separate background service (Node/Rust/.NET) handling scheduling and message sending; UI communicates via IPC/REST; shared local data store

Key considerations
- Data store: SQLite with optional encryption vs JSON-based storage; migrations if schema evolves
- Scheduling: In-app scheduler vs OS-provided scheduling (e.g., Windows Task Scheduler, macOS launchd)
- Messaging providers: Abstract adapters for WhatsApp, SMS, etc.; pluggable architecture for future providers
- Security: Encrypt sensitive data at rest; least-privilege permissions; clear privacy notices
- Testing: Unit tests for data layer; UI tests for flows; end-to-end tests for messenger interactions
