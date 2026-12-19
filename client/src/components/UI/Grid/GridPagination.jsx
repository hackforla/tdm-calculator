import React from "react";
import PropTypes from "prop-types";
import clsx from "clsx";
import { createUseStyles } from "react-jss";
import Pagination from "../Pagination";
import UniversalSelect from "../UniversalSelect";

const useStyles = createUseStyles({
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
});

// A grid's paging footer: page links, the page-size select and its label.
//
// pagination: as returned by usePagination (or useGrid)
// totalRows:  the number of rows to page through, usually the filtered count
// className:  extra classes for the footer, e.g. for spacing
const GridPagination = ({ pagination, totalRows, className }) => {
  const classes = useStyles();
  const { perPage, setPerPage, paginate, currentPage, perPageOptions } =
    pagination;

  return (
    <div className={clsx(classes.pageContainer, className)}>
      <Pagination
        projectsPerPage={perPage}
        totalProjects={totalRows}
        paginate={paginate}
        currentPage={currentPage}
        maxNumOfVisiblePages={5}
      />
      <UniversalSelect
        value={perPage.toString()}
        options={perPageOptions}
        onChange={e => setPerPage(e.target.value)}
        name="perPage"
        className={classes.dropContent}
      />
      <span className={classes.itemsPerPage}>Items per page</span>
    </div>
  );
};

GridPagination.propTypes = {
  pagination: PropTypes.shape({
    perPage: PropTypes.number.isRequired,
    setPerPage: PropTypes.func.isRequired,
    paginate: PropTypes.func.isRequired,
    currentPage: PropTypes.number.isRequired,
    perPageOptions: PropTypes.array.isRequired
  }).isRequired,
  totalRows: PropTypes.number.isRequired,
  className: PropTypes.string
};

export default GridPagination;
