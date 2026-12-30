import React, { useEffect } from "react";
import { useTheme } from "react-jss";
import useSecurityPageStyles from "./SecurityPageStyles";
import { useNavigate } from "react-router-dom";
import * as projectService from "../../services/project.service";
import { formatDate } from "helpers/util";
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

// Adds the display fields the table shows, filters and sorts by.
const toProjectRow = d => ({
  ...d,
  author: fullName(d.authorLastName, d.authorFirstName),
  idFormatted: formatId(d.id),
  alternative: JSON.parse(d.formInputs).VERSION_NO || ""
});

// Rendered as the "Archived Plans" tab of the Security page
const ProjectsArchive = () => {
  // const [archivedProjects, setArchivedProjects] = useState([]);
  const theme = useTheme();
  const classes = useSecurityPageStyles(theme);
  const navigate = useNavigate();

  const fetchProjects = async () => {
    try {
      const response = await projectService.getAllArchivedProjects();
      if (response.status === 200) {
        return response.data;
      } else if (response.status === 401) {
        navigate("/login");
      } else if (response.status === 403) {
        navigate("/unauthorized");
      } else {
        return [];
      }
    } catch (err) {
      console.error(err.message);
    }
  };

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
  const hasNoRows = status === "success" && projects.length === 0;

  // There are submissions, but the search and filters hide all of them.
  const hasNoMatchingRows =
    status === "success" && projects.length > 0 && sortedRows.length === 0;

  const table = (
    <table className={classes.table}>
      <GridColumnHeaders
        columns={columnMetaData}
        rows={projects}
        grid={grid}
        // calculations={calculations}
        theadClassName={classes.thead}
      />
      <tbody className={classes.tbody}>
        {currentRows.map(project => (
          <tr key={project.id}>
            <Td>
              <span style={{ display: "flex" }}>
                {project.dateSnapshotted ? "Snapshot" : "Draft"}{" "}
              </span>
            </Td>
            <Td>{project.idFormatted}</Td>
            <TdExpandable>{project.name}</TdExpandable>
            <TdExpandable>{project.projectName}</TdExpandable>
            <TdExpandable>{project.address}</TdExpandable>
            <TdExpandable>{`${project.lastName}, ${project.firstName}`}</TdExpandable>
            <Td>{formatDate(project.dateCreated)}</Td>
            <Td>{formatDate(project.dateModified)}</Td>
            <Td>{formatDate(project.archivedAt)}</Td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className={classes.main}>
      <div className={classes.toolbarContainer}>
        <div className={classes.toolbarLeft}></div>
        <div className={classes.searchFieldContainer}>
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
            hasNoMatchingRows
              ? `${classes.tableContainer} ${classes.tableContainerNoMatch}`
              : hasNoRows
                ? `${classes.tableContainer} ${classes.tableContainerTrueEmpty}`
                : classes.tableContainer
          }
        >
          {hasNoMatchingRows ? (
            <div className={classes.tableHeaderScroller}>{table}</div>
          ) : (
            table
          )}
          {hasNoMatchingRows && (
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
          {hasNoRows && (
            <div className={classes.emptyStateRegion}>
              <div className={classes.emptyStatePrimary}>
                There are no archived TDM Plans.
              </div>
            </div>
          )}
        </div>
        {status === "success" && (
          <GridPagination
            pagination={grid}
            // An empty account still shows page "1", not "0"
            totalRows={hasNoRows ? 1 : sortedRows.length}
            className={classes.paginationFooter}
          />
        )}
      </div>
    </div>
  );
};

export default ProjectsArchive;
