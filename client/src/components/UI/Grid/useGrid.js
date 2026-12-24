import { useMemo, useRef } from "react";
import useGridCriteria from "./useGridCriteria";
import usePagination from "./usePagination";
import { makeGridFilter, sortRows } from "./gridRows";

// Filtering, sorting, paging and saved criteria for a grid, combined.
// Use the parts (useGridCriteria, usePagination, makeGridFilter, sortRows)
// directly for a grid that needs only some of them.
//
// rows:            all the grid's rows, with their display fields
// columns:         column metadata; each column's popupType decides how it
//                  is filtered and sorted
// calculations:    guidelines versions, for a guidelines version column
// fullTextHeaders: ids of the string columns the search box searches
// defaultFilterCriteria, defaultSortCriteria, filterStorageKey,
//   sortStorageKey: see useGridCriteria
// initialPerPage:  the starting page size
//
// Returns everything from useGridCriteria and usePagination, plus:
//   filter:      filter(row, criteria), for the column header popups
//   sortedRows:  the rows after filtering and sorting
//   currentRows: the current page of sortedRows
const useGrid = ({
  rows,
  columns,
  calculations = null,
  fullTextHeaders = [],
  defaultFilterCriteria,
  defaultSortCriteria,
  filterStorageKey,
  sortStorageKey,
  initialPerPage = 10
}) => {
  // Changing a filter goes back to page 1. Pagination depends on the filtered
  // rows, so it is created after the criteria; the ref connects the two.
  const goToFirstPage = useRef(() => {});

  const criteria = useGridCriteria({
    defaultFilterCriteria,
    defaultSortCriteria,
    filterStorageKey,
    sortStorageKey,
    onFilterChange: () => goToFirstPage.current()
  });
  const { filterCriteria, sortCriteria } = criteria;

  const filter = useMemo(
    () => makeGridFilter({ columns, calculations, fullTextHeaders }),
    [columns, calculations, fullTextHeaders]
  );

  const sortedRows = useMemo(
    () =>
      sortRows(
        rows.filter(row => filter(row, filterCriteria)),
        sortCriteria,
        { columns, calculations }
      ),
    [rows, filter, filterCriteria, sortCriteria, columns, calculations]
  );

  const pagination = usePagination({
    totalRows: sortedRows.length,
    allRowsCount: rows.length,
    initialPerPage
  });
  goToFirstPage.current = () => pagination.setCurrentPage(1);

  return {
    ...criteria,
    ...pagination,
    filter,
    sortedRows,
    currentRows: pagination.pageRows(sortedRows)
  };
};

export default useGrid;
