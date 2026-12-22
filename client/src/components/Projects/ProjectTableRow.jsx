import React, { useState, useEffect, useContext } from "react";
import { Link } from "react-router-dom";
import { createUseStyles, useTheme } from "react-jss";
import PropTypes from "prop-types";
import UserContext from "../../contexts/UserContext";
import Popup from "reactjs-popup";
import "reactjs-popup/dist/index.css";
import {
  MdVisibility,
  MdVisibilityOff,
  MdMoreVert,
  MdAdd,
  MdOutlineStickyNote2,
  MdLockOutline
} from "react-icons/md";
import { formatDate, formatId } from "../../helpers/util";
import ProjectContextMenu from "./ProjectContextMenu";
import ProjectSharingStatus from "./ProjectSharingStatus";
import PdfPrint from "../PdfPrint/PdfPrint";
import useCalculator from "../../hooks/useCalculator";
import usePrintOnDemand from "../../hooks/usePrintOnDemand";
import { ENABLE_UPDATE_TOTALS } from "../../helpers/Constants";
import AdminNotesModal from "../Modals/ActionProjectAdminNotes";
import WarningModal from "../Modals/WarningAdminNotesUnsavedChanges";
import { Td, TdExpandable } from "../UI/TableData";
import DROSelectionModal from "../Modals/DROSelectionModal";
import ChangeVersionModal from "../Modals/WarningChangeVersion";
import { useReplaceAriaAttribute } from "hooks/useReplaceAriaAttribute";
import CalculationsContext from "../../contexts/CalculationsContext";

const useStyles = createUseStyles(theme => ({
  actionIcons: {
    display: "flex",
    justifyContent: "space-around",
    width: "auto",
    "& button": {
      border: "none",
      backgroundColor: "transparent",
      "&:hover": {
        cursor: "pointer"
      }
    }
  },
  selectBox: {
    padding: "0.5em",
    border: "1px solid #ccc",
    borderRadius: "4px",
    fontSize: "14px"
  },
  adminNoteInput: {
    padding: "0.3em",
    marginRight: "0.5em",
    flexGrow: 1
  },
  saveButton: {
    padding: "0.3em 0.6em",
    marginRight: "0.3em",
    backgroundColor: "#4CAF50",
    color: "white",
    border: "none",
    borderRadius: "4px",
    cursor: "pointer",
    "&:disabled": {
      backgroundColor: "#a5d6a7",
      cursor: "not-allowed"
    }
  },
  cancelButton: {
    padding: "0.3em 0.6em",
    backgroundColor: theme.colorWhite,
    color: "white",
    border: "none",
    borderRadius: "4px",
    cursor: "pointer"
  },
  popover: {
    display: "flex",
    flexDirection: "column",
    listStyleType: "none",
    margin: 0,
    padding: 0,
    boxShadow:
      "10px 4px 8px 3px rgba(0,0,0,0.15), 0px 1px 3px 0px rgba(0,0,0,0.3)"
  }
}));

