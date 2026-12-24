import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ThemeProvider } from "react-jss";
import { jssTheme } from "styles/theme";
import UserContext from "contexts/UserContext";

const capturedStyleDefinitions = [];

jest.mock("react-jss", () => {
  const ReactMock = require("react");
  const { jssTheme: mockTheme } = require("styles/theme");
  return {
    __esModule: true,
    createUseStyles: stylesOrCreator => {
      const resolved =
        typeof stylesOrCreator === "function"
          ? stylesOrCreator(mockTheme)
          : stylesOrCreator;
      capturedStyleDefinitions.push(resolved);
      const classMap = Object.keys(resolved || {}).reduce((acc, key) => {
        acc[key] = key;
        return acc;
      }, {});
      return () => classMap;
    },
    useTheme: () => mockTheme,
    ThemeProvider: ({ children }) =>
      ReactMock.createElement(ReactMock.Fragment, null, children),
    JssProvider: ({ children }) =>
      ReactMock.createElement(ReactMock.Fragment, null, children)
  };
});

import StringPopup from "../StringPopup";
import UserPopup from "../UserPopup";
import ProjectTableColumnHeader from "../ProjectTableColumnHeader";
import { COLUMN_TYPE } from "../Helpers";

const renderWithTheme = ui =>
  render(<ThemeProvider theme={jssTheme}>{ui}</ThemeProvider>);

