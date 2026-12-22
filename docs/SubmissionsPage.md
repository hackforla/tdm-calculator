# Submissions Page: Technical Details

## Overview

The Submissions page is served at the route `/submissions`. It lists the TDM Plan snapshots that the logged-in user has submitted to LADOT for review, along with where each one is in the review process: status, DRO, assignee, invoice, approval and Certificate of Occupancy. The page is read-only. Plan names link to the plan, and nothing on the page changes a submission.

The route is wrapped in `RequireAuth` (`client/src/App.jsx`). The NavBar shows the link only to logged-in users who are not admins. Admins use **Manage Submissions** (`/managesubmissions`, `components/ManageSubmissions/`) instead, which lists every user's submissions and lets staff edit them.

As on My TDM Plans, the page downloads the user's entire submission list in a single request. All search, filtering, sorting and paging then happen in the browser.

```
GET /api/projects/submissions                                     server
  └─ ProjectSubmission_SelectByLoginId(@loginId)
       (the user's own plans with dateSubmitted set and dateTrashed empty)
──────────────────────────────────────────────────────────────────────────
useGridData(fetchSubmissions, toSubmissionRow)                    client
  │  add display fields: idFormatted, alternative, author,
  │  assignee, statuser, droName
  ▼
projects (rows), status: loading | success | error
  │
useGrid ─┬─ useGridCriteria   filter + sort criteria, saved in sessionStorage
         ├─ makeGridFilter    column filters + search box (filterUniversal)
         ├─ sortRows          one stable sort per criterion (ascCompareByUniversal)
         └─ usePagination     page and page size
  ▼
sortedRows ──► currentRows (one page) ──► <SubmissionRow> × N
```

## Files

All files are in `client/src/components/Submissions/` unless a path is given.

