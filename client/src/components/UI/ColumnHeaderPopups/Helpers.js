import { SHARING_STATUS } from "./projectHelpers";

// Helper functions that implement application-wide sortign and filtering
// for TDM Plan and/or login account properties throughout the application.

// Column popupType values: which filter/sort popup a grid column shows,
// and how filterUniversal filters by it.
export const COLUMN_TYPE = Object.freeze({
  VISIBILITY: "visibility",
  STATUS: "status",
  SHARED: "shared",
  STRING: "string",
  USER: "user",
  DATETIME: "datetime",
  STRING_LIST: "stringList",
  VERSION: "version",
  NUMBER: "number",
  BOOLEAN: "boolean"
});

// Utility functions used by the exported ascCompareByUniversal and
// filterUniversal functions

export const getSortOrdinal = (header, sortCriteria) => {
  const position = sortCriteria.findIndex(sc => sc.field === header.id);
  return position === -1 ? null : sortCriteria.length - position;
};

const getDateOnly = date => {
  const dateOnly = new Date(date).toDateString();
  return new Date(dateOnly);
};

const matchesList = (list, value) =>
  !list?.length ||
  list
    .map(n => n.toString().toLowerCase())
    .includes((value || "").toString().toLowerCase());

// Names of the filter-criteria properties that hold the start and end of a
// date column's range filter, e.g. "dateCreated" -> "startDateCreated" and
// "endDateCreated".
export const rangePropertyNames = id => {
  const suffix = id.charAt(0).toUpperCase() + id.slice(1);
  return { start: "start" + suffix, end: "end" + suffix };
};

const matchesDateRange = (value, start, end) => {
  if (start && (!value || getDateOnly(value) < getDateOnly(start)))
    return false;
  if (end && (!value || getDateOnly(value) > getDateOnly(end))) return false;
  return true;
};

// Compares two Program Guidelines version strings (e.g. "1.2" vs "1.10")
// numerically by part. "Beta" sorts after every numbered version.
const compareVersions = (aVal, bVal) => {
  if (aVal === bVal) return 0;

  if (aVal === "Beta") return -1;
  if (bVal === "Beta") return 1;

  const aParts = String(aVal).split(".").map(Number);
  const bParts = String(bVal).split(".").map(Number);

  const len = Math.max(aParts.length, bParts.length);

  for (let i = 0; i < len; i++) {
    const diff = (bParts[i] ?? 0) - (aParts[i] ?? 0);
    if (diff !== 0) return diff;
  }

  return 0;
};

// Ascending comparison of two already-extracted sort values; null sorts last.
const compareValues = (valueA, valueB) => {
  if (valueA === null && valueB === null) return 0;
  if (valueA === null) return 1; // null values are greater
  if (valueB === null) return -1;
  if (valueA < valueB) return -1;
  if (valueA > valueB) return 1;
  return 0;
};

// Comparison function for sorting by any of the COLUMN_TYPES, chooses the comparison logic to apply
// basted on the the sort column's popupType (COLUMN_TYPE) in columnsMetaData.
// columnsMetaData is an array or object of column definitions with id and
// popupType properties (as for filterUniversal).
export const ascCompareByUniversal = (
  a,
  b,
  orderBy,
  calculations,
  columnsMetaData
) => {
  const columnMetaData = Object.values(columnsMetaData || {}).find(
    column => column?.id === orderBy
  );

  let valueA, valueB;
  switch (columnMetaData?.popupType) {
    case COLUMN_TYPE.VISIBILITY:
    case COLUMN_TYPE.STATUS:
      // date fields that are just sorted by null, then not null (e.g.
      // dateHidden, dateSnapshotted), instead of being treated like dates
      valueA = a[orderBy] ? 1 : 0;
      valueB = b[orderBy] ? 1 : 0;
      break;
    case COLUMN_TYPE.SHARED:
      valueA = a[orderBy] && a[orderBy] !== SHARING_STATUS.NOT_SHARED ? 1 : 0;
      valueB = b[orderBy] && b[orderBy] !== SHARING_STATUS.NOT_SHARED ? 1 : 0;
      break;
    case COLUMN_TYPE.DATETIME:
      // falsy values are treated as "2000-01-01" to sort first. Dates are
      // ISO-formatted strings, so they sort lexicographically.
      valueA = a[orderBy] ? a[orderBy] : "2000-01-01";
      valueB = b[orderBy] ? b[orderBy] : "2000-01-01";
      break;
    case COLUMN_TYPE.VERSION:
      return compareVersions(
        calculations?.[a[orderBy]]?.version ?? "Beta",
        calculations?.[b[orderBy]]?.version ?? "Beta"
      );
    case COLUMN_TYPE.NUMBER:
    case COLUMN_TYPE.BOOLEAN:
      valueA = a[orderBy];
      valueB = b[orderBy];
      break;
    case COLUMN_TYPE.STRING:
    case COLUMN_TYPE.STRING_LIST:
    case COLUMN_TYPE.USER:
      valueA = a[orderBy] ? String(a[orderBy]).toLowerCase() : "";
      valueB = b[orderBy] ? String(b[orderBy]).toLowerCase() : "";
      break;
    default:
      throw Error(
        `Attempting to sort by ${orderBy}, but no sorting function was found for COLUMN_TYPE ${columnMetaData?.popupType}.`
      );
  }

  return compareValues(valueA, valueB);
};

