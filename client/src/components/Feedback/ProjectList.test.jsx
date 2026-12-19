import React, { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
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

// Holds the selection like FeedbackPage does.
const Harness = ({ onChange }) => {
  const [selectedProjectIds, setSelectedProjectIds] = useState([]);
  onChange(selectedProjectIds);
  return (
    <ProjectList
      projects={projects}
      selectedProjectIds={selectedProjectIds}
      setSelectedProjectIds={setSelectedProjectIds}
    />
  );
};

const renderList = () => {
  const selections = [];
  render(<Harness onChange={ids => selections.push(ids)} />);
  return { lastSelection: () => selections[selections.length - 1] };
};

const rowNames = () =>
  screen
    .getAllByRole("row")
    .slice(1) // skip the header row
    .map(row => within(row).getAllByRole("cell")[2].textContent);

describe("Feedback ProjectList", () => {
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
});
