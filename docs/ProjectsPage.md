# Technical Details

## Overview

"My TDM Plans" is served at the route `/projects`. The code is in `client/src/components/Projects/`. `ProjectsPage.jsx` is a small page shell that renders one of two tab components: `ActiveProjectsTab.jsx` ("TDM Plans") or `DeletedProjectsTab.jsx` ("Deleted TDM Plans").

The page downloads the user's entire plan list in a single request. All filtering, sorting and paging then happen in the browser, and no API call is made for them. After any change, such as deleting, hiding, copying or submitting a plan, the page downloads the full list again.

```
GET /api/projects ──► projects (state)                             ┐
                        │  add display fields (author, droName,    │
                        │  idFormatted, alternative, shared)       │ ProjectsPage
                        ▼                                          │
                     enhancedProjects                              │
                        │  pick the tab: active = !dateTrashed,    │
                        │  deleted = dateTrashed                   │
                        ▼                                          ┘
                     tabProjects ──► ActiveProjectsTab or DeletedProjectsTab
                        │  filterUniversal(…, columnMetaData)      ┐
                        │  (column filters + search box)           │
                        │  ascCompareByUniversal, one stable sort  │ useProjectsTable
                        │  per sort criterion
                        ▼                                          │
                     sortedProjects                                │
                        │  slice(page)                             │
                        ▼                                          ┘
                     currentProjects ──► ProjectsTable ──► <ProjectTableRow> × N
```

### Main parts

All paths are in `client/src/components/` unless they start with `hooks/`.

