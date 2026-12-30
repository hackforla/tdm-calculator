// Third-party libraries
import React from "react";
import PropTypes from "prop-types";
import { useTheme } from "react-jss";
import Popup from "reactjs-popup";
import "reactjs-popup/dist/index.css";
import { MdCheck, MdMoreVert } from "react-icons/md";
import { formatDate } from "helpers/util";
import { Td, TdExpandable } from "../UI/TableData";

// Internal hooks
import { useReplaceAriaAttribute } from "hooks/useReplaceAriaAttribute";

// Local components
import useAccountsTableRowStyles from "./accountsTableRowStyles";
import AccountsContextMenu from "./AccountsContextMenu";

const AccountsTableRow = ({
  account,
  index,
  loggedInUserId,
  onInputChange,
  handleArchiveUser
}) => {
  const theme = useTheme();
  const classes = useAccountsTableRowStyles(theme);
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
    <tr>
      <TdExpandable>{account.email}</TdExpandable>
      <TdExpandable>{`${account.lastName}, ${account.firstName}`}</TdExpandable>
      <Td align="center">{account?.numberOfProjects || "0"}</Td>
      <Td align="center">{account?.numberOfSubmissions || "0"}</Td>
      <Td>
        <input
          type="checkbox"
          value={true}
          checked={account.isAdmin}
          onChange={e => onInputChange(e, account, "isAdmin")}
          name={`isAdmin ${row} ${account.lastName}, ${account.firstName}`}
          aria-label={`Toggle Admin role for ${userFullName || account?.email}`}
        />
      </Td>
      <Td>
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
      <Td>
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
      <Td>{account.emailConfirmed ? <MdCheck alt="Email confirmed" /> : ""}</Td>
      <Td>{formatDate(account.dateCreated)}</Td>
      <Td>{formatDate(account.lastLoginDate)}</Td>
      <Td>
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
        >
          <div className={classes.popupContent} id={popupContentId}>
            <AccountsContextMenu
              user={account}
              handleArchiveUser={handleArchiveUser}
            />
          </div>
        </Popup>
      </Td>
    </tr>
  );
};

AccountsTableRow.propTypes = {
  account: PropTypes.object.isRequired,
  index: PropTypes.number.isRequired,
  loggedInUserId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  onInputChange: PropTypes.func.isRequired,
  handleArchiveUser: PropTypes.func.isRequired
};

export default AccountsTableRow;
