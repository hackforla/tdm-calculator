import React from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { MdCheck } from "react-icons/md";
import { formatDate, formatId } from "../../helpers/util";
import { Td, TdExpandable } from "../UI/TableData";

// One row of the Submissions table. The cells follow SUBMISSIONS_COLUMNS in
// SubmissionsPage.jsx.
const SubmissionRow = ({ project, calculations, loggedInUserName }) => (
  <tr style={{ background: project.dateTrashed ? "#ffdcdc" : "" }}>
    <Td>{formatId(project.id)}</Td>
    <TdExpandable>
      <Link to={`/calculation/1/${project.id}`}>{project.name}</Link>
    </TdExpandable>
    <TdExpandable>{project.projectName}</TdExpandable>
    <TdExpandable>{project.address}</TdExpandable>
    <TdExpandable>{project.alternative}</TdExpandable>
    <Td>{formatDate(project.dateCreated)}</Td>
    <Td>{formatDate(project.dateModified)}</Td>
    <Td>{formatDate(project.dateSubmitted)}</Td>
    <Td>{formatDate(project.dateStatus)}</Td>
    <Td align="center">{project.projectLevel}</Td>
    <Td>{project.droName}</Td>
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
    <Td>{formatDate(project.dateCoO)}</Td>
    <Td align="center">
      {calculations?.[project.calculationId]?.version || "Beta"}
    </Td>
  </tr>
);

SubmissionRow.propTypes = {
  project: PropTypes.object.isRequired,
  calculations: PropTypes.any,
  loggedInUserName: PropTypes.string
};

export default SubmissionRow;
