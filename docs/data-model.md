# Data Model

Entities
- Contact: id (string), name (string), relation (string), channel (enum: WhatsApp, SMS, Call), dailyTarget (bool), weeklyTarget (bool), lastContacted (timestamp), locale (string), notes (string)
- Template: id (string), dayOfWeek (int 0-6), channel (enum), content (string with placeholders), isActive (bool)
- Schedule: id (string), group (string; e.g., parents, uncles, aunts), days (array of int 0-6), timeOfDay (string, e.g., "09:00"), enabled (bool)
- MessageLog: id (string), contactId (string), timestamp (timestamp), method (string), status (enum: planned, sent, delivered, replied, failed), content (string), replySummary (string)
- AppConfig: id (string), startupEnabled (bool), templatesVersion (string), lastSync (timestamp)

Relationships
- A Contact can have many MessageLog entries.
- A Schedule links to a set of Contacts via group and day/time.
- Templates are read by the TemplateEngine and applied to Schedules.

Indexing and queries (suggested)
- Index on MessageLog.contactId for fast lookup of logs per contact
- Unique constraints on id fields; optional index on lastContacted for quick queries by date

Notes
- This model is intentionally simple for a local-first app; you can evolve with migrations if you add fields later.
