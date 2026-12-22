import { useState, useEffect, useCallback, useRef } from "react";

// Loads a grid's rows when the component mounts.
//
// fetchRows: async () => array of raw rows, e.g.
//            async () => (await projectService.getSubmissions()).data
// toRow:     optional function that adds the display fields the grid shows,
//            filters and sorts by
//
// Returns:
//   rows:    the mapped rows ([] until loaded, and after a failed load)
//   status:  "loading", "success" or "error"
//   reload:  loads the rows again, e.g. after an action changes them. The
//            current rows stay visible while it runs.
const useGridData = (fetchRows, toRow) => {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("loading");

  // Keep the latest functions in a ref, so callers can pass inline functions
  // without reloading on every render.
  const latest = useRef({ fetchRows, toRow });
  latest.current = { fetchRows, toRow };

  const reload = useCallback(async () => {
    setStatus("loading");
    try {
      const { fetchRows, toRow } = latest.current;
      const fetched = (await fetchRows()) || [];
      setRows(toRow ? fetched.map(toRow) : fetched);
      setStatus("success");
    } catch {
      setRows([]);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { rows, status, reload };
};

export default useGridData;