// A filter function that handles any of project or account
// properties used by any of the grids.
// p is project object, criteria is the criteria array, calculations is the
// an array of the Program Guidelines Versions, and fullTextHeaders is an
// array of strings that defines the string-values columns that should be
// used by the text search feature.
export const filterUniversal = (
  p,
  criteria,
  calculations,
  fullTextHeaders,
  columnsMetaData
) => {
  for (const columnMetaData of Object.values(columnsMetaData)) {
    if (!columnMetaData.popupType) continue; // Skip columns that don't have a popupType defined
    const propertyName = columnMetaData.id || null;
    switch (columnMetaData.popupType) {
      case COLUMN_TYPE.BOOLEAN:
        // Apply boolean filtering logic
        if (
          criteria[propertyName] !== null &&
          p[propertyName] != criteria[propertyName]
        )
          return false;
        break;
      case COLUMN_TYPE.VERSION:
        // Apply calculation version filtering logic
        if (
          criteria[propertyName + "List"]?.length > 0 &&
          !criteria[propertyName + "List"].includes(
            calculations?.[p[propertyName]]?.version ?? "Beta"
          )
        ) {
          return false;
        }
        break;
      case COLUMN_TYPE.DATETIME: {
        // Apply date range filtering logic
        const { start, end } = rangePropertyNames(propertyName);
        if (!matchesDateRange(p[propertyName], criteria[start], criteria[end]))
          return false;
        break;
      }
      case COLUMN_TYPE.NUMBER: {
        // Keep values from the minimum to the maximum, both included. A
        // missing (null or undefined) limit means no limit on that side.
        const { start, end } = rangePropertyNames(propertyName);
        const value = p[propertyName];
        if (criteria[start] != null && value < Number(criteria[start]))
          return false;
        if (criteria[end] != null && value > Number(criteria[end]))
          return false;
        break;
      }
      case COLUMN_TYPE.SHARED:
        // Apply shared status filtering logic
        if (
          criteria[propertyName + "List"]?.length &&
          !criteria[propertyName + "List"].includes(p[propertyName])
        ) {
          return false;
        }
        break;
      case COLUMN_TYPE.STATUS:
        if (criteria.type === "draft" && p.dateSnapshotted) return false;
        if (criteria.type === "snapshot" && !p.dateSnapshotted) return false;
        break;
      case COLUMN_TYPE.STRING:
      case COLUMN_TYPE.STRING_LIST:
      case COLUMN_TYPE.USER:
        if (!matchesList(criteria[propertyName + "List"], p[propertyName]))
          return false;
        break;
      case COLUMN_TYPE.VISIBILITY:
        if (
          (criteria.visibility === "visible" && p.dateHidden) ||
          (criteria.visibility === "hidden" && !p.dateHidden)
        ) {
          return false;
        }
        break;
      default:
        // Handle other column types if necessary
        break;
    }
  }

  // Full Text Filter - fullTextHeaders are header id strings of properties to
  // include, which should be strng-valued properties.
  if (criteria.filterText && criteria.filterText !== "") {
    return fullTextHeaders.some(id => {
      let colValue = String(p[id]).toLowerCase();
      return colValue.includes(criteria.filterText.toLowerCase());
    });
  }

  return true;
};
