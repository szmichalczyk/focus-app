# Changelog

All notable changes to Focus. Downloads are on the [releases page](../../releases).

## 0.3.10 — 2026-12-09

### Fixed
- **Video calls no longer break into pieces.** On a call you listen without touching the mouse or keyboard, so after a few minutes Focus took you for away and cut the call into short entries with gaps. Now a call in front (Zoom, Google Meet, FaceTime, Teams, Webex, Slack huddles) keeps counting while you are idle. When the call ends or moves behind, the entry stops at its last moment.

## 0.3.9 — 2026-12-02

### Fixed
- **No more phantom hours after closing the lid.** A sleeping Mac still wakes in the background every few minutes, and the app that was in front still reports as frontmost. Focus used to stretch its last entry to each of those wakes, so hours away could show up as one long app run. Now nothing is recorded while the screen is locked or the Mac sleeps, and after any gap the last entry ends at its last real sample.

## 0.3.8 — 2026-12-02

### Added
- **Custom period.** Reports, Activity and project pages have a Custom option next to Day, Week, Month, Year and All time. It opens a two-month calendar: click the first and last day (hovering previews the range) or type the dates, then Apply. The arrows move the range by its own length.
- Charts fit the range: bars by day up to two months, by month beyond that, by year past four years.

## 0.3.7 — 2026-11-25

### Changed
- Grouped sessions open and close with motion: the list slides open, the sessions fade in and the chevron turns. With Reduce Motion on, they open instantly.

## 0.3.6 — 2026-11-25

### Changed
- **Sessions grouped by project.** In Activity, "Where the time went" by Session folds the sessions of one project into a single row with their total time. Click it to see each session. A project with a single session stays a plain row. Threads of a Claude app project show up together this way.

## 0.3.5 — 2026-11-25

### Fixed
- **Claude app projects.** Threads of a project in the Claude app are now filed under the project's name instead of its folder, and titled with what you wrote instead of "</wake>".
- A tool call that passed its own `sessionId` could show up as an extra, untitled Claude Code session.
- Claude Code sessions from the last 90 days are read again once, so existing runs get the right names.

## 0.3.4 — 2026-11-16

### Added
- **Codex session tracking.** Focus now reads Codex session logs (`~/.codex/sessions`) next to Claude Code ones. Each session shows up as Codex in the activity stream, Activity and project reports, with the project folder and the thread name (or the start of your first prompt). Renamed threads follow along.
- Codex reviewer, subagent and `codex exec` threads are skipped, so only sessions you started count.
- A **Codex sessions** switch in the welcome screen and in Settings (on by default). Nothing from the conversation itself is kept.

### Changed
- Claude Code and Codex are grouped the same way: "Group sessions by" Project or Session.

## 0.3.3 — 2026-11-16

### Fixed
- No more Keychain password prompt for "Focus Safe Storage". Focus doesn't use the Keychain at all now. If you saw the prompt, you can delete that item in Keychain Access.

## 0.3.2 — 2026-11-16

### Fixed
- Downloaded copies no longer read as "damaged": the finished app is re-signed so its signature is valid.
- Building from a fresh clone (`npm install && npm run make`) produces an app that opens.

### Docs
- Current macOS steps for opening an app from an unidentified developer. Apple Silicon only.

## 0.3.1 — 2026-11-16

### Fixed
- The packaged app crashed on start ("Cannot find module 'better-sqlite3'"). The database module now ships inside the app.

## 0.3.0 — 2026-11-16

### Added
- First-launch welcome: what Focus records, a switch per source and the Accessibility step. Nothing is recorded until you finish it.
- Empty states for the calendar, reports and sidebar, and an Accessibility nudge.
- Error states: a screen that fails shows a retry instead of going blank, and a banner appears when data can't be read.
- Press feedback on calendar tiles, SF Symbols throughout, unified sidebar rows.

## 0.2.0

- First public version: timer and week calendar, automatic activity (apps, windows, browser tabs, Claude Code sessions), reports and projects.
