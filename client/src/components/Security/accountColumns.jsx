import React from "react";
import { COLUMN_TYPE } from "../UI/ColumnHeaderPopups/Helpers";

// Column definitions for Accounts, used by the Security/Accounts and Security/ArchivedAccounts pages.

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
  contextMenu: {
    id: "contextMenu",
    label: <span className="sr-only">Account Options</span>,
    colWidth: "3rem"
  },
  email: {
    id: "email",
    label: "Email",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "20rem"
  },
  name: {
    id: "name",
    label: "Name",
    popupType: COLUMN_TYPE.USER,
    colWidth: "16rem"
  },
  numberOfProjects: {
    id: "numberOfProjects",
    label: "# of TDM Plans",
    popupType: COLUMN_TYPE.NUMBER,
    colWidth: "10rem"
  },
  isAdmin: {
    id: "isAdmin",
    label: "Admin",
    popupType: COLUMN_TYPE.BOOLEAN,
    colWidth: "8rem"
  },
  isSecurityAdmin: {
    id: "isSecurityAdmin",
    label: "Security Admin",
    popupType: COLUMN_TYPE.BOOLEAN,
    colWidth: "8rem"
  },
  isDro: {
    id: "isDro",
    label: "Dev. Review Office",
    popupType: COLUMN_TYPE.BOOLEAN,
    colWidth: "8rem"
  },
  emailConfirmed: {
    id: "emailConfirmed",
    label: "Email Confirmed",
    popupType: COLUMN_TYPE.BOOLEAN,
    colWidth: "8rem"
  },
  dateCreated: {
    id: "dateCreated",
    label: "Registered",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  lastLoginDate: {
    id: "lastLoginDate",
    label: "Last Active",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  },
  numberOfSubmissions: {
    id: "numberOfSubmissions",
    label: "# of Submissions",
    popupType: COLUMN_TYPE.NUMBER,
    colWidth: "10rem"
  },
  dateArchived: {
    id: "archivedAt",
    label: "Archived",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "10rem"
  }
};
