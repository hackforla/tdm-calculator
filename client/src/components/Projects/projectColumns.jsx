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
  visibility: {
    id: "dateHidden",
    label: "Visibility",
    popupType: COLUMN_TYPE.VISIBILITY,
    colWidth: "7rem"
  },
  status: colWidth => ({
    id: "dateSnapshotted",
    label: "Status",
    popupType: COLUMN_TYPE.STATUS,
    colWidth: colWidth.toString()
  }),
  shared: {
    id: "shared",
    label: "Shared",
    popupType: COLUMN_TYPE.SHARED,
    colWidth: "8rem"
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
    label: "Alternative #",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "12rem"
  },
  author: {
    id: "author",
    label: "Created By",
    popupType: COLUMN_TYPE.USER,
    colWidth: "16rem"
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
    colWidth: "10rem"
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
    colWidth: "6rem"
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
    colWidth: "8rem"
  },
  contextMenu: {
    id: "contextMenu",
    label: <span className="sr-only">Project Options</span>,
    colWidth: "3rem"
  },
  dateStatus: {
    id: "dateStatus",
    label: "Status Updated",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  projectLevel: {
    id: "projectLevel",
    label: "Project Level",
    popupType: COLUMN_TYPE.NUMBER,
    colWidth: "6rem"
  },
  droName: {
    id: "droName",
    label: "DRO",
    popupType: COLUMN_TYPE.STRING_LIST,
    colWidth: "10rem"
  },
  assignee: {
    id: "assignee",
    label: "Staff Assigned",
    popupType: COLUMN_TYPE.USER,
    colWidth: "15rem"
  },
  dateAssigned: {
    id: "dateAssigned",
    label: "Date Assigned",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  invoiceStatusName: {
    id: "invoiceStatusName",
    label: "Invoice Status",
    popupType: COLUMN_TYPE.STRING_LIST,
    colWidth: "15rem"
  },
  dateInvoicePaid: {
    id: "dateInvoicePaid",
    label: "Date Invoice Paid",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  onHold: {
    id: "onHold",
    label: "On Hold",
    popupType: COLUMN_TYPE.BOOLEAN,
    colWidth: "8rem"
  },
  approvalStatusName: {
    id: "approvalStatusName",
    label: "Approval Status",
    popupType: COLUMN_TYPE.STRING_LIST,
    colWidth: "15rem"
  },
  dateCoO: {
    id: "dateCoO",
    label: "Date CoO",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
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
