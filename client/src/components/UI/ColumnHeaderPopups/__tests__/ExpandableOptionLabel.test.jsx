import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ExpandableOptionLabel from "../ExpandableOptionLabel";

describe("ExpandableOptionLabel", () => {
  it("renders 24-char text without truncation or toggle", () => {
    const exact24 = "123456789012345678901234";
    expect(exact24).toHaveLength(24);

    render(<ExpandableOptionLabel text={exact24} />);
    expect(screen.getByText(exact24)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders exact 25-char text without truncation or toggle", () => {
    const exact25 = "1234567890123456789012345";
    expect(exact25).toHaveLength(25);

    render(<ExpandableOptionLabel text={exact25} />);
    expect(screen.getByText(exact25)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("truncates 26-char text to 25 chars + ellipsis when collapsed and reveals full text when expanded", () => {
    const exact26 = "Local Multipage Fixture 10";
    expect(exact26).toHaveLength(26);

    render(<ExpandableOptionLabel text={exact26} />);

    expect(screen.getByText("Local Multipage Fixture 1\u2026")).toBeTruthy();
    expect(screen.queryByText(exact26)).toBeNull();

    const expandBtn = screen.getByRole("button", { name: "Expand full text" });
    expect(expandBtn.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(expandBtn);
    expect(screen.getByText(exact26)).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "Collapse full text" })
        .getAttribute("aria-expanded")
    ).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Collapse full text" }));
    expect(screen.getByText("Local Multipage Fixture 1\u2026")).toBeTruthy();
  });

  it("toggles long text without triggering parent click", () => {
    const longText =
      "This option label is definitely longer than 25 characters";
    const collapsedText = `${longText.slice(0, 25)}\u2026`;
    const onParentClick = jest.fn();

    render(
      <div onClick={onParentClick}>
        <ExpandableOptionLabel text={longText} />
      </div>
    );

    const toggle = screen.getByRole("button", { name: "Expand full text" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByText(collapsedText)).toBeTruthy();
    expect(screen.queryByText(longText)).toBeNull();

    fireEvent.click(toggle);

    const collapseToggle = screen.getByRole("button", {
      name: "Collapse full text"
    });
    expect(collapseToggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(longText)).toBeTruthy();
    expect(onParentClick).not.toHaveBeenCalled();

    fireEvent.click(collapseToggle);
    expect(
      screen.getByRole("button", { name: "Expand full text" })
    ).toBeTruthy();
    expect(screen.getByText(collapsedText)).toBeTruthy();
    expect(onParentClick).not.toHaveBeenCalled();
  });
});
