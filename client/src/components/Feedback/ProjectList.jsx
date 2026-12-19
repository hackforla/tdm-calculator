import React, { useMemo } from "react";
import PropTypes from "prop-types";
import { createUseStyles, useTheme } from "react-jss";
import { formatDatetime, formatId } from "../../helpers/util";
import { COLUMNS } from "../Projects/projectColumns";
import {
  FEEDBACK_FILTER_CRITERIA_TAG,
  FEEDBACK_SORT_CRITERIA_TAG
} from "../../helpers/Constants";
import useGrid from "../UI/Grid/useGrid";
import GridColumnHeaders from "../UI/Grid/GridColumnHeaders";
import GridPagination from "../UI/Grid/GridPagination";
import { Td, TdExpandable } from "../UI/TableData";
import Button from "../Button/Button";
import TableSearchField from "../UI/TableSearchField";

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

const FULL_TEXT_HEADERS = ["name", "projectName", "address"];

const useStyles = createUseStyles(theme => ({
  heading3: { ...theme.heading3, textAlign: "center" },
  table: {
    minWidth: "81rem",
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
    },
    "& th:first-child > div": {
      justifyContent: "center"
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
    "& tr:hover": {
      background: theme.colorDeselect
    }
  },
  tdNoProjects: {
    textAlign: "center"
  },
  tableContainer: {
    overflow: "auto",
    maxHeight: "30rem"
  },
  pagination: {
    marginTop: "0.5rem"
  }
}));

const getAddress = formInputs => {
  try {
    return JSON.parse(formInputs)["PROJECT_ADDRESS"] || "";
  } catch {
    return "";
  }
};

// The table's filterable, sortable columns (all but the select-all checkbox).
// Filtering and sorting use them as column metadata.
const DATA_COLUMNS = [
  COLUMNS.id,
  COLUMNS.name,
  COLUMNS.projectName,
  COLUMNS.address,
  COLUMNS.dateCreated,
  COLUMNS.dateModified,
  COLUMNS.dateSubmitted
];

const ProjectsList = ({
  projects,
  setSelectedProjectIds,
  selectedProjectIds
}) => {
  const theme = useTheme();
  const classes = useStyles(theme);
  const augmentedProjects = useMemo(
    () =>
      projects.map(project => ({
        ...project,
        idFormatted: formatId(project.id),
        address: getAddress(project.formInputs)
      })),
    [projects]
  );

  const grid = useGrid({
    rows: augmentedProjects,
    columns: DATA_COLUMNS,
    fullTextHeaders: FULL_TEXT_HEADERS,
    defaultFilterCriteria: DEFAULT_FILTER_CRITERIA,
    defaultSortCriteria: DEFAULT_SORT_CRITERIA,
    filterStorageKey: FEEDBACK_FILTER_CRITERIA_TAG,
    sortStorageKey: FEEDBACK_SORT_CRITERIA_TAG
  });
  const { sortedRows: sortedProjects, currentRows: currentProjects } = grid;

  // Select-all covers every plan that matches the filters, on every page.
  const filteredIds = sortedProjects.map(p => p.id);
  const allFilteredSelected =
    filteredIds.length > 0 &&
    filteredIds.every(id => selectedProjectIds.includes(id));

  const handleCheckboxChange = id => {
    setSelectedProjectIds(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const handleHeaderCheckbox = () => {
    setSelectedProjectIds(prev =>
      allFilteredSelected
        ? prev.filter(id => !filteredIds.includes(id))
        : [...new Set([...prev, ...filteredIds])]
    );
  };

  const headerData = [
    {
      id: "checkAllProjects",
      label: (
        <div style={{ overflow: "visible" }}>
          <label htmlFor="SelectAllFeedbackProjects" className="sr-only">
            Select All TDM Plans
          </label>
          <input
            style={{
              position: "relative",
              top: "0.2rem",
              padding: "0",
              height: "15px"
            }}
            id="SelectAllFeedbackProjects"
            type="checkbox"
            checked={allFilteredSelected}
            onChange={handleHeaderCheckbox}
          />
        </div>
      ),
      colWidth: "3rem"
    },
    ...DATA_COLUMNS
  ];

  return (
    <div>
      <h3 className={classes.heading3}>Select Relevant TDM Plans</h3>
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
            label="Search TDM Plans"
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
      <div className={classes.tableContainer}>
        <table className={classes.table}>
          <GridColumnHeaders
            columns={headerData}
            rows={augmentedProjects}
            grid={grid}
            theadClassName={classes.thead}
            trClassName={classes.tr}
          />
          <tbody className={classes.tbody}>
            {currentProjects.length ? (
              currentProjects.map(project => (
                <tr key={project.id}>
                  <Td align="center">
                    <label
                      htmlFor={`feedbackProject-${project.id}`}
                      className="sr-only"
                    >
                      Select {project.name}
                    </label>
                    <input
                      type="checkbox"
                      id={`feedbackProject-${project.id}`}
                      checked={selectedProjectIds.includes(project.id)}
                      onChange={() => handleCheckboxChange(project.id)}
                    />
                  </Td>
                  <Td>{project.idFormatted}</Td>
                  <TdExpandable>{project.name}</TdExpandable>
                  <TdExpandable>{project.projectName}</TdExpandable>
                  <TdExpandable>{project.address}</TdExpandable>
                  <Td>{formatDatetime(project.dateCreated)}</Td>
                  <Td>{formatDatetime(project.dateModified)}</Td>
                  <Td>{formatDatetime(project.dateSubmitted)}</Td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={headerData.length}
                  className={classes.tdNoProjects}
                >
                  No TDM Plans match the current filters
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <GridPagination
        pagination={grid}
        totalRows={sortedProjects.length}
        className={classes.pagination}
      />
    </div>
  );
};

ProjectsList.propTypes = {
  projects: PropTypes.arrayOf(
    PropTypes.shape({
      address: PropTypes.string,
      calculationId: PropTypes.number,
      dateCreated: PropTypes.string,
      dateModified: PropTypes.string,
      dateSubmitted: PropTypes.string,
      description: PropTypes.string,
      firstName: PropTypes.string,
      formInputs: PropTypes.string,
      id: PropTypes.number,
      lastName: PropTypes.string,
      loginId: PropTypes.number,
      name: PropTypes.string,
      projectName: PropTypes.string
    })
  ),
  selectedProjectIds: PropTypes.array.isRequired,
  setSelectedProjectIds: PropTypes.func.isRequired
};

export default ProjectsList;
