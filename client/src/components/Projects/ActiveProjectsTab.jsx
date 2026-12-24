import React from "react";
import { useTheme } from "react-jss";
import ProjectTableRow from "./ProjectTableRow";
import ProjectsTable from "./ProjectsTable";
import ProjectsToolbar from "./ProjectsToolbar";
import useProjectsTable from "./useProjectsTable";
import useProjectActions from "./useProjectActions";
import useProjectsPageStyles from "./projectsPageStyles";
import {
  activeColumnMetaData,
  activeColumns,
  selectAllColumn
} from "./projectColumns";
import { projectsTabPropTypes } from "./projectsTabPropTypes";

// The "TDM Plans" tab: plans that are not in the trash. Deleting moves the
// checked or selected plans to the trash, after removing their shares.
const ActiveProjectsTab = ({
  projects,
  tabProjects,
  updateProjects,
  handleError,
  droOptions,
  calculations,
  isAdmin,
  loginId,
  preferences,
  setPreferences,
  perPage,
  setPerPage
}) => {
  const theme = useTheme();
  const classes = useProjectsPageStyles(theme);

  const table = useProjectsTable({
    projects,
    tabProjects,
    preferences,
    setPreferences,
    calculations,
    perPage,
    setPerPage,
    columnMetaData: activeColumnMetaData
  });

  const actions = useProjectActions({
    projects,
    updateProjects,
    handleError,
    loginId,
    table,
    trashMode: "trash"
  });

  const columns = activeColumns({
    isAdmin,
    selectAllHeader: selectAllColumn(
      table.selectAllChecked,
      table.handleHeaderCheckbox
    )
  });

  return (
    <div className={classes.tabContent}>
      <ProjectsToolbar table={table} actions={actions} isActiveProjectsTab />

      <ProjectsTable
        columns={columns}
        tableClassName={isAdmin ? classes.tableAdmin : classes.table}
        table={table}
        tabProjects={tabProjects}
        allProjectsCount={projects.length}
        droOptions={droOptions}
        calculations={calculations}
        renderRow={(project, idx) => (
          <ProjectTableRow
            idx={idx}
            key={project.id}
            project={project}
            {...actions.rowActions}
            handleCheckboxChange={table.handleCheckboxChange}
            checkedProjectIds={table.checkedProjectIds}
            isAdmin={isAdmin}
            droOptions={droOptions}
            isActiveProjectsTab
          />
        )}
      />

      {actions.modals}
    </div>
  );
};

ActiveProjectsTab.propTypes = projectsTabPropTypes;

export default ActiveProjectsTab;
