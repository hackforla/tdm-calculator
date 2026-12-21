import React, { useEffect } from "react";
import PropTypes from "prop-types";
import { createUseStyles, useTheme } from "react-jss";
import * as projectService from "../../services/project.service";

import { formatDate } from "helpers/util";
import ContentContainerNoSidebar from "../Layout/ContentContainerNoSidebar";
import { Td, TdExpandable } from "../UI/TableData";

import { MdOutlineSearchOff } from "react-icons/md";
import { COLUMNS } from "../Projects/projectColumns";
import { formatId } from "../../helpers/util";
import TableSearchField from "../UI/TableSearchField";
import {
  ARCHIVED_PROJECTS_FILTER_CRITERIA_TAG,
  ARCHIVED_PROJECTS_SORT_CRITERIA_TAG
} from "../../helpers/Constants";
import useGridData from "../UI/Grid/useGridData";
import useGrid from "../UI/Grid/useGrid";
import GridColumnHeaders from "../UI/Grid/GridColumnHeaders";
import GridPagination from "../UI/Grid/GridPagination";
import Button from "../Button/Button";

const DEFAULT_SORT_CRITERIA = [{ field: "dateModified", direction: "desc" }];
const DEFAULT_FILTER_CRITERIA = {
  filterText: "",
  idFormattedList: [],
  nameList: [],
  projectNameList: [],
  addressList: [],
  startDateCreated: null,
  endDateCreated: null,
  startDateModified: null,
  endDateModified: null,
  startDateSubmitted: null,
  endDateSubmitted: null
};

