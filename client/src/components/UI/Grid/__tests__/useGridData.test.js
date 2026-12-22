import { renderHook, waitFor, act } from "@testing-library/react";
import useGridData from "../useGridData";

describe("useGridData", () => {
  test("loads and maps the rows", async () => {
    const fetchRows = jest.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]);

    const { result } = renderHook(() =>
      useGridData(fetchRows, row => ({ ...row, label: `#${row.id}` }))
    );

    expect(result.current.status).toBe("loading");
    expect(result.current.rows).toEqual([]);

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.rows).toEqual([
      { id: 1, label: "#1" },
      { id: 2, label: "#2" }
    ]);
    expect(fetchRows).toHaveBeenCalledTimes(1);
  });

  test("reports an error and no rows when the fetch fails", async () => {
    const fetchRows = jest.fn().mockRejectedValue(new Error("network"));

    const { result } = renderHook(() => useGridData(fetchRows));

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.rows).toEqual([]);
  });

  test("reload fetches again, without reloading on every render", async () => {
    const fetchRows = jest
      .fn()
      .mockResolvedValueOnce([{ id: 1 }])
      .mockResolvedValueOnce([{ id: 1 }, { id: 2 }]);

    // An inline fetch function is a new function on every render.
    const { result, rerender } = renderHook(() =>
      useGridData(() => fetchRows())
    );
    await waitFor(() => expect(result.current.status).toBe("success"));
    rerender();
    expect(fetchRows).toHaveBeenCalledTimes(1);

    await act(() => result.current.reload());

    expect(fetchRows).toHaveBeenCalledTimes(2);
    expect(result.current.rows).toEqual([{ id: 1 }, { id: 2 }]);
  });
});
