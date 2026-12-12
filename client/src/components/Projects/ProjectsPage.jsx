import React, { useState, useContext, useEffect, useRef } from "react";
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
import * as projectService from "../../services/project.service";
import * as projectShareService from "../../services/projectShare.service";
import * as projectResultService from "../../services/projectResult.service";
import SnapshotProjectModal from "../Modals/ActionProjectSnapshot";
import RenameSnapshotModal from "../Modals/ActionSnapshotRename";
import ShareSnapshotModal from "../Modals/ActionSnapshotShare";
import WarningSnapshotSubmit from "../Modals/WarningSnapshotSubmit";
import SubmitProjectTypeModal from "../Modals/SubmitProjectTypeModal";
import InfoTargetNotReached from "../Modals/InfoTargetNotReached";
import WarningProjectDelete from "../Modals/WarningProjectDelete";
import CopyProjectModal from "../Modals/ActionProjectCopy";
import CsvModal from "../Modals/ActionProjectsCsv";
import ProjectTableRow from "./ProjectTableRow";
import MultiProjectToolbarMenu from "./MultiProjectToolbarMenu";
import Button from "../Button/Button";
import {
  loadViewPreferences,
  saveViewPreferences
} from "./projectViewPreferences";
import InfoSnapshotSubmit from "components/Modals/InfoSnapshotSubmitted";
import { fetchDroOptions } from "helpers/FetchDroOptions";
import useProjectsTable from "./useProjectsTable";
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
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [snapshotModalOpen, setSnapshotModalOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [submitProjectTypeModalOpen, setSubmitProjectTypeModalOpen] =
    useState(false);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [targetNotReachedModalOpen, setTargetNotReachedModalOpen] =
    useState(false);
  const [renameSnapshotModalOpen, setRenameSnapshotModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [shareSnapshotModalOpen, setShareSnapshotModalOpen] = useState(false);
  // When a modal is activated from the kebab menu, selectedProject is set to the project associated with the row.
  // Otherwise, selectedProject should be null, so the operation will
  const [selectedProject, setSelectedProject] = useState(null);
  const [droOptions, setDroOptions] = useState([]);
  const [isActiveProjectsTab, setIsActiveProjectsTab] = useState(true);
  const activeTab = isActiveProjectsTab ? "active" : "deleted";
  const { getProjects } = useProject();
  const isAdmin = userContext.account?.isAdmin || false;
  const loginId = userContext.account?.id || null;
  const isSubmittingSnapshot = useRef(false);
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
    setPreferences: changes => updateViewPreferences(changes),
    calculations
  });
  const {
    filterCriteria,
    handleFilterTextChange,
    resetFiltersSort,
    isFilterSortUnchanged,
    sortedProjects,
    setCurrentPage,
    checkedProjectIds,
    setCheckedProjectIds,
    checkedProjects: getCheckedProjects,
    checkedProjectsStatusData,
    setSelectAllChecked,
    handleCheckboxChange,
    handleHeaderCheckbox,
    selectAllChecked
  } = table;

  const selectedProjectName = (() => {
    if (!selectedProject || !selectedProject.formInputs) {
      return "";
    }
    const projectFormInputsAsJson = JSON.parse(selectedProject.formInputs);
    return projectFormInputsAsJson.PROJECT_NAME || "";
  })();

  const handleCopyModalOpen = project => {
    if (project) {
      setSelectedProject(project);
    }
    setCopyModalOpen(true);
  };

  const updateProjects = async () => {
    const projects = await getProjects();
    setProjects(projects);
  };

  useEffect(() => {
    if (resetProjectTab) {
      setIsActiveProjectsTab(true);
    }
  }, [location.key, resetProjectTab]);

  useEffect(() => {
    setCurrentPage(1);
    setCheckedProjectIds([]);
    setSelectAllChecked(false);
  }, [isActiveProjectsTab]);

  const handleCopyModalClose = async (action, newProjectName) => {
    if (action === "ok") {
      // When the pre-computed columns (targetPoints, earnedPoints and projectLevell)
      // have not actually been pre-computed, we need to force their computation
      // and
      // store the result to the db  before proceeding.
      if (!selectedProject.targetPoints && selectedProject.targetPoints !== 0) {
        await projectResultService.populateTargetPoints(selectedProject.id);
      }
      const projectFormInputsAsJson = {
        ...JSON.parse(selectedProject.formInputs),
        PROJECT_NAME: newProjectName
      };
      // Re-fetch project data, in case changes were made between the time the db
      // was queried for projects and the execution of this operation.
      const { data } = await projectService.getById(selectedProject.id);
      const newProject = {
        ...data,
        name: newProjectName,
        projectName: data.projectName || "",
        address: data.address || "",
        description: data.description || "",
        loginId: loginId,
        name: newProjectName,
        formInputs: JSON.stringify(projectFormInputsAsJson)
      };
      try {
        await projectService.post(newProject);
        await updateProjects();
      } catch (err) {
        handleError(err);
      }
    }
    setCopyModalOpen(false);
    setSelectedProject(null);
  };

  const handleDeleteModalOpen = project => {
    // setSelectedProject(checkedProjectIds.length ? null : project);
    setSelectedProject(project || null);
    setDeleteModalOpen(true);
  };

  const handleDeleteModalClose = async (action, projectShares = []) => {
    if (action === "ok") {
      const projectIDs = selectedProject
        ? [selectedProject.id]
        : checkedProjectIds;
      const dateTrashed = selectedProject
        ? !selectedProject.dateTrashed
        : !checkedProjectsStatusData.dateTrashed;

      try {
        if (dateTrashed) {
          await Promise.all(
            projectShares.map(projectShare =>
              projectShareService.del(projectShare.id)
            )
          );
        }
        await projectService.trash(projectIDs, dateTrashed);
        await updateProjects();
      } catch (err) {
        handleError(err);
      }
    }
    setDeleteModalOpen(false);
    setSelectedProject(null);
    setCheckedProjectIds([]);
    setSelectAllChecked(false);
  };

  const handleCsvModalOpen = project => {
    // project should be null if invoked from the MultiProjectToolbarMenu.
    // If invoked from the kebab menu, it will be the project associated with the row.
    setSelectedProject(project || null);
    setCsvModalOpen(true);
  };

  const handleCsvModalClose = async () => {
    setCsvModalOpen(false);
    setSelectedProject(null);
  };

  const handleSnapshotModalOpen = project => {
    setSelectedProject(project);
    setSnapshotModalOpen(true);
  };

  const handleSnapshotModalClose = async (action, newProjectName) => {
    if (action === "ok") {
      try {
        await projectService.snapshot({
          id: selectedProject.id,
          name: newProjectName
        });
        await updateProjects();
      } catch (err) {
        handleError(err);
      }
    }
    setSnapshotModalOpen(false);
    setSelectedProject(null);
  };

  const handleSubmitModalOpen = project => {
    // In the Submission Process, this is the first of three modals
    setSelectedProject(project);
    if (project.earnedPoints >= project.targetPoints) {
      setSubmitModalOpen(true);
    } else {
      setTargetNotReachedModalOpen(true);
    }
  };

  const handleSubmitModalClose = async action => {
    isSubmittingSnapshot.current = false;
    if (action === "ok") {
      // Proceed to the second modal.
      // selectedProject should still be set.
      setSubmitProjectTypeModalOpen(true);
    } else {
      setSelectedProject(null);
    }
    setSubmitModalOpen(false);
  };

  const handleSubmitProjectTypeModalClose = async action => {
    if (action === "ok") {
      // Proceed to the third modal, which just confirms the submission.
      // selectedProject should still be set
      setSuccessModalOpen(true);
      await updateProjects();
    } else {
      setSelectedProject(null);
    }
    setSubmitProjectTypeModalOpen(false);
  };

  const handleSuccessModalClose = () => {
    isSubmittingSnapshot.current = false;
    setSuccessModalOpen(false);
    setSelectedProject(null);
  };

  const handleRenameSnapshotModalOpen = project => {
    setSelectedProject(project);
    setRenameSnapshotModalOpen(true);
  };

  const handleRenameSnapshotModalClose = async (action, newProjectName) => {
    if (action === "ok") {
      try {
        await projectService.renameSnapshot({
          id: selectedProject.id,
          name: newProjectName
        });
        await updateProjects();
        setSelectedProject(null);
      } catch (err) {
        handleError(err);
      }
    }
    setRenameSnapshotModalOpen(false);
    setSelectedProject(null);
  };

  const handleShareSnapshotModalOpen = project => {
    setSelectedProject(project);
    setShareSnapshotModalOpen(true);
  };

  const handleShareSnapshotModalClose = async () => {
    setShareSnapshotModalOpen(false);
    setSelectedProject(null);
    try {
      await updateProjects();
    } catch (error) {
      handleError(error);
    }
  };

  const handleHide = async project => {
    try {
      setSelectedProject(project || null);

      const projectIDs =
        checkedProjectIds.length > 0 ? checkedProjectIds : [project.id];
      const dateHidden =
        checkedProjectIds.length > 0
          ? !checkedProjectsStatusData.dateHidden
          : !project.dateHidden;

      await projectService.hide(projectIDs, dateHidden);
      await updateProjects();
    } catch (err) {
      console.error(err);
    }

    setSelectedProject(null);
    setCheckedProjectIds([]);
    setSelectAllChecked(false);
  };

  const updateViewPreferences = changes => {
    setViewPreferences(previous => ({
      ...previous,
      [activeTab]: { ...previous[activeTab], ...changes }
    }));
  };

  const handleDroChange = async (projectId, newDroId) => {
    try {
      const updatedDroId = newDroId === "" ? null : newDroId;
      await projectService.updateDroId(projectId, updatedDroId);
      await updateProjects();
    } catch (error) {
      console.error("Error updating DRO ID:", error);
    }
  };

  const handleAdminNoteUpdate = async (projectId, newAdminNote) => {
    try {
      await projectService.updateAdminNotes(projectId, newAdminNote);
      await updateProjects();
    } catch (error) {
      console.error("Error updating admin notes:", error);
    }
  };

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
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-start"
          }}
        >
          <div className={classes.toolbarRow}>
            <div style={{ flexBasis: "33%" }}>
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
                handleCsvModalOpen={handleCsvModalOpen}
                handleCopyModalOpen={handleCopyModalOpen}
                handleDeleteModalOpen={handleDeleteModalOpen}
                handleSnapshotModalOpen={handleSnapshotModalOpen}
                handleRenameSnapshotModalOpen={handleRenameSnapshotModalOpen}
                handleShareSnapshotModalOpen={handleShareSnapshotModalOpen}
                handleSubmitModalOpen={handleSubmitModalOpen}
                handleHide={handleHide}
                handleCheckboxChange={handleCheckboxChange}
                checkedProjectIds={checkedProjectIds}
                isAdmin={isAdmin}
                droOptions={droOptions}
                onDroChange={handleDroChange}
                onAdminNoteUpdate={handleAdminNoteUpdate}
                isActiveProjectsTab={isActiveProjectsTab}
                handleProjectUpdate={updateProjects}
                setTargetNotReachedModalOpen={setTargetNotReachedModalOpen}
                isSubmittingSnapshot={isSubmittingSnapshot}
              />
            )}
          />

          {(selectedProject || checkedProjectsStatusData) && (
            <>
              <CsvModal
                mounted={csvModalOpen}
                onClose={handleCsvModalClose}
                project={selectedProject}
                projects={projects}
                filteredProjects={sortedProjects}
                checkedProjects={getCheckedProjects}
              />
              <CopyProjectModal
                mounted={copyModalOpen}
                onClose={handleCopyModalClose}
                selectedProjectName={selectedProjectName}
              />
              <WarningProjectDelete
                mounted={deleteModalOpen}
                onClose={handleDeleteModalClose}
                project={selectedProject || checkedProjectsStatusData}
                projects={
                  selectedProject ? [selectedProject] : getCheckedProjects
                }
              />
              <SnapshotProjectModal
                mounted={snapshotModalOpen}
                onClose={handleSnapshotModalClose}
                selectedProjectName={selectedProjectName}
              />
              <RenameSnapshotModal
                mounted={renameSnapshotModalOpen}
                onClose={handleRenameSnapshotModalClose}
                selectedProjectName={selectedProjectName}
              />
              <ShareSnapshotModal
                mounted={shareSnapshotModalOpen}
                onClose={handleShareSnapshotModalClose}
                project={selectedProject}
              />
              <WarningSnapshotSubmit
                mounted={submitModalOpen}
                onClose={handleSubmitModalClose}
                project={selectedProject}
              />
              <SubmitProjectTypeModal
                mounted={submitProjectTypeModalOpen}
                onClose={handleSubmitProjectTypeModalClose}
                project={selectedProject}
              />
              <InfoSnapshotSubmit
                mounted={successModalOpen}
                onClose={handleSuccessModalClose}
                project={selectedProject}
              />
              <InfoTargetNotReached
                mounted={targetNotReachedModalOpen}
                onClose={() => setTargetNotReachedModalOpen(false)}
                project={selectedProject}
              />
            </>
          )}
        </div>
      </div>
    </ContentContainerNoSidebar>
  );
};

ProjectsPage.propTypes = {
  contentContainerRef: PropTypes.object
};

export default ProjectsPage;
