import { useState } from "react";
import { renderHook, act } from "@testing-library/react";
import useProjectsTable from "./useProjectsTable";
import { activeColumnMetaData } from "./projectColumns";
import {
  DEFAULT_FILTER_CRITERIA,
  DEFAULT_SORT_CRITERIA
} from "./projectViewPreferences";

// Fake, in-memory plans only.
const makePlan = (id, overrides = {}) => ({
  id,
  name: `Plan ${id}`,
  projectName: "",
  address: "",
  author: "Owner, Fake",
  alternative: "",
  description: "",
  formInputs: "{}",
  dateCreated: "2026-01-01",
  dateModified: "2026-01-01",
  dateHidden: null,
  dateSnapshotted: null,
  dateTrashed: null,
  ...overrides
});

// Renders useProjectsTable with preferences and rows-per-page held in
// state, the way ProjectsPage provides them.
const renderTable = (plans, initialPreferences = {}, calculations = {}) =>
  renderHook(() => {
    const [preferences, setPreferencesState] = useState({
      filters: { ...DEFAULT_FILTER_CRITERIA },
      sort: DEFAULT_SORT_CRITERIA,
      ...initialPreferences
    });
    const [perPage, setPerPage] = useState(10);
    return useProjectsTable({
      projects: plans,
      tabProjects: plans,
      preferences,
      setPreferences: changes =>
        setPreferencesState(previous => ({ ...previous, ...changes })),
      calculations,
      perPage,
      setPerPage,
      columnMetaData: activeColumnMetaData
    });
  });

const ids = projects => projects.map(p => p.id);

describe("useProjectsTable", () => {
  it("sorts by dateModified descending by default", () => {
    const plans = [
      makePlan(1, { dateModified: "2026-01-01" }),
      makePlan(2, { dateModified: "2026-03-01" }),
      makePlan(3, { dateModified: "2026-02-01" })
    ];
    const { result } = renderTable(plans);
    expect(ids(result.current.sortedProjects)).toEqual([2, 3, 1]);
  });

  it("makes the most recently chosen column the primary sort key", () => {
    const plans = [
      makePlan(1, { name: "B", address: "X St" }),
      makePlan(2, { name: "A", address: "Z St" }),
      makePlan(3, { name: "A", address: "Y St" })
    ];
    const { result } = renderTable(plans, { sort: [] });

    act(() => result.current.setSort("address", "asc"));
    act(() => result.current.setSort("name", "asc"));

    // name is primary; address breaks the tie between the two "A" plans.
    // (If address were primary the order would be 1, 3, 2.)
    expect(ids(result.current.sortedProjects)).toEqual([3, 2, 1]);
    expect(result.current.sortCriteria).toEqual([
      { field: "address", direction: "asc" },
      { field: "name", direction: "asc" }
    ]);
  });

  it("removes a column from the sort when its order is set to null", () => {
    const { result } = renderTable([makePlan(1)], { sort: [] });

    act(() => result.current.setSort("name", "asc"));
    act(() => result.current.setSort("name", null));

    expect(result.current.sortCriteria).toEqual([]);
  });

  it("hides hidden plans by default and shows them when visibility is 'all'", () => {
    const plans = [makePlan(1), makePlan(2, { dateHidden: "2026-01-05" })];
    const { result } = renderTable(plans);
    expect(ids(result.current.sortedProjects)).toEqual([1]);

    act(() =>
      result.current.setFilter({
        ...result.current.filterCriteria,
        visibility: "all"
      })
    );
    expect(ids(result.current.sortedProjects).sort()).toEqual([1, 2]);
  });

  it("searches the full-text columns case-insensitively", () => {
    const plans = [
      makePlan(1, { address: "100 Main St" }),
      makePlan(2, { description: "near MAIN street" }),
      makePlan(3, { name: "Other" })
    ];
    const { result } = renderTable(plans);

    act(() => result.current.handleFilterTextChange("main"));

    expect(ids(result.current.sortedProjects).sort()).toEqual([1, 2]);
  });

  it("filters by Guidelines Version, treating an unknown version as Beta", () => {
    const calculations = { 1: { version: "1.0" }, 2: { version: "2.0" } };
    const plans = [
      makePlan(1, { calculationId: 1 }),
      makePlan(2, { calculationId: 2 }),
      makePlan(3, { calculationId: 99 })
    ];
    const { result } = renderTable(plans, {}, calculations);
    expect(ids(result.current.sortedProjects).sort()).toEqual([1, 2, 3]);

    act(() =>
      result.current.setFilter({
        ...result.current.filterCriteria,
        calculationIdList: ["2.0", "Beta"]
      })
    );

    expect(ids(result.current.sortedProjects).sort()).toEqual([2, 3]);
  });

  it("pages the sorted rows and returns to page 1 when a filter changes", () => {
    const plans = Array.from({ length: 25 }, (_, i) =>
      makePlan(i + 1, { name: `Plan ${String(i + 1).padStart(2, "0")}` })
    );
    const { result } = renderTable(plans, {
      sort: [{ field: "name", direction: "asc" }]
    });

    act(() => result.current.paginate(3));
    expect(ids(result.current.currentProjects)).toEqual([21, 22, 23, 24, 25]);

    act(() => result.current.handleFilterTextChange("Plan"));
    expect(result.current.currentPage).toBe(1);
  });

  it("select-all checks only the current page's plans that match the visibility filter", () => {
    const plans = [
      makePlan(1),
      makePlan(2, { dateHidden: "2026-01-05" }),
      makePlan(3)
    ];
    const { result } = renderTable(plans, {
      filters: { ...DEFAULT_FILTER_CRITERIA, visibility: "all" }
    });
    act(() =>
      result.current.setFilter({
        ...result.current.filterCriteria,
        visibility: "visible"
      })
    );

    act(() => result.current.handleHeaderCheckbox());

    expect(result.current.checkedProjectIds.sort()).toEqual([1, 3]);
    expect(result.current.selectAllChecked).toBe(true);
  });

  it("reset restores the default filter and sort and clears the selection", () => {
    const { result } = renderTable([makePlan(1), makePlan(2)]);
    expect(result.current.isFilterSortUnchanged).toBe(true);

    act(() => result.current.handleFilterTextChange("Plan"));
    act(() => result.current.setSort("name", "asc"));
    act(() => result.current.handleCheckboxChange(1));
    expect(result.current.isFilterSortUnchanged).toBe(false);

    act(() => result.current.resetFiltersSort());

    expect(result.current.isFilterSortUnchanged).toBe(true);
    expect(result.current.checkedProjectIds).toEqual([]);
  });
});
