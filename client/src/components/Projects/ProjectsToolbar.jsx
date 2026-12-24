import React from "react";
import PropTypes from "prop-types";
import { useTheme } from "react-jss";
import TableSearchField from "../UI/TableSearchField";
import Button from "../Button/Button";
import MultiProjectToolbarMenu from "./MultiProjectToolbarMenu";
import useProjectsPageStyles from "./projectsPageStyles";

// The toolbar above a My TDM Plans table: actions for the checked plans,
// the search box and the reset button. Tabs can add buttons as children.
const ProjectsToolbar = ({ table, actions, isActiveProjectsTab, children }) => {
  const theme = useTheme();
  const classes = useProjectsPageStyles(theme);
  const {
    filterCriteria,
    handleFilterTextChange,
    resetFiltersSort,
    isFilterSortUnchanged,
    checkedProjectIds,
    checkedProjectsStatusData
  } = table;

  return (
    <div className={classes.toolbarRow}>
      <div className={classes.toolbarMenu}>
        <MultiProjectToolbarMenu
          handleHideBoxes={actions.handleHide}
          handleCsvModalOpen={actions.handleCsvModalOpen}
          handleDeleteModalOpen={actions.handleDeleteModalOpen}
          checkedProjectIds={checkedProjectIds}
          criteria={filterCriteria}
          checkedProjectsStatusData={checkedProjectsStatusData}
          isActiveProjectsTab={isActiveProjectsTab}
        />
      </div>

      <TableSearchField
        id="filterText"
        label="Search TDM Plans"
        placeholder="Search by TDM Plan Name, Development Project Name, Address, Alternative #, Description"
        value={filterCriteria.filterText}
        onChange={e => handleFilterTextChange(e.target.value)}
        width="40rem"
        minWidth="20rem"
        className={classes.searchBarWrapper}
      />
      <div>
        <Button
          onClick={resetFiltersSort}
          isDisplayed={true}
          variant="tertiary"
          disabled={isFilterSortUnchanged}
        >
          RESET SEARCH / FILTER / SORT
        </Button>
        {children}
      </div>
    </div>
  );
};

ProjectsToolbar.propTypes = {
  table: PropTypes.object.isRequired,
  actions: PropTypes.object.isRequired,
  isActiveProjectsTab: PropTypes.bool.isRequired,
  children: PropTypes.node
};

export default ProjectsToolbar;
