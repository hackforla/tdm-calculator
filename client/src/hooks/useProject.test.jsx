import React from "react";
import { renderHook } from "@testing-library/react";
import useProject from "./useProject";
import UserContext from "../contexts/UserContext";
import ConfigContext from "../contexts/ConfigContext";
import * as projectService from "../services/project.service";

jest.mock("../services/project.service");

const mockCalculate = jest.fn();
jest.mock("./useCalculator", () => ({
  __esModule: true,
  default: () => [mockCalculate]
}));

const CURRENT_CALCULATION_ID = 2;
const account = { id: 7, isAdmin: false };

const wrapper = ({ children }) => (
  <ConfigContext.Provider value={{ CURRENT_CALCULATION_ID }}>
    <UserContext.Provider value={{ account }}>{children}</UserContext.Provider>
  </ConfigContext.Provider>
);

const daysAgo = days =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

const deferred = () => {
  let resolve;
  const promise = new Promise(r => {
    resolve = r;
  });
  return { promise, resolve };
};

describe("useProject", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCalculate.mockResolvedValue([
      { code: "TARGET_POINTS_PARK", value: 15 },
      { code: "PTS_EARNED", value: 20 },
      { code: "PROJECT_LEVEL", value: 1 }
    ]);
    projectService.updateCalculationId.mockResolvedValue({});
    projectService.del.mockResolvedValue({});
  });

  test("getProjects waits for guidelines updates and purges before returning", async () => {
    const slowSave = deferred();
    projectService.updateCalculationId.mockReturnValue(slowSave.promise);
    projectService.get.mockResolvedValue({
      data: [
        { id: 1, loginId: 7, calculationId: 1 }, // needs a guidelines update
        { id: 2, loginId: 7, calculationId: CURRENT_CALCULATION_ID },
        { id: 3, loginId: 7, calculationId: 2, dateTrashed: daysAgo(10) },
        { id: 4, loginId: 7, calculationId: 2, dateTrashed: daysAgo(120) }
      ]
    });

    const { result } = renderHook(() => useProject(), { wrapper });
    const pending = result.current.getProjects();

    let settled = false;
    pending.then(() => {
      settled = true;
    });
    await new Promise(r => setTimeout(r, 0));
    expect(settled).toBe(false);

    slowSave.resolve({});
    const projects = await pending;

    expect(projects.map(p => p.id)).toEqual([1, 2, 3]);
    expect(projects[0]).toMatchObject({
      calculationId: CURRENT_CALCULATION_ID,
      targetPoints: 15,
      earnedPoints: 20,
      projectLevel: 1
    });
    expect(projectService.del).toHaveBeenCalledWith(4);
  });

  test("getProjects keeps an expired trashed plan when its delete fails", async () => {
    projectService.del.mockRejectedValue(new Error("delete failed"));
    projectService.get.mockResolvedValue({
      data: [{ id: 4, loginId: 7, calculationId: 2, dateTrashed: daysAgo(120) }]
    });

    const { result } = renderHook(() => useProject(), { wrapper });
    const projects = await result.current.getProjects();

    expect(projects.map(p => p.id)).toEqual([4]);
  });

  test("getSubmissions returns every submission after updates resolve", async () => {
    projectService.getSubmissions.mockResolvedValue({
      data: [
        { id: 5, loginId: 7, calculationId: 1 },
        { id: 6, loginId: 99, calculationId: 1 }
      ]
    });

    const { result } = renderHook(() => useProject(), { wrapper });
    const projects = await result.current.getSubmissions();

    expect(projects.map(p => p.id)).toEqual([5, 6]);
    expect(projects[0].calculationId).toBe(CURRENT_CALCULATION_ID);
    expect(projects[1].calculationId).toBe(1); // not the user's plan
  });
});
