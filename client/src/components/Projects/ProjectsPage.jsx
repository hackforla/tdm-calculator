import React, { useState, useContext, useEffect } from "react";
import PropTypes from "prop-types";
import { formatId } from "../../helpers/util";
import { useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "react-jss";
import UserContext from "../../contexts/UserContext";
import CalculationsContext from "../../contexts/CalculationsContext";
import TableSearchField from "../UI/TableSearchField";
import ContentContainerNoSidebar from "../Layout/ContentContainerNoSidebar";
import useErrorHandler from "../../hooks/useErrorHandler";
import useProject from "../../hooks/useProject";
import ProjectTableRow from "./ProjectTableRow";
import MultiProjectToolbarMenu from "./MultiProjectToolbarMenu";
import Button from "../Button/Button";
import {
  loadViewPreferences,
  saveViewPreferences
} from "./projectViewPreferences";
import { fetchDroOptions } from "helpers/FetchDroOptions";
import useProjectsTable from "./useProjectsTable";
import useProjectActions from "./useProjectActions";
import ProjectsTable from "./ProjectsTable";
import useProjectsPageStyles from "./projectsPageStyles";
import { getProjectShareStatus } from "./projectHelpers";
import {
  activeColumns,
  deletedColumns,
  selectAllColumn
} from "./projectColumns";

const ProjectsPage = ({ contentContainerRef }) => {
  const theme = useTheme();
  const classes = useProjectsPageStyles(theme);
  const userContext = useContext(UserContext);
  const [viewPreferences, setViewPreferences] = useState(loadViewPreferences);

  useEffect(() => {
    saveViewPreferences(viewPreferences);
  }, [viewPreferences]);

  const email = userContext.account ? userContext.account.email : "";
  const navigate = useNavigate();
  const location = useLocation();
  const resetProjectTab = location.state?.resetProjectTab;
  const handleError = useErrorHandler(email, navigate);
  const [projects, setProjects] = useState([]);
  const [droOptions, setDroOptions] = useState([]);
  const [isActiveProjectsTab, setIsActiveProjectsTab] = useState(true);
  const activeTab = isActiveProjectsTab ? "active" : "deleted";
  const { getProjects } = useProject();
  const isAdmin = userContext.account?.isAdmin || false;
  const loginId = userContext.account?.id || null;
  const calculations = useContext(CalculationsContext);

  useEffect(() => {
    fetchDroOptions(setDroOptions);
  }, []);

  useEffect(() => {
    const fetchProjects = async () => {
      const projects = await getProjects();
      setProjects(projects);
    };
    fetchProjects();
  }, [getProjects]);

  const updateProjects = async () => {
    const projects = await getProjects();
    setProjects(projects);
  };

  const updateViewPreferences = changes => {
    setViewPreferences(previous => ({
      ...previous,
      [activeTab]: { ...previous[activeTab], ...changes }
    }));
  };

  const enhancedProjects = projects
    ? projects.map(project => {
        const droName =
          droOptions.find(dro => dro.id === project?.droId)?.name || "-";

        return {
          ...project,
          shared: getProjectShareStatus(project, loginId),
          author: project.lastName
            ? `${project.lastName}, ${project.firstName}`
            : "",
          droName: droName,
          adminNotes: project.adminNotes || "",
          idFormatted: formatId(project.id),
          alternative: JSON.parse(project.formInputs).VERSION_NO
            ? JSON.parse(project.formInputs).VERSION_NO
            : ""
        };
      })
    : [];

  const tabProjects = isActiveProjectsTab
    ? enhancedProjects.filter(p => !p.dateTrashed)
    : enhancedProjects.filter(p => p.dateTrashed);

  const table = useProjectsTable({
    projects,
    tabProjects,
    preferences: viewPreferences[activeTab],
    setPreferences: updateViewPreferences,
    calculations
  });
  const {
    filterCriteria,
    handleFilterTextChange,
    resetFiltersSort,
    isFilterSortUnchanged,
    setCurrentPage,
    checkedProjectIds,
    checkedProjectsStatusData,
    handleCheckboxChange,
    handleHeaderCheckbox,
    selectAllChecked,
    clearSelection
  } = table;

  const {
    rowActions,
    handleHide,
    handleCsvModalOpen,
    handleDeleteModalOpen,
    modals
  } = useProjectActions({
    projects,
    updateProjects,
    handleError,
    loginId,
    table,
    trashMode: isActiveProjectsTab ? "trash" : "restore"
  });

  useEffect(() => {
    if (resetProjectTab) {
      setIsActiveProjectsTab(true);
    }
  }, [location.key, resetProjectTab]);

  useEffect(() => {
    setCurrentPage(1);
    clearSelection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActiveProjectsTab]);

  const columnsFor = isActiveProjectsTab ? activeColumns : deletedColumns;
  const headerData = columnsFor({
    isAdmin,
    selectAllHeader: selectAllColumn(selectAllChecked, handleHeaderCheckbox)
  });

  document.body.style.overflowX = "hidden"; // prevent page level scrolling, because the table is scrollable

  return (
    <ContentContainerNoSidebar contentContainerRef={contentContainerRef}>
      <h1 className={classes.pageTitle}>My TDM Plans</h1>
      <div className={classes.pageTabsDiv}>
        <span
          className={`${classes.pageTab}
                ${
                  isActiveProjectsTab
                    ? classes.activePageTab
                    : classes.inactivePageTab
                }
              `}
          onClick={() => setIsActiveProjectsTab(true)}
        >
          TDM Plans
        </span>
        <span
          className={`${classes.pageTab}
                ${
                  isActiveProjectsTab
                    ? classes.inactivePageTab
                    : classes.activePageTab
                }
              `}
          onClick={() => setIsActiveProjectsTab(false)}
        >
          Deleted TDM Plans
        </span>
      </div>
      <div className={classes.tabBody}>
        <div className={classes.tabContent}>
          <div className={classes.toolbarRow}>
            <div className={classes.toolbarMenu}>
              <MultiProjectToolbarMenu
                handleHideBoxes={handleHide}
                handleCsvModalOpen={handleCsvModalOpen}
                handleDeleteModalOpen={handleDeleteModalOpen}
                checkedProjectIds={checkedProjectIds}
                criteria={filterCriteria}
                checkedProjectsStatusData={checkedProjectsStatusData}
                isActiveProjectsTab={isActiveProjectsTab}
              />
            </div>

            <TableSearchField
              id="filterText"
              label="Search TDM Plans"
              placeholder="Search by TDM Plan Name, Development Project Name, Address, Alt No., Description"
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
              {!isActiveProjectsTab && (
                <Button
                  onClick={() => handleDeleteModalOpen()}
                  isDisplayed={true}
                  variant="primary"
                  disabled={!checkedProjectsStatusData.dateTrashed}
                >
                  Restore
                </Button>
              )}
            </div>
          </div>

          <ProjectsTable
            columns={headerData}
            tableClassName={
              isAdmin
                ? isActiveProjectsTab
                  ? classes.tableAdmin
                  : classes.tableAdminDeleted
                : isActiveProjectsTab
                  ? classes.table
                  : classes.tableDeleted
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
                {...rowActions}
                handleCheckboxChange={handleCheckboxChange}
                checkedProjectIds={checkedProjectIds}
                isAdmin={isAdmin}
                droOptions={droOptions}
                isActiveProjectsTab={isActiveProjectsTab}
              />
            )}
          />

          {modals}
        </div>
      </div>
    </ContentContainerNoSidebar>
  );
};

ProjectsPage.propTypes = {
  contentContainerRef: PropTypes.object
};

export default ProjectsPage;
