import React, { useState, useEffect, useContext } from "react";
import PropTypes from "prop-types";
import { createUseStyles, useTheme } from "react-jss";
import isEqual from "lodash/isEqual";
import pick from "lodash/pick";
import UserContext from "../../contexts/UserContext";
import CalculationsContext from "../../contexts/CalculationsContext";
import { COLUMNS } from "../Projects/projectColumns";
import {
  ascCompareBy,
  filterUniversal,
  getSortOrdinal
} from "../UI/ColumnHeaderPopups/Helpers";
import { Link } from "react-router-dom";
import { MdOutlineSearchOff, MdCheck } from "react-icons/md";
import Pagination from "../UI/Pagination";
import TableSearchField from "../UI/TableSearchField";
import ContentContainerNoSidebar from "../Layout/ContentContainerNoSidebar";
import * as projectService from "../../services/project.service";
import { formatDate, formatId } from "../../helpers/util";

import UniversalSelect from "../UI/UniversalSelect";
import ProjectTableColumnHeader from "../UI/ColumnHeaderPopups/ProjectTableColumnHeader";
import Button from "../Button/Button";
import useSessionStorage from "../../hooks/useSessionStorage";
import {
  SUBMISSIONS_SORT_CRITERIA_STORAGE_TAG,
  SUBMISSIONS_FILTER_CRITERIA_STORAGE_TAG
} from "../../helpers/Constants";
import { Td, TdExpandable } from "../UI/TableData";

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

const useStyles = createUseStyles(theme => ({
  filter: {
    overflow: "hidden",
    flexBasis: "18rem",
    flexShrink: 0,
    flexGrow: 0,
    transition: "flex-basis 1s ease-in-out"
  },
  filterCollapsed: {
    overflow: "hidden",
    flexBasis: "1%",
    flexShrink: 0,
    flexGrow: 0,
    transition: "flex-basis 0.5s ease-in-out"
  },
  pageTitle: {
    ...theme.typography.heading1,
    marginTop: 0,
    marginBottom: "8px"
  },
  subheading: {
    ...theme.typography.subHeading,
    marginTop: 0,
    marginBottom: 0
  },
  subheadingTrueEmpty: {
    marginBottom: "21px"
  },
  emptyStateRegion: {
    boxSizing: "border-box",
    width: "100%",
    flex: "1 1 auto",
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "16px",
    padding: "16px 4px"
  },
  emptyStateIcon: {
    width: "28px",
    height: "28px",
    color: theme.colorPrintBlack,
    flexShrink: 0
  },
  emptyStatePrimary: {
    ...theme.typography.heading3,
    lineHeight: "23px",
    color: theme.colorPrintBlack,
    margin: 0
  },
  emptyStateNoMatch: {
    textAlign: "center",
    maxWidth: "100%"
  },
  emptyStateSupporting: {
    ...theme.typography.subHeading,
    color: theme.colorPrintBlack,
    margin: 0
  },
  searchBarWrapper: {
    alignSelf: "center"
  },
  table: {
    minWidth: "180rem",
    width: "100%",
    tableLayout: "fixed"
  },
  tr: {
    margin: "0.5em"
  },
  thead: {
    position: "sticky",
    top: 0,
    zIndex: 1,
    fontWeight: "bold",
    backgroundColor: theme.colorDarkNavy,
    color: theme.colorWhite,
    "& th": {
      padding: "4px 12px"
    }
  },
  theadLabel: {
    cursor: "pointer"
  },
  labelSpan: {
    display: "inline-flex" // fix arrow
  },
  sortArrow: {
    marginLeft: "8px",
    verticalAlign: "baseline"
  },
  tbody: {
    background: theme.colorWhite,
    "& tr": {
      borderBottom: `1px solid ${theme.colorMediumGray}`
    },
    "& tr td": {
      padding: "12px",
      verticalAlign: "top"
    },
    "& tr th": {
      padding: "12px",
      verticalAlign: "top"
    },
    "& tr:hover": {
      background: theme.colorDeselect
    }
  },
  tableContainer: {
    overflow: "auto", // changed to allow Universal Select to show above the page container when expanded
    width: "calc(100vw - 20px)",
    margin: "0px 1rem",
    height: "calc(100vh - 175px - 11.34em)"
  },
  tableContainerTrueEmpty: {
    display: "flex",
    flexDirection: "column",
    "& > table": {
      flexShrink: 0
    }
  },
  tableContainerNoMatch: {
    display: "flex",
    flexDirection: "column",
    overflow: "hidden"
  },
  tableHeaderScroller: {
    overflow: "auto",
    flex: "0 0 auto",
    width: "100%"
  },
  fixTableHead: {
    overflowY: "auto",
    height: "4em"
  },
  pageContainer: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
    marginBottom: "6px" // 10px container pad + 6px = 16px above the footer
  },
  dropContent: {
    borderRadius: "4px",
    width: "60px",
    textAlign: "center"
  },
  itemsPerPage: {
    marginLeft: "5px"
  }
}));

