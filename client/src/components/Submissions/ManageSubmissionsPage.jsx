import React, { useState, useEffect, useContext, useCallback } from "react";
import PropTypes from "prop-types";
import isEqual from "lodash/isEqual";
import pick from "lodash/pick";
import { formatId } from "../../helpers/util";
import { createUseStyles, useTheme } from "react-jss";

import UserContext from "../../contexts/UserContext";
import CalculationsContext from "../../contexts/CalculationsContext";
import Pagination from "../UI/Pagination";
import TableSearchField from "../UI/TableSearchField";
import ContentContainerNoSidebar from "../Layout/ContentContainerNoSidebar";
import * as projectService from "../../services/project.service";
import * as accountService from "../../services/account.service";
import {
  ascCompareBy,
  filter as filterProjects,
  getSortOrdinal
} from "../UI/ColumnHeaderPopups/Helpers";

import UniversalSelect from "../UI/UniversalSelect";
import ProjectTableColumnHeader from "../UI/ColumnHeaderPopups/ProjectTableColumnHeader";
import SubmissionTableRow from "./SubmissionTableRow";
import Button from "../Button/Button";
import useSessionStorage from "../../hooks/useSessionStorage";
import {
  MANAGE_SUBMISSIONS_SORT_CRITERIA_STORAGE_TAG,
  MANAGE_SUBMISSIONS_FILTER_CRITERIA_STORAGE_TAG
} from "../../helpers/Constants";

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
    marginTop: 0,
    marginBottom: "0rem"
  },
  searchBarWrapper: {
    alignSelf: "center"
  },
  tableAdmin: {
    minWidth: "135rem",
    width: "100%",
    tableLayout: "fixed"
  },
  table: {
    minWidth: "110rem",
    width: "100%",
    tableLayout: "fixed"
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
  tr: {
    margin: "0.5em"
  },
  td: {
    padding: "0.2em",
    textAlign: "left",
    width: "5%"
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
  tdNoSavedProjects: {
    textAlign: "center"
  },
  tableContainer: {
    overflow: "auto", // changed to allow Universal Select to show above the page container when expanded
    width: "calc(100vw - 20px)",
    margin: "0px 1rem",
    height: "calc(100vh - 175px - 11.34em)"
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
    marginTop: "auto"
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

const ManageSubmissions = ({ contentContainerRef }) => {
  const theme = useTheme();
  const classes = useStyles(theme);
  const userContext = useContext(UserContext);
  const [projects, setProjects] = useState([]);
  const [assigneeList, setAssigneeList] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const projectsPerPage = perPage;
  const [sessionFilterCriteria, setSessionFilterCriteria] = useSessionStorage(
    MANAGE_SUBMISSIONS_FILTER_CRITERIA_STORAGE_TAG,
    DEFAULT_FILTER_CRITERIA
  );
  const [sessionSortCriteria, setSessionSortCriteria] = useSessionStorage(
    MANAGE_SUBMISSIONS_SORT_CRITERIA_STORAGE_TAG,
    DEFAULT_SORT_CRITERIA
  );
  const calculations = useContext(CalculationsContext);

  const getProjects = useCallback(async () => {
    const response = await projectService.getSubmissionsAdmin();
    const projects = response.data.map(d => {
      return {
        ...d,
        author: d.authorLastName
          ? `${d.authorLastName}, ${d.authorFirstName}`
          : "",
        assignee: d.assigneeLastName
          ? `${d.assigneeLastName}, ${d.assigneeFirstName}`
          : "",
        statuser: d.statuserLastName
          ? `${d.statuserLastName}, ${d.statuserFirstName}`
          : "",
        droName: d.droName || "-",
        idFormatted: formatId(d.id),
        targetPointsMet: d.earnedPoints >= d.targetPoints
      };
    });
    setProjects(projects);
  }, []);

  useEffect(() => {
    getProjects();
  }, [getProjects]);

  useEffect(() => {
    async function fetchData() {
      const response = await accountService.getAllDROAccounts();
      const assignees = [{ value: 0, label: "(unassigned)" }].concat(
        response.data.map(d => {
          return {
            value: d.id,
            label: `${d.lastName}, ${d.firstName}`
          };
        })
      );
      setAssigneeList(assignees);
    }
    fetchData();
  }, []);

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
    { value: projects.length.toString(), label: "All" },
    { value: "100", label: "100" },
    { value: "50", label: "50" },
    { value: "25", label: "25" },
    { value: "10", label: "10" }
  ];

  const handlePerPageChange = newPerPage => {
    setPerPage(newPerPage);
    const newHighestPage = Math.ceil(sortedProjects.length / newPerPage);

    if (currentPage > newHighestPage) {
      setCurrentPage(1);
    }
  };

  const paginate = pageNumber => {
    const newHighestPage = Math.ceil(sortedProjects.length / perPage);
    if (typeof pageNumber === "number") {
      setCurrentPage(pageNumber);
    } else if (pageNumber === "left" && currentPage !== 1) {
      setCurrentPage(currentPage - 1);
    } else if (pageNumber === "right" && currentPage < newHighestPage) {
      setCurrentPage(currentPage + 1);
    }
  };

  const getCalculationVersion = (p, calculations) =>
    calculations?.[p.calculationId]?.version ?? "Beta";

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

  const fullTextHeaders = ["name", "projectName", "author", "assignee"];

  const filter = (p, criteria) =>
    filterProjects(p, criteria, calculations, fullTextHeaders);

  const resetFiltersSort = () => {
    setFilter(DEFAULT_FILTER_CRITERIA);
    setSessionSortCriteria(DEFAULT_SORT_CRITERIA);
    setSortCriteria(DEFAULT_SORT_CRITERIA);
  };

  const isFilterSortUnchanged = () => {
    // Evaluate if the current filter and sort criteria are unchanged from the default values.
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

  const headerData = [
    {
      id: "contextMenu",
      label: "",
      colWidth: "3rem"
    },
    {
      id: "editIcon",
      label: "",
      colWidth: "3rem"
    },
    {
      id: "idFormatted",
      label: "ID",
      popupType: "string",
      colWidth: "8rem"
    },
    {
      id: "name",
      label: "TDM Plan Name",
      popupType: "string",
      colWidth: "22rem"
    },
    {
      id: "projectName",
      label: "Development Project Name",
      popupType: "string",
      colWidth: "22rem"
    },
    {
      id: "author",
      label: "Created By",
      popupType: "user",
      colWidth: "15rem"
    },
    {
      id: "projectLevel",
      label: "Level",
      popupType: "number",
      colWidth: "9rem"
    },
    { id: "droName", label: "DRO", popupType: "stringList", colWidth: "10rem" },
    {
      id: "dateSubmitted",
      label: "Submitted",
      popupType: "datetime",
      startDatePropertyName: "startDateSubmitted",
      endDatePropertyName: "endDateSubmitted",
      colWidth: "12rem"
    },
    {
      id: "assignee",
      label: "Staff Assigned",
      popupType: "user",
      colWidth: "16rem"
    },
    {
      id: "dateAssigned",
      label: "Assigned",
      popupType: "datetime",
      startDatePropertyName: "startDateAssigned",
      endDatePropertyName: "endDateAssigned",
      colWidth: "10rem"
    },
    {
      id: "invoiceStatusName",
      label: "Invoice Status",
      popupType: "stringList",
      colWidth: "10rem"
    },
    {
      id: "dateInvoicePaid",
      label: "Invoice Paid",
      popupType: "datetime",
      startDatePropertyName: "startDateInvoicePaid",
      endDatePropertyName: "endDateInvoicePaid",
      colWidth: "10rem"
    },
    { id: "onHold", label: "On Hold", popupType: "boolean", colWidth: "8rem" },
    {
      id: "approvalStatusName",
      label: "Submission Status",
      popupType: "stringList",
      colWidth: "12rem"
    },
    {
      id: "adminNotes",
      label: "Admin Notes",
      popupType: "string",
      colWidth: "10rem"
    },
    {
      id: "dateCoO",
      label: "C of O",
      popupType: "datetime",
      startDatePropertyName: "startDateCoO",
      endDatePropertyName: "endDateCoO",
      colWidth: "12rem"
    },
    {
      id: "calculationId",
      label: "Guidelines Version",
      popupType: "version",
      colWidth: "12rem"
    },
    {
      id: "targetPointsMet",
      label: "Target Points",
      popupType: "boolean",
      colWidth: "10rem",
      trueLabel: "Target Points Met",
      falseLabel: "Target Points Not Met"
    }
  ];

  const indexOfLastPost = currentPage * projectsPerPage;
  const indexOfFirstPost = indexOfLastPost - projectsPerPage;
  let sortedProjects = projects.filter(p =>
    filter(p, filterCriteria, calculations)
  );
  for (let i = 0; i < sortCriteria.length; i++) {
    sortedProjects.sort(
      getComparator(sortCriteria[i].direction, sortCriteria[i].field)
    );
  }
  const currentProjects = sortedProjects.slice(
    indexOfFirstPost,
    indexOfLastPost
  );

  document.body.style.overflowX = "hidden"; // prevent page level scrolling, because the table is scrollable

  const handleAdminNoteUpdate = async (projectId, newAdminNote) => {
    try {
      await projectService.updateAdminNotes(projectId, newAdminNote);
      // await updateProjects();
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
                value={filterCriteria.filterText}
                onChange={e => handleFilterTextChange(e.target.value)}
                width="35rem"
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
            <div className={classes.tableContainer}>
              <table
                className={
                  userContext.account?.isAdmin
                    ? classes.tableAdmin
                    : classes.table
                }
              >
                <colgroup>
                  {headerData.map(h => (
                    <col key={h.id} width={h.colWidth} />
                  ))}
                </colgroup>
                <thead className={classes.thead}>
                  <tr className={classes.tr}>
                    {headerData.map(header => {
                      return (
                        <th className={classes.stickyTh} key={header.id}>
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
                  {currentProjects.length ? (
                    currentProjects.map(project => (
                      <SubmissionTableRow
                        key={project.id}
                        project={project}
                        onAdminNoteUpdate={handleAdminNoteUpdate}
                        assigneeList={assigneeList}
                        onStatusUpdate={getProjects}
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
          <div className={classes.pageContainer}>
            <Pagination
              projectsPerPage={projectsPerPage}
              totalProjects={sortedProjects.length}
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
        </div>
      </div>
      {/* <pre>{JSON.stringify(sortCriteria, null, 2)}</pre> */}
      {/* <pre>{JSON.stringify(filterCriteria, null, 2)}</pre> */}
      {/* <div>{JSON.stringify(projects, null, 2)}</div> */}
    </ContentContainerNoSidebar>
  );
};

ManageSubmissions.propTypes = {
  contentContainerRef: PropTypes.object
};

export default ManageSubmissions;
