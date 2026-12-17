import React, { useEffect } from "react";
import PropTypes from "prop-types";
import { useTheme } from "react-jss";
import Pagination from "../UI/Pagination";
import UniversalSelect from "../UI/UniversalSelect";
import ProjectTableColumnHeader from "../UI/ColumnHeaderPopups/ProjectTableColumnHeader";
import { getSortOrdinal } from "../UI/ColumnHeaderPopups/Helpers";
import useProjectsPageStyles from "./projectsPageStyles";

// The My TDM Plans table: column headers with their filter/sort popups,
// the current page of rows, and the paging footer. It knows nothing about
// which tab it is on; the tab supplies the columns and renders each row.
const ProjectsTable = ({
  columns,
  tableClassName,
  table,
  tabProjects,
  allProjectsCount,
  droOptions,
  calculations,
  renderRow
}) => {
  const theme = useTheme();
  const classes = useProjectsPageStyles(theme);
  const {
    filterCriteria,
    sortCriteria,
    filter,
    setFilter,
    setSort,
    sortedProjects,
    currentProjects,
    currentPage,
    perPage,
    paginate,
    handlePerPageChange,
    setCheckedProjectIds,
    setSelectAllChecked
  } = table;

  const perPageOptions = [
    { value: allProjectsCount.toString(), label: "All" },
    { value: "100", label: "100" },
    { value: "50", label: "50" },
    { value: "25", label: "25" },
    { value: "10", label: "10" }
  ];

  useEffect(() => {
    // Hacky way to add sr-only label for a11y purposes because react-select doesn't support it natively
    const selectInput = document.getElementById("react-select-2-input");
    if (
      selectInput &&
      !selectInput.previousSibling?.classList?.contains("sr-only")
    ) {
      const label = document.createElement("label");
      label.setAttribute("for", "react-select-2-input");
      label.className = "sr-only";
      label.innerText = "Select number of projects per page";
      selectInput.parentNode.insertBefore(label, selectInput);
    }
  });

  return (
    <>
      <div>
        <div className={classes.tableContainer}>
          <table className={tableClassName}>
            <colgroup>
              {columns.map(h => (
                <col key={h.id} width={h.colWidth} />
              ))}
            </colgroup>
            <thead className={classes.thead}>
              <tr className={classes.tr}>
                {columns.map(header => {
                  const columnSort = sortCriteria.find(
                    criterion => criterion.field === header.id
                  );
                  return (
                    <th key={header.id} style={{ width: header.colWidth }}>
                      <ProjectTableColumnHeader
                        projects={tabProjects}
                        filter={filter}
                        header={header}
                        criteria={filterCriteria}
                        setCriteria={setFilter}
                        setSort={setSort}
                        orderBy={columnSort?.field}
                        order={columnSort?.direction}
                        orderByOrdinal={getSortOrdinal(header, sortCriteria)}
                        setCheckedProjectIds={setCheckedProjectIds}
                        setSelectAllChecked={setSelectAllChecked}
                        droOptions={droOptions}
                        calculations={calculations}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className={classes.tbody}>
              {tabProjects.length ? (
                currentProjects.map(renderRow)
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
          projectsPerPage={perPage}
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
          maxMenuHeight={"60px"}
        />
        <span className={classes.itemsPerPage}>Items per page</span>
      </div>
    </>
  );
};

ProjectsTable.propTypes = {
  columns: PropTypes.arrayOf(PropTypes.object).isRequired,
  tableClassName: PropTypes.string,
  table: PropTypes.object.isRequired,
  tabProjects: PropTypes.arrayOf(PropTypes.object).isRequired,
  allProjectsCount: PropTypes.number.isRequired,
  droOptions: PropTypes.arrayOf(PropTypes.object).isRequired,
  calculations: PropTypes.object,
  renderRow: PropTypes.func.isRequired
};

export default ProjectsTable;
