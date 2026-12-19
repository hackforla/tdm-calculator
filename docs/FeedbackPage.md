# Feedback Page: Technical Details

## Overview

The Feedback page is served at the route `/feedback` and opened from the NavBar. The code is in `client/src/components/Feedback/`. A logged-in user writes a subject and a comment and can attach any of their own TDM Plans. The server saves the feedback to the database and emails it to LA City staff, with a copy to the web team if the user asks for one.

The route is wrapped in `RequireAuth` (see `client/src/App.jsx`), so only logged-in users can reach the page. The server requires a logged-in user as well.

```
FeedbackPage                                                      client
  │  on mount: useProject().getProjects() ──► GET /api/projects
  │                                              │
  │  ◄──────────────── projects ─────────────────┘
  │
  ├── Formik form: subject, comment, forwardToWebTeam
  ├── ProjectList (shown only if the user has plans)
  │     └── selectedProjectIds (state in FeedbackPage)
  │
  └── Submit ──► feedbackService.post ──► POST /api/feedbacks
                                              │
──────────────────────────────────────────────┼──────────────────── server
                                              ▼
  feedback.routes.js      writeLimiter, jwtSession.validateUser
  feedback.controller.js  validate(feedback.post schema), takes loginId from the JWT
  feedback.service.js     1. projectService.getById for each selected plan
                          2. Feedback_Insert (saves Feedback and FeedbackProjects rows)
                          3. email.service sendFeedback ──► LA City (cc: web team)
                          ◄── 201 Created
```

## Client

### Files

| File                                      | Role                                                                                                                    |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `FeedbackPage.jsx`                        | The page: intro text, the Formik form, the submit handler and the toasts. Owns the plan list and the selected plan IDs. |
| `ProjectList.jsx`                         | The "Select Relevant TDM Plans" table: a checkbox per plan, with search, column filters, sorting and paging.            |
| `FeedbackPage.test.jsx`                   | Checks that the form fields render.                                                                                     |
| `ProjectList.test.jsx`                    | Tests ordering, selection, select-all across pages, paging, and that the paging arrows don't submit the form.           |
| `client/src/services/feedback.service.js` | `post(feedback)` → `POST /api/feedbacks`.                                                                               |

### FeedbackPage

- **Layout.** The page renders inside `ContentContainerWithTables`. The intro paragraph explains what the form is for. It links to Council File 15-0719-S19 and to the City Clerk's comment form, because public comments on the TDM Program don't go through this page.
- **Loading the plans.** When an account is present, an effect calls `getProjects()` from `hooks/useProject.js` and stores the result in `projects` state. `getProjects` has side effects. It permanently deletes plans that have been in the trash for more than 90 days. It also moves eligible plans to the current calculation and saves them. Opening this page can therefore change plans in the database, just as opening My TDM Plans can. Plans still in the trash are returned and appear in the list.
- **Form.** The form uses Formik with Yup validation:

  | Field              | Control                                           | Validation                      |
  | ------------------ | ------------------------------------------------- | ------------------------------- |
  | `subject`          | text input, focused on mount                      | required, at least 2 characters |
  | `comment`          | textarea                                          | required                        |
  | `forwardToWebTeam` | checkbox, "Also send my comment to the web team." | none                            |

  Errors appear under each field, and the field gets a dotted red border. The Submit button is disabled while the form is invalid or a submission is in progress.

- **Selected plans.** The selected plan IDs are kept in `useState` in `FeedbackPage`, not in Formik. `ProjectList` updates them through `setSelectedProjectIds`. Formik's `initialValues` also has a `selectedProjectIds` field, but nothing reads it.
- **Submitting.** `handleSubmit` posts `{ subject, comment, forwardToWebTeam, selectedProjectIds }`.
  - On a 201 response, the page shows the toast "Comment delivered successfully", resets the form and clears the selection.
  - On any error, the page shows an error toast and still resets the form. The user's text is lost, but the plan selection is kept.

### ProjectList

`ProjectList` is a table of the user's plans, shown inside the feedback `<form>`. It uses the shared grid modules in `client/src/components/UI/Grid/`. `docs/ProjectsPage.md` describes the shared filtering and sorting.

