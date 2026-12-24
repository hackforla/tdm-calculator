import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import ToastContext from "../../../contexts/Toast/ToastContext";
import ManageSubmissionForm from "../ManageSubmissionForm";

const project = {
  id: 42,
  name: "Sample Plan",
  projectName: "Sample Development",
  author: "Ada Lovelace",
  authorEmail: "ada@example.com",
  projectLevel: "2",
  dateStatus: "2024-01-04T00:00:00.000Z",
  statuser: "Admin",
  droId: 1,
  loginIdAssigned: 0,
  dateAssigned: null,
  dateInvoicePaid: null,
  invoiceStatusId: 1,
  onHold: false,
  approvalStatusId: 1,
  dateCoO: null,
  adminNotes: ""
};

const renderForm = () =>
  render(
    <ToastContext.Provider value={{ add: jest.fn(), remove: jest.fn() }}>
      <ManageSubmissionForm
        onClose={jest.fn()}
        project={project}
        assigneeList={[{ value: "0", label: "(unassigned)" }]}
      />
    </ToastContext.Provider>
  );

const ordinal = day => {
  if (day % 100 >= 11 && day % 100 <= 13) return "th";
  if (day % 10 === 1) return "st";
  if (day % 10 === 2) return "nd";
  if (day % 10 === 3) return "rd";
  return "th";
};

describe("ManageSubmissionForm date limits", () => {
  const fields = ["dateAssigned", "dateInvoicePaid", "dateCoO"];

  test.each(fields)("disallows dates after today for %s", async id => {
    const user = userEvent.setup();
    renderForm();
    await user.click(document.getElementById(id));

    expect(
      screen.queryByRole("button", { name: "Next Month" })
    ).not.toBeInTheDocument();

    const unavailable = screen.queryAllByRole("gridcell", {
      name: /not available/i
    });
    expect(unavailable.length).toBeGreaterThan(0);
    unavailable.forEach(day => {
      expect(day).toHaveAttribute("aria-disabled", "true");
    });

    const today = new Date();
    const weekday = today.toLocaleDateString("en-US", { weekday: "long" });
    const month = today.toLocaleDateString("en-US", { month: "long" });
    const todayCell = screen.getByRole("gridcell", {
      name: `Choose ${weekday}, ${month} ${today.getDate()}${ordinal(today.getDate())}, ${today.getFullYear()}`
    });
    expect(todayCell).toHaveAttribute("aria-disabled", "false");
  });
});
