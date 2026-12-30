import React from "react";
import { COLUMN_TYPE } from "../UI/ColumnHeaderPopups/Helpers";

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
  address: {
    id: "address",
    label: "Address",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "20rem"
  },
  adminNotes: {
    id: "adminNotes",
    label: "Admin Notes",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "10rem"
  },
  alternative: {
    id: "alternative",
    label: "Alternative #",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "12rem"
  },
  approvalStatusName: {
    id: "approvalStatusName",
    label: "Submission Status",
    popupType: COLUMN_TYPE.STRING_LIST,
    colWidth: "15rem"
  },
  assignee: {
    id: "assignee",
    label: "Staff Assigned",
    popupType: COLUMN_TYPE.USER,
    colWidth: "22rem"
  },
  author: {
    id: "author",
    label: "Created By",
    popupType: COLUMN_TYPE.USER,
    colWidth: "16rem"
  },
  calculationId: {
    id: "calculationId",
    label: "Guidelines Version",
    popupType: COLUMN_TYPE.VERSION,
    colWidth: "14rem"
  },
  contextMenu: {
    id: "contextMenu",
    label: <span className="sr-only">Project Options</span>,
    colWidth: "3rem"
  },
  dateArchived: {
    id: "archivedAt",
    label: "Archived",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  dateAssigned: {
    id: "dateAssigned",
    label: "Assigned",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  dateCoO: {
    id: "dateCoO",
    label: "C of O",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "12rem"
  },
  dateCreated: {
    id: "dateCreated",
    label: "Created On",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  dateInvoicePaid: {
    id: "dateInvoicePaid",
    label: "Invoice Paid",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  dateModified: {
    id: "dateModified",
    label: "Last Saved",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  dateModifiedAdmin: {
    id: "dateModifiedAdmin",
    label: "Admin Saved",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  dateStatus: {
    id: "dateStatus",
    label: "Status Updated",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  dateSubmitted: {
    id: "dateSubmitted",
    label: "Submitted",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "14rem"
  },
  dateTrashed: {
    id: "dateTrashed",
    label: "Date Deleted",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  droName: {
    id: "droName",
    label: "DRO",
    popupType: COLUMN_TYPE.STRING_LIST,
    colWidth: "10rem"
  },
  editIcon: {
    id: "editIcon",
    label: "",
    colWidth: "3rem"
  },
  id: {
    id: "idFormatted",
    label: "ID",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "12rem"
  },
  invoiceNumber: {
    id: "invoiceNumber",
    label: "Invoice No.",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "10rem"
  },
  invoiceStatusName: {
    id: "invoiceStatusName",
    label: "Invoice Status",
    popupType: COLUMN_TYPE.STRING_LIST,
    colWidth: "15rem"
  },
  name: {
    id: "name",
    label: "TDM Plan Name",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "20rem"
  },
  onHold: {
    id: "onHold",
    label: "On Hold",
    popupType: COLUMN_TYPE.BOOLEAN,
    colWidth: "8rem"
  },
  projectLevel: {
    id: "projectLevel",
    label: "Level",
    popupType: COLUMN_TYPE.STRING_LIST, // Use STRING_LIST, so overlay doesn't use number logic on it
    colWidth: "10rem"
  },
  projectName: {
    id: "projectName",
    label: "Development Project Name",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "20rem"
  },
  shared: {
    id: "shared",
    label: "Shared",
    popupType: COLUMN_TYPE.SHARED,
    colWidth: "8rem"
  },
  status: colWidth => ({
    id: "dateSnapshotted",
    label: "Status",
    popupType: COLUMN_TYPE.STATUS,
    colWidth: colWidth.toString()
  }),
  targetPointsMet: {
    id: "targetPointsMet",
    label: "Target Points",
    popupType: COLUMN_TYPE.BOOLEAN,
    colWidth: "10rem",
    trueLabel: "Target Points Met",
    falseLabel: "Target Points Not Met"
  },
  visibility: {
    id: "dateHidden",
    label: "Visibility",
    popupType: COLUMN_TYPE.VISIBILITY,
    colWidth: "7rem"
  }
};

const adminColumns = isAdmin =>
  isAdmin ? [COLUMNS.adminNotes, COLUMNS.dateModifiedAdmin] : [];

export const activeColumnMetaData = [
  COLUMNS.visibility,
  COLUMNS.status("24rem"),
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
  COLUMNS.calculationId,
  COLUMNS.contextMenu
];

export const activeColumns = ({ isAdmin, selectAllHeader }) => [
  selectAllHeader,
  COLUMNS.visibility,
  COLUMNS.status("8rem"),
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
  COLUMNS.calculationId,
  COLUMNS.contextMenu
];

export const deletedColumnMetaData = [
  COLUMNS.visibility,
  COLUMNS.status("1rem"),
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
  COLUMNS.calculationId,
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
  COLUMNS.calculationId,
  COLUMNS.contextMenu
];