const SubmissionsPage = ({ contentContainerRef }) => {
  const theme = useTheme();
  const classes = useStyles(theme);

  const userContext = useContext(UserContext);
  const calculations = useContext(CalculationsContext);
  const loggedInUserName = `${userContext?.account?.lastName}, ${userContext?.account?.firstName}`;

  const [projects, setProjects] = useState([]);
  const [submissionsStatus, setSubmissionsStatus] = useState("loading");
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const projectsPerPage = Math.max(Number(perPage) || 1, 1);
  const [sessionFilterCriteria, setSessionFilterCriteria] = useSessionStorage(
    SUBMISSIONS_FILTER_CRITERIA_STORAGE_TAG,
    DEFAULT_FILTER_CRITERIA
  );
  const [sessionSortCriteria, setSessionSortCriteria] = useSessionStorage(
    SUBMISSIONS_SORT_CRITERIA_STORAGE_TAG,
    DEFAULT_SORT_CRITERIA
  );

  useEffect(() => {
    async function fetchData() {
      setSubmissionsStatus("loading");
      try {
        const response = await projectService.getSubmissions();
        const projects = response.data.map(d => {
          return {
            ...d,
            author: d.authorLastName
              ? `${d.authorLastName}, ${d.authorFirstName}`
              : "",
            assignee: d.assignedLastName
              ? `${d.assignedLastName}, ${d.assignedFirstName}`
              : "",
            statuser: d.statuserLastName
              ? `${d.statuserLastName}, ${d.statuserFirstName}`
              : "",
            droName: d.droName || "-",
            idFormatted: formatId(d.id),
            alternative: JSON.parse(d.formInputs).VERSION_NO
              ? JSON.parse(d.formInputs).VERSION_NO
              : ""
          };
        });
        setProjects(projects);
        setSubmissionsStatus("success");
      } catch (err) {
        setProjects([]);
        setSubmissionsStatus("error");
      }
    }
    fetchData();
  }, [setProjects]);

  const formatDatesFromCookieStrigify = sessionFilterCriteria => {
    // Start from the defaults so keys missing from older saved criteria are filled in
    const newFilterCriteria = {
      ...DEFAULT_FILTER_CRITERIA,
      ...sessionFilterCriteria
    };
    const dateProperties = [
      "startDateSubmitted",
      "endDateSubmitted",
      "startDateStatus",
      "endDateStatus",
      "startDateAssigned",
      "endDateAssigned",
      "startDateInvoicePaid",
      "endDateInvoicePaid",
      "startDateCoO",
      "endDateCoO",
      "startDateSnapshotted",
      "endDateSnapshotted",
      "startDateModifiedAdmin",
      "endDateModifiedAdmin"
    ];
    dateProperties.forEach(dateProp => {
      // != null skips both null and undefined, so missing keys don't become Invalid Date
      if (newFilterCriteria[dateProp] != null) {
        newFilterCriteria[dateProp] = new Date(newFilterCriteria[dateProp]);
      }
    });
    return newFilterCriteria;
  };

  const [sortCriteria, setSortCriteria] = useState(sessionSortCriteria);
  const [filterCriteria, setFilterCriteria] = useState(
    formatDatesFromCookieStrigify(sessionFilterCriteria)
  );

  const perPageOptions = [
    { value: Math.max(projects.length, 1).toString(), label: "All" },
    { value: "100", label: "100" },
    { value: "50", label: "50" },
    { value: "25", label: "25" },
    { value: "10", label: "10" }
  ];

  const handlePerPageChange = newPerPage => {
    const safePerPage = Math.max(Number(newPerPage) || 1, 1);
    setPerPage(safePerPage);
    const newHighestPage = Math.ceil(sortedProjects.length / safePerPage);

    if (currentPage > newHighestPage) {
      setCurrentPage(1);
    }
  };

  const paginate = pageNumber => {
    const newHighestPage = Math.ceil(sortedProjects.length / projectsPerPage);
    if (typeof pageNumber === "number") {
      setCurrentPage(pageNumber);
    } else if (pageNumber === "left" && currentPage !== 1) {
      setCurrentPage(currentPage - 1);
    } else if (pageNumber === "right" && currentPage < newHighestPage) {
      setCurrentPage(currentPage + 1);
    }
  };

  const getComparator = (order, orderBy) => {
    return (a, b) => {
      const result = ascCompareBy(a, b, orderBy, calculations);

      if (orderBy === "calculationId") {
        return order === "asc" ? -result : result;
      }

      return order === "asc" ? result : -result;
    };
  };

  const setSort = (orderBy, order, isStatus = false) => {
    // If already sorted by the orderBy field, remove that entry from the
    // sort array first
    let newSortCriteria = [];
    if (isStatus) {
      newSortCriteria = sortCriteria.filter(
        c => c.field != "dateSnapshotted" && c.field != "dateTrashed"
      );
      newSortCriteria.push({ field: "dateTrashed", direction: order });
      newSortCriteria.push({ field: "dateSnapshotted", direction: order });
    } else {
      newSortCriteria = sortCriteria.filter(c => c.field != orderBy);
      if (order !== null) {
        // if order === null, removing this property from sort criteria,
        // otherwise, adding the new sort criteria
        newSortCriteria.push({ field: orderBy, direction: order });
      }
    }

    // save to local storagr
    setSessionSortCriteria(newSortCriteria);
    // and update the sortCriteria state.
    setSortCriteria(newSortCriteria);
  };

  const setFilter = newFilterCriteria => {
    setSessionFilterCriteria(newFilterCriteria);
    setFilterCriteria(newFilterCriteria);
    setCurrentPage(1);
  };

  const handleFilterTextChange = text => {
    setFilter({ ...filterCriteria, filterText: text });
  };

  const fullTextHeaders = ["name", "projectName", "address", "alternative"];

  const filter = (p, criteria) =>
    filterUniversal(p, criteria, calculations, fullTextHeaders, headerData);
  // filterProjects(p, criteria, calculations, fullTextHeaders);

  const resetFiltersSort = () => {
    setFilter(DEFAULT_FILTER_CRITERIA);
    setSessionSortCriteria(DEFAULT_SORT_CRITERIA);
    setSortCriteria(DEFAULT_SORT_CRITERIA);
  };

  const headerData = [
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

  // const headerData = [
  //   {
  //     id: "idFormatted",
  //     label: "ID",
  //     popupType: "string",
  //     colWidth: "116px"
  //   },
  //   {
  //     id: "name",
  //     label: "TDM Plan Name",
  //     popupType: "string",
  //     colWidth: "206px"
  //   },
  //   {
  //     id: "projectName",
  //     label: "Development Project Name",
  //     popupType: "string",
  //     colWidth: "206px"
  //   },
  //   {
  //     id: "address",
  //     label: "Address",
  //     popupType: "string",
  //     colWidth: "250px"
  //   },
  //   {
  //     id: "alternative",
  //     label: "Alt No.",
  //     popupType: "string",
  //     colWidth: "10rem"
  //   },
  //   {
  //     id: "dateCreated",
  //     label: "Created On",
  //     popupType: "datetime",
  //     startDatePropertyName: "startDateCreated",
  //     endDatePropertyName: "endDateCreated",
  //     colWidth: "10rem"
  //   },
  //   {
  //     id: "dateModified",
  //     label: "Last Saved",
  //     popupType: "datetime",
  //     startDatePropertyName: "startDateModified",
  //     endDatePropertyName: "endDateModified",
  //     colWidth: "10rem"
  //   },
  //   {
  //     id: "dateSubmitted",
  //     label: "Date Submitted",
  //     popupType: "datetime",
  //     startDatePropertyName: "startDateSubmitted",
  //     endDatePropertyName: "endDateSubmitted",
  //     colWidth: "160px"
  //   },
  //   {
  //     id: "dateStatus",
  //     label: "Status Updated",
  //     popupType: "datetime",
  //     startDatePropertyName: "startDateStatus",
  //     endDatePropertyName: "endDateStatus",
  //     colWidth: "160px"
  //   },
  //   {
  //     id: "projectLevel",
  //     label: "Level",
  //     popupType: "number",
  //     colWidth: "96px"
  //   },
  //   { id: "droName", label: "DRO", popupType: "stringList", colWidth: "160px" },
  //   {
  //     id: "assignee",
  //     label: "Staff Assigned",
  //     popupType: "user",
  //     colWidth: "224px"
  //   },
  //   {
  //     id: "dateAssigned",
  //     label: "Assigned Date",
  //     popupType: "datetime",
  //     startDatePropertyName: "startDateAssigned",
  //     endDatePropertyName: "endDateAssigned",
  //     colWidth: "160px"
  //   },
  //   {
  //     id: "invoiceStatusName",
  //     label: "Invoice Status",
  //     popupType: "stringList",
  //     colWidth: "160px"
  //   },
  //   {
  //     id: "dateInvoicePaid",
  //     label: "Invoice Paid Date",
  //     popupType: "datetime",
  //     startDatePropertyName: "startDateInvoicePaid",
  //     endDatePropertyName: "endDateInvoicePaid",
  //     colWidth: "160px"
  //   },
  //   { id: "onHold", label: "On Hold", popupType: "boolean", colWidth: "113px" },
  //   {
  //     id: "approvalStatusName",
  //     label: "Submission Status",
  //     popupType: "stringList",
  //     colWidth: "240px"
  //   },
  //   {
  //     id: "dateCoO",
  //     label: "CofO Date",
  //     popupType: "datetime",
  //     startDatePropertyName: "startDateCoO",
  //     endDatePropertyName: "endDateCoO",
  //     colWidth: "160px"
  //   }
  // ];

  const indexOfLastPost = currentPage * projectsPerPage;
  const indexOfFirstPost = indexOfLastPost - projectsPerPage;
  let sortedProjects = projects.filter(p => filter(p, filterCriteria));
  for (let i = 0; i < sortCriteria.length; i++) {
    sortedProjects.sort(
      getComparator(sortCriteria[i].direction, sortCriteria[i].field)
    );
  }
  const currentProjects = sortedProjects.slice(
    indexOfFirstPost,
    indexOfLastPost
  );
  const hasNoSubmissions =
    submissionsStatus === "success" && projects.length === 0;
  // Filtered set is empty. This is not an empty account, a failed fetch, or an empty page slice.
  const hasNoMatchingSubmissions =
    submissionsStatus === "success" &&
    projects.length > 0 &&
    sortedProjects.length === 0;
  const paginationTotalProjects = hasNoSubmissions ? 1 : sortedProjects.length;
  const withNoMatchHeaderScroller = table =>
    hasNoMatchingSubmissions ? (
      <div className={classes.tableHeaderScroller}>{table}</div>
    ) : (
      table
    );

  document.body.style.overflowX = "hidden"; // prevent page level scrolling, because the table is scrollable

  const isFilterSortUnchanged = () => {
    //  function to evaluate if the current filter and sort criteria are unchanged from the default values.
    // Only compare the default keys, so stale keys left in sessionStorage by
    // older versions don't count as changes. isEqual compares Dates by value.
    const currentFilters = pick(
      filterCriteria,
      Object.keys(DEFAULT_FILTER_CRITERIA)
    );
    return (
      isEqual(currentFilters, DEFAULT_FILTER_CRITERIA) &&
      isEqual(sortCriteria, DEFAULT_SORT_CRITERIA)
    );
  };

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
                value={filterCriteria.filterText}
                onChange={e => handleFilterTextChange(e.target.value)}
                width="38rem"
                className={classes.searchBarWrapper}
              />
            </div>

            <div>
              <Button
                onClick={resetFiltersSort}
                isDisplayed={true}
                variant="tertiary"
                disabled={isFilterSortUnchanged()}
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
              {withNoMatchHeaderScroller(
                <table
                  className={
                    userContext.account?.isAdmin
                      ? classes.tableAdmin
                      : classes.table
                  }
                >
                  <colgroup>
                    {headerData.map(h => (
                      <col key={h.id} style={{ width: h.colWidth }} />
                    ))}
                  </colgroup>
                  <thead className={classes.thead}>
                    <tr className={classes.tr}>
                      {headerData.map(header => {
                        return (
                          <th key={header.id} className={classes.stickyTh}>
                            <ProjectTableColumnHeader
                              projects={projects}
                              filter={filter}
                              header={header}
                              criteria={filterCriteria}
                              setCriteria={setFilter}
                              setSort={setSort}
                              orderBy={
                                sortCriteria[sortCriteria.length - 1].field
                              }
                              order={
                                sortCriteria[sortCriteria.length - 1].direction
                              }
                              orderByOrdinal={getSortOrdinal(
                                header,
                                sortCriteria
                              )}
                              setCheckedProjectIds={null}
                              setSelectAllChecked={null}
                              droOptions={null}
                              calculations={calculations}
                            />
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className={classes.tbody}>
                    {currentProjects.length
                      ? currentProjects.map(project => (
                          <tr
                            key={project.id}
                            style={{
                              background: project.dateTrashed ? "#ffdcdc" : ""
                            }}
                          >
                            <Td>{formatId(project.id)}</Td>
                            <TdExpandable>
                              <Link to={`/calculation/1/${project.id}`}>
                                {project.name}
                              </Link>
                            </TdExpandable>
                            <TdExpandable>{project.projectName}</TdExpandable>
                            <TdExpandable>{project.address}</TdExpandable>
                            <TdExpandable>{project.alternative}</TdExpandable>
                            <Td>{formatDate(project.dateCreated)}</Td>
                            <Td>{formatDate(project.dateModified)}</Td>
                            <Td>{formatDate(project.dateSubmitted)}</Td>
                            <Td>{formatDate(project.dateStatus)}</Td>
                            <Td align="center">{project.projectLevel}</Td>
                            <Td>{project.droName}</Td>
                            <TdExpandable>
                              {project.assignee === loggedInUserName
                                ? `${project.assignee} (Me)`
                                : project.assignee}
                            </TdExpandable>
                            <Td>{formatDate(project.dateAssigned)}</Td>
                            <Td>{project.invoiceStatusName}</Td>
                            <Td>{formatDate(project.dateInvoicePaid)}</Td>
                            <Td align="center">
                              {project.onHold ? <MdCheck /> : ""}
                            </Td>
                            <Td>{project.approvalStatusName}</Td>
                            <Td>{formatDate(project.dateCoO)}</Td>
                            <Td align="center">
                              {calculations?.[project.calculationId]?.version ||
                                "Beta"}
                            </Td>
                          </tr>
                        ))
                      : null}
                  </tbody>
                </table>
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
          {submissionsStatus === "success" && (
            <div className={classes.pageContainer}>
              <Pagination
                projectsPerPage={projectsPerPage}
                totalProjects={paginationTotalProjects}
                paginate={paginate}
                currentPage={currentPage}
                maxNumOfVisiblePages={5}
              />
              <UniversalSelect
                value={perPage.toString()}
                options={perPageOptions}
                onChange={e => handlePerPageChange(e.target.value)}
                name="perPage"
                className={classes.dropContent}
              />
              <span className={classes.itemsPerPage}>Items per page</span>
            </div>
          )}
        </div>
      </div>
      {/* <pre>{JSON.stringify(sortCriteria, null, 2)}</pre> */}
      {/* <pre>{JSON.stringify(filterCriteria, null, 2)}</pre> */}
      {/* <div>{JSON.stringify(projects, null, 2)}</div> */}
    </ContentContainerNoSidebar>
  );
};

SubmissionsPage.propTypes = {
  contentContainerRef: PropTypes.object
};

export default SubmissionsPage;
