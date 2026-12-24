import { useState, useEffect } from "react";

const PAGE_SIZES = [100, 50, 25, 10];

// Paging for a grid.
//
// totalRows:      the number of rows after filtering
// allRowsCount:   the number of rows before filtering, used for the "All"
//                 page size (defaults to totalRows)
// initialPerPage: the starting page size
//
// Returns:
//   currentPage, setCurrentPage
//   perPage:         the page size (at least 1)
//   setPerPage:      changes the page size, going back to page 1 if the
//                    current page no longer exists
//   paginate:        go to a page number, or "left" / "right" for the
//                    previous / next page (as the Pagination component calls it)
//   perPageOptions:  options for the page-size select: All, 100, 50, 25, 10
//   pageRows(rows):  the current page's slice of rows
const usePagination = ({
  totalRows,
  allRowsCount = totalRows,
  initialPerPage = 10
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPageState] = useState(initialPerPage);

  const highestPage = Math.max(1, Math.ceil(totalRows / perPage));

  // If the rows shrink (for example after a reload), don't strand the user
  // on a page that no longer exists.
  useEffect(() => {
    if (currentPage > highestPage) {
      setCurrentPage(1);
    }
  }, [currentPage, highestPage]);

  const paginate = pageNumber => {
    if (typeof pageNumber === "number") {
      setCurrentPage(pageNumber);
    } else if (pageNumber === "left" && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    } else if (pageNumber === "right" && currentPage < highestPage) {
      setCurrentPage(currentPage + 1);
    }
  };

  const setPerPage = newPerPage => {
    // "All" is the row count, which can be 0, so keep the size at least 1.
    const safePerPage = Math.max(Number(newPerPage) || 1, 1);
    setPerPageState(safePerPage);
    if (currentPage > Math.ceil(totalRows / safePerPage)) {
      setCurrentPage(1);
    }
  };

  const perPageOptions = [
    { value: Math.max(allRowsCount, 1).toString(), label: "All" },
    ...PAGE_SIZES.map(size => ({
      value: size.toString(),
      label: size.toString()
    }))
  ];

  const pageRows = rows =>
    rows.slice((currentPage - 1) * perPage, currentPage * perPage);

  return {
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    paginate,
    perPageOptions,
    pageRows
  };
};

export default usePagination;
