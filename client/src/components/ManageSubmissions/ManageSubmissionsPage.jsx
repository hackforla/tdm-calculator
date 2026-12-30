import React, { useState, useEffect, useContext } from "react";
import PropTypes from "prop-types";
import { useTheme } from "react-jss";
import UserContext from "../../contexts/UserContext";
import CalculationsContext from "../../contexts/CalculationsContext";
import TableSearchField from "../UI/TableSearchField";
import ContentContainerNoSidebar from "../Layout/ContentContainerNoSidebar";
import Button from "../Button/Button";
import useGridData from "../UI/Grid/useGridData";
import useGrid from "../UI/Grid/useGrid";
import GridColumnHeaders from "../UI/Grid/GridColumnHeaders";
import GridPagination from "../UI/Grid/GridPagination";
import * as projectService from "../../services/project.service";
import * as accountService from "../../services/account.service";
import { COLUMNS } from "../Projects/projectColumns";
import { formatId } from "../../helpers/util";
import {
  MANAGE_SUBMISSIONS_SORT_CRITERIA_STORAGE_TAG,
  MANAGE_SUBMISSIONS_FILTER_CRITERIA_STORAGE_TAG
} from "../../helpers/Constants";
import useManageSubmissionsPageStyles from "./manageSubmissionsPageStyles";
import SubmissionTableRow from "./SubmissionTableRow";

const DEFAULT_SORT_CRITERIA = [{ field: "dateSubmitted", direction: "desc" }];
const DEFAULT_FILTER_CRITERIA = {
  filterText: "",
  idFormattedList: [],
  nameList: [],
  projectNameList: [],
  addressList: [],
  projectLevelList: [],
  startDateSubmitted: null,
  endDateSubmitted: null,
  startDateStatus: null,
  endDateStatus: null,
  authorList: [],
  droNameList: [],
  assigneeList: [],
  startDateAssigned: null,
  endDateAssigned: null,
  invoiceNumberList: [],
  invoiceStatusNameList: [],
  startDateInvoicePaid: null,
  endDateInvoicePaid: null,
  approvalStatusNameList: [],
  startDateCoO: null,
  endDateCoO: null,
  startDateSnapshotted: null,
  endDateSnapshotted: null,
  adminNotesList: [],
  startDateModifiedAdmin: null,
  endDateModifiedAdmin: null,
  onHold: null,
  targetPointsMet: null,
  calculationIdList: []
};

// The table's columns, in display order. SubmissionTableRow renders a cell
// for each column.
const MANAGE_SUBMISSIONS_COLUMNS = [
  COLUMNS.contextMenu,
  COLUMNS.editIcon,
  COLUMNS.id,
  COLUMNS.name,
  COLUMNS.projectName,
  COLUMNS.author,
  COLUMNS.projectLevel,
  COLUMNS.invoiceNumber,
  COLUMNS.droName,
  COLUMNS.dateSubmitted,
  COLUMNS.assignee,
  COLUMNS.dateAssigned,
  COLUMNS.invoiceStatusName,
  COLUMNS.dateInvoicePaid,
  COLUMNS.onHold,
  COLUMNS.approvalStatusName,
  COLUMNS.adminNotes,
  COLUMNS.dateCoO,
  COLUMNS.calculationId,
  COLUMNS.targetPointsMet
];

// The columns searched by the search box.
const FULL_TEXT_HEADERS = ["name", "projectName", "author", "assignee"];

const fullName = (lastName, firstName) =>
  lastName ? `${lastName}, ${firstName}` : "";

const fetchSubmissionsAdmin = async () =>
  (await projectService.getSubmissionsAdmin()).data;

// Adds the display fields the table shows, filters and sorts by.
const toSubmissionRow = d => ({
  ...d,
  author: fullName(d.authorLastName, d.authorFirstName),
  assignee: fullName(d.assigneeLastName, d.assigneeFirstName),
  statuser: fullName(d.statuserLastName, d.statuserFirstName),
  invoiceNumber: d.invoiceNumber || "",
  droName: d.droName || "-",
  idFormatted: formatId(d.id),
  targetPointsMet: d.earnedPoints >= d.targetPoints
});

