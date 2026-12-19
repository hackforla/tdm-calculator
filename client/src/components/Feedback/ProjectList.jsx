import React, { useMemo } from "react";
import PropTypes from "prop-types";
import { createUseStyles, useTheme } from "react-jss";
import { formatDatetime, formatId } from "../../helpers/util";
import { COLUMN_TYPE } from "../UI/ColumnHeaderPopups/Helpers";
import useGridCriteria from "../UI/Grid/useGridCriteria";
import { makeGridFilter, sortRows } from "../UI/Grid/gridRows";
import GridColumnHeaders from "../UI/Grid/GridColumnHeaders";
import { Td, TdExpandable } from "../UI/TableData";

const DEFAULT_SORT_CRITERIA = [{ field: "dateModified", direction: "desc" }];
const DEFAULT_FILTER_CRITERIA = {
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
  {
    id: "idFormatted",
    label: "ID",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "8rem"
  },
  {
    id: "name",
    label: "TDM Plan",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "16rem"
  },
  {
    id: "projectName",
    label: "Development Project Name",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "16rem"
  },
  {
    id: "address",
    label: "Address",
    popupType: COLUMN_TYPE.STRING,
    colWidth: "18rem"
  },
  {
    id: "dateCreated",
    label: "Created On",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "12rem"
  },
  {
    id: "dateModified",
    label: "Last Saved",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "12rem"
  },
  {
    id: "dateSubmitted",
    label: "Submitted",
    popupType: COLUMN_TYPE.DATETIME,
    colWidth: "12rem"
  }
];

// This list has no search box and no guidelines version column, so there are
// no full-text columns and no calculations.
const filterProjects = makeGridFilter({ columns: DATA_COLUMNS });

const ProjectsList = ({
  projects,
  setSelectedProjectIds,
  selectedProjectIds
}) => {
  const theme = useTheme();
  const classes = useStyles(theme);
  // Kept in state only: the list starts unfiltered each time it is shown.
  const criteria = useGridCriteria({
    defaultFilterCriteria: DEFAULT_FILTER_CRITERIA,
    defaultSortCriteria: DEFAULT_SORT_CRITERIA
  });
  const { filterCriteria, sortCriteria } = criteria;

  const augmentedProjects = useMemo(
    () =>
      projects.map(project => ({
        ...project,
        idFormatted: formatId(project.id),
        address: getAddress(project.formInputs)
      })),
    [projects]
  );

  const sortedProjects = sortRows(
    augmentedProjects.filter(p => filterProjects(p, filterCriteria)),
    sortCriteria,
    { columns: DATA_COLUMNS }
  );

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
      <div className={classes.tableContainer}>
        <table className={classes.table}>
          <GridColumnHeaders
            columns={headerData}
            rows={augmentedProjects}
            grid={{ ...criteria, filter: filterProjects }}
            theadClassName={classes.thead}
            trClassName={classes.tr}
          />
          <tbody className={classes.tbody}>
            {sortedProjects.length ? (
              sortedProjects.map(project => (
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
