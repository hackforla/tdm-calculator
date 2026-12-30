import React, { useContext } from "react";
import { createUseStyles, useTheme } from "react-jss";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import UserContext from "../../contexts/UserContext";
import CalculationsContext from "../../contexts/CalculationsContext";
import * as projectService from "../../services/project.service";
import "reactjs-popup/dist/index.css";
import {
  MdAdd,
  MdOutlineStickyNote2,
  MdCancel,
  MdCheck,
  MdCheckCircle,
  MdEdit,
  MdList,
  MdLockOutline
} from "react-icons/md";
import { formatDate, formatId } from "../../helpers/util";
import AdminNotesModal from "../Modals/ActionProjectAdminNotes";
import ActionManageSubmission from "../Modals/ActionManageSubmission";
import WarningModal from "../Modals/WarningAdminNotesUnsavedChanges";
import InfoSubmissionLog from "../Modals/InfoSubmissionLog";
import { Td, TdExpandable } from "../UI/TableData";
import ChangeVersionModal from "../Modals/WarningChangeVersion";
import { dros } from "../../helpers/Constants";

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

const useStyles = createUseStyles(theme => ({
  actionIcon: { cursor: "pointer" },
  targetPointsNotMet: { color: theme.colorError },
  targetPointsMet: { color: theme.colorPrimary }
}));

const SubmissionTableRow = ({
  project,
  onAdminNoteUpdate,
  assigneeList,
  onStatusUpdate
}) => {
  const theme = useTheme();
  const classes = useStyles(theme);
  const userContext = useContext(UserContext);
  const loggedInUserName = `${userContext?.account?.lastName}, ${userContext?.account?.firstName}`;
  const calculations = useContext(CalculationsContext);
  const [changeVersionModalOpen, setChangeVersionModalOpen] = useState(false);

  const {
    showWarningModal,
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
  const [actionManageSubmissionOpen, setActionManageSubmissionOpen] =
    useState(false);
  const [infoSubmissionLogOpen, setInfoSubmissionLogOpen] = useState(false);
  const [projectLog, setProjectLog] = useState();

  const handleActionManageSubmissionOpen = () => {
    setActionManageSubmissionOpen(true);
  };

  const handleActionManageSubmissionClose = project => {
    if (project) {
      onStatusUpdate();
    }
    setActionManageSubmissionOpen(false);
  };

  const handleInfoSubmissionLogOpen = async () => {
    const resp = await projectService.getSubmissionLogByProjectId(project.id);
    const projectLog = resp.data;
    for (let i = projectLog.length - 1; i >= 0; i--) {
      const log = projectLog[i];
      const prev =
        i === projectLog.length - 1 ? projectLog[i] : projectLog[i + 1];
      log.assignee = log.assignedLastName
        ? `${log.assignedLastName}, ${log.assignedFirstName}`
        : "-";
      log.statusChangedBy = log.statusLastName
        ? `${log.statusLastName}, ${log.statusFirstName}`
        : "-";

      log.droNameChanged = log.droName !== prev.droName;
      log.assigneeChanged = log.assignee !== prev.assignee;
      log.dateAssignedChanged = log.dateAssigned !== prev.dateAssigned;
      log.invoiceStatusChanged =
        log.invoiceStatusName !== prev.invoiceStatusName;
      log.dateInvoicePaidChanged = log.dateInvoicePaid !== prev.dateInvoicePaid;
      log.onHoldChanged = log.onHold !== prev.onHold;
      log.approvalStatusNameChanged =
        log.approvalStatusName !== prev.approvalStatusName;
      log.adminNotesChanged = log.adminNotes !== prev.adminNotes;
      log.dateCoOChanged = log.dateCoO != prev.dateCoO;
    }
    setProjectLog(projectLog);

    setInfoSubmissionLogOpen(true);
  };

  const handleInfoSubmissionLogClose = () => {
    setInfoSubmissionLogOpen(false);
  };

  return (
    <tr key={project.id}>
      <Td>
        <MdEdit
          className={classes.actionIcon}
          onClick={handleActionManageSubmissionOpen}
        />
      </Td>
      <Td>
        <MdList
          className={classes.actionIcon}
          onClick={handleInfoSubmissionLogOpen}
        />
      </Td>
      <Td>{formatId(project.id)}</Td>
      <TdExpandable>
        <Link to={`/calculation/1/${project.id}`}>{project.name}</Link>
      </TdExpandable>
      <TdExpandable>
        <Link to={`/calculation/1/${project.id}`}>{project.projectName}</Link>
      </TdExpandable>
      <Td>
        {project.author === loggedInUserName
          ? `${project.author} (Me)`
          : project.author}
      </Td>
      <Td align="center">{project.projectLevel}</Td>
      <Td>{project.invoiceNumber}</Td>
      <Td>{project.droName}</Td>
      <Td>{formatDate(project.dateSubmitted)}</Td>
      <TdExpandable>
        {project.assignee === loggedInUserName
          ? `${project.assignee} (Me)`
          : project.assignee}
      </TdExpandable>
      <Td>{formatDate(project.dateAssigned)}</Td>
      <Td>{project.invoiceStatusName}</Td>
      <Td>{formatDate(project.dateInvoicePaid)}</Td>
      <Td align="center">{project.onHold ? <MdCheck /> : ""}</Td>
      <Td>{project.approvalStatusName}</Td>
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
      <Td>{formatDate(project.dateCoO)}</Td>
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
          {calculations[project.calculationId].version || "Beta"}{" "}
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
            // Reload the list so the row shows the new version and level
            onStatusUpdate();
          }}
          project={project}
          droOptions={dros}
        />
      </Td>
      <Td align="center">
        <span>
          {project.targetPointsMet ? (
            <MdCheckCircle className={classes.targetPointsMet} />
          ) : (
            <MdCancel className={classes.targetPointsNotMet} />
          )}
        </span>
      </Td>
      <WarningModal
        key="warning-modal"
        mounted={showWarningModal}
        handleConfirmDiscard={handleConfirmDiscard}
        handleDoNotDiscard={handleDoNotDiscard}
      />
      <ActionManageSubmission
        key="action-manage-submission"
        mounted={actionManageSubmissionOpen}
        onClose={handleActionManageSubmissionClose}
        project={project}
        assigneeList={assigneeList}
      />
      <InfoSubmissionLog
        key="info-submission-log"
        mounted={infoSubmissionLogOpen}
        onClose={handleInfoSubmissionLogClose}
        project={project}
        projectLog={projectLog}
      />
    </tr>
  );
};

SubmissionTableRow.propTypes = {
  project: PropTypes.any,
  onAdminNoteUpdate: PropTypes.func.isRequired,
  assigneeList: PropTypes.array,
  onStatusUpdate: PropTypes.func
};

export default SubmissionTableRow;