| File                                          | Role                                                                                                                                                                                     |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SubmissionsPage.jsx`                         | The page: column list, default criteria, data mapping, search bar, Reset button, table, empty states and paging footer.                                                                  |
| `SubmissionRow.jsx`                           | One table row. Renders the cells in the order of `SUBMISSIONS_COLUMNS`.                                                                                                                  |
| `submissionsPageStyles.js`                    | The page's `react-jss` styles (`useSubmissionsPageStyles`).                                                                                                                              |
| `__tests__/SubmissionsPage.test.jsx`          | Page tests: loading and empty states, failed fetch, no-match feedback and Reset, search by alternative number, plan, project and address, and returning to page 1 when a search changes. |
| `components/UI/Grid/*`                        | Shared grid modules, also used by Manage Submissions and the Feedback plan list.                                                                                                         |
| `components/Projects/projectColumns.jsx`      | `COLUMNS`: the shared column definitions (id, label, `popupType`, width).                                                                                                                |
| `components/UI/ColumnHeaderPopups/Helpers.js` | `filterUniversal` and `ascCompareByUniversal`, which pick their logic from each column's `COLUMN_TYPE`.                                                                                  |

## Data

### Server

`GET /api/projects/submissions` (`server/app/routes/project.routes.js`) requires a logged-in user (`jwtSession.validateUser`).

- `project.controller.js` `getSubmissions` calls `project.service.js` `getSubmissions(req.user.id)`.
- The service runs the stored procedure `ProjectSubmission_SelectByLoginId`. Its latest definition is in `V20261012.1558__add_cols_to_submissions_pg_3470.sql`.
- The procedure returns the user's own plans that have been submitted (`dateSubmitted IS NOT NULL`) and are not in the trash (`dateTrashed IS NULL`). Each row includes:
  - the plan's name, project name, address, level and `formInputs`
  - its status, DRO, assignment, invoice, hold, approval and Certificate of Occupancy fields
  - the first and last names of the assignee and the status setter

### Client

The page calls `projectService.getSubmissions()` directly. It does not go through `useProject`, so no guidelines-version update runs here (see Known issues).

`useGridData(fetchSubmissions, toSubmissionRow)` loads the rows once when the page mounts and reports `status`:

- `loading`, then `success`. A response with an empty body counts as no rows.
- `error` if the request or the mapping throws. The rows are then `[]`.

`toSubmissionRow` adds the fields that the table shows, filters and sorts by:

| Field         | Value                                                      |
| ------------- | ---------------------------------------------------------- |
| `idFormatted` | `formatId(id)`                                             |
| `alternative` | `VERSION_NO` from the parsed `formInputs`, or ""           |
| `assignee`    | "Last, First" of the assigned staff member, or ""          |
| `statuser`    | "Last, First" of the person who last set the status, or "" |
| `author`      | "Last, First" of the author, or ""                         |
| `droName`     | the DRO name, or "-"                                       |

## Table

### Columns

`SUBMISSIONS_COLUMNS` comes from `COLUMNS`, in display order:

ID, TDM Plan Name (links to `/calculation/1/:id`), Development Project Name, Address, Alternative #, Created On, Last Saved, Submitted, Status Updated, Level, DRO, Staff Assigned, Assigned, Invoice Status, Invoice Paid, On Hold (✓), Submission Status, C of O, Guidelines Version, and a context-menu column.

- The **Staff Assigned** cell adds " (Me)" when the assignee is the logged-in user. It compares the "Last, First" names, not account IDs.
- **Guidelines Version** shows the calculation's `version` from `CalculationsContext`, or "Beta".
- Each column's `popupType` decides its filter popup in the header, how `filterUniversal` filters it and how `ascCompareByUniversal` sorts it.

### Search, filters and sort (`useGrid`)

- **Search box.** The `TableSearchField` matches TDM Plan Name, Development Project Name, Address and Alternative # (`FULL_TEXT_HEADERS`). Numbers are matched as text, and blank values never match.
- **Column filters and sort.** Each header (`GridColumnHeaders` → `ProjectTableColumnHeader`) opens a popup for that column's type, with a value list, a date range or a boolean filter, and sort buttons.
  - Sorting is multi-column: every criterion is applied as a stable sort, so the most recent one becomes the primary key.
  - The default sort is **Status Updated**, newest first.
- **Saved state.** The filter and sort criteria are saved in sessionStorage under `submissionsFilterCriteria` and `submissionsSortCriteria` (`SUBMISSIONS_*_STORAGE_TAG` in `helpers/Constants.js`). They survive navigation within the tab. `restoreFilterCriteria` turns saved `start*` and `end*` date strings back into `Date` objects.
- **Reset.** "RESET SEARCH / FILTER / SORT" restores the defaults. It is disabled while the criteria still equal the defaults.
- **Back to page 1.** Changing any filter or the search text returns to page 1.

### Paging (`usePagination`, `GridPagination`)

- The default page size is 10, with options All, 100, 50, 25 and 10.
- If the list shrinks so that the current page no longer exists, the page resets to 1.
- The footer is shown only after a successful load. An account with no submissions still shows page "1", not "0".

### States

| Condition                                     | What the user sees                                                                                                                     |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Loading                                       | The header row only. No empty-state message and no footer.                                                                             |
| Load failed                                   | The same as loading. No empty-state message, because a failure is not proof that the user has no submissions.                          |
| Loaded, no submissions                        | "There are no TDM Plan submissions on this account." with a link to the FAQ. The search bar is hidden.                                 |
| Submissions exist, but the filters match none | The header row stays scrollable, with a "No TDM Plans with that search/filter/sort criteria" message. Search and Reset stay available. |
| Submissions shown                             | The rows for the current page.                                                                                                         |

### Layout

- The page renders in `ContentContainerNoSidebar`.
- The table scrolls inside its container, and the header row sticks to the top (`stickyTh`).
- On mount the page sets `document.body.style.overflowX = "hidden"` so the page itself doesn't scroll sideways. Nothing resets this when the user leaves the page.

## Known issues

- **Guidelines Version always shows "Beta".** `ProjectSubmission_SelectByLoginId` doesn't return `calculationId`, so the column shows "Beta" for every row, and its filter and sort have nothing to work with.
- **Author is always empty.** The procedure doesn't return the author's first and last names, so `author` is "". There is no Author column, so nothing visible breaks.
- **No cell for the context-menu column.** `SUBMISSIONS_COLUMNS` ends with `COLUMNS.contextMenu`, which adds a header and a column width, but `SubmissionRow` renders no cell for it. That column stays empty.
- **Unused admin table style.** The page uses `classes.tableAdmin` for admins, but no such style exists. Admins don't normally reach this page, because the NavBar sends them to Manage Submissions.
- **Unused trash highlight.** `SubmissionRow` gives trashed plans a pink background, but the procedure excludes trashed plans.
- **Unused filter defaults.** `DEFAULT_FILTER_CRITERIA` lists filters for columns the table doesn't have (`author`, `dateSnapshotted`, `adminNotes`, `dateModifiedAdmin`). They are harmless leftovers from the Manage Submissions criteria.
- **Server errors look like an empty list.** The server's `getSubmissions` service logs errors and returns `undefined`, so the client receives a 200 with an empty body. The user then sees "There are no TDM Plan submissions on this account." instead of an error.
- **One bad row stops the whole load.** `toSubmissionRow` calls `JSON.parse(formInputs)`. One row with missing or invalid `formInputs` makes the whole load fail.
- **Guidelines version not updated here.** A comment in `project.service.js` says to call `useProject().getSubmissions`, which also updates each plan's guidelines version, instead of the service directly. This page calls the service directly.
