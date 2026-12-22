import {
  ascCompareByUniversal,
  filterUniversal
} from "../ColumnHeaderPopups/Helpers";

// Pure filtering and sorting for grids whose columns are described by column
// metadata ({ id, popupType } objects, such as the shared COLUMNS).

// Returns a filter(row, criteria) function. Column header popups also call it,
// with their own column's criteria left out, to build their option lists.
//
// columns:         the grid's column metadata
// calculations:    guidelines versions, for a guidelines version column
// fullTextHeaders: ids of the string columns the search box searches
export const makeGridFilter =
  ({ columns, calculations = null, fullTextHeaders = [] }) =>
  (row, criteria) =>
    filterUniversal(row, criteria, calculations, fullTextHeaders, columns);

// Returns a sorted copy of rows. Applies one stable sort per criterion, in
// order, so the last criterion is the primary sort key and earlier ones only
// break ties.
export const sortRows = (
  rows,
  sortCriteria,
  { columns, calculations = null }
) => {
  const sortedRows = [...rows];
  sortCriteria.forEach(({ field, direction }) => {
    sortedRows.sort((a, b) => {
      const result = ascCompareByUniversal(a, b, field, calculations, columns);
      return direction === "asc" ? result : -result;
    });
  });
  return sortedRows;
};
