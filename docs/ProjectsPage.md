# Technical Details

## Overview

"My TDM Plans" is served at the route `/projects`. The page component is `client/src/components/Projects/ProjectsPage.jsx`.

The page downloads the user's entire plan list in a single request. All filtering, sorting and paging then happen in the browser, and no API call is made for them. After any change, such as deleting, hiding, copying or submitting a plan, the page downloads the full list again.

```
GET /api/projects ──► projects (state)
                        │  add display fields (author, droName, idFormatted, alternative, shared)
                        ▼
                     enhancedProjects
                        │  pick the tab: active = !dateTrashed, deleted = dateTrashed
                        ▼
                     tabProjects
                        │  filter(p, filterCriteria)   (column filters + search box)
                        │  sort, applying each sort criterion in turn
                        ▼
                     sortedProjects
                        │  slice(page)
                        ▼
                     currentProjects ──► <ProjectTableRow> × N
```

### Main parts

| Part                                                 | Role                                                                                                                                                                                                          |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProjectsPage.jsx`                                   | Holds all state: the plan list, tabs, filters, sorting, paging, checked rows and the open dialogs. Defines the table columns.                                                                                 |
| `hooks/useProject.js` → `getProjects()`              | Fetches the plans, permanently deletes plans that have been in the trash for over 90 days, and moves plans to the current guidelines version when needed.                                                     |
| `UI/ColumnHeaderPopups/ProjectTableColumnHeader.jsx` | The column header. Clicking it opens a filter/sort popup chosen by the column's `popupType` (`StringPopup`, `DatePopup`, `UserPopup`, `VisibilityPopup`, `StatusPopup`, `SharedPopup`, `VersionPopup`, etc.). |
| `UI/ColumnHeaderPopups/Helpers.js`                   | Shared `filter()`, `ascCompareBy()` and `getSortOrdinal()`. The other grids, such as Submissions, use them too.                                                                                               |
| `ProjectTableRow.jsx` / `ProjectContextMenu.jsx`     | Render one row and its menu, including the PDF print, DRO picker and admin notes.                                                                                                                             |
| `MultiProjectToolbarMenu.jsx`                        | Actions for checked rows: CSV export, print, hide, delete.                                                                                                                                                    |
| `hooks/useCheckedProjectsStatusData.js`              | Summarizes the checked rows (for example, whether they are all hidden or all trashed) so the toolbar can enable or disable actions and toggle them.                                                           |

## Loading the data

1. **Before the page renders**, the router's root loader in `App.jsx` loads the site configuration and every guidelines version with its rules. These go into `ConfigContext` and `CalculationsContext`.
2. **When the page mounts**:
   - `fetchDroOptions()` loads the DRO list. It fills the DRO column and its filter.
   - `useProject().getProjects()` calls `GET /api/projects`. On the server, the stored procedure `Project_SelectAll @loginId` runs:
     - **Admins get every plan in the system.**
     - Other users get the plans they wrote plus the plans shared with them.
     - Each row includes `dateHidden` for the current user (from `ProjectHidden`), `shareCount`, and `isSharedWithMe`.
   - For each plan, `getProjects()` does one of two things:
     - **Trashed more than 90 days ago:** it calls `DELETE /api/projects/:id`. This purge runs in the browser on page load; there is no server cron job for it.
     - **Not trashed:** it calls `updateCalculationId()`. If the user can edit the plan, the plan is on an older guidelines version, the version isn't locked by an override, and the invoice isn't paid, it does three things. It moves the plan to `CURRENT_CALCULATION_ID`, recalculates the target points, earned points and project level in the browser (`useCalculator` → `tdm-engine`), and saves the result with `PUT /api/projects/updateCalculationId/:id`.
3. **Derived display fields** are added during render in `enhancedProjects`:

   | Field         | How it's built                                                         |
   | ------------- | ---------------------------------------------------------------------- |
   | `author`      | `"Last, First"`                                                        |
   | `droName`     | Looked up from the DRO list                                            |
   | `idFormatted` | `formatId(id)`                                                         |
   | `alternative` | `formInputs.VERSION_NO`                                                |
   | `shared`      | `getProjectShareStatus()`: `notShared`, `sharedByMe` or `sharedWithMe` |

   Filtering and sorting work on these derived fields as well as the raw ones.

4. **Each row** runs `calculate(project)` again in the browser to build the PDF report. This needs no API call because the rules are already in `CalculationsContext`.

## Web API endpoints

### Called when the page loads

| Endpoint                                    | Called from                      | Purpose                                                                          |
| ------------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------- |
| `GET /api/configs`                          | Root loader (`getConfigs`)       | Provides `CURRENT_CALCULATION_ID` and other settings                             |
| `GET /api/calculations/includeRules`        | Root loader (`getCalculations`)  | All guidelines versions with their rules, for the in-browser calculations        |
| `GET /api/projects`                         | `useProject.getProjects`         | The plan list (`Project_SelectAll`)                                              |
| `GET /api/dro/`                             | `fetchDroOptions`                | DRO names                                                                        |
| `PUT /api/projects/updateCalculationId/:id` | `useProject.updateCalculationId` | Moves a plan to the current guidelines version and saves the recalculated totals |
| `DELETE /api/projects/:id`                  | `useProject.getProjects`         | Permanently deletes plans trashed more than 90 days ago                          |

### Called by user actions

Every action below ends by calling `updateProjects()`, which repeats `GET /api/projects`.

| Action                                              | Endpoints                                                                                                                                                                                                                                            |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Copy plan                                           | `GET /api/projects/:id` (fetches the latest copy), then `POST /api/projects`. If the saved totals are missing, `populateTargetPoints` first calls `GET /api/projects/:id`, `GET /api/calculations/1/rules` and `PUT /api/projects/updateTotals/:id`. |
| Delete or restore (one row or the checked rows)     | `GET /api/projectShare/projectId/:projectId` (the warning dialog lists the plan's shares). When deleting, also `DELETE /api/projectShare/:id` for each share. Then `PUT /api/projects/trash` with `{ ids, trash }`.                                  |
| Hide or unhide                                      | `PUT /api/projects/hide` with `{ ids, hide }`. Hiding is per user and stored in `ProjectHidden`.                                                                                                                                                     |
| Create snapshot                                     | `PUT /api/projects/snapshot`                                                                                                                                                                                                                         |
| Rename snapshot                                     | `PUT /api/projects/renameSnapshot`                                                                                                                                                                                                                   |
| Share snapshot                                      | `GET /api/projectShare/projectId/:projectId`, `POST /api/projectShare`, `DELETE /api/projectShare/:id`                                                                                                                                               |
| Submit snapshot                                     | `PUT /api/projects/submit`. If the plan replaces an earlier submission, first `GET /api/projects/verifyReplacement/:id` and then `PUT /api/projects/replaceByProject`.                                                                               |
| Assign DRO (admin)                                  | `PUT /api/projects/updateDroId/:id`                                                                                                                                                                                                                  |
| Admin notes (admin)                                 | `PUT /api/projects/updateAdminNotes/:id`                                                                                                                                                                                                             |
| Change guidelines version (admin)                   | `PUT /api/projects/updateCalculationId/:id`                                                                                                                                                                                                          |
| Recalculate totals (`ENABLE_UPDATE_TOTALS` setting) | `populateTargetPoints` for each checked plan (see Copy plan)                                                                                                                                                                                         |
| CSV export, PDF print                               | None. Both are generated in the browser from data already loaded.                                                                                                                                                                                    |

## Filtering

### State and saving

- The filter settings are one `filterCriteria` object. Its starting values are `DEFAULT_FILTER_CRITERIA`: `visibility: "visible"`, `type: "all"`, an empty `*List` array for each text column, and `null` start and end dates for each date column.
- **Each tab keeps its own filters and sort.** They are stored in `viewPreferences.active` and `viewPreferences.deleted`.
- `viewPreferences` is saved to `sessionStorage` on every change, under the key `PROJECT_VIEW_PREFERENCES_STORAGE_TAG`. It is reloaded by `loadViewPreferences()`.
  - Dates come back from storage as strings. `restoreFilterDates()` turns them back into `Date` objects.
  - The old `TAB_FILTER_CRITERIA_STORAGE_TAG` key is still read for its filters, but its sort settings are ignored.
- Changing a filter jumps back to page 1. Switching tabs also clears the row checkboxes.
- The **RESET SEARCH / FILTER / SORT** button restores both defaults for the current tab. It is disabled when nothing differs from the defaults; the check uses `lodash/isEqual` and ignores keys that aren't in the defaults.

### The filter function

`filter(p, criteria, calculations, fullTextHeaders)` is in `Helpers.js`. A plan is kept only if it passes every applicable test:

| Kind               | Fields                                                                                                                            | Rule                                                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Present or absent  | `type` (draft or snapshot, using `dateSnapshotted`), `visibility` (visible, hidden or all, using `dateHidden`)                    | Checks whether the date is set                                                                                             |
| Shared             | `sharedList`                                                                                                                      | `p.shared` must be one of the chosen statuses                                                                              |
| Pick from a list   | `nameList`, `projectNameList`, `addressList`, `alternativeList`, `authorList`, `droNameList`, `idFormattedList`, `adminNotesList` | An empty list passes. Otherwise the value must exactly match a chosen item, ignoring case (`matchesList`).                 |
| Date range         | created, modified, trashed, submitted, admin-modified                                                                             | Compares the date only, not the time. If a start or end date is set, plans with no date are excluded (`matchesDateRange`). |
| Guidelines version | `calculationIdList`                                                                                                               | Matches `calculations[p.calculationId].version`. A plan with no version counts as `"Beta"`.                                |
| Search box         | `filterText`                                                                                                                      | Case-insensitive "contains" match against any of `name`, `projectName`, `address`, `author`, `alternative`, `description`  |

The function also handles fields used by other grids (`onHold`, `projectLevel`, invoice and approval fields). On this page those fields are left unset, so their checks always pass.

### Column popup option lists

- **Options are narrowed by the other filters.** Each popup that lists values (for example `StringPopup`) builds its list by running `filter()` with all the current settings except its own column's list. So the choices reflect every other filter already applied.
- **Options are sorted** alphabetically, ignoring case, with the currently selected values moved to the top.
- **Apply** sets that column's filter and its sort direction in a single step.

## Sorting

- Sorting can use **several columns at once**. `sortCriteria` is an ordered array of `{ field, direction }`. The default is `[{ field: "dateModified", direction: "desc" }]`.
- `setSort(field, order)` removes any existing entry for that field. If `order` isn't `null`, it adds the new entry at the end. Choosing no sort direction in a popup therefore removes that column from the sort.
- **How the sort is applied** (`ProjectsPage.jsx`, where `sortedProjects` is built): the list is sorted once for each criterion, in array order.
  - `Array.prototype.sort` keeps equal items in their existing order.
  - As a result, **the last criterion in the array is the main sort key.** Earlier criteria only break ties.
  - So the column the user sorted most recently becomes the main sort, and earlier choices become tie-breakers.
- **Header numbers:** `getSortOrdinal()` shows `sortCriteria.length - index` next to each sorted column. The main (most recent) column shows **1**, followed by an arrow for its direction.
- **How values are compared** (`ascCompareBy` in `Helpers.js`):

  | Column type                                                                                   | How it's compared                                                                                                                                                                                                   |
  | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Text                                                                                          | Lower-cased string comparison. A missing value counts as `""`.                                                                                                                                                      |
  | Dates (`dateCreated`, `dateModified`, `dateTrashed`, `dateSubmitted`, `dateModifiedAdmin`, …) | Compared as ISO strings. A missing value counts as `"2000-01-01"`, so it sorts first in ascending order.                                                                                                            |
  | `dateHidden`, `dateSnapshotted` (Visibility, Status)                                          | Only whether the date is set: 0 or 1                                                                                                                                                                                |
  | `shared`                                                                                      | Shared (1) or not shared (0)                                                                                                                                                                                        |
  | `calculationId` (guidelines version)                                                          | Version strings compared part by part numerically, with `"Beta"` always last. `getComparator` reverses this column's direction on purpose to match `VersionPopup`'s labels: `"asc"` is labelled "Newest to Oldest". |
  | `null` (other columns)                                                                        | Sorts after other values                                                                                                                                                                                            |

## Paging and selection

- `currentProjects` is the current page's slice of `sortedProjects`. Page sizes are 10, 25, 50, 100 or All, where All means the total number of plans.
- If filtering reduces the page count below the current page, the page resets to 1.
- The **select-all checkbox** in the header selects only the rows on the current page that match the visibility filter.
- The checked IDs feed `useCheckedProjectsStatusData`, which summarizes them for the toolbar:
  - **One row checked:** the plan itself.
  - **Several rows checked:** each shared property (`dateTrashed`, `dateHidden`, `dateSubmitted`, `loginId`) keeps its value only if every checked plan has the same value. It also records whether any checked plan is shared.

  The toolbar uses this to decide whether Hide means hide or unhide, whether Delete means delete or restore, and which actions to enable.

## Known issues

- **Race condition in `getProjects()`** (`useProject.js`). It uses `result.data.forEach(async project => …)` and returns `fetchedProjects` before the async callbacks finish.
  - Every active plan is added to the array only after `updateCalculationId` resolves. Plans that need a guidelines update wait for a `PUT` request first.
  - So the array passed to `setProjects` is still being filled after it is set. Some plans may not appear until something else causes a re-render, such as the DRO list arriving.
  - The `try/catch` around `projectService.del()` also can't catch a failed delete, because the call isn't awaited.
- **Admins see every plan.** `Project_SelectAll` returns all plans for admins, so for them "My TDM Plans" lists every plan in the system.
- **Hard-coded guidelines version.** `populateTargetPoints` → `getProjectResult` always uses `getByCalculationId(1)`, not the plan's own `calculationId`.
