# Submission Notes: Reflections, Trade-offs & Next Steps

### What I’d build next
* **Automated Time-Tracking Sync**: In a real agency setup, nobody wants to manually export and upload Excel sheets every month. I'd add direct API connectors to Harvest/Clockify/Jira so hours and costs sync automatically.
* **AI Executive Briefing (Gemini/OpenAI integration)**: Instead of making a director click through multiple tables to find trends, I'd pass the aggregated monthly stats to an LLM to generate a quick 3-bullet summary (e.g. which project suffered scope creep, which team had low billable hours, and top margin drivers).
* **Role-Based Views**: Right now everyone sees everything. In practice, project managers should only see hours and gross margins, while sensitive base salary numbers and overhead settings should be restricted to leadership.

---

### What I cut and why
* **Backend Database (Postgres/SQLite)**: The requirement asked for a local-first app that runs on a clean machine with zero API keys or external services. Instead of making the reviewer set up Docker or a local database, I used IndexedDB. It keeps all data persistent across browser refreshes and server restarts without any setup overhead.
* **Inline Spreadsheet Editor**: I thought about letting users edit cells directly on screen, but building a solid table editor takes a lot of time and can introduce messy edge cases. I focused instead on a clean, idempotent file uploader that replaces or appends data cleanly, plus CSV export on all views.
* **Multi-Currency Support**: All 3 spreadsheets are strictly in AED, so adding FX rate conversion would have added unnecessary complexity without solving an actual problem in the dataset.

---

### What I’m not completely happy with
* **Client-side parsing on larger files**: SheetJS works great for our ~500 rows, but if someone drops a 50,000-row timesheet, parsing on the browser's main thread could stutter the UI. I would move that parsing to a Web Worker.
