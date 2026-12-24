# Manage Submissions Page: Technical Details

## Overview

The Manage Submissions page is served at the route `/managesubmissions`. LADOT staff use it to work through the TDM Plan snapshots that every user has submitted. For each submission, staff can:

- assign a DRO and a staff member
- record the invoice, hold, approval and Certificate of Occupancy status
- keep admin notes
- view the change history
- change the Program Guidelines version that applies to the plan

The route is wrapped in `RequireAuth roles={["isAdmin"]}` (`client/src/App.jsx`), and the NavBar shows the link only to admins. Non-admin users see their own submissions on the read-only Submissions page instead (`docs/SubmissionsPage.md`). The two pages share the grid modules in `components/UI/Grid/`.

The page downloads the entire submission list in a single request. All search, filtering, sorting and paging then happen in the browser. After a status edit, the page downloads the list again.

```
GET /api/projects/submissionsadmin                                server
  └─ ProjectSubmission_SelectAdmin(@loginId)
       (all submitted plans not in the trash; returns nothing unless
        @loginId is an admin)
──────────────────────────────────────────────────────────────────────────
useGridData(fetchSubmissionsAdmin, toSubmissionRow)               client
  │  add display fields: idFormatted, author, assignee,
  │  statuser, droName, targetPointsMet
  ▼
projects (rows) ◄──────────── reload() after a status edit ───────────┐
  │                                                                   │
useGrid ─┬─ useGridCriteria   filter + sort criteria, saved in sessionStorage
         ├─ makeGridFilter    column filters + search box (filterUniversal)
         ├─ sortRows          one stable sort per criterion (ascCompareByUniversal)
         └─ usePagination     page and page size                      │
  ▼                                                                   │
currentRows ──► <SubmissionTableRow> × N                              │
                  ├─ ✎  ActionManageSubmission → ManageSubmissionForm ─┘
                  │        PUT /api/projects/submissions/:id
                  ├─ ☰  InfoSubmissionLog
                  │        GET /api/projects/submissionLog/:projectId
                  ├─ 📝 AdminNotesModal
                  │        PUT /api/projects/updateAdminNotes/:id
                  └─ version link → WarningChangeVersion
                           PUT /api/projects/updateCalculationId/:id
```

## Files

All files are in `client/src/components/ManageSubmissions/` unless a path is given.