- **Rows.** Each plan gets two extra display fields: `idFormatted` (from `formatId`) and `address`. The address is `PROJECT_ADDRESS` parsed from `formInputs`, or "" if it can't be parsed.
- **Columns.** The column definitions come from `COLUMNS` in `Projects/projectColumns.jsx`: ID, TDM Plan Name, Development Project Name, Address, Created On, Last Saved and Date Submitted. A select-all checkbox column comes first. These `DATA_COLUMNS` are also the column metadata for `filterUniversal` and `ascCompareByUniversal`.
- **Grid state.** `useGrid` combines the filter and sort criteria, the filtering, the sorting and the paging. Changing a filter returns to page 1.
  - **Default sort:** Last Saved, newest first.
  - **Search box:** a `TableSearchField` searches TDM Plan Name, Development Project Name and Address (`FULL_TEXT_HEADERS`).
  - **Column filters:** each column header has a filter and sort popup (`GridColumnHeaders`).
  - **Reset:** "RESET SEARCH / FILTER / SORT" restores the defaults. It is disabled while nothing has changed.
  - **Saved state:** the filter and sort criteria are saved in sessionStorage under `FEEDBACK_FILTER_CRITERIA_TAG` and `FEEDBACK_SORT_CRITERIA_TAG` (`helpers/Constants.js`). They survive navigation within the browser tab.
- **Selection.**
  - The row checkboxes add or remove one ID.
  - The header checkbox selects or clears every plan that matches the current filters, on every page, not just the visible one.
  - Plans that are selected but filtered out stay selected.
- **Paging.** `GridPagination` sits under the table: 10 rows per page by default, with options All, 100, 50, 25 and 10. The table scrolls inside a container with a maximum height of 30rem, and the header row sticks to the top.
- **Inside a form.** Every button in the list must have `type="button"`, or clicking it submits the feedback form. `Pagination`'s arrow buttons were changed for this reason. The Reset button is safe because the shared `Button` component defaults to `type="button"`.

## Server

### Route and controller

`POST /api/feedbacks` (`server/app/routes/feedback.routes.js`) applies:

1. `writeLimiter`, the rate limit for write requests.
2. `jwtSession.validateUser`, which rejects requests from users who aren't logged in.
3. The controller, `feedback.controller.js`. It validates the body against `app/schemas/feedback.post.js`, takes `loginId` from the JWT (never from the body), calls the service and returns `201`. Errors return `err.code` or `500`.

Body schema:

| Property             | Type                         | Required |
| -------------------- | ---------------------------- | -------- |
| `subject`            | string, at least 1 character | yes      |
| `comment`            | string, at least 1 character | yes      |
| `forwardToWebTeam`   | boolean                      | yes      |
| `selectedProjectIds` | array of integers            | no       |

The client requires a subject of 2 or more characters, but the server accepts 1.

### Service

`feedback.service.js` `post(loginId, feedback)`:

1. **Loads each selected plan** one at a time with `projectService.getById(loginId, id)`, which applies the same access rules as opening the plan. The plans are used only to build the email.
2. **Saves the feedback.** It runs the stored procedure `Feedback_Insert` with `@loginId`, `@subject`, `@comment`, `@forwardToWebTeam` and `@projectIds`, a table-valued parameter of type `dbo.IdList`. The procedure inserts a `Feedback` row and one `FeedbackProjects` row for each plan ID, then returns the new ID in `@id`.
3. **Sends the email.** `email.service.js` `sendFeedback` looks up the user's email address with `Login_SelectById`. It then builds an HTML message containing the subject, the email address, the comment, the forwarding choice, and a table of the attached plans. Each plan row shows its name, address, Last Saved date, Created date and a `${CLIENT_URL}/login?projectId=<id>` link. The message goes to `EMAIL_PUBLIC_COMMENT_LA_CITY`, with a cc to `EMAIL_PUBLIC_COMMENT_WEB_TEAM` when `forwardToWebTeam` is true. The subject line is `TDM Feedback Submission - <subject>`.

### Database

The schema is in migration `V20260915.2317__update_feedback_table_and_feedback_insert_proc_3442.sql`:

- **`Feedback`** columns: `id` (primary key), `loginId` (foreign key to `Login`), `subject` (nvarchar 250), `comment`, `forwardToWebTeam` (bit) and `dateCreated` (defaults to UTC now).
- **`FeedbackProjects`** columns: `feedbackId` (foreign key to `Feedback`, cascade delete) and `projectId` (foreign key to `Project`).
- **`Feedback_Insert`**: the stored procedure described above.

Changes to these must go in a new migration.

## Known issues

- **Saved but reported as failed.** The database insert happens before the email is sent. If the email fails, the feedback is still saved, but the server returns 500 and the user sees the error toast. Because the form also resets on error, the user may then send the comment again from scratch.
- **Unescaped HTML in the email.** `sendFeedback` puts `subject`, `comment` and the plan fields into the email HTML without escaping them, so markup typed by a user is rendered in the staff email.
- **Plans in the trash are listed.** The list includes plans in the trash (rows with `dateTrashed` set) because `getProjects` returns them, and nothing filters them out.
- **Duplicate plan lookups.** The selected plans are loaded one request at a time, and `getById` repeats the work `Feedback_Insert` already does for the same IDs. This only matters if a user attaches many plans.
