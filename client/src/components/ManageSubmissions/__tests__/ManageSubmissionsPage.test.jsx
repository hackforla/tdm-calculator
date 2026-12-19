import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import UserContext from "../../../contexts/UserContext";
import * as projectService from "../../../services/project.service";
import * as accountService from "../../../services/account.service";
import ManageSubmissionsPage from "../ManageSubmissionsPage";

jest.mock("../../../hooks/useSessionStorage", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require("react");
  return (key, initialValue) => React.useState(initialValue);
});

jest.mock("../../Layout/ContentContainerNoSidebar", () => ({
  __esModule: true,
  default: ({ children }) => <div>{children}</div>
}));

jest.mock("../../UI/UniversalSelect", () => ({
  __esModule: true,
  default: ({ value, options, onChange, name }) => (
    <select
      aria-label={name}
      name={name}
      value={value}
      onChange={e => onChange({ target: { value: e.target.value, name } })}
    >
      {options.map(option => (
        <option key={String(option.value)} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}));

// The real row opens several modals; the page only needs to render one row
// per submission and pass it the status-update callback.
jest.mock("../SubmissionTableRow", () => ({
  __esModule: true,
  // eslint-disable-next-line react/prop-types
  default: ({ project, onStatusUpdate, assigneeList }) => (
    <tr data-testid="submission-row">
      <td>{project.name}</td>
      <td>{project.assignee}</td>
      <td>{assigneeList.length} assignees</td>
      <td>
        <button onClick={onStatusUpdate}>Update {project.name}</button>
      </td>
    </tr>
  )
}));

jest.mock("../../../services/project.service");
jest.mock("../../../services/account.service");

const submission = overrides => ({
  id: 1,
  name: "Plan",
  projectName: "Project",
  formInputs: "{}",
  authorFirstName: "Pat",
  authorLastName: "Author",
  assigneeFirstName: null,
  assigneeLastName: null,
  dateSubmitted: "2024-01-01T00:00:00.000Z",
  earnedPoints: 10,
  targetPoints: 15,
  onHold: false,
  ...overrides
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <UserContext.Provider
        value={{
          account: { id: 1, isAdmin: true, firstName: "A", lastName: "B" }
        }}
      >
        <ManageSubmissionsPage />
      </UserContext.Provider>
    </MemoryRouter>
  );

const rowNames = () =>
  screen
    .getAllByTestId("submission-row")
    .map(row => within(row).getAllByRole("cell")[0].textContent);

describe("ManageSubmissionsPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    accountService.getAllDROAccounts.mockResolvedValue({
      data: [{ id: 5, firstName: "Sam", lastName: "Staff" }]
    });
  });

  test("lists submissions newest first, with staff names", async () => {
    projectService.getSubmissionsAdmin.mockResolvedValue({
      data: [
        submission({ id: 1, name: "Older", dateSubmitted: "2024-01-01" }),
        submission({
          id: 2,
          name: "Newer",
          dateSubmitted: "2024-02-01",
          assigneeFirstName: "Sam",
          assigneeLastName: "Staff"
        })
      ]
    });

    renderPage();

    expect(await screen.findByText("Newer")).toBeInTheDocument();
    expect(rowNames()).toEqual(["Newer", "Older"]);
    expect(screen.getByText("Staff, Sam")).toBeInTheDocument();
    // "(unassigned)" plus the one staff account
    expect(await screen.findAllByText("2 assignees")).toHaveLength(2);
  });

  test("searches by created-by and staff names, and shows when nothing matches", async () => {
    projectService.getSubmissionsAdmin.mockResolvedValue({
      data: [
        submission({ id: 1, name: "Maple", authorLastName: "Lee" }),
        submission({
          id: 2,
          name: "Cedar",
          assigneeFirstName: "Sam",
          assigneeLastName: "Staff"
        })
      ]
    });
    const user = userEvent.setup();

    renderPage();
    await screen.findByText("Maple");
    const search = screen.getByLabelText("Search submissions");

    await user.type(search, "lee");
    expect(rowNames()).toEqual(["Maple"]);

    await user.clear(search);
    await user.type(search, "staff");
    expect(rowNames()).toEqual(["Cedar"]);

    await user.clear(search);
    await user.type(search, "no such plan");
    expect(screen.getByText("No Saved Projects")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "RESET SEARCH / FILTER / SORT" })
    );
    expect(rowNames()).toHaveLength(2);
  });

  test("reloads the submissions after a status update", async () => {
    projectService.getSubmissionsAdmin
      .mockResolvedValueOnce({ data: [submission({ name: "Before" })] })
      .mockResolvedValueOnce({ data: [submission({ name: "After" })] });
    const user = userEvent.setup();

    renderPage();
    await user.click(
      await screen.findByRole("button", { name: "Update Before" })
    );

    expect(await screen.findByText("After")).toBeInTheDocument();
    expect(projectService.getSubmissionsAdmin).toHaveBeenCalledTimes(2);
  });

  test("pages the submissions", async () => {
    projectService.getSubmissionsAdmin.mockResolvedValue({
      data: Array.from({ length: 11 }, (_, index) =>
        submission({
          id: index + 1,
          name: `Plan ${index + 1}`,
          dateSubmitted: `2024-01-${String(index + 1).padStart(2, "0")}`
        })
      )
    });
    const user = userEvent.setup();

    renderPage();
    await screen.findByText("Plan 11");
    expect(rowNames()).toHaveLength(10);

    await user.click(screen.getByRole("link", { name: "2" }));

    await waitFor(() => expect(rowNames()).toEqual(["Plan 1"]));
  });
});
