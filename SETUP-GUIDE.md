# Pointing the app at a new sub-account

This guide takes the app from one sub-account to another using config only —
no code changes. The companion `.env.example` lists every variable; this is
the step-by-step.

## Prerequisites

You need a sub-account with the Khallek Msaytar setup already in place
(custom fields, pipelines, calendars, forms, tags). The fastest way to get
there is a **Snapshot** — see SNAPSHOT-COMPATIBILITY.md for what a snapshot
carries over and what you re-link by hand.

## Step 1 — Copy the env template

```
cp .env.example .env
```

## Step 2 — Fill in the public (browser-safe) values

| Variable | Where to find it |
|---|---|
| `VITE_LOCATION_ID` | Sub-account → Settings → Business Profile → Location ID (also in the sub-account URL) |
| `VITE_COACHING_CALENDAR_ID` | Sub-account → Calendars → open the coaching calendar → ID in settings/embed URL |
| `VITE_CSM_CALENDARS` | For each CSM: Sub-account → Calendars → open their support calendar → ID. Format: `csm-1=ID1,csm-2=ID2`. Leave empty to fall back to the coaching calendar. |
| `VITE_VIDEO_LINK_DOMAIN` | Your video-conference domain (default `meet.northouse.co`). |
| `VITE_PROGRAM_NAME` | The display name (default `Khallek Msaytar`). |
| `VITE_TRACKING_ENDPOINT` | Rarely changed; same for every sub-account. |

## Step 3 — Fill in the server-only values

| Variable | Where to find it |
|---|---|
| `TRACKING_ID` | Sub-account → Integrations / Tracking → the ID beginning with `tk_`. Server-only — never bundled into the browser. |
| `LOCATION_ID` | Mirror of `VITE_LOCATION_ID` for server-side use. |

## Step 4 — Add a new CSM later

No code change. Add one entry to `VITE_CSM_CALENDARS`:

```
VITE_CSM_CALENDARS=csm-1=abc123,csm-2=def456,csm-3=ghi789
```

The app routes a student to their assigned CSM's calendar automatically.

## Step 5 — Verify

1. Restart the dev server so it picks up the new `.env`.
2. Sign in as a student and book a coaching call — confirm the booking routes
   to the coaching calendar.
3. Book a CSM support call — confirm it routes to that CSM's calendar (or the
   coaching calendar if none is configured).
4. Submit homework — confirm the `student_homework_submitted` event reaches
   the new sub-account's tracking endpoint (check the tracking dashboard).

## Security split (why which prefix)

- `VITE_` variables are **bundled into the browser**. Only publishable values
  live here: location ID, calendar IDs, the public tracking endpoint, the
  video domain, the program name. None of these are secrets.
- Unprefixed variables (`TRACKING_ID`, `LOCATION_ID`) are **server-only**.
  The tracking ID is a publishable identifier, not a secret token, but it is
  used solely server-side so it never ships to the client. No API key, OAuth
  secret, or service-role credential ever uses a `VITE_` prefix or appears in
  client code.
