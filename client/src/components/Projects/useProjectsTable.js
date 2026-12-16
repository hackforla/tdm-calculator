import { useState, useEffect } from "react";
import useCheckedProjectsStatusData from "../../hooks/useCheckedProjectsStatusData";
import {
  ascCompareBy,
  filterUniversal
} from "../UI/ColumnHeaderPopups/Helpers";
import { FULL_TEXT_HEADERS } from "./projectColumns";
import {
  DEFAULT_FILTER_CRITERIA,
  DEFAULT_SORT_CRITERIA,
  isFilterSortUnchanged,
  restoreFilterDates
} from "./projectViewPreferences";

// Filtering, sorting, paging and row selection for one My TDM Plans tab.
//
// projects:       all plans as returned by the API (used to look up checked plans)
// tabProjects:    this tab's plans, with derived display fields added
// preferences:    this tab's { filters, sort }, persisted by the caller
// setPreferences: merges changes into this tab's preferences
// calculations:   guidelines versions, for filtering/sorting by version
// perPage, setPerPage: rows per page, owned by the caller so it survives a
//                 tab switch
const useProjectsTable = ({
  projects,
  tabProjects,
  preferences,
  setPreferences,
  calculations,
  perPage,
  setPerPage,
  columnMetaData
}) => {
  const [checkedProjectIds, setCheckedProjectIds] = useState([]);
  const [selectAllChecked, setSelectAllChecked] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const filterCriteria = restoreFilterDates(preferences.filters);
  const sortCriteria = preferences.sort;

  const checkedProjectsStatusData = useCheckedProjectsStatusData(
    checkedProjectIds,
    projects
  );

  const checkedProjects = checkedProjectIds.map(id =>
    projects.find(p => p.id === id)
  );

  const filter = (p, criteria) =>
    filterUniversal(
      p,
      criteria,
      calculations,
      FULL_TEXT_HEADERS,
      columnMetaData
    );

  const getComparator = (order, orderBy) => {
    return (a, b) => {
      const result = ascCompareBy(a, b, orderBy, calculations);

      if (orderBy === "calculationId") {
        return order === "asc" ? -result : result;
      }

      return order === "asc" ? result : -result;
    };
  };

  // Apply one stable sort per criterion, in order, so the last criterion
  // (the most recently chosen column) is the primary sort key.
  let sortedProjects = tabProjects.filter(p => filter(p, filterCriteria));
  for (let i = 0; i < sortCriteria.length; i++) {
    sortedProjects.sort(
      getComparator(sortCriteria[i].direction, sortCriteria[i].field)
    );
  }

  const indexOfLastPost = currentPage * perPage;
  const indexOfFirstPost = indexOfLastPost - perPage;
  const currentProjects = sortedProjects.slice(
    indexOfFirstPost,
    indexOfLastPost
  );

  const highestPage = Math.max(1, Math.ceil(sortedProjects.length / perPage));
  useEffect(() => {
    if (currentPage > highestPage) {
      setCurrentPage(1);
    }
  }, [currentPage, highestPage]);

  const paginate = pageNumber => {
    const newHighestPage = Math.ceil(sortedProjects.length / perPage);
    if (typeof pageNumber === "number") {
      setCurrentPage(pageNumber);
    } else if (pageNumber === "left" && currentPage !== 1) {
      setCurrentPage(currentPage - 1);
    } else if (pageNumber === "right" && currentPage < newHighestPage) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePerPageChange = newPerPage => {
    setPerPage(newPerPage);
    const newHighestPage = Math.ceil(sortedProjects.length / newPerPage);

    if (currentPage > newHighestPage) {
      setCurrentPage(1);
    }
  };

  const clearSelection = () => {
    setCheckedProjectIds([]);
    setSelectAllChecked(false);
  };

  const handleCheckboxChange = projectId => {
    setCheckedProjectIds(prevChecked => {
      const updated = prevChecked.includes(projectId)
        ? prevChecked.filter(id => id !== projectId)
        : [...prevChecked, projectId];

      setSelectAllChecked(updated.length === currentProjects.length);

      return updated;
    });
  };

  const handleHeaderCheckbox = () => {
    if (!selectAllChecked) {
      setCheckedProjectIds(
        currentProjects
          .filter(
            p =>
              (filterCriteria.visibility === "visible" && !p.dateHidden) ||
              (filterCriteria.visibility === "hidden" && p.dateHidden) ||
              filterCriteria.visibility === "all"
          )
          .map(p => p.id)
      );
    } else {
      setCheckedProjectIds([]);
    }

    setSelectAllChecked(!selectAllChecked);
  };

  const setSort = (orderBy, order) => {
    // If already sorted by the orderBy field, remove that entry from the
    // sort array first
    const newSortCriteria = sortCriteria.filter(c => c.field != orderBy);
    if (order !== null) {
      // if order === null, removing this property from sort criteria,
      // otherwise, adding the new sort criteria
      newSortCriteria.push({ field: orderBy, direction: order });
    }

    setPreferences({ sort: newSortCriteria });
  };

  const setFilter = newFilterCriteria => {
    setPreferences({ filters: newFilterCriteria });
    setCurrentPage(1);
  };

  const handleFilterTextChange = text => {
    setFilter({ ...filterCriteria, filterText: text });
  };

  const resetFiltersSort = () => {
    setPreferences({
      filters: DEFAULT_FILTER_CRITERIA,
      sort: DEFAULT_SORT_CRITERIA
    });
    setCurrentPage(1);
    clearSelection();
  };

  return {
    // filter & sort
    filterCriteria,
    sortCriteria,
    filter,
    setFilter,
    setSort,
    handleFilterTextChange,
    resetFiltersSort,
    isFilterSortUnchanged: isFilterSortUnchanged(filterCriteria, sortCriteria),
    // rows
    sortedProjects,
    currentProjects,
    // paging
    currentPage,
    setCurrentPage,
    perPage,
    paginate,
    handlePerPageChange,
    // selection
    checkedProjectIds,
    setCheckedProjectIds,
    checkedProjects,
    checkedProjectsStatusData,
    selectAllChecked,
    setSelectAllChecked,
    handleCheckboxChange,
    handleHeaderCheckbox,
    clearSelection
  };
};

export default useProjectsTable;
