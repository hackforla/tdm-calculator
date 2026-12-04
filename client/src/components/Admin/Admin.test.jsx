import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import CalculationsContext from "../../contexts/CalculationsContext";
import ConfigContext from "../../contexts/ConfigContext";
import Admin from "./Admin";

it("resets the rule selection when switching guidelines versions", () => {
  const calculations = {
    1: {
      id: 1,
      version: "Beta",
      deprecated: true,
      rules: [
        {
          id: 101,
          name: "Beta rule",
          code: "FIRST_RULE",
          category: "calculation",
          functionBody: "1"
        }
      ]
    },
    2: {
      id: 2,
      version: "2",
      rules: [
        {
          id: 201,
          name: "Current first rule",
          code: "FIRST_RULE",
          category: "calculation",
          functionBody: "<<SECOND_RULE>>"
        },
        {
          id: 202,
          name: "Current second rule",
          code: "SECOND_RULE",
          category: "calculation",
          functionBody: "2"
        }
      ]
    }
  };

  render(
    <ConfigContext.Provider value={{ CURRENT_CALCULATION_ID: "2" }}>
      <CalculationsContext.Provider value={calculations}>
        <Admin />
      </CalculationsContext.Provider>
    </ConfigContext.Provider>
  );

  expect(
    screen.getByRole("heading", { name: "Current first rule" })
  ).toBeInTheDocument();
  fireEvent.click(screen.getByText("SECOND_RULE"));
  expect(
    screen.getByRole("heading", { name: "Current second rule" })
  ).toBeInTheDocument();

  fireEvent.keyDown(
    screen.getByRole("combobox", { name: "Program Guidelines Version" }),
    { key: "ArrowDown" }
  );
  fireEvent.click(screen.getByRole("option", { name: "Version Beta" }));
  expect(
    screen.getByRole("heading", { name: "Beta rule" })
  ).toBeInTheDocument();
});
