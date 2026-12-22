import { renderHook, act } from "@testing-library/react";
import useGrid from "../useGrid";
import { sortRows } from "../gridRows";
import { COLUMN_TYPE } from "../../ColumnHeaderPopups/Helpers";

const COLUMNS = [
  { id: "name", popupType: COLUMN_TYPE.STRING },
  { id: "dateSubmitted", popupType: COLUMN_TYPE.DATETIME },
  { id: "projectLevel", popupType: COLUMN_TYPE.STRING_LIST },
  { id: "units", popupType: COLUMN_TYPE.NUMBER }
];
const DEFAULT_FILTER_CRITERIA = {
  filterText: "",
  nameList: [],
  startDateSubmitted: null,
  endDateSubmitted: null,
  projectLevelList: [],
  startUnits: null,
  endUnits: null
};
const DEFAULT_SORT_CRITERIA = [{ field: "name", direction: "asc" }];
const FULL_TEXT_HEADERS = ["name"];

const rows = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  name: `Plan ${String(index + 1).padStart(2, "0")}`,
  dateSubmitted: `2024-01-${String(index + 1).padStart(2, "0")}`,
  projectLevel: index % 3,
  units: index
}));

const renderGrid = () =>
  renderHook(() =>
    useGrid({
      rows,
      columns: COLUMNS,
      fullTextHeaders: FULL_TEXT_HEADERS,
      defaultFilterCriteria: DEFAULT_FILTER_CRITERIA,
      defaultSortCriteria: DEFAULT_SORT_CRITERIA
    })
  );

describe("sortRows", () => {
  test("makes the last criterion the primary key", () => {
    const sorted = sortRows(
      rows,
      [
        { field: "name", direction: "desc" },
        { field: "projectLevel", direction: "asc" }
      ],
      { columns: COLUMNS }
    );

    expect(sorted.map(r => r.projectLevel)).toEqual([
      0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2
    ]);
    // Ties keep the earlier (name, descending) order
    expect(sorted.slice(0, 4).map(r => r.name)).toEqual([
      "Plan 10",
      "Plan 07",
      "Plan 04",
      "Plan 01"
    ]);
  });

  test("does not change the rows passed in", () => {
    const original = [...rows];
    sortRows(rows, [{ field: "name", direction: "desc" }], {
      columns: COLUMNS
    });
    expect(rows).toEqual(original);
  });
});

describe("useGrid", () => {
  test("filters, sorts and pages the rows", () => {
    const { result } = renderGrid();

    expect(result.current.sortedRows).toHaveLength(12);
    expect(result.current.currentRows.map(r => r.id)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10
    ]);

    act(() => result.current.setSort("name", "desc"));
    expect(result.current.currentRows[0].name).toBe("Plan 12");

    act(() =>
      result.current.setFilter({
        ...result.current.filterCriteria,
        projectLevelList: [2]
      })
    );
    expect(result.current.sortedRows.map(r => r.id)).toEqual([12, 9, 6, 3]);
  });

  test("changing a filter goes back to page 1", () => {
    const { result } = renderGrid();

    act(() => result.current.paginate(2));
    expect(result.current.currentRows.map(r => r.id)).toEqual([11, 12]);

    act(() => result.current.setFilterText("Plan 1"));

    expect(result.current.currentPage).toBe(1);
    // "Plan 1" matches Plan 10, 11 and 12
    expect(result.current.currentRows.map(r => r.id)).toEqual([10, 11, 12]);
  });

  test("number range filter includes both limits", () => {
    const { result } = renderGrid();

    act(() =>
      result.current.setFilter({
        ...result.current.filterCriteria,
        startUnits: 0,
        endUnits: 2
      })
    );
    // units 0, 1 and 2; a limit of 0 is not treated as "no limit"
    expect(result.current.sortedRows.map(r => r.id)).toEqual([1, 2, 3]);

    act(() =>
      result.current.setFilter({
        ...result.current.filterCriteria,
        startUnits: 10,
        endUnits: null
      })
    );
    expect(result.current.sortedRows.map(r => r.id)).toEqual([11, 12]);
  });

  test("passes the filter to the header popups", () => {
    const { result } = renderGrid();

    expect(
      result.current.filter(rows[0], {
        ...DEFAULT_FILTER_CRITERIA,
        nameList: ["plan 01"]
      })
    ).toBe(true);
    expect(
      result.current.filter(rows[1], {
        ...DEFAULT_FILTER_CRITERIA,
        nameList: ["plan 01"]
      })
    ).toBe(false);
  });
});
