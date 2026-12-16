import React from "react";

// Column definitions for the My TDM Plans tables. Each column's id is the
// project property it displays, filters and sorts by; popupType selects the
// filter/sort popup shown by ProjectTableColumnHeader.

// String-valued columns searched by the "Search TDM Plans" text box.
export const FULL_TEXT_HEADERS = [
  "name",
  "projectName",
  "address",
  "author",
  "alternative",
  "description"
];

export const selectAllColumn = (checked, onChange) => ({
  id: "checkAllProjects",
  label: (
    <div style={{ overflow: "visible" }}>
      <label htmlFor="SelectAllProject" className="sr-only">
        Select All Projects on Page
      </label>
      <input
        style={{
          position: "relative",
          top: "0.2rem",
          padding: "0",
          height: "15px",
          color: "white",
          backgroundColor: "transparent",
          border: "1px solid white"
        }}
        id="SelectAllProject"
        type="checkbox"
        checked={checked}
        onChange={onChange}
      />
    </div>
  ),
  colWidth: "3rem"
});

// Filter/sort popup types used by the columns below.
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

export const COLUMNS = {
  visibility: {
    id: "dateHidden",
    label: "Visibility",
    popupType: COLUMN_TYPE.VISIBILITY,
    colWidth: "10rem"
  },
  status: colWidth => ({
    id: "dateSnapshotted",
    label: "Status",
    popupType: COLUMN_TYPE.STATUS,
    colWidth
  }),
  shared: {
    id: "shared",
    label: "Shared",
    popupType: COLUMN_TYPE.SHARED,
    colWidth: "10rem"
  },
  id: {
    id: "idFormatted",
    label: "ID",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "10rem"
  },
  name: {
    id: "name",
    label: "TDM Plan Name",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "20rem"
  },
  projectName: {
    id: "projectName",
    label: "Development Project Name",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "20rem"
  },
  address: {
    id: "address",
    label: "Address",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "20rem"
  },
  alternative: {
    id: "alternative",
    label: "Alt No.",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "10rem"
  },
  author: {
    id: "author",
    label: "Created By",
    popupType: COLUMN_TYPE.USER,
    colWidth: "15rem"
  },
  dateCreated: {
    id: "dateCreated",
    label: "Created On",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  dateModified: {
    id: "dateModified",
    label: "Last Saved",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  dateTrashed: {
    id: "dateTrashed",
    label: "Date Deleted",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "12rem"
  },
  dateSubmitted: {
    id: "dateSubmitted",
    label: "Submitted",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  droName: {
    id: "droName",
    label: "DRO",
    popupType: COLUMN_TYPE.STRING_LIST,
    colWidth: "10rem"
  },
  adminNotes: {
    id: "adminNotes",
    label: "Admin Notes",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "10rem"
  },
  dateModifiedAdmin: {
    id: "dateModifiedAdmin",
    label: "Admin Saved",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  calculationId: {
    id: "calculationId",
    label: "Guidelines Version",
    popupType: COLUMN_TYPE.VERSION,
    colWidth: "10rem"
  },
  contextMenu: {
    id: "contextMenu",
    label: <span className="sr-only">Project Options</span>,
    colWidth: "3rem"
  }
};

const adminColumns = isAdmin =>
  isAdmin
    ? [COLUMNS.adminNotes, COLUMNS.dateModifiedAdmin, COLUMNS.calculationId]
    : [];

export const activeColumnMetaData = [
  COLUMNS.visibility,
  COLUMNS.status("9rem"),
  COLUMNS.shared,
  COLUMNS.id,
  COLUMNS.name,
  COLUMNS.projectName,
  COLUMNS.address,
  COLUMNS.alternative,
  COLUMNS.author,
  COLUMNS.dateCreated,
  COLUMNS.dateModified,
  COLUMNS.dateSubmitted,
  COLUMNS.droName,
  ...adminColumns(true),
  COLUMNS.contextMenu
];

export const activeColumns = ({ isAdmin, selectAllHeader }) => [
  selectAllHeader,
  COLUMNS.visibility,
  COLUMNS.status("9rem"),
  COLUMNS.shared,
  COLUMNS.id,
  COLUMNS.name,
  COLUMNS.projectName,
  COLUMNS.address,
  COLUMNS.alternative,
  COLUMNS.author,
  COLUMNS.dateCreated,
  COLUMNS.dateModified,
  COLUMNS.dateSubmitted,
  COLUMNS.droName,
  ...adminColumns(isAdmin),
  COLUMNS.contextMenu
];

export const deletedColumnMetaData = [
  COLUMNS.visibility,
  COLUMNS.status("14rem"),
  COLUMNS.id,
  COLUMNS.name,
  COLUMNS.projectName,
  COLUMNS.address,
  COLUMNS.alternative,
  COLUMNS.author,
  COLUMNS.dateCreated,
  COLUMNS.dateModified,
  COLUMNS.dateTrashed,
  COLUMNS.dateSubmitted,
  COLUMNS.droName,
  ...adminColumns(true),
  COLUMNS.contextMenu
];

export const deletedColumns = ({ isAdmin, selectAllHeader }) => [
  selectAllHeader,
  COLUMNS.visibility,
  COLUMNS.status("14rem"),
  COLUMNS.id,
  COLUMNS.name,
  COLUMNS.projectName,
  COLUMNS.address,
  COLUMNS.alternative,
  COLUMNS.author,
  COLUMNS.dateCreated,
  COLUMNS.dateModified,
  COLUMNS.dateTrashed,
  COLUMNS.dateSubmitted,
  COLUMNS.droName,
  ...adminColumns(isAdmin),
  COLUMNS.contextMenu
];

// const filter = (p, criteria, calculations, fullTextHeaders) => {
//   // Date properties that are filtered by whether they are null or not
//   if (criteria.type === "draft" && p.dateSnapshotted) return false;
//   if (criteria.type === "snapshot" && !p.dateSnapshotted) return false;

//   // Filter by text search
//   if (criteria.searchText) {
//     const searchText = criteria.searchText.toLowerCase();
//     const matchesSearchText = fullTextHeaders.some(header => {
//       const value = p[header];
//       return value && value.toLowerCase().includes(searchText);
//     });
//     if (!matchesSearchText) return false;
//   }

//   // Filter by other criteria (e.g., DRO, guidelines version)
//   if (criteria.droId && p.droId !== criteria.droId) return false;
//   if (criteria.calculationId && p.calculationId !== criteria.calculationId)
//     return false;

//   return true;
// };
