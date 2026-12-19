import { renderHook, act } from "@testing-library/react";
import usePagination from "../usePagination";

const rows = Array.from({ length: 23 }, (_, index) => index + 1);

const renderPagination = initialProps =>
  renderHook(props => usePagination(props), { initialProps });

describe("usePagination", () => {
  test("slices the current page", () => {
    const { result } = renderPagination({ totalRows: rows.length });

    expect(result.current.currentPage).toBe(1);
    expect(result.current.perPage).toBe(10);
    expect(result.current.pageRows(rows)).toEqual(rows.slice(0, 10));

    act(() => result.current.paginate(3));
    expect(result.current.pageRows(rows)).toEqual([21, 22, 23]);
  });

  test("left and right stop at the first and last pages", () => {
    const { result } = renderPagination({ totalRows: rows.length });

    act(() => result.current.paginate("left"));
    expect(result.current.currentPage).toBe(1);

    act(() => result.current.paginate("right"));
    act(() => result.current.paginate("right"));
    act(() => result.current.paginate("right"));
    expect(result.current.currentPage).toBe(3);
  });

  test("changing the page size goes back to page 1 if the page no longer exists", () => {
    const { result } = renderPagination({ totalRows: rows.length });

    act(() => result.current.paginate(3));
    act(() => result.current.setPerPage("25"));

    expect(result.current.perPage).toBe(25);
    expect(result.current.currentPage).toBe(1);
  });

  test("keeps the page size at least 1", () => {
    const { result } = renderPagination({ totalRows: 0 });

    act(() => result.current.setPerPage("0"));

    expect(result.current.perPage).toBe(1);
  });

  test("offers All, sized to the unfiltered row count and at least 1", () => {
    const { result, rerender } = renderPagination({
      totalRows: 5,
      allRowsCount: 23
    });

    expect(result.current.perPageOptions.map(o => o.label)).toEqual([
      "All",
      "100",
      "50",
      "25",
      "10"
    ]);
    expect(result.current.perPageOptions[0].value).toBe("23");

    rerender({ totalRows: 0, allRowsCount: 0 });
    expect(result.current.perPageOptions[0].value).toBe("1");
  });

  test("goes back to page 1 when the rows shrink below the current page", () => {
    const { result, rerender } = renderPagination({ totalRows: rows.length });

    act(() => result.current.paginate(3));
    rerender({ totalRows: 4 });

    expect(result.current.currentPage).toBe(1);
  });
});