const useStyles = createUseStyles(theme => ({
  tableContainer: {
    overflow: "auto", // changed to allow Universal Select to show above the page container when expanded
    width: "calc(95vw - 20px)",
    margin: "0px 1rem",
    height: "calc(100vh - 175px - 7rem)"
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
  searchBarWrapper: {
    alignSelf: "center"
  },
  paginationFooter: {
    margin: "1rem"
  },
  table: {
    minWidth: "100rem",
    width: "100%",
    tableLayout: "fixed"
  },
  tr: {
    margin: "0.5em"
  },
  td: {
    textAlign: "left"
  },
  thead: {
    position: "sticky",
    top: 0,
    zIndex: 1,
    fontWeight: "bold",
    backgroundColor: theme.colorDarkNavy,
    color: theme.colorWhite,
    "& tr th": {
      padding: ".4em"
    }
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
  }
}));

const columnMetaData = [
  COLUMNS.status("10rem"),
  COLUMNS.id,
  COLUMNS.name,
  COLUMNS.projectName,
  COLUMNS.address,
  COLUMNS.author,
  COLUMNS.dateCreated,
  COLUMNS.dateModified,
  COLUMNS.dateArchived
];

// The columns searched by the search box.
const FULL_TEXT_HEADERS = ["name", "projectName", "address"];

const fullName = (lastName, firstName) =>
  lastName ? `${lastName}, ${firstName}` : "";

const fetchProjects = async () =>
  (await projectService.getAllArchivedProjects()).data;

// Adds the display fields the table shows, filters and sorts by.
const toProjectRow = d => ({
  ...d,
  author: fullName(d.authorLastName, d.authorFirstName),
  // assignee: fullName(d.assignedLastName, d.assignedFirstName),
  // statuser: fullName(d.statuserLastName, d.statuserFirstName),
  // droName: d.droName || "-",
  idFormatted: formatId(d.id)
  // alternative: JSON.parse(d.formInputs).VERSION_NO || ""
});

// Rendered as the "Archived Plans" tab of the Security page
const ProjectsArchive = ({ contentContainerRef }) => {
  // const [archivedProjects, setArchivedProjects] = useState([]);
  const theme = useTheme();
  const classes = useStyles(theme);
  // const { add } = useToast();

  const { rows: projects, status } = useGridData(fetchProjects, toProjectRow);

  const grid = useGrid({
    rows: projects,
    columns: columnMetaData,
    fullTextHeaders: FULL_TEXT_HEADERS,
    defaultFilterCriteria: DEFAULT_FILTER_CRITERIA,
    defaultSortCriteria: DEFAULT_SORT_CRITERIA,
    filterStorageKey: ARCHIVED_PROJECTS_FILTER_CRITERIA_TAG,
    sortStorageKey: ARCHIVED_PROJECTS_SORT_CRITERIA_TAG
  });

  const { sortedRows: sortedRows, currentRows: currentRows } = grid;

  useEffect(() => {
    // prevent page level scrolling, because the table is scrollable
    document.body.style.overflowX = "hidden";
  }, []);

  // A successful fetch that returned nothing: the account has no submissions.
  const hasNoProjects = status === "success" && projects.length === 0;

  // There are submissions, but the search and filters hide all of them.
  const hasNoMatchingProjects =
    status === "success" && projects.length > 0 && sortedRows.length === 0;

  const table = (
    <table className={classes.table}>
      <GridColumnHeaders
        columns={columnMetaData}
        rows={projects}
        grid={grid}
        // calculations={calculations}
        theadClassName={classes.thead}
        trClassName={classes.tr}
        thClassName={classes.stickyTh}
      />
      <tbody className={classes.tbody}>
        {currentRows.map(project => (
          <tr key={project.id}>
            <Td className={classes.td}>
              <span style={{ display: "flex" }}>
                {project.dateSnapshotted ? "Snapshot" : "Draft"}{" "}
              </span>
            </Td>
            <Td className={classes.td}>{project.idFormatted}</Td>
            <TdExpandable className={classes.td}>{project.name}</TdExpandable>
            <TdExpandable className={classes.td}>
              {project.projectName}
            </TdExpandable>
            <TdExpandable className={classes.td}>
              {project.address}
            </TdExpandable>
            <TdExpandable
              className={classes.td}
            >{`${project.lastName}, ${project.firstName}`}</TdExpandable>
            <Td className={classes.td} style={{ minWidth: "5rem" }}>
              {formatDate(project.dateCreated)}
            </Td>
            <Td className={classes.td} style={{ minWidth: "5rem" }}>
              {formatDate(project.dateModified)}
            </Td>
            <Td className={classes.td} style={{ minWidth: "5rem" }}>
              {formatDate(project.archivedAt)}
            </Td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <ContentContainerNoSidebar contentContainerRef={contentContainerRef}>
      <div
      // style={{
      //   display: "flex",
      //   flexDirection: "row",
      //   flex: "1 1 auto",
      //   width: "100%",
      //   minHeight: 0
      // }}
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
                placeholder="Search by TDM Plan Name, Development Project Name, Address"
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
                hasNoMatchingProjects
                  ? `${classes.tableContainer} ${classes.tableContainerNoMatch}`
                  : hasNoProjects
                    ? `${classes.tableContainer} ${classes.tableContainerTrueEmpty}`
                    : classes.tableContainer
              }
            >
              {hasNoMatchingProjects ? (
                <div className={classes.tableHeaderScroller}>{table}</div>
              ) : (
                table
              )}
              {hasNoMatchingProjects && (
                <div className={classes.emptyStateRegion}>
                  <MdOutlineSearchOff
                    className={classes.emptyStateIcon}
                    aria-hidden="true"
                  />
                  <div
                    className={`${classes.emptyStatePrimary} ${classes.emptyStateNoMatch}`}
                  >
                    No ArchivedTDM Plans with that search/filter/sort criteria
                  </div>
                </div>
              )}
              {hasNoProjects && (
                <div className={classes.emptyStateRegion}>
                  <div className={classes.emptyStatePrimary}>
                    There are no archived TDM Plans.
                  </div>
                </div>
              )}
            </div>
          </div>
          {status === "success" && (
            <GridPagination
              pagination={grid}
              // An empty account still shows page "1", not "0"
              totalRows={hasNoProjects ? 1 : sortedRows.length}
              className={classes.paginationFooter}
            />
          )}
        </div>
      </div>
    </ContentContainerNoSidebar>
  );
};

ProjectsArchive.propTypes = {
  contentContainerRef: PropTypes.object
};

export default ProjectsArchive;
