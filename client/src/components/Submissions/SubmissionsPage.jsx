import React, { useContext, useEffect } from "react";
import PropTypes from "prop-types";
import { useTheme } from "react-jss";
import { Link } from "react-router-dom";
import { MdOutlineSearchOff } from "react-icons/md";
import UserContext from "../../contexts/UserContext";
import CalculationsContext from "../../contexts/CalculationsContext";
import { COLUMNS } from "../Projects/projectColumns";
import TableSearchField from "../UI/TableSearchField";
import ContentContainerNoSidebar from "../Layout/ContentContainerNoSidebar";
import Button from "../Button/Button";
import useGridData from "../UI/Grid/useGridData";
import useGrid from "../UI/Grid/useGrid";
import GridColumnHeaders from "../UI/Grid/GridColumnHeaders";
import GridPagination from "../UI/Grid/GridPagination";
import * as projectService from "../../services/project.service";
import { formatId } from "../../helpers/util";
import {
  SUBMISSIONS_SORT_CRITERIA_STORAGE_TAG,
  SUBMISSIONS_FILTER_CRITERIA_STORAGE_TAG
} from "../../helpers/Constants";
import useSubmissionsPageStyles from "./submissionsPageStyles";
import SubmissionRow from "./SubmissionRow";

const DEFAULT_SORT_CRITERIA = [{ field: "dateStatus", direction: "desc" }];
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
  calculationIdList: []
};

// The table's columns, in display order. SubmissionRow renders a cell for
// each column.
const SUBMISSIONS_COLUMNS = [
  COLUMNS.id,
  COLUMNS.name,
  COLUMNS.projectName,
  COLUMNS.address,
  COLUMNS.alternative,
  COLUMNS.dateCreated,
  COLUMNS.dateModified,
  COLUMNS.dateSubmitted,
  COLUMNS.dateStatus,
  COLUMNS.projectLevel,
  COLUMNS.droName,
  COLUMNS.assignee,
  COLUMNS.dateAssigned,
  COLUMNS.invoiceStatusName,
  COLUMNS.dateInvoicePaid,
  COLUMNS.onHold,
  COLUMNS.approvalStatusName,
  COLUMNS.dateCoO,
  COLUMNS.calculationId,
  COLUMNS.contextMenu
];

// The columns searched by the search box.
const FULL_TEXT_HEADERS = ["name", "projectName", "address", "alternative"];

const fullName = (lastName, firstName) =>
  lastName ? `${lastName}, ${firstName}` : "";

const fetchSubmissions = async () =>
  (await projectService.getSubmissions()).data;

// Adds the display fields the table shows, filters and sorts by.
const toSubmissionRow = d => ({
  ...d,
  author: fullName(d.authorLastName, d.authorFirstName),
  assignee: fullName(d.assignedLastName, d.assignedFirstName),
  statuser: fullName(d.statuserLastName, d.statuserFirstName),
  droName: d.droName || "-",
  idFormatted: formatId(d.id),
  alternative: JSON.parse(d.formInputs).VERSION_NO || ""
});

