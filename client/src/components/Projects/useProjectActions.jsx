import React, { useState, useRef } from "react";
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
import InfoSnapshotSubmit from "../Modals/InfoSnapshotSubmitted";

// The actions available on My TDM Plans rows and the toolbar, and the dialogs
// they open. Each tab calls this hook with its own table state.
//
// trashMode: "trash" (Active tab) moves plans to the trash, first deleting
//            their shares; "restore" (Deleted tab) takes them out of the trash.
const useProjectActions = ({
  projects,
  updateProjects,
  handleError,
  loginId,
  table,
  trashMode
}) => {
  const {
    checkedProjectIds,
    checkedProjects,
    checkedProjectsStatusData,
    sortedProjects,
    clearSelection
  } = table;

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
  // When a modal is opened from a row's menu, selectedProject is that row's
  // project. When it is opened from the toolbar, selectedProject is null and
  // the operation applies to the checked projects.
  const [selectedProject, setSelectedProject] = useState(null);
  const isSubmittingSnapshot = useRef(false);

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

  const handleCopyModalClose = async (action, newProjectName) => {
    if (action === "ok") {
      // When the pre-computed columns (targetPoints, earnedPoints and projectLevel)
      // have not actually been pre-computed, we need to force their computation
      // and store the result to the db before proceeding.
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
    setSelectedProject(project || null);
    setDeleteModalOpen(true);
  };

  const handleDeleteModalClose = async (action, projectShares = []) => {
    if (action === "ok") {
      const projectIDs = selectedProject
        ? [selectedProject.id]
        : checkedProjectIds;
      const trash = trashMode === "trash";

      try {
        if (trash) {
          await Promise.all(
            projectShares.map(projectShare =>
              projectShareService.del(projectShare.id)
            )
          );
        }
        await projectService.trash(projectIDs, trash);
        await updateProjects();
      } catch (err) {
        handleError(err);
      }
    }
    setDeleteModalOpen(false);
    setSelectedProject(null);
    clearSelection();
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
    clearSelection();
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

  // Props for ProjectTableRow
  const rowActions = {
    handleCsvModalOpen,
    handleCopyModalOpen,
    handleDeleteModalOpen,
    handleSnapshotModalOpen,
    handleRenameSnapshotModalOpen,
    handleShareSnapshotModalOpen,
    handleSubmitModalOpen,
    handleHide,
    onDroChange: handleDroChange,
    onAdminNoteUpdate: handleAdminNoteUpdate,
    handleProjectUpdate: updateProjects,
    setTargetNotReachedModalOpen,
    isSubmittingSnapshot
  };

  const modals = (
    <>
      <CsvModal
        mounted={csvModalOpen}
        onClose={handleCsvModalClose}
        project={selectedProject}
        projects={projects}
        filteredProjects={sortedProjects}
        checkedProjects={checkedProjects}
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
        projects={selectedProject ? [selectedProject] : checkedProjects}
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
  );

  return {
    rowActions,
    handleHide,
    handleCsvModalOpen,
    handleDeleteModalOpen,
    modals
  };
};

export default useProjectActions;
