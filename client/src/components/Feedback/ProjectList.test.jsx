import React, { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import ProjectList from "./ProjectList";

const projects = [
  {
    id: 1,
    name: "Maple",
    projectName: "Maple Homes",
    formInputs: JSON.stringify({ PROJECT_ADDRESS: "100 Maple St" }),
    dateCreated: "2024-01-01T00:00:00.000Z",
    dateModified: "2024-01-05T00:00:00.000Z",
    dateSubmitted: null
  },
  {
    id: 2,
    name: "Cedar",
    projectName: "Cedar Court",
    formInputs: "{}",
    dateCreated: "2024-01-02T00:00:00.000Z",
    dateModified: "2024-03-01T00:00:00.000Z",
    dateSubmitted: null
  },
  {
    id: 3,
    name: "Oak",
    projectName: "Oak Place",
    formInputs: "{}",
    dateCreated: "2024-01-03T00:00:00.000Z",
    dateModified: "2024-02-01T00:00:00.000Z",
    dateSubmitted: null
  }
];

// 12 plans, Plan 12 saved most recently
const manyProjects = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  name: `Plan ${index + 1}`,
  projectName: "",
  formInputs: "{}",
  dateCreated: "2024-01-01T00:00:00.000Z",
  dateModified: `2024-01-${String(index + 1).padStart(2, "0")}T00:00:00.000Z`,
  dateSubmitted: null
}));

// Holds the selection, and wraps the list in a form, like FeedbackPage does.
// eslint-disable-next-line react/prop-types
const Harness = ({ projectList, onChange, onSubmit }) => {
  const [selectedProjectIds, setSelectedProjectIds] = useState([]);
  onChange(selectedProjectIds);
  return (
    <MemoryRouter>
      <form
        onSubmit={e => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <ProjectList
          projects={projectList}
          selectedProjectIds={selectedProjectIds}
          setSelectedProjectIds={setSelectedProjectIds}
        />
      </form>
    </MemoryRouter>
  );
};

const renderList = (projectList = projects) => {
  const selections = [];
  const onSubmit = jest.fn();
  render(
    <Harness
      projectList={projectList}
      onChange={ids => selections.push(ids)}
      onSubmit={onSubmit}
    />
  );
  return { lastSelection: () => selections[selections.length - 1], onSubmit };
};

const rowNames = () =>
  screen
    .getAllByRole("row")
    .slice(1) // skip the header row
    .map(row => within(row).getAllByRole("cell")[2].textContent);

describe("Feedback ProjectList", () => {
  // The list saves its search, filters and sort in sessionStorage.
  beforeEach(() => sessionStorage.clear());

  test("lists plans by last saved, newest first, with their addresses", () => {
    renderList();

    expect(rowNames()).toEqual(["Cedar", "Oak", "Maple"]);
    expect(screen.getByText("100 Maple St")).toBeInTheDocument();
  });

  test("selects plans one at a time or all at once", async () => {
    const user = userEvent.setup();
    const { lastSelection } = renderList();

    await user.click(screen.getByLabelText("Select Oak"));
    expect(lastSelection()).toEqual([3]);

    await user.click(screen.getByLabelText("Select All TDM Plans"));
    expect([...lastSelection()].sort()).toEqual([1, 2, 3]);
    expect(screen.getByLabelText("Select All TDM Plans")).toBeChecked();

    await user.click(screen.getByLabelText("Select All TDM Plans"));
    expect(lastSelection()).toEqual([]);
  });

  test("pages the plans, 10 per page by default", async () => {
    const user = userEvent.setup();
    renderList(manyProjects);

    expect(rowNames()).toHaveLength(10);
    expect(rowNames()[0]).toBe("Plan 12");

    await user.click(screen.getByRole("link", { name: "2" }));
    expect(rowNames()).toEqual(["Plan 2", "Plan 1"]);
  });

  test("the paging arrows change page without submitting the form", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderList(manyProjects);

    await user.click(screen.getByLabelText("Next Page"));
    expect(rowNames()).toEqual(["Plan 2", "Plan 1"]);

    await user.click(screen.getByLabelText("Previous Page"));
    expect(rowNames()).toHaveLength(10);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("select-all selects matching plans on every page", async () => {
    const user = userEvent.setup();
    const { lastSelection } = renderList(manyProjects);

    await user.click(screen.getByLabelText("Select All TDM Plans"));

    expect(lastSelection()).toHaveLength(12);
  });

  test("searches plan names, project names and addresses", async () => {
    const user = userEvent.setup();
    renderList();

    const search = screen.getByRole("searchbox", { name: "Search TDM Plans" });
    await user.type(search, "maple st");
    expect(rowNames()).toEqual(["Maple"]);

    await user.clear(search);
    await user.type(search, "court");
    expect(rowNames()).toEqual(["Cedar"]);
  });

  test("Reset is disabled again once the search is cleared", async () => {
    const user = userEvent.setup();
    renderList();

    const reset = screen.getByRole("button", {
      name: "RESET SEARCH / FILTER / SORT"
    });
    const search = screen.getByRole("searchbox", { name: "Search TDM Plans" });
    expect(reset).toBeDisabled();

    await user.type(search, "oak");
    expect(reset).toBeEnabled();

    await user.clear(search);
    expect(reset).toBeDisabled();
  });
});
