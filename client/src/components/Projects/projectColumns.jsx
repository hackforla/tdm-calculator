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

export const COLUMNS = {
  visibility: {
    id: "dateHidden",
    label: "Visibility",
    popupType: "visibility",
    colWidth: "10rem"
  },
  status: colWidth => ({
    id: "dateSnapshotted",
    label: "Status",
    popupType: "status",
    colWidth
  }),
  shared: {
    id: "shared",
    label: "Shared",
    popupType: "shared",
    colWidth: "10rem"
  },
  id: {
    id: "idFormatted",
    label: "ID",
    popupType: "string",
    colWidth: "10rem"
  },
  name: {
    id: "name",
    label: "TDM Plan Name",
    popupType: "string",
    colWidth: "20rem"
  },
  projectName: {
    id: "projectName",
    label: "Development Project Name",
    popupType: "string",
    colWidth: "20rem"
  },
  address: {
    id: "address",
    label: "Address",
    popupType: "string",
    colWidth: "20rem"
  },
  alternative: {
    id: "alternative",
    label: "Alt No.",
    popupType: "string",
    colWidth: "10rem"
  },
  author: {
    id: "author",
    label: "Created By",
    popupType: "user",
    colWidth: "15rem"
  },
  dateCreated: {
    id: "dateCreated",
    label: "Created On",
    popupType: "datetime",
    startDatePropertyName: "startDateCreated",
    endDatePropertyName: "endDateCreated",
    colWidth: "10rem"
  },
  dateModified: {
    id: "dateModified",
    label: "Last Saved",
    popupType: "datetime",
    startDatePropertyName: "startDateModified",
    endDatePropertyName: "endDateModified",
    colWidth: "10rem"
  },
  dateTrashed: {
    id: "dateTrashed",
    label: "Date Deleted",
    popupType: "datetime",
    startDatePropertyName: "startDateTrashed",
    endDatePropertyName: "endDateTrashed",
    colWidth: "12rem"
  },
  dateSubmitted: {
    id: "dateSubmitted",
    label: "Submitted",
    popupType: "datetime",
    startDatePropertyName: "startDateSubmitted",
    endDatePropertyName: "endDateSubmitted",
    colWidth: "10rem"
  },
  droName: {
    id: "droName",
    label: "DRO",
    popupType: "stringList",
    colWidth: "10rem"
  },
  adminNotes: {
    id: "adminNotes",
    label: "Admin Notes",
    popupType: "string",
    colWidth: "10rem"
  },
  dateModifiedAdmin: {
    id: "dateModifiedAdmin",
    label: "Admin Saved",
    popupType: "datetime",
    colWidth: "10rem"
  },
  calculationId: {
    id: "calculationId",
    label: "Guidelines Version",
    popupType: "version",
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
