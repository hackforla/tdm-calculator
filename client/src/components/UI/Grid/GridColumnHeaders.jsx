import React from "react";
import PropTypes from "prop-types";
import ProjectTableColumnHeader from "../ColumnHeaderPopups/ProjectTableColumnHeader";
import { getSortOrdinal } from "../ColumnHeaderPopups/Helpers";

// A grid's <colgroup> and <thead>: one header per column, each opening the
// filter/sort popup chosen by the column's popupType. Render it as the first
// child of the <table>.
//
// grid supplies the criteria and their setters, as returned by useGrid (or by
// useGridCriteria plus a filter function).
const GridColumnHeaders = ({
  columns,
  rows,
  grid,
  calculations = null,
  droOptions = null,
  setCheckedProjectIds = null,
  setSelectAllChecked = null,
  theadClassName,
  trClassName,
  thClassName
}) => {
  const { filter, filterCriteria, setFilter, setSort, sortCriteria } = grid;
  const primarySort = sortCriteria[sortCriteria.length - 1];

  return (
    <>
      <colgroup>
        {columns.map(column => (
          <col key={column.id} style={{ width: column.colWidth }} />
        ))}
      </colgroup>
      <thead className={theadClassName}>
        <tr className={trClassName}>
          {columns.map(header => (
            <th key={header.id} className={thClassName}>
              <ProjectTableColumnHeader
                projects={rows}
                filter={filter}
                header={header}
                criteria={filterCriteria}
                setCriteria={setFilter}
                setSort={setSort}
                orderBy={primarySort?.field}
                order={primarySort?.direction}
                orderByOrdinal={getSortOrdinal(header, sortCriteria)}
                setCheckedProjectIds={setCheckedProjectIds}
                setSelectAllChecked={setSelectAllChecked}
                droOptions={droOptions}
                calculations={calculations}
              />
            </th>
          ))}
        </tr>
      </thead>
    </>
  );
};

GridColumnHeaders.propTypes = {
  columns: PropTypes.arrayOf(PropTypes.object).isRequired,
  rows: PropTypes.array.isRequired,
  grid: PropTypes.shape({
    filter: PropTypes.func.isRequired,
    filterCriteria: PropTypes.object.isRequired,
    setFilter: PropTypes.func.isRequired,
    setSort: PropTypes.func.isRequired,
    sortCriteria: PropTypes.array.isRequired
  }).isRequired,
  calculations: PropTypes.any,
  droOptions: PropTypes.array,
  setCheckedProjectIds: PropTypes.func,
  setSelectAllChecked: PropTypes.func,
  theadClassName: PropTypes.string,
  trClassName: PropTypes.string,
  thClassName: PropTypes.string
};

export default GridColumnHeaders;
