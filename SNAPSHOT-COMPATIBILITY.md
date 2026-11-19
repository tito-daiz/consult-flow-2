# Snapshot compatibility

You plan to copy the GHL setup (custom fields, workflows, pipelines,
calendars, forms, tags) to the target sub-account using a **Snapshot**.
This lists what a snapshot carries over automatically and what you must
create or re-link by hand afterwards — because IDs change between
sub-accounts.

## Carried over by the snapshot (structure, not IDs)

A snapshot recreates the *structure* in the target sub-account, but every
object gets a **new ID**. So the shape arrives; the IDs in your `.env` do not.

| Object | Carried over? | Notes |
|---|---|---|
| Custom fields | ✅ structure | New field IDs/keys. App matches by field key where possible; otherwise re-link. |
| Pipelines + stages | ✅ structure | New pipeline/stage IDs. Stages match by name (Onboarded, Week 1…12, Completed, Dropped / Paused). |
| Calendars | ⚠️ partial | Calendar *settings* may carry over, but calendar IDs are new. Re-link via `.env`. |
| Workflows | ✅ structure | New workflow IDs; internal references to fields/calendars may need re-pointing in the workflow editor. |
| Forms / surveys | ✅ structure | New form IDs. Form submissions still attach to contacts by email. |
| Tags | ✅ | Tags are name-based, so `program-active`, `recovered`, `program-complete` carry over cleanly. |
| Custom values / dropdowns | ✅ | Dropdown options (Week Status, Health Status, Program) carry over. |
| Opportunities | ❌ | Existing opportunities do NOT move; the target starts with none. |
| Contacts / students | ❌ | Contacts do NOT move with a snapshot. The target starts empty. |

## Must be re-linked manually after the snapshot

Because IDs change, update these in `.env` after applying the snapshot:

1. **`VITE_LOCATION_ID`** — the target sub-account's location ID.
2. **`VITE_COACHING_CALENDAR_ID`** — the target's coaching calendar ID.
3. **`VITE_CSM_CALENDARS`** — each target CSM's calendar ID.
4. **`TRACKING_ID`** — the target's tracking ID (new per sub-account).

## Must be re-pointed inside the workflows (in the GHL workflow editor)

Workflows reference fields, calendars, and pipelines by ID internally. After
the snapshot, open each workflow in the target sub-account and confirm:

- "Set custom field" actions point to the recreated fields (match by name).
- Calendar actions point to the recreated calendars.
- "Move pipeline stage" actions point to the recreated pipeline.
- Task-creation actions still assign to the right user/role.

## What does NOT need re-linking

- **Tags** — name-based, so `program-active`, `recovered`, `program-complete`
  work as-is.
- **Form submission routing** — forms attach to contacts by email, which is
  stable across sub-accounts.
- **Pipeline stage names** — the app matches stages by name, not ID.
- **Custom field keys** — where the app matches by key, no re-link needed.

## Summary

The snapshot gets you 80% of the way: the structure (fields, pipelines,
workflows, forms, tags) is recreated. The remaining 20% is re-linking the
four ID-based values in `.env` and re-pointing internal references inside the
recreated workflows. Plan for a short manual pass after applying the
snapshot.
