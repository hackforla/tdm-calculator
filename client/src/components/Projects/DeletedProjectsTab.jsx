import React from "react";
import { useTheme } from "react-jss";
import Button from "../Button/Button";
import ProjectTableRow from "./ProjectTableRow";
import ProjectsTable from "./ProjectsTable";
import ProjectsToolbar from "./ProjectsToolbar";
import useProjectsTable from "./useProjectsTable";
import useProjectActions from "./useProjectActions";
import useProjectsPageStyles from "./projectsPageStyles";
import {
  deletedColumnMetaData,
  deletedColumns,
  selectAllColumn
} from "./projectColumns";
import { projectsTabPropTypes } from "./projectsTabPropTypes";

// The "Deleted TDM Plans" tab: plans in the trash. Plans trashed more than
// 90 days ago are purged when the list is fetched (see useProject). The
// delete action restores the checked or selected plans from the trash.
const DeletedProjectsTab = ({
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
    columnMetaData: deletedColumnMetaData
  });

  const actions = useProjectActions({
    projects,
    updateProjects,
    handleError,
    loginId,
    table,
    trashMode: "restore"
  });

  const columns = deletedColumns({
    isAdmin,
    selectAllHeader: selectAllColumn(
      table.selectAllChecked,
      table.handleHeaderCheckbox
    )
  });

  return (
    <div className={classes.tabContent}>
      <ProjectsToolbar
        table={table}
        actions={actions}
        isActiveProjectsTab={false}
      >
        <Button
          onClick={() => actions.handleDeleteModalOpen()}
          isDisplayed={true}
          variant="primary"
          disabled={!table.checkedProjectsStatusData.dateTrashed}
        >
          Restore
        </Button>
      </ProjectsToolbar>

      <ProjectsTable
        columns={columns}
        tableClassName={
          isAdmin ? classes.tableAdminDeleted : classes.tableDeleted
        }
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
            isActiveProjectsTab={false}
          />
        )}
      />

      {actions.modals}
    </div>
  );
};

DeletedProjectsTab.propTypes = projectsTabPropTypes;

export default DeletedProjectsTab;
