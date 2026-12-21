import { useMemo } from "react";
import isEqual from "lodash/isEqual";
import pick from "lodash/pick";
import useSessionStorage from "../../../hooks/useSessionStorage";

// Filter criteria keys for date ranges, e.g. startDateSubmitted, endDateCoO.
// const DATE_RANGE_KEY = /^(start|end)[A-Z]/;
const DATE_RANGE_KEY = /^(start|end).*Date/;

// Criteria saved in sessionStorage come back as JSON. Fill in keys missing
// from criteria saved by older versions, and turn date-range values back into
// Dates.
export const restoreFilterCriteria = (savedCriteria, defaultFilterCriteria) => {
  const criteria = { ...defaultFilterCriteria, ...savedCriteria };
  Object.keys(defaultFilterCriteria).forEach(key => {
    // != null skips both null and undefined, so they don't become Invalid Date
    if (DATE_RANGE_KEY.test(key) && criteria[key] != null) {
      criteria[key] = new Date(criteria[key]);
    }
  });
  return criteria;
};

// True if the filter and sort criteria match the defaults. Only the default
// keys are compared, so stale keys restored from sessionStorage don't count
// as a change. isEqual compares Dates by value and arrays deeply.
export const isFilterSortUnchanged = (
  filterCriteria,
  sortCriteria,
  defaultFilterCriteria,
  defaultSortCriteria
) =>
  isEqual(
    pick(filterCriteria, Object.keys(defaultFilterCriteria)),
    defaultFilterCriteria
  ) && isEqual(sortCriteria, defaultSortCriteria);

// A grid's filter and sort criteria, optionally saved in sessionStorage so
// they survive leaving and returning to the page.
//
// defaultFilterCriteria, defaultSortCriteria: the starting (and reset)
//   values. Pass module-level constants so their identity is stable.
// filterStorageKey, sortStorageKey: sessionStorage keys. Omit them to keep
//   the criteria in state only.
// onFilterChange: called after each filter change, e.g. to go back to page 1.
//
// sortCriteria is an ordered array of { field, direction }. The last entry is
// the primary sort key; earlier entries break ties.
const useGridCriteria = ({
  defaultFilterCriteria,
  defaultSortCriteria,
  filterStorageKey,
  sortStorageKey,
  onFilterChange
}) => {
  const [savedFilterCriteria, setSavedFilterCriteria] = useSessionStorage(
    filterStorageKey,
    defaultFilterCriteria
  );
  const [sortCriteria, setSortCriteria] = useSessionStorage(
    sortStorageKey,
    defaultSortCriteria
  );

  const filterCriteria = useMemo(
    () => restoreFilterCriteria(savedFilterCriteria, defaultFilterCriteria),
    [savedFilterCriteria, defaultFilterCriteria]
  );

  const setFilter = newFilterCriteria => {
    setSavedFilterCriteria(newFilterCriteria);
    if (onFilterChange) onFilterChange();
  };

  const setFilterText = text =>
    setFilter({ ...filterCriteria, filterText: text });

  // Sorts by field, making it the primary sort key. A direction of null
  // removes the field from the sort.
  const setSort = (field, direction) => {
    const newSortCriteria = sortCriteria.filter(c => c.field !== field);
    if (direction !== null) {
      newSortCriteria.push({ field, direction });
    }
    setSortCriteria(newSortCriteria);
  };

  const resetFiltersSort = () => {
    setFilter(defaultFilterCriteria);
    setSortCriteria(defaultSortCriteria);
  };

  return {
    filterCriteria,
    sortCriteria,
    setFilter,
    setFilterText,
    setSort,
    resetFiltersSort,
    isFilterSortUnchanged: isFilterSortUnchanged(
      filterCriteria,
      sortCriteria,
      defaultFilterCriteria,
      defaultSortCriteria
    )
  };
};

export default useGridCriteria;