describe("StringPopup and UserPopup ExpandableOptionLabel integration", () => {
  describe("StringPopup", () => {
    const label24 = "123456789012345678901234";
    const label25 = "1234567890123456789012345";
    const label26 = "Local Multipage Fixture 10";
    const longLabel = "Jewish Family Service - Social Services Center";

    const buildStringProps = (overrides = {}) => ({
      projects: [
        { name: label24 },
        { name: label25 },
        { name: label26 },
        { name: longLabel }
      ],
      filter: () => true,
      close: jest.fn(),
      header: { id: "name", label: "TDM Plan Name" },
      criteria: { nameList: [] },
      setCriteria: jest.fn(),
      order: null,
      orderBy: null,
      setSort: jest.fn(),
      setCheckedProjectIds: jest.fn(),
      setSelectAllChecked: jest.fn(),
      ...overrides
    });

    it("shows full text for 24/25-char labels and 25-char + ellipsis with toggle for 26-char and long labels", () => {
      expect(label24).toHaveLength(24);
      expect(label25).toHaveLength(25);
      expect(label26).toHaveLength(26);
      expect(longLabel.length).toBeGreaterThan(26);

      renderWithTheme(<StringPopup {...buildStringProps()} />);

      expect(screen.getByText(label24)).toBeTruthy();
      expect(screen.getByText(label25)).toBeTruthy();
      expect(screen.getByText(`${label26.slice(0, 25)}\u2026`)).toBeTruthy();
      expect(screen.queryByText(label26)).toBeNull();
      expect(screen.getByText(`${longLabel.slice(0, 25)}\u2026`)).toBeTruthy();
      expect(screen.queryByText(longLabel)).toBeNull();

      const expandButtons = screen.getAllByRole("button", {
        name: "Expand full text"
      });
      expect(expandButtons).toHaveLength(2);
      expect(expandButtons[0].getAttribute("aria-expanded")).toBe("false");
    });

    it("expands and collapses long and 26-char options without changing checkbox selection and preserves raw Apply value", () => {
      const props = buildStringProps();
      renderWithTheme(<StringPopup {...props} />);

      expect(screen.getByText(/0\s+selected/)).toBeTruthy();

      // Sorted alphabetically: longLabel ("Jewish...") comes before label26 ("Local...")
      const expandButtons = screen.getAllByRole("button", {
        name: "Expand full text"
      });
      fireEvent.click(expandButtons[0]);

      expect(screen.getByText(longLabel)).toBeTruthy();
      const collapseBtn = screen.getByRole("button", {
        name: "Collapse full text"
      });
      expect(collapseBtn.getAttribute("aria-expanded")).toBe("true");
      expect(screen.getByText(/0\s+selected/)).toBeTruthy();

      fireEvent.click(collapseBtn);
      expect(screen.getByText(`${longLabel.slice(0, 25)}\u2026`)).toBeTruthy();
      expect(screen.getByText(/0\s+selected/)).toBeTruthy();

      // Expanding 26-char label reveals full text without selecting checkbox
      const expandButtonsAfter = screen.getAllByRole("button", {
        name: "Expand full text"
      });
      fireEvent.click(expandButtonsAfter[1]);
      expect(screen.getByText(label26)).toBeTruthy();
      expect(screen.getByText(/0\s+selected/)).toBeTruthy();

      // Selecting the checkbox still works independently and preserves raw value
      fireEvent.click(
        screen.getByRole("button", { name: `Toggle ${longLabel}` })
      );
      expect(screen.getByText(/1\s+selected/)).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Apply" }));
      expect(props.setCriteria).toHaveBeenCalledWith({
        nameList: [longLabel]
      });
      expect(props.close).toHaveBeenCalled();
    });

    it("applies uniform #2685 25-char truncation and expansion behavior to Admin Notes", () => {
      const shortNote = "Reviewed";
      const longNote =
        "Applicant submitted revised parking memo pending LADOT review";
      const props = buildStringProps({
        projects: [{ adminNotes: shortNote }, { adminNotes: longNote }],
        header: { id: "adminNotes", label: "Admin Notes" },
        criteria: { adminNotesList: [] }
      });

      renderWithTheme(<StringPopup {...props} />);

      expect(screen.getByText(`${longNote.slice(0, 25)}\u2026`)).toBeTruthy();
      expect(screen.queryByText(longNote)).toBeNull();

      const expandButtons = screen.getAllByRole("button", {
        name: "Expand full text"
      });
      expect(expandButtons).toHaveLength(1);

      fireEvent.click(expandButtons[0]);
      expect(screen.getByText(longNote)).toBeTruthy();
      expect(
        screen.getByRole("button", { name: "Collapse full text" })
      ).toBeTruthy();
      expect(screen.getByText(/0\s+selected/)).toBeTruthy();

      fireEvent.click(
        screen.getByRole("button", { name: `Toggle ${longNote}` })
      );
      fireEvent.click(screen.getByRole("button", { name: "Apply" }));
      expect(props.setCriteria).toHaveBeenCalledWith({
        adminNotesList: [longNote]
      });
    });
  });

  describe("UserPopup", () => {
    const loggedInRawName = "Doe, Alexandra-Genevieve"; // 24 chars; with " (Me)" => 29 chars
    const loggedInDisplayName = `${loggedInRawName} (Me)`;
    const shortUser = "Lee, Amy";
    const exact25User = "Smith, Bartholomew-JamesX";
    const longUser = "Washington-Montgomery, Christopher";

    const buildUserProps = (overrides = {}) => ({
      projects: [
        { author: shortUser },
        { author: exact25User },
        { author: loggedInRawName },
        { author: longUser }
      ],
      filter: () => true,
      close: jest.fn(),
      header: { id: "author", label: "Created By" },
      criteria: { authorList: [] },
      setCriteria: jest.fn(),
      order: null,
      orderBy: null,
      setSort: jest.fn(),
      setCheckedProjectIds: jest.fn(),
      setSelectAllChecked: jest.fn(),
      ...overrides
    });

    const renderUserPopup = (props = buildUserProps()) =>
      renderWithTheme(
        <UserContext.Provider
          value={{
            account: {
              firstName: "Alexandra-Genevieve",
              lastName: "Doe"
            }
          }}
        >
          <UserPopup {...props} />
        </UserContext.Provider>
      );

    it("truncates >25-char displayed names including (Me) suffix, expands to full text, and preserves raw filter value", () => {
      expect(exact25User).toHaveLength(25);
      expect(loggedInRawName).toHaveLength(24);
      expect(loggedInDisplayName).toHaveLength(29);

      const props = buildUserProps();
      renderUserPopup(props);

      expect(screen.getByText(shortUser)).toBeTruthy();
      expect(screen.getByText(exact25User)).toBeTruthy();
      expect(
        screen.getByText(`${loggedInDisplayName.slice(0, 25)}\u2026`)
      ).toBeTruthy();
      expect(screen.queryByText(loggedInDisplayName)).toBeNull();
      expect(screen.getByText(`${longUser.slice(0, 25)}\u2026`)).toBeTruthy();

      // Only loggedInDisplayName (29 chars) and longUser (34 chars) exceed 25 chars
      const expandButtons = screen.getAllByRole("button", {
        name: "Expand full text"
      });
      expect(expandButtons).toHaveLength(2);

      // Expanding the first long item ((Me) entry is shifted to top) reveals full "(Me)" label without selecting it
      fireEvent.click(expandButtons[0]);
      expect(screen.getByText(loggedInDisplayName)).toBeTruthy();
      expect(
        screen.getAllByRole("button", { name: "Collapse full text" })
      ).toHaveLength(1);
      expect(screen.getByText(/0\s+selected/)).toBeTruthy();

      // Selecting the logged-in user applies the raw author value without "(Me)"
      fireEvent.click(
        screen.getByRole("button", { name: `Toggle ${loggedInRawName}` })
      );
      expect(screen.getByText(/1\s+selected/)).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Apply" }));
      expect(props.setCriteria).toHaveBeenCalledWith({
        authorList: [loggedInRawName]
      });
      expect(props.close).toHaveBeenCalled();
    });
  });

  describe("Wide short labels and ProjectTableColumnHeader numeric-range integration", () => {
    it("protects wide <=25-char uppercase labels with single-line CSS ellipsis and no expand toggle", () => {
      const wide25 = "W".repeat(25);
      expect(wide25).toHaveLength(25);

      renderWithTheme(
        <StringPopup
          projects={[{ name: wide25 }]}
          filter={() => true}
          close={jest.fn()}
          header={{ id: "name", label: "TDM Plan Name" }}
          criteria={{ nameList: [] }}
          setCriteria={jest.fn()}
          order={null}
          orderBy={null}
          setSort={jest.fn()}
          setCheckedProjectIds={jest.fn()}
          setSelectAllChecked={jest.fn()}
        />
      );

      const labelEl = screen.getByText(wide25);
      expect(labelEl.className).toContain("text");
      expect(labelEl.className).toContain("collapsed");
      const expandableStyles = capturedStyleDefinitions.find(
        def => def && def.collapsed && def.toggleButton && def.expanded
      );
      expect(expandableStyles).toBeDefined();
      expect(expandableStyles.collapsed).toEqual({
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis"
      });
      expect(
        screen.queryByRole("button", { name: "Expand full text" })
      ).toBeNull();
    });

    it("renders upstream NumberPopup inside a 288px ProjectTableColumnHeader popover and applies min/max range", () => {
      const setCriteria = jest.fn();
      const setSort = jest.fn();

      renderWithTheme(
        <ProjectTableColumnHeader
          projects={[{ numberOfProjects: 1 }, { numberOfProjects: 5 }]}
          filter={() => true}
          header={{
            id: "numberOfProjects",
            label: "# of TDM Plans",
            popupType: COLUMN_TYPE.NUMBER
          }}
          criteria={{
            startNumberOfProjects: null,
            endNumberOfProjects: null
          }}
          setCriteria={setCriteria}
          order={null}
          orderBy={null}
          orderByOrdinal={null}
          setSort={setSort}
        />
      );

      fireEvent.click(screen.getByText("# of TDM Plans"));

      const spinbuttons = screen.getAllByRole("spinbutton");
      expect(spinbuttons).toHaveLength(2);

      // Verify the outer popoverContent wrapper carries 288px border-box width and narrow-viewport cap
      const popoverContent = spinbuttons[0].closest(".popoverContent");
      expect(popoverContent).not.toBeNull();
      const headerStyles = capturedStyleDefinitions.find(
        def => def && def.popoverContent
      );
      expect(headerStyles).toBeDefined();
      expect(headerStyles.popoverContent).toMatchObject({
        boxSizing: "border-box",
        width: "288px",
        maxWidth: "calc(100vw - 32px)"
      });

      fireEvent.change(spinbuttons[0], {
        target: { name: "minValue", value: "2" }
      });
      fireEvent.change(spinbuttons[1], {
        target: { name: "maxValue", value: "10" }
      });
      fireEvent.click(screen.getByRole("button", { name: "Apply" }));

      expect(setCriteria).toHaveBeenCalledWith({
        startNumberOfProjects: 2,
        endNumberOfProjects: 10
      });
    });
  });
});