| File                                                                                   | Role                                                                                                                                             |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ManageSubmissionsPage.jsx`                                                            | The page: column list, default criteria, data mapping, the assignee list, search bar, Reset button, table and paging footer.                     |
| `SubmissionTableRow.jsx`                                                               | One table row, plus its actions and modals: edit status, submission log, admin notes, change guidelines version.                                 |
| `ManageSubmissionForm.jsx`                                                             | The "Edit Submission Status" form, shown in `Modals/ActionManageSubmission.jsx`.                                                                 |
| `manageSubmissionsPageStyles.js`                                                       | The page's `react-jss` styles.                                                                                                                   |
| `__tests__/ManageSubmissionsPage.test.jsx`                                             | Page tests: default order and staff names, search by created-by and staff names with the no-match row, reload after a status update, and paging. |
| `components/Modals/ActionProjectAdminNotes.jsx`, `WarningAdminNotesUnsavedChanges.jsx` | The admin-notes modal and its "discard unsaved changes?" warning.                                                                                |
| `components/Modals/InfoSubmissionLog.jsx`                                              | The submission history modal.                                                                                                                    |
| `components/Modals/WarningChangeVersion.jsx`                                           | The guidelines-version change wizard.                                                                                                            |
| `components/UI/Grid/*`, `components/Projects/projectColumns.jsx`                       | The shared grid modules and column definitions.                                                                                                  |

## Data

### Loading the list

`GET /api/projects/submissionsadmin` passes `jwtSession.validateUser`, and the controller calls `project.service.js` `getSubmissionsAdmin(req.user.id)`.

- The service runs `ProjectSubmission_SelectAdmin`. Its latest definition is in `V20260909.0839__add-development-project-namre-rule-3454.sql`.
- The procedure returns every plan with `dateSubmitted` set and `dateTrashed` empty. The admin check is in the procedure (`EXISTS … isAdmin = 1`), not in the route, so a non-admin gets an empty list.
- Each row includes the author's name and email, the assignee and status-setter names, the DRO, invoice and approval names, `adminNotes`, `calculationId`, `targetPoints` and `earnedPoints`. It does not return `isCalculationIdOverride` (see Known issues).

`toSubmissionRow` adds these fields:

| Field             | Value                                                          |
| ----------------- | -------------------------------------------------------------- |
| `idFormatted`     | `formatId(id)`                                                 |
| `author`          | "Last, First" of the plan's author                             |
| `assignee`        | "Last, First" of the assigned staff member, or ""              |
| `statuser`        | "Last, First" of the person who last changed the status, or "" |
| `droName`         | the DRO name, or "-"                                           |
| `targetPointsMet` | `earnedPoints >= targetPoints`                                 |

`useGridData` returns `reload`, which the page passes to each row as `onStatusUpdate`.

### Assignee list

On mount, the page calls `accountService.getAllDROAccounts()`, which requests `GET /api/accounts/droLogins` (admins only). It builds the options `[{ value: 0, label: "(unassigned)" }, …"Last, First"]`, which feed the assignee select in the status form.

## Table

### Columns

`MANAGE_SUBMISSIONS_COLUMNS` comes from `COLUMNS`, in display order:

| Header                                   | Cell                                                                                                                                                                                                                                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _(Project Options, screen readers only)_ | ✎ opens **Edit Submission Status**                                                                                                                                                                                                                                                    |
| _(blank)_                                | ☰ opens the **submission log**                                                                                                                                                                                                                                                       |
| ID                                       | `formatId(id)`                                                                                                                                                                                                                                                                        |
| TDM Plan Name                            | links to `/calculation/1/:id`                                                                                                                                                                                                                                                         |
| Development Project Name                 | links to `/calculation/1/:id`                                                                                                                                                                                                                                                         |
| Created By                               | author, with " (Me)" when it is the logged-in user                                                                                                                                                                                                                                    |
| Level                                    | `projectLevel`                                                                                                                                                                                                                                                                        |
| DRO                                      | `droName`                                                                                                                                                                                                                                                                             |
| Submitted                                | `dateSubmitted`                                                                                                                                                                                                                                                                       |
| Staff Assigned                           | assignee, with " (Me)" when it is the logged-in user                                                                                                                                                                                                                                  |
| Assigned                                 | `dateAssigned`                                                                                                                                                                                                                                                                        |
| Invoice Status                           | `invoiceStatusName`                                                                                                                                                                                                                                                                   |
| Invoice Paid                             | `dateInvoicePaid`                                                                                                                                                                                                                                                                     |
| On Hold                                  | ✓ when `onHold`                                                                                                                                                                                                                                                                       |
| Submission Status                        | `approvalStatusName`                                                                                                                                                                                                                                                                  |
| Admin Notes                              | + (add) or 📝 (edit) button that opens the notes modal                                                                                                                                                                                                                                |
| C of O                                   | `dateCoO`                                                                                                                                                                                                                                                                             |
| Guidelines Version                       | the calculation's `version`, or "Beta". It is a link that opens the version wizard unless the invoice is paid. A lock icon is meant to show when the invoice is paid or the version was set by hand (`isCalculationIdOverride`). Only the paid-invoice case works (see Known issues). |
| Target Points                            | ✔ (green) if the target is met, ✖ (red) if not                                                                                                                                                                                                                                        |

The " (Me)" marker compares "Last, First" names, not account IDs.

### Search, filters and sort (`useGrid`)

- **Search box.** The search box matches TDM Plan Name, Development Project Name, Created By and Staff Assigned (`FULL_TEXT_HEADERS`).
- **Column filters and sort.** Each header opens a popup for its column's type (`popupType`):
  - a value list for text and user columns
  - a date range for date columns
  - a yes/no filter for boolean columns
  - a version list for Guidelines Version

  Sorting is multi-column and stable, and the most recent criterion becomes the primary key. The default sort is **Submitted**, newest first.

- **Saved state.** The filter and sort criteria are saved in sessionStorage under `manageSubmissionsFilterCriteria` and `manageSubmissionsSortCriteria`.
- **Reset.** "RESET SEARCH / FILTER / SORT" restores the defaults. It is disabled while the criteria still equal the defaults.
- **Back to page 1.** Changing any filter or the search text returns to page 1.
- **No matches.** When nothing matches, the table shows one "No Saved Projects" row.

### Paging

`GridPagination` sits under the table: 10 rows per page by default, with options All, 100, 50, 25 and 10. If the list shrinks so that the current page no longer exists, the page resets to 1.

### Layout

- The page renders in `ContentContainerNoSidebar`.
- The table scrolls inside its container, and the header row sticks to the top (`stickyTh`).
- On mount the page sets `document.body.style.overflowX = "hidden"`, and nothing resets it when the user leaves the page.

## Row actions

### Edit submission status (✎)

`ActionManageSubmission` opens `ManageSubmissionForm`, a Formik form that starts with the row's values.

**Read-only details:** plan ID, plan name, development project name, author and email, level, and the other summary fields.

**Editable fields:**

| Field                                  | Control                                                          |
| -------------------------------------- | ---------------------------------------------------------------- |
| DRO (`droId`)                          | select from `dros`. Required: must be at least 1.                |
| Staff Assigned (`loginIdAssigned`)     | select from the assignee list. 0 (unassigned) is sent as `null`. |
| Assigned (`dateAssigned`)              | date picker                                                      |
| Invoice Status (`invoiceStatusId`)     | select from `invoiceStatuses`                                    |
| Invoice Paid (`dateInvoicePaid`)       | date picker                                                      |
| On Hold (`onHold`)                     | checkbox                                                         |
| Submission Status (`approvalStatusId`) | select from `approvalStatuses`                                   |
| C of O (`dateCoO`)                     | date picker                                                      |
| Admin Notes (`adminNotes`)             | textarea                                                         |

Saving calls `projectService.putSubmission` → `PUT /api/projects/submissions/:id`. The route applies `writeLimiter` and `validateRoles(["isAdmin"])`, and the controller runs `ProjectSubmission_Update`. That procedure updates the plan, sets `dateStatus` and `loginIdStatus`, and inserts a `ProjectLog` row with the new values.

- On a 204 response, the form shows the toast "Status updated" and closes with the new values. The row then calls `onStatusUpdate`, which reloads the whole list.
- On an error, the form shows an error toast and stays open.

### Submission log (☰)

The row calls `projectService.getSubmissionLogByProjectId` → `GET /api/projects/submissionLog/:projectId`, which runs `ProjectLog_SelectByProjectId`.

- For each log entry, the client builds "Last, First" names for the assignee and the person who changed the status.
- It also sets a `*Changed` flag for each field that differs from the previous entry (DRO, assignee, dates, invoice, hold, approval, notes, CoO), so that `InfoSubmissionLog` can highlight what changed.

### Admin notes (+ / 📝)

`useAdminNotesModal` (in `SubmissionTableRow.jsx`) holds a working copy of the note.

- **Cancel with unsaved changes** opens `WarningAdminNotesUnsavedChanges`. The user can discard the changes or go back to editing.
- **Save** calls the page's `handleAdminNoteUpdate`, which sends `PUT /api/projects/updateAdminNotes/:id` (`writeLimiter`, `validateUser`; the controller rejects non-admins). The procedure is `Project_UpdateAdminNotes`.
- The row keeps showing its local copy of the note. The list is not reloaded.

### Change guidelines version (version link)

The version link is available while the invoice is unpaid. It opens `WarningChangeVersion`, a multi-step wizard:

1. Staff pick a non-deprecated calculation.
2. The wizard runs the TDM engine (`calculate`) on the plan to get the new target points, earned points and project level.
3. It saves them with `projectService.updateCalculationId` → `PUT /api/projects/updateCalculationId/:id`, which runs `Project_UpdateCalculationId`. `isCalculationIdOverride` is set to true unless the chosen version is the current default.
4. The last step reminds staff to tell the applicant that the version changed.
5. Closing the wizard calls `onStatusUpdate`, which reloads the list so the row shows the new version and level.

## Known issues

- **A missing calculation crashes the row.** The version cell reads `calculations[project.calculationId].version` without optional chaining. A `calculationId` that is missing from `CalculationsContext` crashes the row.
- **Admin-note errors are silent.** `handleAdminNoteUpdate` only logs errors to the console. There is no toast, and the row keeps showing the unsaved text as if the save had worked.
- **The empty row is too narrow.** The "No Saved Projects" row spans 9 columns, but the table has 19. The text also says "Saved Projects" where "submissions" is meant.
- **Mismatched icon headers.** The ✎ icon sits under the `contextMenu` column ("Project Options" for screen readers), and the ☰ log icon sits under the `editIcon` column. Neither icon has an accessible label, and neither is a button, so neither can be reached with a keyboard.
- **No lock icon for versions set by hand.** `ProjectSubmission_SelectAdmin` doesn't return `isCalculationIdOverride`, so a version that staff set by hand shows no lock icon. The icon only appears once the invoice is paid.
- **Unused filter defaults.** `DEFAULT_FILTER_CRITERIA` includes `dateStatus`, `dateSnapshotted` and `dateModifiedAdmin` filters, but none of those columns is in the table.