const ManageSubmissions = ({ contentContainerRef }) => {
  const theme = useTheme();
  const classes = useManageSubmissionsPageStyles(theme);
  const userContext = useContext(UserContext);
  const calculations = useContext(CalculationsContext);
  const [assigneeList, setAssigneeList] = useState([]);

  const { rows: projects, reload } = useGridData(
    fetchSubmissionsAdmin,
    toSubmissionRow
  );
  const grid = useGrid({
    rows: projects,
    columns: MANAGE_SUBMISSIONS_COLUMNS,
    calculations,
    fullTextHeaders: FULL_TEXT_HEADERS,
    defaultFilterCriteria: DEFAULT_FILTER_CRITERIA,
    defaultSortCriteria: DEFAULT_SORT_CRITERIA,
    filterStorageKey: MANAGE_SUBMISSIONS_FILTER_CRITERIA_STORAGE_TAG,
    sortStorageKey: MANAGE_SUBMISSIONS_SORT_CRITERIA_STORAGE_TAG
  });
  const { sortedRows, currentRows } = grid;

  // The staff a submission can be assigned to
  useEffect(() => {
    async function fetchData() {
      const response = await accountService.getAllDROAccounts();
      const assignees = [{ value: 0, label: "(unassigned)" }].concat(
        response.data.map(d => ({
          value: d.id,
          label: `${d.lastName}, ${d.firstName}`
        }))
      );
      setAssigneeList(assignees);
    }
    fetchData();
  }, []);

  useEffect(() => {
    // prevent page level scrolling, because the table is scrollable
    document.body.style.overflowX = "hidden";
  }, []);

  const handleAdminNoteUpdate = async (projectId, newAdminNote) => {
    try {
      await projectService.updateAdminNotes(projectId, newAdminNote);
    } catch (error) {
      console.error("Error updating admin notes:", error);
    }
  };

  return (
    <ContentContainerNoSidebar contentContainerRef={contentContainerRef}>
      <h1 className={classes.pageTitle}>Manage Submissions</h1>
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          minHeight: "calc(100% - 40px)"
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-start"
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              justifyContent: "flex-start",
              width: "100vw"
            }}
          >
            <div
              style={{
                flexBasis: "33%"
              }}
            ></div>
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignSelf: "center",
                justifyContent: "center",
                flexBasis: "33%"
              }}
            >
              <TableSearchField
                id="filterText"
                label="Search submissions"
                placeholder="TDM Plan Name, Development Project Name, Created By, Staff Assigned"
                value={grid.filterCriteria.filterText}
                onChange={e => grid.setFilterText(e.target.value)}
                width="35rem"
                className={classes.searchBarWrapper}
              />
            </div>

            <div>
              <Button
                onClick={grid.resetFiltersSort}
                isDisplayed={true}
                variant="tertiary"
                disabled={grid.isFilterSortUnchanged}
              >
                RESET SEARCH / FILTER / SORT
              </Button>
            </div>
          </div>
          <div>
            <div className={classes.tableContainer}>
              <table
                className={
                  userContext.account?.isAdmin
                    ? classes.tableAdmin
                    : classes.table
                }
              >
                <GridColumnHeaders
                  columns={MANAGE_SUBMISSIONS_COLUMNS}
                  rows={projects}
                  grid={grid}
                  calculations={calculations}
                  theadClassName={classes.thead}
                  trClassName={classes.tr}
                  thClassName={classes.stickyTh}
                />
                <tbody className={classes.tbody}>
                  {currentRows.length ? (
                    currentRows.map(project => (
                      <SubmissionTableRow
                        key={project.id}
                        project={project}
                        onAdminNoteUpdate={handleAdminNoteUpdate}
                        assigneeList={assigneeList}
                        onStatusUpdate={reload}
                      />
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} className={classes.tdNoSavedProjects}>
                        No Saved Projects
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <GridPagination pagination={grid} totalRows={sortedRows.length} />
        </div>
      </div>
    </ContentContainerNoSidebar>
  );
};

ManageSubmissions.propTypes = {
  contentContainerRef: PropTypes.object
};

export default ManageSubmissions;
