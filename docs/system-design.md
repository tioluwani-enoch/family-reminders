System Design Options

Problem recap
- A desktop app that runs on startup to remind you to text/call family weekly and parents daily, sourcing messages from a local JSON file and notifying you to follow up on replies.

Non-functional requirements
- Reliability: App should auto-start and recover gracefully after restarts
- Privacy: Local data should be stored securely; avoid exposing contacts or templates
- Portability: Cross-platform (Windows/macOS/Linux) if possible
- Usability: Simple UI for templates and manual overrides
- Observability: Basic logging and error reporting; users can view recent activity

Design choices and tradeoffs
- Data store: Local SQLite with optional encryption vs plain JSON files
 - SQLite offers structured queries and better data integrity; encryption adds security but increases complexity
- Scheduling: In-app scheduler vs OS-level task scheduler
 - In-app scheduler is portable but must keep running; OS-level schedulers can handle startup and wakeups more reliably
- Messaging provider abstraction
 - Start with a single provider (e.g., local mock or WhatsApp-like API) and add providers later via an adapter layer
- Offline-first vs online sync
 - Start offline-only with templates and logs stored locally; add cloud sync later if needed
- Security & permissions
 - Prefer least-privilege and use OS-provided secure storage for sensitive data

Data model sketch (local storage)
- Contact: id, name, relation, preferredChannel (WhatsApp/SMS/Call), daily/weekly flag, lastContacted
- Schedule: dayOfWeek, timeOfDay, targetGroup (parents, uncles, aunts)
- Template: id, dayKey (e.g., Monday), content, placeholders
- MessageLog: id, contactId, timestamp, method, status (sent/failed/delivered/replied), replySummary

Failure modes and mitigation
- App crash on start: implement robust startup sequence with try/catch and fallback states
- Missing templates.json: fail gracefully with local defaults and an alert
- Messaging provider failure: retry logic with exponential backoff and user notification

Security considerations
- Encrypt sensitive data at rest if possible
- Do not log sensitive message content in plain text
- Provide a user-facing privacy notice about data usage
