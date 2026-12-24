// Third-party libraries
import React from "react";
import PropTypes from "prop-types";
import Popup from "reactjs-popup";
import "reactjs-popup/dist/index.css";
import { MdCheck, MdMoreVert } from "react-icons/md";
import { formatDate } from "helpers/util";
import { Td, TdExpandable } from "../UI/TableData";

// Internal hooks
import { useReplaceAriaAttribute } from "hooks/useReplaceAriaAttribute";

// Local components
import RolesContextMenu from "./RolesContextMenu";

const RolesTableRow = ({
  account,
  index,
  classes,
  loggedInUserId,
  onInputChange,
  handleArchiveUser,
  isHovered,
  setHoveredRow
}) => {
  const elementId = `context-menu-button-${account?.id}`;
  const popupContentId = `popup-content-${elementId}`;

  useReplaceAriaAttribute({
    elementId,
    attrToRemove: "aria-describedby",
    attrToAdd: "aria-controls",
    value: popupContentId
  });

  const optionsDisabled =
    account?.isSecurityAdmin || account?.id === loggedInUserId;

  const userFullName =
    `${account?.firstName || ""} ${account?.lastName || ""}`.trim();

  const row = `row ${index + 1}`;

  return (
    <tr className={isHovered ? classes.hoveredRow : ""}>
      <TdExpandable className={classes.td}>{account.email}</TdExpandable>
      <TdExpandable
        className={classes.td}
      >{`${account.lastName}, ${account.firstName}`}</TdExpandable>
      <Td className={classes.tdCenter}>{account?.numberOfProjects || "0"}</Td>
      <Td className={classes.tdCenter}>
        {account?.numberOfSubmissions || "0"}
      </Td>
      <Td className={classes.tdCenter}>
        <input
          type="checkbox"
          value={true}
          checked={account.isAdmin}
          onChange={e => onInputChange(e, account, "isAdmin")}
          name={`isAdmin ${row} ${account.lastName}, ${account.firstName}`}
          aria-label={`Toggle Admin role for ${userFullName || account?.email}`}
        />
      </Td>
      <Td className={classes.tdCenter}>
        <input
          type="checkbox"
          value={true}
          checked={account.isSecurityAdmin}
          onChange={e => onInputChange(e, account, "isSecurityAdmin")}
          name={`isSecurityAdmin ${row} ${account.lastName}, ${account.firstName}`}
          aria-label={`Toggle Security Admin role for ${
            userFullName || account?.email
          }`}
        />
      </Td>
      <Td className={classes.tdCenter}>
        <input
          type="checkbox"
          value={true}
          checked={account.isDro}
          onChange={e => onInputChange(e, account, "isDro")}
          name={`isDro ${row} ${account.lastName}, ${account.firstName}`}
          aria-label={`Toggle Development Review Office role for ${
            userFullName || account?.email
          }`}
        />
      </Td>
      <Td className={classes.tdCenter}>
        {account.emailConfirmed ? <MdCheck alt="Email confirmed" /> : ""}
      </Td>
      <Td className={classes.td}>{formatDate(account.dateCreated)}</Td>
      <Td className={classes.td}>{formatDate(account.lastLoginDate)}</Td>
      <Td className={classes.tdCenter}>
        <Popup
          trigger={
            <button
              className={`${classes.optionsButton} ${
                optionsDisabled ? classes.disabledOptionsButton : ""
              }`}
              disabled={optionsDisabled}
              id={elementId}
              aria-label={`Options for ${account?.email}`}
            >
              <MdMoreVert alt={`Options for ${account?.email}`} />
            </button>
          }
          position="bottom center"
          offsetX={-100}
          on="click"
          closeOnDocumentClick
          arrow={false}
          onOpen={() => setHoveredRow(account?.id)}
          onClose={() => setHoveredRow(null)}
        >
          <div className={classes.popupContent} id={popupContentId}>
            <RolesContextMenu
              user={account}
              handleArchiveUser={handleArchiveUser}
            />
          </div>
        </Popup>
      </Td>
    </tr>
  );
};

RolesTableRow.propTypes = {
  account: PropTypes.object.isRequired,
  index: PropTypes.object.isRequired,
  classes: PropTypes.object.isRequired,
  loggedInUserId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  onInputChange: PropTypes.func.isRequired,
  handleArchiveUser: PropTypes.func.isRequired,
  isHovered: PropTypes.bool,
  setHoveredRow: PropTypes.func.isRequired
};

export default RolesTableRow;
