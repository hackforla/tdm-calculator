import React from "react";
import { MemoryRouter } from "react-router-dom";
import { render, screen, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import ProjectTableRow from "./ProjectTableRow";

jest.mock("react-to-print", () => ({
  __esModule: true,
  useReactToPrint: jest.fn(() => jest.fn())
}));

jest.mock("../PdfPrint/PdfPrint", () => {
  const { forwardRef } = jest.requireActual("react");
  return {
    __esModule: true,
    default: forwardRef((props, ref) => <div ref={ref}>PdfPrint</div>)
  };
});

// The row calculates the plan's rules (for the PDF) when it mounts, and shows
// the context menu button once they are ready.
const projectRules = [{ code: "PROJECT_NAME", name: "Rule 1", value: 1 }];
const mockCalculate = jest.fn();
jest.mock("../../hooks/useCalculator", () => ({
  __esModule: true,
  default: () => [mockCalculate]
}));

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Fake plan data only.
const makeProject = (overrides = {}) => ({
  id: 1,
  name: "Project 1",
  projectName: "Development 1",
  address: "123 Main St",
  firstName: "Fake",
  lastName: "Owner",
  dateCreated: "2022-08-01T12:00:00.000Z",
  dateModified: "2023-08-01T12:00:00.000Z",
  formInputs: "{}",
  ...overrides
});

const renderRow = (project, props = {}) =>
  render(
    <MemoryRouter>
      <table>
        <tbody>
          <ProjectTableRow
            project={project}
            handleCsvModalOpen={jest.fn()}
            handleCopyModalOpen={jest.fn()}
            handleDeleteModalOpen={jest.fn()}
            handleSnapshotModalOpen={jest.fn()}
            handleRenameSnapshotModalOpen={jest.fn()}
            handleShareSnapshotModalOpen={jest.fn()}
            handleSubmitModalOpen={jest.fn()}
            handleHide={jest.fn()}
            handleCheckboxChange={jest.fn()}
            checkedProjectIds={[]}
            droOptions={[
              { id: 1, name: "DRO #1" },
              { id: 2, name: "DRO #2" }
            ]}
            onDroChange={jest.fn()}
            onAdminNoteUpdate={jest.fn()}
            isActiveProjectsTab={true}
            handleProjectUpdate={jest.fn()}
            setTargetNotReachedModalOpen={jest.fn()}
            isSubmittingSnapshot={{ current: false }}
            {...props}
          />
        </tbody>
      </table>
    </MemoryRouter>
  );

const contextMenuButton = () =>
  screen.findByRole("button", { name: "context menu button" });

describe("ProjectTableRow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCalculate.mockResolvedValue(projectRules);
  });

  // Every test awaits the context menu button, so the rules calculation
  // started on mount finishes inside the test.

  it("renders project data", async () => {
    const project = makeProject();
    renderRow(project);

    expect(screen.getByRole("link", { name: project.name })).toHaveAttribute(
      "href",
      "/calculation/1/1"
    );
    expect(screen.getByText("00000-00001")).toBeInTheDocument();
    expect(screen.getByText(project.projectName)).toBeInTheDocument();
    expect(screen.getByText(project.address)).toBeInTheDocument();
    expect(screen.getByText("Owner, Fake")).toBeInTheDocument();
    expect(screen.getByText("2022-08-01")).toBeInTheDocument();
    expect(screen.getByText("2023-08-01")).toBeInTheDocument();
    expect(screen.getByTitle("TDM Plan is visible")).toBeInTheDocument();
    expect(screen.getByText("Draft")).toBeInTheDocument();

    expect(await contextMenuButton()).toBeInTheDocument();
  });

  it("shows the alternative number from the form inputs", async () => {
    const formInputs = { VERSION_NO: "98.6", BUILDING_PERMIT: "12345" };
    renderRow(makeProject({ formInputs: JSON.stringify(formInputs) }));

    expect(screen.getByText(formInputs.VERSION_NO)).toBeInTheDocument();
    expect(
      screen.queryByText(formInputs.BUILDING_PERMIT)
    ).not.toBeInTheDocument();

    expect(await contextMenuButton()).toBeInTheDocument();
  });

  it("shows the date modified as a Pacific time date", async () => {
    // 12:34 UTC is 05:34 the same day in Los Angeles.
    renderRow(makeProject({ dateModified: "2023-10-02T12:34:56.789Z" }));

    expect(screen.getByText("2023-10-02")).toBeInTheDocument();

    expect(await contextMenuButton()).toBeInTheDocument();
  });

  it("shows hidden, snapshot and days-until-deletion on the Deleted tab", async () => {
    // Trashed a little under 10 days ago, so 80 whole days remain.
    const dateTrashed = new Date(Date.now() - 10 * DAY + HOUR).toISOString();
    renderRow(
      makeProject({
        dateHidden: "2021-08-03T00:00:00.000Z",
        dateSnapshotted: "2021-08-05T00:00:00.000Z",
        dateTrashed
      }),
      { isActiveProjectsTab: false }
    );

    expect(screen.getByTitle("TDM Plan is hidden")).toBeInTheDocument();
    expect(screen.getByText("Snapshot")).toBeInTheDocument();
    expect(screen.queryByText("Draft")).not.toBeInTheDocument();
    // Plans are permanently deleted 90 days after being trashed.
    expect(screen.getByText("(80 days)")).toBeInTheDocument();
    // The Deleted tab adds a Date Deleted column.
    expect(screen.getAllByText(/^\d{4}-\d{2}-\d{2}$/)).toHaveLength(3);

    expect(await contextMenuButton()).toBeInTheDocument();
  });

  it("shows the days until deletion in red when 7 or fewer remain", async () => {
    const trashedDaysAgo = days =>
      new Date(Date.now() - days * DAY + HOUR).toISOString();

    const { unmount } = renderRow(
      makeProject({ dateTrashed: trashedDaysAgo(85) }),
      { isActiveProjectsTab: false }
    );
    expect(screen.getByText("(5 days)")).toHaveStyle({
      color: "rgb(255, 0, 0)"
    });
    expect(await contextMenuButton()).toBeInTheDocument();
    unmount();

    renderRow(makeProject({ dateTrashed: trashedDaysAgo(10) }), {
      isActiveProjectsTab: false
    });
    expect(screen.getByText("(80 days)")).toHaveStyle({
      color: "rgb(128, 128, 128)"
    });
    expect(await contextMenuButton()).toBeInTheDocument();
  });

  it("shows the context menu button only after the rules are calculated", async () => {
    const project = makeProject();
    let resolveRules;
    mockCalculate.mockReturnValue(
      new Promise(resolve => {
        resolveRules = resolve;
      })
    );

    renderRow(project);

    expect(mockCalculate).toHaveBeenCalledTimes(1);
    expect(mockCalculate).toHaveBeenCalledWith(project);
    expect(
      screen.queryByRole("button", { name: "context menu button" })
    ).not.toBeInTheDocument();

    await act(async () => resolveRules(projectRules));

    expect(
      screen.getByRole("button", { name: "context menu button" })
    ).toBeInTheDocument();
  });
});