| Part                                                                 | Role                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Projects/ProjectsPage.jsx`                                          | Page shell. Loads the plans and DRO list, adds the derived display fields, keeps both tabs' filter/sort preferences and the rows-per-page setting, and renders the tab strip and the selected tab.                                                                                                       |
| `Projects/ActiveProjectsTab.jsx`                                     | The "TDM Plans" tab: plans not in the trash. Its delete action moves plans to the trash.                                                                                                                                                                                                                 |
| `Projects/DeletedProjectsTab.jsx`                                    | The "Deleted TDM Plans" tab: plans in the trash. Its delete action restores plans, and it adds a **Restore** button to the toolbar.                                                                                                                                                                      |
| `Projects/useProjectsTable.js`                                       | One tab's filtering, sorting, paging and row selection.                                                                                                                                                                                                                                                  |
| `Projects/useProjectActions.jsx`                                     | The row and toolbar actions (copy, CSV, delete/restore, snapshot, rename, share, submit, hide, DRO, admin notes) and the dialogs they open. Both tabs use it.                                                                                                                                            |
| `Projects/ProjectsTable.jsx`                                         | The table: column headers with their filter/sort popups, the current page of rows, and the paging footer. It doesn't know which tab it is on.                                                                                                                                                            |
| `Projects/ProjectsToolbar.jsx`                                       | The toolbar above the table: actions for checked rows, the search box, and the reset button.                                                                                                                                                                                                             |
| `Projects/projectColumns.jsx`                                        | `COLUMNS` (one definition per column, keyed alphabetically), each tab's displayed columns and filter/sort column metadata, and the columns searched by the search box. See [Columns](#columns).                                                                                                          |
| `Projects/projectViewPreferences.js`                                 | Default filters and sort, saving and loading them in `sessionStorage`, and the unchanged-from-defaults check.                                                                                                                                                                                            |
| `Projects/projectsPageStyles.js`, `Projects/projectsTabPropTypes.js` | Shared styles, and the props the shell passes to each tab.                                                                                                                                                                                                                                               |
| `hooks/useProject.js` → `getProjects()`                              | Fetches the plans, permanently deletes plans that have been in the trash for over 90 days, and moves plans to the current guidelines version when needed. It returns only after all of that has finished.                                                                                                |
| `UI/ColumnHeaderPopups/ProjectTableColumnHeader.jsx`                 | The column header. Clicking it opens a filter/sort popup chosen by the column's `popupType` (`StringPopup`, `DatePopup`, `UserPopup`, `VisibilityPopup`, `StatusPopup`, `SharedPopup`, `VersionPopup`, etc.).                                                                                            |
| `UI/ColumnHeaderPopups/Helpers.js`                                   | `COLUMN_TYPE`, and the shared `filterUniversal()`, `ascCompareByUniversal()` and `getSortOrdinal()`. Submissions, Manage Submissions and the Feedback page's plan list use them too. The older `filter()` is no longer used, and `ascCompareBy()` is only the fallback inside `ascCompareByUniversal()`. |
| `UI/ColumnHeaderPopups/projectHelpers.js`                            | `SHARING_STATUS` and `getProjectShareStatus()`, used to build the `shared` display field.                                                                                                                                                                                                                |
| `Projects/ProjectTableRow.jsx` / `Projects/ProjectContextMenu.jsx`   | Render one row and its menu, including the PDF print, DRO picker and admin notes.                                                                                                                                                                                                                        |
| `Projects/MultiProjectToolbarMenu.jsx`                               | Actions for checked rows: CSV export, print, hide, delete or restore.                                                                                                                                                                                                                                    |
| `hooks/useCheckedProjectsStatusData.js`                              | Summarizes the checked rows (for example, whether they are all hidden or all trashed) so the toolbar can enable or disable actions and toggle them.                                                                                                                                                      |

## The two tabs

The tabs share all their logic through `useProjectsTable`, `useProjectActions`, `ProjectsToolbar` and `ProjectsTable`. They differ only in these ways:

|                                | `ActiveProjectsTab`                                                 | `DeletedProjectsTab`                                                     |
| ------------------------------ | ------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Rows shown                     | `!dateTrashed`                                                      | `dateTrashed`                                                            |
| Columns (`projectColumns.jsx`) | `activeColumns()`: includes **Shared**                              | `deletedColumns()`: includes **Date Deleted**, and a wider Status column |
| Filter/sort column metadata    | `activeColumnMetaData`                                              | `deletedColumnMetaData`                                                  |
| Table width class              | `table` / `tableAdmin`                                              | `tableDeleted` / `tableAdminDeleted`                                     |
| Delete action (`trashMode`)    | `"trash"`: deletes the plans' shares, then calls `trash(ids, true)` | `"restore"`: calls `trash(ids, false)`                                   |
| Toolbar                        | Search, Reset                                                       | Search, Reset, **Restore**                                               |

**Deleted plans keep the full row menu.** Snapshot, rename, share and submit stay available for plans in the trash, along with the DRO and admin-notes controls. This is intended. `ProjectContextMenu` shows those items based on snapshot state and ownership, not on `dateTrashed`. That is why both tabs use the same `useProjectActions`.

**The plan list lives in the shell, not in the tabs.** A change made on one tab, such as copying a deleted plan, must show up on the other. Each action calls the shell's `updateProjects()`.

**Switching tabs remounts the tab.** Each tab is rendered with its own `key`. Switching tabs therefore resets the page number, the checked rows, and any open dialog. Filters and sort are kept per tab in the shell. The rows-per-page setting is kept in the shell too, so it is the same on both tabs.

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
   - These updates and purges run in parallel (`Promise.all`). `getProjects()` returns only when all of them have finished, so the list given to `setProjects` is complete. Plans keep the order the server returned them in.
   - If a purge fails, the plan stays in the list. If a guidelines update fails, the plan is still listed and the error is stored in `useProject`'s `error` state.
3. **Derived display fields** are added during render in `enhancedProjects`, in `ProjectsPage.jsx`:

   | Field         | How it's built                                                         |
   | ------------- | ---------------------------------------------------------------------- |
   | `author`      | `"Last, First"`                                                        |
   | `droName`     | Looked up from the DRO list                                            |
   | `idFormatted` | `formatId(id)`                                                         |
   | `alternative` | `formInputs.VERSION_NO`, or `""`                                       |
   | `adminNotes`  | The plan's admin notes, or `""`                                        |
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

## Columns

All column definitions are in `COLUMNS`, in `projectColumns.jsx`. Each one has:

- `id`: the plan property the column displays, filters and sorts by.
- `label`, `colWidth`.
- `popupType`, a `COLUMN_TYPE` value from `Helpers.js`. It decides three things: which popup the header opens, how the column is filtered, and how it is sorted. Columns without a `popupType`, such as `contextMenu`, have no popup and are skipped by filtering and sorting.

`COLUMNS.status` is a function that takes the column width, because the tabs use different widths. Submissions and Manage Submissions build their columns from `COLUMNS` too, overriding a label or width where they need to (`{ ...COLUMNS.name, colWidth: "22rem" }`).

Each tab uses two lists built from `COLUMNS`:

- **`activeColumns()` / `deletedColumns()`:** the columns `ProjectsTable` shows. They start with the select-all checkbox column, and include the admin columns (`adminNotes`, `dateModifiedAdmin`) only for admins.
- **`activeColumnMetaData` / `deletedColumnMetaData`:** passed to `useProjectsTable` as `columnMetaData` for filtering and sorting. They always include the admin columns. Their filters can't be set by non-admins, so for them those columns never filter anything out.

| `COLUMN_TYPE`       | Columns on this page                                                             | Filter criteria key                                |
| ------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------- |
| `VISIBILITY`        | Visibility (`dateHidden`)                                                        | `visibility`: `"visible"`, `"hidden"` or `"all"`   |
| `STATUS`            | Status (`dateSnapshotted`)                                                       | `type`: `"draft"`, `"snapshot"` or `"all"`         |
| `SHARED`            | Shared (`shared`)                                                                | `sharedList`                                       |
| `STRING`            | ID, TDM Plan Name, Development Project Name, Address, Alternative #, Admin Notes | `<id>List`, e.g. `nameList`, `idFormattedList`     |
| `STRING_LIST`       | DRO (`droName`)                                                                  | `droNameList`                                      |
| `USER`              | Created By (`author`)                                                            | `authorList`                                       |
| `DATETIME`          | Created On, Last Saved, Date Deleted, Submitted, Admin Saved                     | `start<Id>` and `end<Id>`, e.g. `startDateCreated` |
| `VERSION`           | Guidelines Version (`calculationId`)                                             | `calculationIdList`                                |
| `NUMBER`, `BOOLEAN` | None (used by Submissions and Manage Submissions)                                | `<id>List` for numbers, `<id>` for booleans        |

To add a filterable, sortable column, add it to `COLUMNS` with the right `popupType`, add it to the tab's column lists, and add its criteria key(s) to `DEFAULT_FILTER_CRITERIA`. `Helpers.js` needs no change.

## Filtering

### State and saving

- The defaults and the saving and loading code are in `projectViewPreferences.js`. The filter state itself is managed by `useProjectsTable`.
- The filter settings are one `filterCriteria` object. Its starting values are `DEFAULT_FILTER_CRITERIA`: `visibility: "visible"`, `type: "all"`, an empty `*List` array for each text column, and `null` start and end dates for each date column.
- **Each tab keeps its own filters and sort.** They are stored in `viewPreferences.active` and `viewPreferences.deleted` in `ProjectsPage`, which passes each tab its own `preferences` and a `setPreferences` function.
- `viewPreferences` is saved to `sessionStorage` on every change, under the key `PROJECT_VIEW_PREFERENCES_STORAGE_TAG`. It is reloaded by `loadViewPreferences()`.
  - Dates come back from storage as strings. `restoreFilterDates()` turns them back into `Date` objects.
  - The old `TAB_FILTER_CRITERIA_STORAGE_TAG` key is still read for its filters, but its sort settings are ignored.
- Changing a filter jumps back to page 1. Switching tabs also resets the page and clears the row checkboxes (see [The two tabs](#the-two-tabs)).
- The **RESET SEARCH / FILTER / SORT** button restores both defaults for the current tab. It is disabled when nothing differs from the defaults; the check uses `lodash/isEqual` and ignores keys that aren't in the defaults.

### The filter function

`filterUniversal(p, criteria, calculations, fullTextHeaders, columnsMetaData)` is in `Helpers.js`. `useProjectsTable` calls it with `FULL_TEXT_HEADERS` from `projectColumns.jsx` and the tab's column metadata.

It goes through the columns in `columnsMetaData` and applies each column's test, chosen by its `popupType`. A plan is kept only if it passes every test:

| `COLUMN_TYPE`                   | Rule                                                                                                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `VISIBILITY`                    | `"visible"` keeps plans with no `dateHidden`, `"hidden"` keeps plans with one, `"all"` keeps both.                                                                                   |
| `STATUS`                        | `"draft"` keeps plans with no `dateSnapshotted`, `"snapshot"` keeps plans with one, `"all"` keeps both.                                                                              |
| `SHARED`                        | An empty `sharedList` passes. Otherwise `p.shared` must be one of the chosen statuses.                                                                                               |
| `STRING`, `STRING_LIST`, `USER` | An empty `<id>List` passes. Otherwise the value must exactly match a chosen item, ignoring case (`matchesList`).                                                                     |
| `DATETIME`                      | Compares the date only, not the time. If a start or end date is set, plans with no date are excluded (`matchesDateRange`). The criteria keys come from `dateRangePropertyNames(id)`. |
| `VERSION`                       | An empty `calculationIdList` passes. Otherwise `calculations[p.calculationId].version` must be chosen. A plan with no version counts as `"Beta"`.                                    |
| `NUMBER`                        | An empty `<id>List` passes. Otherwise the value must be chosen.                                                                                                                      |
| `BOOLEAN`                       | `null` passes. Otherwise the value must match.                                                                                                                                       |

Then the **search box** (`filterText`) is applied: a case-insensitive "contains" match against any of `name`, `projectName`, `address`, `author`, `alternative`, `description`.

### Column popup option lists

- **Options are narrowed by the other filters.** Each popup that lists values (for example `StringPopup`) builds its list by running the tab's `filter` (`filterUniversal`) with all the current settings except its own column's list. So the choices reflect every other filter already applied.
- **Options are sorted** alphabetically, ignoring case, with the currently selected values moved to the top.
- **Apply** sets that column's filter and its sort direction in a single step.

## Sorting

- Sorting can use **several columns at once**. `sortCriteria` is an ordered array of `{ field, direction }`. The default is `[{ field: "dateModified", direction: "desc" }]`.
- `setSort(field, order)` removes any existing entry for that field. If `order` isn't `null`, it adds the new entry at the end. Choosing no sort direction in a popup therefore removes that column from the sort.
- **How the sort is applied** (`useProjectsTable.js`, where `sortedProjects` is built): the list is sorted once for each criterion, in array order.
  - `Array.prototype.sort` keeps equal items in their existing order.
  - As a result, **the last criterion in the array is the main sort key.** Earlier criteria only break ties.
  - So the column the user sorted most recently becomes the main sort, and earlier choices become tie-breakers.
- **Header numbers:** `getSortOrdinal()` shows `sortCriteria.length - index` next to each sorted column. The main (most recent) column shows **1**, followed by an arrow for its direction.
- **How values are compared:** `getComparator` in `useProjectsTable.js` calls `ascCompareByUniversal(a, b, field, calculations, columnMetaData)` from `Helpers.js`, and negates the result for `"desc"`. `ascCompareByUniversal` finds the sort field's column in the metadata and compares by its `popupType`:

  | `COLUMN_TYPE`                   | How it's compared                                                                                                                                                                                                            |
  | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `STRING`, `STRING_LIST`, `USER` | Lower-cased string comparison. A missing value counts as `""`.                                                                                                                                                               |
  | `DATETIME`                      | Compared as ISO strings. A missing value counts as `"2000-01-01"`, so it sorts first in ascending order.                                                                                                                     |
  | `VISIBILITY`, `STATUS`          | Only whether the date (`dateHidden`, `dateSnapshotted`) is set: 0 or 1                                                                                                                                                       |
  | `SHARED`                        | Shared (1) or not shared (0)                                                                                                                                                                                                 |
  | `VERSION`                       | `compareVersions`: `"Beta"` first, then numbered versions from newest to oldest, compared part by part numerically (1.10 is newer than 1.2). This matches `VersionPopup`, where `"asc"` is labelled "Sort Newest to Oldest". |
  | `NUMBER`, `BOOLEAN`             | Raw values                                                                                                                                                                                                                   |

  `null` values sort after all others. If the sort field isn't in the metadata, or its column has no `popupType`, the older `ascCompareBy` is used instead. That doesn't happen with this page's columns.

## Paging and selection

- Paging and selection are managed by `useProjectsTable`. The paging footer is rendered by `ProjectsTable`.
- `currentProjects` is the current page's slice of `sortedProjects`. Page sizes are 10, 25, 50, 100 or All, where All means the total number of plans.
- If filtering reduces the page count below the current page, the page resets to 1.
- The **select-all checkbox** in the header selects only the rows on the current page that match the visibility filter.
- The checked IDs feed `useCheckedProjectsStatusData`, which summarizes them for the toolbar:
  - **One row checked:** the plan itself.
  - **Several rows checked:** each shared property (`dateTrashed`, `dateHidden`, `dateSubmitted`, `loginId`) keeps its value only if every checked plan has the same value. It also records whether any checked plan is shared.

  The toolbar uses this to decide whether Hide means hide or unhide, whether Delete means delete or restore, and which actions to enable.

## Tests

- `Projects/ProjectsPage.test.jsx` renders the whole page and covers actions that span both tabs. For example, it copies a deleted plan and then deletes the copy, checking that each action targets the right plans.
- `Projects/useProjectsTable.test.js` tests the hook on its own: the default sort, which column wins when several are sorted, the visibility filter, the search box, paging, select-all, and reset.
- `Projects/ProjectTableRow.test.jsx` tests one row: its data, the alternative number, the Pacific-time modified date, the Deleted tab's days until deletion (in red at 7 days or fewer), and the context menu appearing once the rules are calculated.
- `UI/ColumnHeaderPopups/Helpers.test.js` checks that `ascCompareByUniversal` sorts every `COLUMNS` column the same way as `ascCompareBy`, plus the version order, the fallback, and sorting a new column by its type alone.
- `hooks/useProject.test.jsx` checks that `getProjects()` waits for guidelines updates and purges before returning, keeps a plan whose purge fails, and that `getSubmissions()` returns every submission.

## Known issues

- **Admins see every plan.** `Project_SelectAll` returns all plans for admins, so for them "My TDM Plans" lists every plan in the system.
- **Hard-coded guidelines version.** `populateTargetPoints` → `getProjectResult` always uses `getByCalculationId(1)`, not the plan's own `calculationId`.
