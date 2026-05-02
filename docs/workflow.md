# Workflows

Overview
- This document outlines the typical flows the app will support: startup, daily reminders for parents, and weekend reminders for uncles/aunts, including how templates are selected and how you’re prompted to send messages.

Startup workflow
- App starts on system boot, loads config, initializes data stores, and schedules daily/weekly checks.
- If the app cannot reach local data, it should fall back to defaults and show a basic UI with status indicators.

Daily reminder workflow (parents)
- At the scheduled time for the day, the app checks which parents are due for texting.
- For each due contact, it loads the appropriate daily template from templates.json, personalizes if needed, and prompts the user to send.
- If the user sends the message, log the event as sent and await possible replies.
- If no message is sent by the user, optionally queue and remind again later or skip per user preference.

Weekly reminder workflow (uncles/aunts)
- Similar to daily workflow but triggered on the weekend configured in Schedule for the weekly group.
- Fetch a template, prepare the message, prompt user to send, and log the attempt.

Reply handling and follow-ups
- If a reply is detected (via provider or user input), mark as replied and prompt for a response if appropriate.
- If no reply after a configured window, trigger a follow-up reminder or escalate according to user settings.

Data flow notes
- Templates are read from templates.json; messages are composed with simple placeholders (e.g., {name}, {relation}).
- All actions (send, reply, follow-up) are recorded in a MessageLog for auditing and follow-up decisions.

Edge cases
- Missing templates.json: use a safe default template and show a warning to the user.
- External provider downtime: queue retries with exponential backoff and notify the user of issues.
