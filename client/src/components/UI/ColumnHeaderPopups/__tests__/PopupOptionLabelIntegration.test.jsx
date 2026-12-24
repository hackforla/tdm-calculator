import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import UserContext from "contexts/UserContext";
import StringPopup from "../StringPopup";
import UserPopup from "../UserPopup";

const baseProps = {
  filter: () => true,
  order: null,
  orderBy: null,
  setSort: jest.fn()
};

const expandAndApply = (toggleLabel, setCriteria, expectedCriteria) => {
  fireEvent.click(screen.getByRole("button", { name: "Expand full text" }));
  expect(screen.getByText(/0\s+selected/)).toBeTruthy();

  fireEvent.click(
    screen.getByRole("button", { name: `Toggle ${toggleLabel}` })
  );
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  expect(setCriteria).toHaveBeenCalledWith(expectedCriteria);
};

describe("ExpandableOptionLabel in filter popups", () => {
  it("StringPopup expands a long option without selecting it and applies the raw value", () => {
    const longName = "Jewish Family Service - Social Services Center";
    const setCriteria = jest.fn();

    render(
      <StringPopup
        {...baseProps}
        projects={[{ name: "Short Plan" }, { name: longName }]}
        header={{ id: "name" }}
        criteria={{ nameList: [] }}
        setCriteria={setCriteria}
        close={jest.fn()}
      />
    );

    expect(screen.getByText(`${longName.slice(0, 25)}\u2026`)).toBeTruthy();
    expandAndApply(longName, setCriteria, { nameList: [longName] });
    expect(screen.getByText(longName)).toBeTruthy();
  });

  it("UserPopup shows the (Me) suffix but applies the raw user name", () => {
    const me = "Doe, Alexandra-Genevieve";
    const setCriteria = jest.fn();

    render(
      <UserContext.Provider
        value={{
          account: { firstName: "Alexandra-Genevieve", lastName: "Doe" }
        }}
      >
        <UserPopup
          {...baseProps}
          projects={[{ author: "Lee, Amy" }, { author: me }]}
          header={{ id: "author" }}
          criteria={{ authorList: [] }}
          setCriteria={setCriteria}
          close={jest.fn()}
        />
      </UserContext.Provider>
    );

    expect(screen.getByText(`${`${me} (Me)`.slice(0, 25)}\u2026`)).toBeTruthy();
    expandAndApply(me, setCriteria, { authorList: [me] });
    expect(screen.getByText(`${me} (Me)`)).toBeTruthy();
  });
});