function useAdminNotesModal(project, onAdminNoteUpdate) {
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isNewNote, setIsNewNote] = useState(
    !project.adminNotes || project.adminNotes == ""
  );
  const [adminNotes, setAdminNotes] = useState(project.adminNotes || "");
  const [adminNotesModalOpen, setAdminNotesModalOpen] = useState(false);

  const handleAdminNotesModalOpen = () => {
    setAdminNotesModalOpen(true);
  };

  const textUpdated = () => {
    return adminNotes !== (project?.adminNotes || "");
  };

  const handleCancel = () => {
    if (adminNotes !== (project?.adminNotes || "")) {
      // User would lose changes on cancel, so show warning modal
      setShowWarningModal(true);
    } else {
      setIsEditing(false);
      setAdminNotesModalOpen(false);
    }
  };

  useEffect(() => {
    setAdminNotes(project.adminNotes || "");
  }, [project.adminNotes]);

  const handleSave = () => {
    onAdminNoteUpdate(project.id, adminNotes);
    setIsEditing(false);
    setAdminNotesModalOpen(false);
    setIsNewNote(!adminNotes);
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleConfirmDiscard = () => {
    setIsEditing(false);
    setAdminNotes(project.adminNotes || "");
    setAdminNotesModalOpen(false);
    setShowWarningModal(false);
  };

  const handleDoNotDiscard = () => {
    setIsEditing(true);
    setShowWarningModal(false);
  };

  return {
    showWarningModal,
    setShowWarningModal,
    isEditing,
    isNewNote,
    adminNotes,
    setAdminNotes,
    adminNotesModalOpen,
    setAdminNotesModalOpen,
    handleAdminNotesModalOpen,
    handleCancel,
    handleSave,
    handleEdit,
    handleConfirmDiscard,
    handleDoNotDiscard,
    textUpdated
  };
}
/* eslint-disable no-unused-vars */
const ProjectTableRow = ({
  project,
  handleCsvModalOpen,
  handleCopyModalOpen,
  handleDeleteModalOpen,
  handleSnapshotModalOpen,
  handleRenameSnapshotModalOpen,
  handleShareSnapshotModalOpen,
  handleSubmitModalOpen,
  handleHide,
  handleCheckboxChange,
  checkedProjectIds,
  droOptions,
  onDroChange,
  onAdminNoteUpdate,
  isActiveProjectsTab,
  handleProjectUpdate,
  idx,
  // rawRules,
  setTargetNotReachedModalOpen,
  isSubmittingSnapshot
}) => {
  const theme = useTheme();
  const classes = useStyles(theme);
  const userContext = useContext(UserContext);

  const loginId = userContext?.account?.id;
  const isAdmin = userContext?.account?.isAdmin || false;
  const [calculate] = useCalculator();
  const {
    showWarningModal,
    setShowWarningModal,
    isEditing,
    isNewNote,
    adminNotes,
    setAdminNotes,
    adminNotesModalOpen,
    handleAdminNotesModalOpen,
    handleCancel,
    handleSave,
    handleEdit,
    handleConfirmDiscard,
    handleDoNotDiscard,
    textUpdated
  } = useAdminNotesModal(project, onAdminNoteUpdate);

  const formInputs = JSON.parse(project.formInputs);
  const [projectRules, setProjectRules] = useState(null);
  const [selectedDro, setSelectedDro] = useState(project.droId || "");
  const [committedDro, setCommittedDro] = useState(project.droId || "");
  const [DROSelectionModalOpen, setDROSelectionModalOpen] = useState(false);
  const [changeVersionModalOpen, setChangeVersionModalOpen] = useState(false);
  const calculations = useContext(CalculationsContext);
  const loggedInUserName = `${userContext?.account?.lastName}, ${userContext?.account?.firstName}`;
  const name = `${project.lastName}, ${project.firstName}`;
  const isProjectNameAndUserName = name === loggedInUserName;
  const projectFirstNameLabel = isProjectNameAndUserName
    ? project.firstName + " (Me)"
    : project.firstName;

  const isDroCommitted = () => {
    return committedDro ? true : false;
  };

  useEffect(() => {
    const fetchCalculatedRules = async () => {
      try {
        const calculatedRules = await calculate(project);
        setProjectRules(calculatedRules);
      } catch (error) {
        console.error("Error calculating rules for project:", error);
      }
    };

    fetchCalculatedRules();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project]);

  useEffect(() => {
    setSelectedDro(project.droId || "");
  }, [project.droId, droOptions]);

  const handleConfirmButtonClick = () => {
    if (isSubmittingSnapshot.current) {
      handleDROSelection("ok");
      handleSubmitModalOpen(project);
    } else {
      handleDROSelection("ok");
    }
  };

  const handleDROSelectionModalOpen = () => {
    setDROSelectionModalOpen(true);
  };

  const handleDROModalOpenWithPreCheck = project => {
    if (project.earnedPoints >= project.targetPoints) {
      setDROSelectionModalOpen(true);
    } else {
      setTargetNotReachedModalOpen(true);
    }
  };

  const handleDROSelectionModalClose = () => {
    isSubmittingSnapshot.current = false;
    setSelectedDro(committedDro);
    setDROSelectionModalOpen(false);
  };

  const handleDROSelection = action => {
    if (action === "ok") {
      setCommittedDro(selectedDro);
    }
    setDROSelectionModalOpen(false);
  };

  const getDroNameById = id => {
    const dro = droOptions.find(d => String(d.id) === String(id));
    return dro ? dro.name : "N/A";
  };

  const {
    contentRef: printRef,
    isPrinting,
    handlePrint: handlePrintPdf
  } = usePrintOnDemand(
    {
      documentTitle: `Project_${project.name}_Report`,
      bodyClass: "printContainer",
      pageStyle: ".printContainer {overflow: hidden;}"
    },
    !!projectRules
  );

  const fallbackToBlank = value => {
    return value !== "undefined" ? value : "";
  };

  const dateSubmittedDisplay = () => {
    if (project.dateSubmitted) {
      return <span>{formatDate(project.dateSubmitted)}</span>;
    }
    return <span>{formatDate(project.dateSubmitted)}</span>;
  };

  // Trashed plans are permanently deleted 90 days after being trashed.
  const daysUntilPermanentDeletion = project.dateTrashed
    ? (new Date(project.dateTrashed).getTime() +
        90 * 24 * 60 * 60 * 1000 -
        Date.now()) /
      (1000 * 60 * 60 * 24)
    : null;

  const elementId = `context-menu-button-${project.id}`;
  const popupContentId = `popup-content-${elementId}`;
  useReplaceAriaAttribute({
    elementId,
    deps: [projectRules],
    attrToRemove: "aria-describedby",
    attrToAdd: "aria-controls",
    value: popupContentId
  });

  return (
    <tr key={project.id}>
      <Td>
        <label htmlFor={project.id + "-checkbox"} className="sr-only">
          Select TDM Plan {project.name}
        </label>
        <input
          id={project.id + "-checkbox"}
          style={{ height: "15px" }}
          type="checkbox"
          checked={checkedProjectIds.includes(project.id)}
          onChange={() => handleCheckboxChange(project.id)}
        />
      </Td>
      <Td align="center">
        {project.dateHidden ? (
          <MdVisibilityOff
            alt={`TDM Plan Is Hidden`}
            title={`TDM Plan is hidden`}
            style={{ width: "1em" }}
          />
        ) : (
          <MdVisibility
            alt={`TDM Plan Is Visible`}
            title={`TDM Plan is visible`}
            style={{ width: "1em" }}
          />
        )}
      </Td>
      <Td>
        <span style={{ display: "flex" }}>
          {project.dateSnapshotted ? "Snapshot" : "Draft"}{" "}
          {project.dateTrashed ? (
            <span
              style={{
                color: daysUntilPermanentDeletion <= 7 ? "red" : "gray"
              }}
            >
              &ensp;(
              {daysUntilPermanentDeletion >= 1
                ? `${Math.floor(daysUntilPermanentDeletion)} days`
                : "<1 day"}
              )
            </span>
          ) : null}
        </span>
      </Td>
      {isActiveProjectsTab && (
        <Td align="center">
          <ProjectSharingStatus
            project={project}
            loginId={loginId}
            onShare={handleShareSnapshotModalOpen}
          />
        </Td>
      )}
      <Td className={classes.td}>{formatId(project.id)}</Td>
      <TdExpandable>
        <Link to={`/calculation/1/${project.id}`}>{project.name}</Link>
      </TdExpandable>
      <TdExpandable>{project.projectName}</TdExpandable>
      <TdExpandable>{project.address}</TdExpandable>
      <TdExpandable>{fallbackToBlank(formInputs.VERSION_NO)}</TdExpandable>
      <TdExpandable>{`${project.lastName}, ${projectFirstNameLabel}`}</TdExpandable>
      <Td>{formatDate(project.dateCreated)}</Td>
      <Td>
        <span>{formatDate(project.dateModified)}</span>
      </Td>
      {!isActiveProjectsTab && (
        <Td>
          <span>{formatDate(project.dateTrashed)}</span>
        </Td>
      )}
      <Td>{dateSubmittedDisplay()}</Td>
      {/* DRO Column */}
      <Td style={{ overflow: "visible" }}>
        {/* Dro is editable if user is an admin OR user is the author and project is not submitted */}
        {droOptions.length > 0 &&
        (isAdmin || (project.loginId === loginId && !project.dateSubmitted)) ? (
          <div style={{ width: "100px" }}>
            {!committedDro ? (
              <MdAdd
                onClick={handleDROSelectionModalOpen}
                style={{
                  cursor: "pointer"
                }}
              />
            ) : (
              <span
                onClick={handleDROSelectionModalOpen}
                style={{
                  color: "#0000FF",
                  textDecoration: "underline",
                  cursor: "pointer"
                }}
              >
                {getDroNameById(committedDro)}
              </span>
            )}

            <DROSelectionModal
              mounted={DROSelectionModalOpen}
              onClose={handleDROSelectionModalClose}
              onConfirm={handleConfirmButtonClick}
              selectedDro={selectedDro}
              droOptions={droOptions}
              onChange={e => {
                const newDroId = e.target.value;
                setSelectedDro(newDroId);
                onDroChange(project.id, newDroId);
              }}
            />
          </div>
        ) : (
          <span>{project.droName}</span>
        )}
      </Td>
      {isAdmin && (
        <Td>
          <button
            onClick={handleAdminNotesModalOpen}
            style={{
              marginLeft: "auto",
              marginRight: "auto",
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
              display: "flex",
              alignItems: "center"
            }}
            title={adminNotes ? "Edit Note" : "Add Note"}
          >
            {adminNotes ? <MdOutlineStickyNote2 /> : <MdAdd />}
          </button>
          <AdminNotesModal
            key="admin-notes-modal"
            mounted={adminNotesModalOpen}
            adminNotes={adminNotes}
            setAdminNotes={setAdminNotes}
            onCancel={handleCancel}
            onSave={handleSave}
            handleEdit={handleEdit}
            isEditing={isEditing}
            isNewNote={isNewNote}
            textUpdated={textUpdated}
          />
        </Td>
      )}
      {isAdmin && (
        <WarningModal
          key="warning-modal"
          mounted={showWarningModal}
          handleConfirmDiscard={handleConfirmDiscard}
          handleDoNotDiscard={handleDoNotDiscard}
        />
      )}
      {isAdmin && (
        <Td>
          <span>
            {project.dateModifiedAdmin
              ? formatDate(project.dateModifiedAdmin)
              : "N/A"}
          </span>
        </Td>
      )}
      {isAdmin ? (
        <Td>
          <span
            onClick={() => {
              if (!project.dateInvoicePaid) {
                setChangeVersionModalOpen(true);
              }
            }}
            style={
              !project.dateInvoicePaid
                ? {
                    color: "#0000FF",
                    textDecoration: "underline",
                    cursor: "pointer",
                    marginLeft: "2rem"
                  }
                : { marginLeft: "2rem" }
            }
          >
            {calculations?.[project.calculationId]?.version || "Beta"}{" "}
            {project.dateInvoicePaid || project.isCalculationIdOverride ? (
              <MdLockOutline
                alt={`Program Guidelines Version is Locked`}
                title={`Program Guidelines Version is Locked`}
                style={{ width: "1em" }}
              />
            ) : (
              ""
            )}
          </span>
          <ChangeVersionModal
            isModalOpen={changeVersionModalOpen}
            cancel={() => setChangeVersionModalOpen(false)}
            close={() => {
              setChangeVersionModalOpen(false);
              handleProjectUpdate();
            }}
            project={project}
            droOptions={droOptions}
          />
        </Td>
      ) : (
        <Td>
          <span>
            {calculations?.[project.calculationId]?.version || "Beta"}
          </span>
        </Td>
      )}
      <td className={classes.actionIcons}>
        {projectRules && (
          <div>
            <Popup
              contentStyle={{ width: "238px" }}
              className={classes.popover}
              trigger={
                <button aria-label="context menu button" id={elementId}>
                  <MdMoreVert
                    aria-hidden="true"
                    alt={`Show project context menu`}
                  />
                </button>
              }
              position="left center"
              offsetX={-10}
              on="hover"
              arrow={true}
            >
              {close => (
                <ProjectContextMenu
                  ariaControlsId={popupContentId}
                  project={project}
                  closeMenu={close}
                  handleCsvModalOpen={ev => handleCsvModalOpen(ev, project)}
                  handleCopyModalOpen={handleCopyModalOpen}
                  handleDeleteModalOpen={handleDeleteModalOpen}
                  handlePrintPdf={handlePrintPdf}
                  handleSnapshotModalOpen={handleSnapshotModalOpen}
                  handleRenameSnapshotModalOpen={handleRenameSnapshotModalOpen}
                  handleShareSnapshotModalOpen={handleShareSnapshotModalOpen}
                  handleSubmitModalOpen={handleSubmitModalOpen}
                  handleDROModalOpenWithPreCheck={
                    handleDROModalOpenWithPreCheck
                  }
                  handleHide={handleHide}
                  isDroCommitted={isDroCommitted}
                  isSubmittingSnapshot={isSubmittingSnapshot}
                />
              )}
            </Popup>
            {isPrinting && (
              <div style={{ display: "none" }}>
                <PdfPrint
                  ref={printRef}
                  rules={projectRules}
                  project={project}
                />
              </div>
            )}
          </div>
        )}
      </td>
      {ENABLE_UPDATE_TOTALS ? (
        <Td>
          <span>{`${project.targetPoints}/${project.earnedPoints}/${project.projectLevel}`}</span>
        </Td>
      ) : null}
    </tr>
  );
};
/* eslint-enable no-unused-vars */