const SubmissionsPage = ({ contentContainerRef }) => {
  const theme = useTheme();
  const classes = useSubmissionsPageStyles(theme);
  const userContext = useContext(UserContext);
  const calculations = useContext(CalculationsContext);
  const loggedInUserName = `${userContext?.account?.lastName}, ${userContext?.account?.firstName}`;

  const { rows: projects, status } = useGridData(
    fetchSubmissions,
    toSubmissionRow
  );
  const grid = useGrid({
    rows: projects,
    columns: SUBMISSIONS_COLUMNS,
    calculations,
    fullTextHeaders: FULL_TEXT_HEADERS,
    defaultFilterCriteria: DEFAULT_FILTER_CRITERIA,
    defaultSortCriteria: DEFAULT_SORT_CRITERIA,
    filterStorageKey: SUBMISSIONS_FILTER_CRITERIA_STORAGE_TAG,
    sortStorageKey: SUBMISSIONS_SORT_CRITERIA_STORAGE_TAG
  });
  const { sortedRows, currentRows } = grid;

  useEffect(() => {
    // prevent page level scrolling, because the table is scrollable
    document.body.style.overflowX = "hidden";
  }, []);

  // A successful fetch that returned nothing: the account has no submissions.
  const hasNoSubmissions = status === "success" && projects.length === 0;
  // There are submissions, but the search and filters hide all of them.
  const hasNoMatchingSubmissions =
    status === "success" && projects.length > 0 && sortedRows.length === 0;

  const table = (
    <table
      className={
        userContext.account?.isAdmin ? classes.tableAdmin : classes.table
      }
    >
      <GridColumnHeaders
        columns={SUBMISSIONS_COLUMNS}
        rows={projects}
        grid={grid}
        calculations={calculations}
        theadClassName={classes.thead}
        trClassName={classes.tr}
        thClassName={classes.stickyTh}
      />
      <tbody className={classes.tbody}>
        {currentRows.map(project => (
          <SubmissionRow
            key={project.id}
            project={project}
            calculations={calculations}
            loggedInUserName={loggedInUserName}
          />
        ))}
      </tbody>
    </table>
  );

  return (
    <ContentContainerNoSidebar contentContainerRef={contentContainerRef}>
      <h1 className={classes.pageTitle}>Submissions</h1>
      <h2
        className={
          hasNoSubmissions
            ? `${classes.subheading} ${classes.subheadingTrueEmpty}`
            : classes.subheading
        }
      >
        Snapshots that have been submitted to LADOT for review appear on this
        page.
      </h2>
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          flex: "1 1 auto",
          width: "100%",
          minHeight: 0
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
              display: projects.length > 0 ? "flex" : "none",
              flexDirection: "row",
              justifyContent: "flex-start",
              width: "100vw"
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignSelf: "center",
                justifyContent: "center",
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
                placeholder="Search by TDM Plan Name, Development Project Name, Address, Alternative #"
                value={grid.filterCriteria.filterText}
                onChange={e => grid.setFilterText(e.target.value)}
                width="38rem"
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
            <div
              className={
                hasNoMatchingSubmissions
                  ? `${classes.tableContainer} ${classes.tableContainerNoMatch}`
                  : hasNoSubmissions
                    ? `${classes.tableContainer} ${classes.tableContainerTrueEmpty}`
                    : classes.tableContainer
              }
            >
              {hasNoMatchingSubmissions ? (
                <div className={classes.tableHeaderScroller}>{table}</div>
              ) : (
                table
              )}
              {hasNoMatchingSubmissions && (
                <div className={classes.emptyStateRegion}>
                  <MdOutlineSearchOff
                    className={classes.emptyStateIcon}
                    aria-hidden="true"
                  />
                  <div
                    className={`${classes.emptyStatePrimary} ${classes.emptyStateNoMatch}`}
                  >
                    No TDM Plans with that search/filter/sort criteria
                  </div>
                </div>
              )}
              {hasNoSubmissions && (
                <div className={classes.emptyStateRegion}>
                  <div className={classes.emptyStatePrimary}>
                    There are no TDM Plan submissions on this account.
                  </div>
                  <div className={classes.emptyStateSupporting}>
                    Please see &quot;How to Submit a Snapshot?&quot; on the{" "}
                    <Link to="/faqs">FAQ</Link> to learn how to make a
                    submission.
                  </div>
                </div>
              )}
            </div>
          </div>
          {status === "success" && (
            <GridPagination
              pagination={grid}
              // An empty account still shows page "1", not "0"
              totalRows={hasNoSubmissions ? 1 : sortedRows.length}
              className={classes.paginationFooter}
            />
          )}
        </div>
      </div>
    </ContentContainerNoSidebar>
  );
};

SubmissionsPage.propTypes = {
  contentContainerRef: PropTypes.object
};

export default SubmissionsPage;
