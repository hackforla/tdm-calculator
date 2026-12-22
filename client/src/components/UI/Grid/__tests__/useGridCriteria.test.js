import { renderHook, act } from "@testing-library/react";
import useGridCriteria, {
  restoreFilterCriteria,
  isFilterSortUnchanged
} from "../useGridCriteria";

const DEFAULT_FILTER_CRITERIA = {
  filterText: "",
  nameList: [],
  startDateSubmitted: null,
  endDateSubmitted: null
};
const DEFAULT_SORT_CRITERIA = [{ field: "dateSubmitted", direction: "desc" }];

const renderCriteria = (options = {}) =>
  renderHook(() =>
    useGridCriteria({
      defaultFilterCriteria: DEFAULT_FILTER_CRITERIA,
      defaultSortCriteria: DEFAULT_SORT_CRITERIA,
      ...options
    })
  );

beforeEach(() => {
  window.sessionStorage.clear();
});

describe("restoreFilterCriteria", () => {
  test("fills in missing keys and turns date-range strings into Dates", () => {
    const restored = restoreFilterCriteria(
      { startDateSubmitted: "2024-01-02T00:00:00.000Z", staleKey: 1 },
      DEFAULT_FILTER_CRITERIA
    );

    expect(restored.nameList).toEqual([]);
    expect(restored.endDateSubmitted).toBeNull();
    expect(restored.startDateSubmitted).toEqual(
      new Date("2024-01-02T00:00:00.000Z")
    );
    expect(restored.staleKey).toBe(1);
  });
});

describe("isFilterSortUnchanged", () => {
  test("ignores keys that are not in the defaults", () => {
    expect(
      isFilterSortUnchanged(
        { ...DEFAULT_FILTER_CRITERIA, staleKey: "x" },
        DEFAULT_SORT_CRITERIA,
        DEFAULT_FILTER_CRITERIA,
        DEFAULT_SORT_CRITERIA
      )
    ).toBe(true);
  });

  test("detects a changed filter or sort", () => {
    expect(
      isFilterSortUnchanged(
        { ...DEFAULT_FILTER_CRITERIA, filterText: "a" },
        DEFAULT_SORT_CRITERIA,
        DEFAULT_FILTER_CRITERIA,
        DEFAULT_SORT_CRITERIA
      )
    ).toBe(false);
    expect(
      isFilterSortUnchanged(
        DEFAULT_FILTER_CRITERIA,
        [],
        DEFAULT_FILTER_CRITERIA,
        DEFAULT_SORT_CRITERIA
      )
    ).toBe(false);
  });
});

describe("useGridCriteria", () => {
  test("starts from the defaults", () => {
    const { result } = renderCriteria();

    expect(result.current.filterCriteria).toEqual(DEFAULT_FILTER_CRITERIA);
    expect(result.current.sortCriteria).toEqual(DEFAULT_SORT_CRITERIA);
    expect(result.current.isFilterSortUnchanged).toBe(true);
  });

  test("setSort makes the field the primary sort, and null removes it", () => {
    const { result } = renderCriteria();

    act(() => result.current.setSort("name", "asc"));
    expect(result.current.sortCriteria).toEqual([
      { field: "dateSubmitted", direction: "desc" },
      { field: "name", direction: "asc" }
    ]);

    act(() => result.current.setSort("dateSubmitted", "asc"));
    expect(result.current.sortCriteria).toEqual([
      { field: "name", direction: "asc" },
      { field: "dateSubmitted", direction: "asc" }
    ]);

    act(() => result.current.setSort("name", null));
    expect(result.current.sortCriteria).toEqual([
      { field: "dateSubmitted", direction: "asc" }
    ]);
  });

  test("setFilterText changes only the search text and calls onFilterChange", () => {
    const onFilterChange = jest.fn();
    const { result } = renderCriteria({ onFilterChange });

    act(() => result.current.setFilterText("maple"));

    expect(result.current.filterCriteria).toEqual({
      ...DEFAULT_FILTER_CRITERIA,
      filterText: "maple"
    });
    expect(result.current.isFilterSortUnchanged).toBe(false);
    expect(onFilterChange).toHaveBeenCalledTimes(1);
  });

  test("resetFiltersSort restores both defaults", () => {
    const { result } = renderCriteria();

    act(() => result.current.setFilterText("maple"));
    act(() => result.current.setSort("name", "asc"));
    act(() => result.current.resetFiltersSort());

    expect(result.current.filterCriteria).toEqual(DEFAULT_FILTER_CRITERIA);
    expect(result.current.sortCriteria).toEqual(DEFAULT_SORT_CRITERIA);
    expect(result.current.isFilterSortUnchanged).toBe(true);
  });

  test("saves to and restores from sessionStorage when given keys", () => {
    const keys = {
      filterStorageKey: "testFilters",
      sortStorageKey: "testSort"
    };
    const first = renderCriteria(keys);
    const startDate = new Date("2024-03-01T00:00:00.000Z");

    act(() =>
      first.result.current.setFilter({
        ...DEFAULT_FILTER_CRITERIA,
        startDateSubmitted: startDate
      })
    );
    act(() => first.result.current.setSort("name", "asc"));
    first.unmount();

    const { result } = renderCriteria(keys);
    expect(result.current.filterCriteria.startDateSubmitted).toEqual(startDate);
    expect(result.current.filterCriteria.startDateSubmitted).toBeInstanceOf(
      Date
    );
    expect(result.current.sortCriteria).toEqual([
      { field: "dateSubmitted", direction: "desc" },
      { field: "name", direction: "asc" }
    ]);
  });

  test("keeps the criteria in state only when no keys are given", () => {
    const { result } = renderCriteria();

    act(() => result.current.setFilterText("maple"));

    expect(window.sessionStorage.length).toBe(0);
  });
});
