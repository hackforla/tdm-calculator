import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import WizardFooter from "./WizardFooter";

// We need to mock UserContext and CalculationsContext
import UserContext from "../../contexts/UserContext";
import CalculationsContext from "../../contexts/CalculationsContext";

jest.mock("../PdfPrint/PdfPrint", () => ({
  PdfPrint: () => <div data-testid="pdf-print-mock" />
}));

describe("WizardFooter Navigation Buttons", () => {
  const mockOnPageChange = jest.fn();
  const defaultProps = {
    rules: [
      { code: "PROJECT_NAME", value: "Test" },
      { code: "PROJECT_LEVEL", value: 1 },
      { code: "TARGET_POINTS_PARK", value: 0 },
      { code: "PTS_EARNED", value: 0 }
    ],
    page: 1,
    onPageChange: mockOnPageChange,
    pageNumber: 1,
    isFinalPage: false,
    setDisabledForNextNavButton: jest.fn(() => false),
    setDisabledSaveButton: jest.fn(() => false),
    setDisplaySaveButton: jest.fn(() => true),
    onSave: jest.fn(),
    project: { id: 1, loginId: 1 },
    shareView: false
  };

  const defaultUserContext = { account: { id: 1, isAdmin: false } };

  const renderComponent = (
    props = {},
    { userContext = defaultUserContext, calculations = {} } = {}
  ) => {
    return render(
      <UserContext.Provider value={userContext}>
        <CalculationsContext.Provider value={calculations}>
          <WizardFooter {...defaultProps} {...props} />
        </CalculationsContext.Provider>
      </UserContext.Provider>
    );
  };

  it("renders correctly with default props", () => {
    renderComponent();
    expect(screen.getByText("Save TDM Plan")).toBeInTheDocument();
  });

  it("renders persistent numbered links for all 5 pages regardless of current page", () => {
    const { rerender } = renderComponent({ page: 4 });
    // User is on page 4. Links for 1, 2, 3, 4, 5 should be displayed.
    expect(
      screen.getByRole("link", { name: /go to page 1/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /go to page 2/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /go to page 3/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /go to page 4/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /go to page 5/i })
    ).toBeInTheDocument();

    // User navigates back to page 2
    rerender(
      <UserContext.Provider value={defaultUserContext}>
        <CalculationsContext.Provider value={{}}>
          <WizardFooter {...defaultProps} page={2} />
        </CalculationsContext.Provider>
      </UserContext.Provider>
    );

    // Links should represent all [1, 2, 3, 4, 5]
    expect(
      screen.getByRole("link", { name: /go to page 1/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /go to page 2/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /go to page 3/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /go to page 4/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /go to page 5/i })
    ).toBeInTheDocument();
  });

  it("does not crash on page 5 before rules load and hides page-5 status metadata", () => {
    renderComponent({
      page: 5,
      pageNumber: 5,
      isFinalPage: true,
      rules: [],
      project: {}
    });

    expect(screen.queryByText(/Guidelines Version:/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Date Last Saved:/i)).not.toBeInTheDocument();
  });

  it("renders safe fallback when PROJECT_NAME rule or calculation entry is missing on page 5", () => {
    const { rerender } = renderComponent(
      {
        page: 5,
        pageNumber: 5,
        isFinalPage: true,
        rules: [{ code: "PROJECT_LEVEL", value: 1 }],
        project: {}
      },
      { calculations: {} }
    );

    expect(screen.getByText(/Guidelines Version:/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Reference to non-existent calculation/i)
    ).toBeInTheDocument();

    rerender(
      <UserContext.Provider value={defaultUserContext}>
        <CalculationsContext.Provider value={{}}>
          <WizardFooter
            {...defaultProps}
            page={5}
            pageNumber={5}
            isFinalPage={true}
            rules={[{ code: "PROJECT_LEVEL", value: 1 }]}
            project={{
              id: 8,
              loginId: 1,
              firstName: "Jane",
              lastName: "Doe",
              email: "jane@example.com",
              dateModified: "2026-11-01T12:00:00.000Z"
            }}
          />
        </CalculationsContext.Provider>
      </UserContext.Provider>
    );

    expect(screen.getByText(/Snapshot Created By:/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Reference to non-existent calculation/i)
    ).toBeInTheDocument();
  });

  it("renders Guidelines Version and snapshot metadata for a loaded saved snapshot on page 5", () => {
    renderComponent(
      {
        page: 5,
        pageNumber: 5,
        isFinalPage: true,
        rules: [
          { code: "PROJECT_NAME", value: "Test Snapshot", calculationId: 1 },
          { code: "PROJECT_LEVEL", value: 1 }
        ],
        project: {
          id: 8,
          loginId: 1,
          firstName: "Jane",
          lastName: "Doe",
          email: "jane@example.com",
          dateModified: "2026-11-01T12:00:00.000Z",
          dateSnapshotted: "2026-11-01T12:00:00.000Z",
          shareCount: 1
        }
      },
      { calculations: { 1: { id: 1, version: "Beta" } } }
    );

    expect(screen.getByText(/Snapshot Created By:/i)).toBeInTheDocument();
    expect(screen.getByText(/Version Beta/i)).toBeInTheDocument();
    expect(screen.getByText(/Shared Snapshot/i)).toBeInTheDocument();
    expect(screen.getByText(/Date Last Saved:/i)).toBeInTheDocument();
  });

  it("renders Draft and Unsaved footer metadata for a loaded unsaved draft on page 5", () => {
    renderComponent(
      {
        page: 5,
        pageNumber: 5,
        isFinalPage: true,
        rules: [
          { code: "PROJECT_NAME", value: "Unsaved Draft", calculationId: 1 },
          { code: "PROJECT_LEVEL", value: 1 }
        ],
        project: {}
      },
      { calculations: { 1: { id: 1, version: "Beta" } } }
    );

    expect(screen.getByText(/Version Beta/i)).toBeInTheDocument();
    expect(screen.getByText(/Draft/i)).toBeInTheDocument();
    expect(screen.getByText(/Unsaved/i)).toBeInTheDocument();
  });
});
