import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import UserContext from "../../../contexts/UserContext";
import CalculationsContext from "../../../contexts/CalculationsContext";
import SubmissionTableRow from "../SubmissionTableRow";

// Stand-in for the guidelines-version wizard: a button that finishes it.
jest.mock("../../Modals/WarningChangeVersion", () => {
  // eslint-disable-next-line react/prop-types
  const MockChangeVersionModal = ({ isModalOpen, close }) =>
    isModalOpen ? (
      <button type="button" onClick={close}>
        Finish version change
      </button>
    ) : null;
  return MockChangeVersionModal;
});

const project = {
  id: 7,
  name: "Maple",
  projectName: "Maple Homes",
  author: "Lee, Ana",
  assignee: "",
  calculationId: 1,
  dateInvoicePaid: null,
  isCalculationIdOverride: false,
  adminNotes: ""
};

const renderRow = (onStatusUpdate, overrides = {}) =>
  render(
    <MemoryRouter>
      <UserContext.Provider
        value={{ account: { firstName: "Ana", lastName: "Lee" } }}
      >
        <CalculationsContext.Provider value={{ 1: { version: "2.0" } }}>
          <table>
            <tbody>
              <SubmissionTableRow
                project={{ ...project, ...overrides }}
                onAdminNoteUpdate={jest.fn()}
                assigneeList={[]}
                onStatusUpdate={onStatusUpdate}
              />
            </tbody>
          </table>
        </CalculationsContext.Provider>
      </UserContext.Provider>
    </MemoryRouter>
  );

describe("SubmissionTableRow", () => {
  test("reloads the submissions when a guidelines version change finishes", async () => {
    const user = userEvent.setup();
    const onStatusUpdate = jest.fn();
    renderRow(onStatusUpdate);

    await user.click(screen.getByText("2.0"));
    await user.click(
      screen.getByRole("button", { name: "Finish version change" })
    );

    expect(onStatusUpdate).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole("button", { name: "Finish version change" })
    ).not.toBeInTheDocument();
  });

  test("shows an empty invoice number cell when there is none", () => {
    renderRow(jest.fn(), { invoiceNumber: "", droName: "Downtown" });
    const cells = screen.getAllByRole("cell").map(c => c.textContent);
    expect(cells[cells.indexOf("Downtown") - 1]).toBe("");
  });
});