ProjectTableRow.propTypes = {
  project: PropTypes.any,
  handleCsvModalOpen: PropTypes.func.isRequired,
  handleCopyModalOpen: PropTypes.func.isRequired,
  handleDeleteModalOpen: PropTypes.func.isRequired,
  handleSnapshotModalOpen: PropTypes.func.isRequired,
  handleRenameSnapshotModalOpen: PropTypes.func.isRequired,
  handleShareSnapshotModalOpen: PropTypes.func.isRequired,
  handleSubmitModalOpen: PropTypes.func.isRequired,
  handleHide: PropTypes.func.isRequired,
  handleCheckboxChange: PropTypes.func.isRequired,
  handleDROSelectionModalOpen: PropTypes.func,
  checkedProjectIds: PropTypes.arrayOf(PropTypes.number).isRequired,
  droOptions: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number.isRequired,
      name: PropTypes.string.isRequired
    })
  ).isRequired,
  onDroChange: PropTypes.func.isRequired,
  onAdminNoteUpdate: PropTypes.func.isRequired,
  isActiveProjectsTab: PropTypes.bool.isRequired,
  handleProjectUpdate: PropTypes.func.isRequired,
  idx: PropTypes.number,
  // rawRules: PropTypes.any,
  setTargetNotReachedModalOpen: PropTypes.func.isRequired,
  isSubmittingSnapshot: PropTypes.object.isRequired
};

export default ProjectTableRow;
