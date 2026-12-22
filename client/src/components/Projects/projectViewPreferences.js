import isEqual from "lodash/isEqual";
import pick from "lodash/pick";
import {
  PROJECT_VIEW_PREFERENCES_STORAGE_TAG,
  TAB_FILTER_CRITERIA_STORAGE_TAG
} from "../../helpers/Constants";

// Default filter and sort settings for the My TDM Plans tabs, and their
// persistence in sessionStorage. Each tab ("active", "deleted") keeps its own
// { filters, sort } so switching tabs preserves each tab's view.

export const PROJECT_TABS = ["active", "deleted"];

export const DEFAULT_SORT_CRITERIA = [
  { field: "dateModified", direction: "desc" }
];

export const DEFAULT_FILTER_CRITERIA = {
  filterText: "",
  type: "all",
  sharedList: [],
  visibility: "visible",
  name: "",
  address: "",
  author: "",
  alternative: "",
  startDateCreated: null,
  endDateCreated: null,
  startDateModified: null,
  endDateModified: null,
  startDateTrashed: null,
  endDateTrashed: null,
  startDateSubmitted: null,
  endDateSubmitted: null,
  idFormattedList: [],
  nameList: [],
  projectNameList: [],
  addressList: [],
  alternativeList: [],
  authorList: [],
  droNameList: [],
  adminNotesList: [],
  startDateModifiedAdmin: null,
  endDateModifiedAdmin: null,
  calculationIdList: []
};

const DATE_FILTER_PROPERTIES = [
  "startDateCreated",
  "endDateCreated",
  "startDateModified",
  "endDateModified",
  "startDateTrashed",
  "endDateTrashed",
  "startDateSubmitted",
  "endDateSubmitted",
  "startDateModifiedAdmin",
  "endDateModifiedAdmin"
];

export const loadViewPreferences = () => {
  let savedPreferences;
  let previousFilters;
  try {
    const saved = sessionStorage.getItem(PROJECT_VIEW_PREFERENCES_STORAGE_TAG);
    if (saved) {
      savedPreferences = JSON.parse(saved);
    } else {
      // Preserve the previous per-tab filters, but not the ambiguous shared sort.
      previousFilters = JSON.parse(
        sessionStorage.getItem(TAB_FILTER_CRITERIA_STORAGE_TAG)
      );
    }
  } catch (error) {
    console.error("Error restoring TDM plan preferences:", error);
  }

  return Object.fromEntries(
    PROJECT_TABS.map(tab => [
      tab,
      {
        filters: {
          ...DEFAULT_FILTER_CRITERIA,
          ...(savedPreferences?.[tab]?.filters ?? previousFilters?.[tab])
        },
        sort: Array.isArray(savedPreferences?.[tab]?.sort)
          ? savedPreferences[tab].sort
          : DEFAULT_SORT_CRITERIA
      }
    ])
  );
};

export const saveViewPreferences = viewPreferences => {
  try {
    sessionStorage.setItem(
      PROJECT_VIEW_PREFERENCES_STORAGE_TAG,
      JSON.stringify(viewPreferences)
    );
  } catch (error) {
    console.error("Error saving TDM plan preferences:", error);
  }
};

// Dates are stored in sessionStorage as strings; convert them back to Dates.
export const restoreFilterDates = storedCriteria => {
  const newFilterCriteria = { ...DEFAULT_FILTER_CRITERIA, ...storedCriteria };
  DATE_FILTER_PROPERTIES.forEach(dateProp => {
    if (newFilterCriteria[dateProp] != null) {
      newFilterCriteria[dateProp] = new Date(newFilterCriteria[dateProp]);
    }
  });
  return newFilterCriteria;
};

// True if the filter and sort criteria match the defaults.
// Only compare the default keys, so stale keys restored from sessionStorage
// don't count as a change. isEqual compares Dates by value and arrays deeply.
export const isFilterSortUnchanged = (filterCriteria, sortCriteria) => {
  const currentFilters = pick(
    filterCriteria,
    Object.keys(DEFAULT_FILTER_CRITERIA)
  );
  return (
    isEqual(currentFilters, DEFAULT_FILTER_CRITERIA) &&
    isEqual(sortCriteria, DEFAULT_SORT_CRITERIA)
  );
};
